/**
 * Client API typé. Une seule porte d'entrée HTTP côté mobile ; les écrans ne
 * connaissent jamais les URLs ni le format de transport.
 */
import type { Mode, Mood, Suggestion } from '@yumia/shared';
import { API_BASE_URL } from './config';
import type { Universe } from './auth-api';
import { getRuntimeLocale, tRuntime as apiT } from './i18n-runtime';
import { aiConsentHeaders } from './ai-consent';

/** URL de base de l'API (ex. pour les `fetch` directs des écrans qui n'utilisent pas `request`). */
export const apiBase = API_BASE_URL;

/**
 * Registered by AuthProvider so that api.ts can silently refresh an expired
 * access token on 401, without a direct React context dependency.
 */
let _tokenRefresher: (() => Promise<string | null>) | null = null;

/**
 * Rafraîchissement en cours, partagé. Le refresh token est à usage unique
 * (rotation côté API) : si plusieurs requêtes prennent un 401 en même temps
 * et lancent chacune leur refresh avec le même jeton, une seule réussit, les
 * autres échouent et la session saute. Toutes attendent donc la même promesse.
 */
let _inflightRefresh: Promise<string | null> | null = null;

/**
 * Jeton d'accès courant, tenu à jour par AuthProvider. Pour les routes
 * publiques qui reconnaissent quand même l'appelant (ex. `/places/nearby`,
 * dont le budget d'appels Google se compte par compte) sans que chaque écran
 * ait à faire suivre le jeton.
 */
let _currentAccessToken: string | null = null;

export function setCurrentAccessToken(token: string | null): void {
  _currentAccessToken = token;
}

export function getCurrentAccessToken(): string | undefined {
  return _currentAccessToken ?? undefined;
}

export function registerTokenRefresher(fn: () => Promise<string | null>): void {
  _tokenRefresher = fn;
}

export function unregisterTokenRefresher(): void {
  _tokenRefresher = null;
  _inflightRefresh = null;
}

/**
 * Renouvelle le jeton d'accès via le refresher enregistré, en mutualisant les
 * appels simultanés. Ne rejette jamais : `null` si pas de refresher ou échec.
 */
export function refreshAccessTokenOnce(): Promise<string | null> {
  const refresher = _tokenRefresher;
  if (!refresher) return Promise.resolve(null);
  if (!_inflightRefresh) {
    const p: Promise<string | null> = refresher()
      .catch(() => null)
      .finally(() => {
        if (_inflightRefresh === p) _inflightRefresh = null;
      });
    _inflightRefresh = p;
  }
  return _inflightRefresh;
}

/** Réponse de `POST /recommendations/top3` (miroir de `Top3Result` de l'API). */
export interface Top3Response {
  generatedAtIso: string;
  context: { mode?: Mode; mood?: Mood; city?: string };
  reason: string;
  suggestions: Suggestion[];
}

export interface Top3Params {
  lat: number;
  lng: number;
  radius?: number;
  city?: string;
  mode?: Mode;
  mood?: Mood;
  query?: string;
  locale?: string;
  localTimeIso?: string;
  favoriteUniverses?: Universe[];
  /** Restreint STRICTEMENT les résultats à cet univers (ex. Surprise Me ciblé). */
  universeFilter?: Universe;
  restrictions?: string[];
  weather?: { tempC: number; condition: string };
}

/**
 * Erreur HTTP enrichie du code de statut et, quand l'API en fournit un, d'un
 * code applicatif (`AGE_REQUIRED`, `AGE_TOO_YOUNG`…). Le code permet de
 * réagir à un cas précis sans lire le message, qui est traduit et peut changer.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Jeton d'accès Bearer pour les routes protégées. */
  token?: string;
}

