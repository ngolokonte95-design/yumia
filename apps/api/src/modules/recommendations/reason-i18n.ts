/**
 * Raisons courtes des suggestions, dans la langue de l'app (02/12/2026).
 *
 * Avant, `buildReason` écrivait toujours en français (« 🥐 Boulangeries à
 * 5 min — à découvrir. ») et l'utilisateur réglé en espagnol le voyait dans
 * « Para ti ». En français la phrase ne change pas. Dans les autres langues,
 * le nom de l'univers est retiré : le serveur ne connaît son libellé qu'en
 * français, et la carte l'affiche déjà, traduit par l'app, juste au-dessus.
 */

type Locale = 'fr' | 'en' | 'es' | 'pt' | 'ar' | 'nl' | 'it' | 'zh' | 'ru' | 'hi' | 'de' | 'pl' | 'sv';

/** [à N min, coup de cœur, très bien noté, à découvrir, phrase d'ensemble par défaut] */
const WORDS: Record<Exclude<Locale, 'fr'>, [string, string, string, string, string]> = {
  en: ['{n} min away', 'a local favourite', 'highly rated', 'worth discovering', 'Here are three spots that fit your moment.'],
  es: ['a {n} min', 'el favorito del barrio', 'muy bien valorado', 'por descubrir', 'Aquí tienes tres sitios que encajan con tu momento.'],
  pt: ['a {n} min', 'o favorito do bairro', 'muito bem avaliado', 'a descobrir', 'Aqui estão três lugares que combinam com o seu momento.'],
  it: ['a {n} min', 'il preferito del quartiere', 'molto apprezzato', 'da scoprire', 'Ecco tre posti adatti al tuo momento.'],
  de: ['{n} Min. entfernt', 'Liebling im Viertel', 'sehr gut bewertet', 'zu entdecken', 'Hier sind drei Orte, die zu deinem Moment passen.'],
  nl: ['op {n} min', 'favoriet in de buurt', 'zeer goed beoordeeld', 'het ontdekken waard', 'Hier zijn drie plekken die bij jouw moment passen.'],
  pl: ['{n} min stąd', 'ulubione miejsce okolicy', 'bardzo dobrze oceniane', 'warte odkrycia', 'Oto trzy miejsca pasujące do twojej chwili.'],
  sv: ['{n} min bort', 'kvarterets favorit', 'mycket högt betyg', 'värt att upptäcka', 'Här är tre ställen som passar ditt ögonblick.'],
  ru: ['в {n} мин', 'любимое место района', 'высокий рейтинг', 'стоит открыть', 'Вот три места, которые подходят под твоё настроение.'],
  zh: ['{n}分钟', '街区最爱', '评价很高', '值得探索', '这里有三个适合你此刻的地方。'],
  ar: ['على بعد {n} دقيقة', 'المفضل في الحي', 'تقييم ممتاز', 'يستحق الاكتشاف', 'إليك ثلاثة أماكن تناسب لحظتك.'],
  hi: ['{n} मिनट दूर', 'मोहल्ले की पसंद', 'बहुत अच्छी रेटिंग', 'खोजने लायक', 'यहाँ तीन जगहें हैं जो तुम्हारे पल के लिए सही हैं।'],
};

function code(locale?: string | null): Locale {
  const c = (locale ?? '').trim().toLowerCase().slice(0, 2);
  return (c in WORDS ? c : 'fr') as Locale;
}

/** Raison d'une suggestion. Français inchangé : « 🥐 Boulangeries à 5 min — à découvrir. » */
export function placeReason(
  locale: string | undefined | null,
  emoji: string,
  labelFr: string,
  walkMin: number,
  rating: number,
): string {
  const loc = code(locale);
  const tier = rating >= 4.6 ? 1 : rating >= 4.2 ? 2 : 3;
  if (loc === 'fr') {
    const quality = tier === 1 ? 'coup de cœur du quartier' : tier === 2 ? 'très bien noté' : 'à découvrir';
    return `${emoji} ${labelFr} à ${walkMin} min — ${quality}.`;
  }
  const w = WORDS[loc];
  return `${emoji} ${w[0].replace('{n}', String(walkMin))} — ${w[tier]}.`;
}

/** Phrase d'ensemble quand l'IA n'en a pas donné. */
export function defaultMomentReason(locale: string | undefined | null): string {
  const loc = code(locale);
  return loc === 'fr' ? 'Voici trois adresses qui collent à ton moment.' : WORDS[loc][4];
}