const REQUEST_TIMEOUT_MS = 15_000;
const MAX_RETRIES = 2;
const BASE_BACKOFF_MS = 800;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function doFetch(path: string, opts: RequestOptions): Promise<Response> {
  // Choix « Fonctions IA (Anthropic) » : sur refus, l'API classe les
  // recommandations sans passer par l'IA (voir lib/ai-consent).
  const headers: Record<string, string> = { ...aiConsentHeaders() };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError(apiT('api_timeout'), 0);
    }
    throw new ApiError(apiT('api_unreachable'), 0);
  } finally {
    clearTimeout(timer);
  }
}

/** Requête HTTP typée vers l'API avec retry exponentiel.
 *
 *  Retry automatique sur :
 *   - status 0  → timeout / pas de réseau
 *   - status ≥ 500 → erreur serveur transitoire
 *
 *  Pas de retry sur 4xx (erreurs client déterministes).
 *  Délais : 800 ms, 1 600 ms (+ jitter ≤ 200 ms).
 */
export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await _request<T>(path, opts);
    } catch (err) {
      const retryable =
        err instanceof ApiError && (err.status === 0 || err.status >= 500);
      if (!retryable || attempt >= MAX_RETRIES) throw err;
      await sleep(BASE_BACKOFF_MS * 2 ** attempt + Math.random() * 200);
    }
  }
}

async function _request<T>(path: string, opts: RequestOptions): Promise<T> {
  let res = await doFetch(path, opts);

  // On 401, attempt a silent token refresh once then retry.
  if (res.status === 401 && _tokenRefresher) {
    const freshToken = await refreshAccessTokenOnce();
    if (freshToken) {
      res = await doFetch(path, { ...opts, token: freshToken });
    }
  }

  if (!res.ok) {
    const { message, code } = await extractError(res);
    throw new ApiError(message, res.status, code);
  }
  // 204 No Content (ex. logout) → pas de corps à parser.
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

/** Tente d'extraire un message lisible — et un code — du corps d'erreur de l'API. */
async function extractError(res: Response): Promise<{ message: string; code?: string }> {
  try {
    const body = (await res.json()) as { error?: { message?: string; code?: string } | string };
    const err = body?.error;
    if (typeof err === 'string') return { message: err };
    if (err?.message) return { message: err.message, code: err.code };
  } catch {
    // corps non-JSON
  }
  return { message: `${apiT('api_request_failed')} (${res.status}).` };
}

/** Récupère le Top 3 contextuel pour une position et des signaux donnés. */
export function fetchTop3(params: Top3Params, token?: string): Promise<Top3Response> {
  // Langue de l'app par défaut : sans elle, l'API écrivait les raisons en français (02/12/2026).
  return request<Top3Response>('/recommendations/top3', {
    method: 'POST',
    body: { locale: getRuntimeLocale(), ...params },
    token,
  });
}

export interface FeedParams {
  lat: number;
  lng: number;
  radius?: number;
  mood?: Mood;
  limit?: number;
  locale?: string;
  favoriteUniverses?: Universe[];
  restrictions?: string[];
  weather?: { tempC: number; condition: string };
}

/** Récupère le flux For You (mood-aware). Même forme que le Top 3. */
export function fetchFeed(params: FeedParams, token?: string): Promise<Top3Response> {
  return request<Top3Response>('/recommendations/feed', {
    method: 'POST',
    body: { locale: getRuntimeLocale(), ...params },
    token,
  });
}

export interface ExperienceStep {
  order: number;
  labelFr: string;
  place: import('@yumia/shared').Place;
  reason: string;
}

export interface ExperienceResult {
  titleFr: string;
  mode: string;
  generatedAtIso: string;
  steps: ExperienceStep[];
}

export interface ExperienceParams {
  lat: number;
  lng: number;
  radius?: number;
  mode: Mode;
  locale?: string;
  favoriteUniverses?: Universe[];
  restrictions?: string[];
}

/** Construit un itinéraire 3 étapes (Date / Travel). */
export function fetchExperience(params: ExperienceParams, token?: string): Promise<ExperienceResult> {
  return request<ExperienceResult>('/recommendations/experience', {
    method: 'POST',
    body: { locale: getRuntimeLocale(), ...params },
    token,
  });
}
