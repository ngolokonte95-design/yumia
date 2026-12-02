/**
 * Langue des itinéraires (02/12/2026).
 *
 * Jusqu'ici l'itinéraire ignorait la langue de l'app : consigne à l'IA en
 * français, repli en français. Un utilisateur réglé en espagnol recevait donc
 * « Un itinéraire soirée à Marbella pensé pour un moment date ». L'app envoie
 * maintenant sa langue (`locale`) ; une app plus ancienne ne l'envoie pas et
 * garde le français, comme avant.
 *
 *  - IA : une règle de langue s'ajoute à la consigne (les « types » restent
 *    les codes français de la liste, ce sont des clés, pas du texte).
 *  - Repli : résumé, jours et moments de la semaine traduits dans les 13
 *    langues de l'app ; textes des étapes de secours traduits en anglais et en
 *    espagnol, les autres langues prennent l'anglais (le repli ne sert que si
 *    l'IA est indisponible).
 */
import type { ItineraryStep } from './itinerary.service';

/** Mêmes codes que l'app (apps/mobile/lib/locales.ts). */
export const ITINERARY_LOCALES = ['fr', 'en', 'es', 'pt', 'ar', 'nl', 'it', 'zh', 'ru', 'hi', 'de', 'pl', 'sv'] as const;
export type ItineraryLocale = (typeof ITINERARY_LOCALES)[number];

/** « es-ES », « ES », « es » → « es » ; inconnu ou absent → « fr » (comportement d'avant). */
export function itineraryLocale(raw?: string | null): ItineraryLocale {
  const code = (raw ?? '').trim().toLowerCase().slice(0, 2);
  return (ITINERARY_LOCALES as readonly string[]).includes(code) ? (code as ItineraryLocale) : 'fr';
}

/** Nom de la langue, en français : la consigne au modèle est rédigée en français. */
const LANGUAGE_NAME_FR: Record<ItineraryLocale, string> = {
  fr: 'français', en: 'anglais', es: 'espagnol', pt: 'portugais', ar: 'arabe', nl: 'néerlandais', it: 'italien',
  zh: 'chinois simplifié', ru: 'russe', hi: 'hindi', de: 'allemand', pl: 'polonais', sv: 'suédois',
};

/** Règle à ajouter à la consigne du modèle ; vide en français. */
export function languageRule(locale: ItineraryLocale): string {
  if (locale === 'fr') return '';
  return `
LANGUE DE LA RÉPONSE : rédige TOUS les textes lus par l'utilisateur (summary, name, description, tips, time, duration) en ${LANGUAGE_NAME_FR[locale]}, sur le ton familier naturel de cette langue. Garde les noms propres des lieux tels qu'ils s'écrivent sur place. Le champ "type" reste EXACTEMENT un des codes de la liste « Types valides » (ce sont des codes, ne les traduis pas). Heures au format 24 h, par exemple « 19:00 ».`;
}

// ── Résumé de repli ───────────────────────────────────────────────────────────
type Words = Record<string, string>;
const SUMMARY: Record<ItineraryLocale, { t: string; d: Words; m: Words }> = {
  fr: { t: 'Un itinéraire {d} à {city} pensé pour un moment {m}. Chaque étape est un vrai lieu de la ville.', d: {}, m: {} },
  en: {
    t: 'A {d} itinerary in {city}, made for {m}. Every stop is a real place in the city.',
    d: { 'soirée': 'evening', 'journée': 'full-day', 'demi-journée': 'half-day', weekend: 'weekend', semaine: 'week-long' },
    m: { date: 'a date', amis: 'friends', famille: 'the family', solo: 'going solo', touriste: 'sightseeing' },
  },
  es: {
    t: 'Un itinerario de {d} en {city} pensado para {m}. Cada etapa es un lugar real de la ciudad.',
    d: { 'soirée': 'noche', 'journée': 'día completo', 'demi-journée': 'medio día', weekend: 'fin de semana', semaine: 'una semana' },
    m: { date: 'una cita', amis: 'salir con amigos', famille: 'la familia', solo: 'ir por tu cuenta', touriste: 'hacer turismo' },
  },
  pt: {
    t: 'Um roteiro de {d} em {city} pensado para {m}. Cada parada é um lugar real da cidade.',
    d: { 'soirée': 'noite', 'journée': 'dia inteiro', 'demi-journée': 'meio dia', weekend: 'fim de semana', semaine: 'uma semana' },
    m: { date: 'um encontro', amis: 'sair com amigos', famille: 'a família', solo: 'ir sozinho', touriste: 'fazer turismo' },
  },
  it: {
    t: 'Un itinerario di {d} a {city} pensato per {m}. Ogni tappa è un luogo reale della città.',
    d: { 'soirée': 'una serata', 'journée': 'una giornata', 'demi-journée': 'mezza giornata', weekend: 'un weekend', semaine: 'una settimana' },
    m: { date: 'un appuntamento', amis: 'gli amici', famille: 'la famiglia', solo: 'chi viaggia da solo', touriste: 'fare turismo' },
  },
  de: {
    t: 'Eine Route für {d} in {city}, gemacht für {m}. Jede Station ist ein echter Ort der Stadt.',
    d: { 'soirée': 'einen Abend', 'journée': 'einen Tag', 'demi-journée': 'einen halben Tag', weekend: 'ein Wochenende', semaine: 'eine Woche' },
    m: { date: 'ein Date', amis: 'Freunde', famille: 'die Familie', solo: 'Alleinreisende', touriste: 'Sightseeing' },
  },
  nl: {
    t: 'Een route voor {d} in {city}, gemaakt voor {m}. Elke stop is een echte plek in de stad.',
    d: { 'soirée': 'een avond', 'journée': 'een dag', 'demi-journée': 'een halve dag', weekend: 'een weekend', semaine: 'een week' },
    m: { date: 'een date', amis: 'vrienden', famille: 'het gezin', solo: 'solo op pad', touriste: 'sightseeing' },
  },
  pl: {
    t: 'Trasa na {d} w {city}, przygotowana z myślą o {m}. Każdy przystanek to prawdziwe miejsce w mieście.',
    d: { 'soirée': 'wieczór', 'journée': 'cały dzień', 'demi-journée': 'pół dnia', weekend: 'weekend', semaine: 'tydzień' },
    m: { date: 'randce', amis: 'wyjściu ze znajomymi', famille: 'rodzinie', solo: 'samotnej podróży', touriste: 'zwiedzaniu' },
  },
  sv: {
    t: 'En rutt för {d} i {city}, gjord för {m}. Varje stopp är en riktig plats i staden.',
    d: { 'soirée': 'en kväll', 'journée': 'en hel dag', 'demi-journée': 'en halvdag', weekend: 'en helg', semaine: 'en vecka' },
    m: { date: 'en dejt', amis: 'vänner', famille: 'familjen', solo: 'att resa solo', touriste: 'sightseeing' },
  },
  ru: {
    t: 'Маршрут на {d} в городе {city}, созданный для {m}. Каждая остановка — реальное место в городе.',
    d: { 'soirée': 'вечер', 'journée': 'целый день', 'demi-journée': 'полдня', weekend: 'выходные', semaine: 'неделю' },
    m: { date: 'свидания', amis: 'встречи с друзьями', famille: 'всей семьи', solo: 'путешествия в одиночку', touriste: 'осмотра достопримечательностей' },
  },
  zh: {
    t: '为{m}准备的{city}{d}路线。每一站都是这座城市里真实存在的地方。',
    d: { 'soirée': '晚间', 'journée': '一日', 'demi-journée': '半日', weekend: '周末', semaine: '一周' },
    m: { date: '约会', amis: '朋友聚会', famille: '家庭出游', solo: '独自出行', touriste: '观光' },
  },
  ar: {
    t: 'مسار {d} في {city}، مصمم {m}. كل محطة مكان حقيقي في المدينة.',
    d: { 'soirée': 'لأمسية', 'journée': 'ليوم كامل', 'demi-journée': 'لنصف يوم', weekend: 'لعطلة نهاية الأسبوع', semaine: 'لأسبوع' },
    m: { date: 'لموعد غرامي', amis: 'للخروج مع الأصدقاء', famille: 'للعائلة', solo: 'للسفر بمفردك', touriste: 'للسياحة' },
  },
  hi: {
    t: '{city} में {d} का रूट, {m} के लिए बनाया गया। हर पड़ाव शहर की एक असली जगह है।',
    d: { 'soirée': 'शाम', 'journée': 'पूरे दिन', 'demi-journée': 'आधे दिन', weekend: 'वीकेंड', semaine: 'एक हफ़्ते' },
    m: { date: 'डेट', amis: 'दोस्तों', famille: 'परिवार', solo: 'अकेले घूमने', touriste: 'घूमने-फिरने' },
  },
};

/** Résumé quand l'IA n'a rien rendu (même phrase qu'avant en français). */
export function fallbackSummary(locale: ItineraryLocale, duration: string, city: string, mood: string): string {
  const s = SUMMARY[locale];
  return s.t
    .replace('{d}', s.d[duration] ?? duration)
    .replace('{city}', city)
    .replace('{m}', s.m[mood] ?? mood);
}

// ── Jours et moments de la semaine ────────────────────────────────────────────
const WEEK_WORDS: Record<ItineraryLocale, { day: string; Matin: string; 'Déjeuner': string; 'Après-midi': string; Soir: string; 'Journée': string; devoted: string }> = {
  fr: { day: 'Jour {n}', Matin: 'Matin', 'Déjeuner': 'Déjeuner', 'Après-midi': 'Après-midi', Soir: 'Soir', 'Journée': 'Journée', devoted: 'Une journée consacrée à {name}.' },
  en: { day: 'Day {n}', Matin: 'Morning', 'Déjeuner': 'Lunch', 'Après-midi': 'Afternoon', Soir: 'Evening', 'Journée': 'All day', devoted: 'A day devoted to {name}.' },
  es: { day: 'Día {n}', Matin: 'Mañana', 'Déjeuner': 'Comida', 'Après-midi': 'Tarde', Soir: 'Noche', 'Journée': 'Todo el día', devoted: 'Un día dedicado a {name}.' },
  pt: { day: 'Dia {n}', Matin: 'Manhã', 'Déjeuner': 'Almoço', 'Après-midi': 'Tarde', Soir: 'Noite', 'Journée': 'Dia inteiro', devoted: 'Um dia dedicado a {name}.' },
  it: { day: 'Giorno {n}', Matin: 'Mattina', 'Déjeuner': 'Pranzo', 'Après-midi': 'Pomeriggio', Soir: 'Sera', 'Journée': 'Tutto il giorno', devoted: 'Una giornata dedicata a {name}.' },
  de: { day: 'Tag {n}', Matin: 'Morgen', 'Déjeuner': 'Mittagessen', 'Après-midi': 'Nachmittag', Soir: 'Abend', 'Journée': 'Ganzer Tag', devoted: 'Ein Tag ganz im Zeichen von {name}.' },
  nl: { day: 'Dag {n}', Matin: 'Ochtend', 'Déjeuner': 'Lunch', 'Après-midi': 'Middag', Soir: 'Avond', 'Journée': 'Hele dag', devoted: 'Een dag in het teken van {name}.' },
  pl: { day: 'Dzień {n}', Matin: 'Rano', 'Déjeuner': 'Obiad', 'Après-midi': 'Popołudnie', Soir: 'Wieczór', 'Journée': 'Cały dzień', devoted: 'Dzień poświęcony: {name}.' },
  sv: { day: 'Dag {n}', Matin: 'Morgon', 'Déjeuner': 'Lunch', 'Après-midi': 'Eftermiddag', Soir: 'Kväll', 'Journée': 'Hela dagen', devoted: 'En dag tillägnad {name}.' },
  ru: { day: 'День {n}', Matin: 'Утро', 'Déjeuner': 'Обед', 'Après-midi': 'После обеда', Soir: 'Вечер', 'Journée': 'Весь день', devoted: 'День, посвящённый теме «{name}».' },
  zh: { day: '第{n}天', Matin: '上午', 'Déjeuner': '午餐', 'Après-midi': '下午', Soir: '晚上', 'Journée': '全天', devoted: '专属「{name}」的一天。' },
  ar: { day: 'اليوم {n}', Matin: 'الصباح', 'Déjeuner': 'الغداء', 'Après-midi': 'بعد الظهر', Soir: 'المساء', 'Journée': 'طوال اليوم', devoted: 'يوم مخصص لـ{name}.' },
  hi: { day: 'दिन {n}', Matin: 'सुबह', 'Déjeuner': 'दोपहर का खाना', 'Après-midi': 'दोपहर', Soir: 'शाम', 'Journée': 'पूरा दिन', devoted: '{name} को समर्पित एक दिन।' },
};

/** « Jour 3 » dans la langue de l'app. */
export function dayLabel(locale: ItineraryLocale, n: number): string {
  return WEEK_WORDS[locale].day.replace('{n}', String(n));
}

/** Durée d'une journée de séjour (« Journée »). */
export function allDayLabel(locale: ItineraryLocale): string {
  return WEEK_WORDS[locale]['Journée'];
}

/** Texte d'une journée dont le détail n'a pas pu être généré (le français garde sa minuscule d'avant). */
export function dayFallbackDescription(locale: ItineraryLocale, name: string): string {
  return WEEK_WORDS[locale].devoted.replace('{name}', locale === 'fr' ? name.toLowerCase() : name);
}

// ── Étapes de secours ─────────────────────────────────────────────────────────
/** Texte français de la trame de secours → [anglais, espagnol]. */
const FALLBACK_TEXT: Record<string, [string, string]> = {
  'Un bar à cocktails': ['A cocktail bar', 'Un bar de cócteles'],
  "L'apéro pour démarrer la soirée en douceur.": ['Drinks to ease into the evening.', 'Un aperitivo para empezar la noche con calma.'],
  'Réserve une table au calme.': ['Book a quiet table.', 'Reserva una mesa tranquila.'],
  'Un dîner romantique': ['A romantic dinner', 'Una cena romántica'],
  "Un restaurant à l'ambiance intimiste pour deux.": ['An intimate restaurant for two.', 'Un restaurante con ambiente íntimo para dos.'],
  "Demande une table à l'écart.": ['Ask for a secluded table.', 'Pide una mesa apartada.'],
  'Un point de vue': ['A viewpoint', 'Un mirador'],
  'Une vue pour finir la soirée en beauté.': ['A view to end the evening in style.', 'Unas vistas para terminar la noche por todo lo alto.'],
  'Un brunch convivial': ['A friendly brunch', 'Un brunch entre amigos'],
  "On se retrouve autour d'un bon brunch.": ['Get together over a good brunch.', 'Nos juntamos alrededor de un buen brunch.'],
  'Une activité de groupe': ['A group activity', 'Una actividad en grupo'],
  "De quoi s'amuser tous ensemble.": ['Something fun to do all together.', 'Algo para divertirnos todos juntos.'],
  'Un resto entre amis': ['A restaurant with friends', 'Un restaurante entre amigos'],
  'Bonne bouffe et bonne ambiance.': ['Good food and a great vibe.', 'Buena comida y buen ambiente.'],
  'Un dernier verre': ['One last drink', 'Una última copa'],
  "On prolonge la soirée autour d'un verre.": ['Keep the night going over a drink.', 'Alargamos la noche con una copa.'],
  'Une sortie ludique': ['A fun outing', 'Una salida divertida'],
  'Une activité qui plaît aux petits comme aux grands.': ['An activity kids and grown-ups will love.', 'Una actividad que gusta a pequeños y mayores.'],
  'Un déjeuner familial': ['A family lunch', 'Una comida en familia'],
  'Un restaurant avec menu enfant.': ["A restaurant with a kids' menu.", 'Un restaurante con menú infantil.'],
  'Un parc': ['A park', 'Un parque'],
  'Une pause au grand air pour se dépenser.': ['A break outdoors to burn off some energy.', 'Una pausa al aire libre para desfogarse.'],
  'Un goûter glacé': ['An ice-cream break', 'Una merienda helada'],
  'Une glace pour finir la journée en douceur.': ['Ice cream to end the day on a sweet note.', 'Un helado para terminar el día con dulzura.'],
  'Un café cosy': ['A cosy café', 'Una cafetería acogedora'],
  'Un café pour lire ou travailler à ton rythme.': ['A café to read or work at your own pace.', 'Un café para leer o trabajar a tu ritmo.'],
  'Un musée': ['A museum', 'Un museo'],
  'Une visite culturelle à ton propre tempo.': ['A cultural visit at your own pace.', 'Una visita cultural a tu propio ritmo.'],
  'Un déjeuner solo-friendly': ['A solo-friendly lunch', 'Una comida ideal para ir solo'],
  "Un bon repas, seul(e) mais bien accompagné(e) d'un livre.": ['A good meal, alone but in the company of a book.', 'Una buena comida, solo pero bien acompañado de un libro.'],
  'Une balade contemplative': ['A peaceful stroll', 'Un paseo tranquilo'],
  'Une promenade pour respirer et flâner.': ['A walk to breathe and wander.', 'Un paseo para respirar y callejear.'],
  'Un monument incontournable': ['A must-see monument', 'Un monumento imprescindible'],
  'Commence par un lieu emblématique de la ville.': ["Start with one of the city's landmarks.", 'Empieza por un lugar emblemático de la ciudad.'],
  'Plonge dans la culture locale.': ['Dive into the local culture.', 'Sumérgete en la cultura local.'],
  'Une spécialité locale': ['A local specialty', 'Una especialidad local'],
  'Goûte la cuisine du terroir comme un local.': ['Taste the regional cuisine like a local.', 'Prueba la cocina de la zona como un local.'],
  'Une pause café': ['A coffee break', 'Una pausa para el café'],
  'Un café comme les habitants du coin.': ['Coffee the way the locals have it.', 'Un café como los vecinos de la zona.'],
  'Le meilleur panorama pour tes photos.': ['The best panorama for your photos.', 'La mejor panorámica para tus fotos.'],
  'Découverte des incontournables': ['The must-sees', 'Los imprescindibles'],
  'Premier contact avec la ville : ses monuments et sites emblématiques.': ['A first taste of the city: its monuments and landmarks.', 'Primer contacto con la ciudad: sus monumentos y lugares emblemáticos.'],
  'Les monuments du centre': ['The monuments in the centre', 'Los monumentos del centro'],
  'Premier tour des sites emblématiques, à pied.': ['A first tour of the landmarks, on foot.', 'Primera vuelta por los lugares emblemáticos, a pie.'],
  'Table du centre-ville': ['A table in the city centre', 'Una mesa en el centro'],
  'Une adresse simple pour reprendre des forces.': ['A simple spot to recharge.', 'Un sitio sencillo para reponer fuerzas.'],
  'Flânerie dans les vieilles rues': ['Wandering the old streets', 'Paseo por las calles antiguas'],
  'Le quartier historique, sans itinéraire précis.': ['The historic district, with no set route.', 'El barrio histórico, sin ruta fija.'],
  'Immersion culturelle': ['Cultural immersion', 'Inmersión cultural'],
  "Musées et galeries pour comprendre l'histoire et l'art local.": ['Museums and galleries to understand local history and art.', 'Museos y galerías para entender la historia y el arte local.'],
  'Le musée principal': ['The main museum', 'El museo principal'],
  "L'histoire de la ville, pour comprendre le reste du séjour.": ["The city's history, to make sense of the rest of the trip.", 'La historia de la ciudad, para entender el resto del viaje.'],
  'Pause café': ['Coffee break', 'Pausa para el café'],
  'Un café le temps de digérer la visite.': ['A coffee while the visit sinks in.', 'Un café mientras asimilas la visita.'],
  'Galeries et ateliers': ['Galleries and workshops', 'Galerías y talleres'],
  'La scène artistique locale, plus confidentielle.': ['The lesser-known local art scene.', 'La escena artística local, más discreta.'],
  'Nature et grand air': ['Nature and fresh air', 'Naturaleza y aire libre'],
  'Une journée au vert, parc ou site naturel autour de la ville.': ['A green day: a park or natural site around the city.', 'Un día en la naturaleza: un parque o un paraje cerca de la ciudad.'],
  'Le grand parc': ['The big park', 'El gran parque'],
  'Une matinée au vert, loin du bruit.': ['A green morning, away from the noise.', 'Una mañana en la naturaleza, lejos del ruido.'],
  'Déjeuner au vert': ['Lunch surrounded by greenery', 'Comida rodeada de verde'],
  'Une table avec terrasse près du parc.': ['A spot with a terrace near the park.', 'Un restaurante con terraza cerca del parque.'],
  'Point de vue': ['Viewpoint', 'Mirador'],
  "La ville vue d'en haut, en fin de journée.": ['The city from above, at the end of the day.', 'La ciudad desde arriba, al final del día.'],
  'Marché et gastronomie locale': ['Market and local food', 'Mercado y gastronomía local'],
  'Marché local, spécialités culinaires et adresses de quartier.': ['Local market, culinary specialties and neighbourhood spots.', 'Mercado local, especialidades culinarias y sitios de barrio.'],
  'Le marché': ['The market', 'El mercado'],
  'Produits locaux et ambiance du quartier.': ['Local produce and neighbourhood atmosphere.', 'Productos locales y ambiente de barrio.'],
  'Spécialités locales': ['Local specialties', 'Especialidades locales'],
  "Le plat que l'on ne mange que là.": ['The dish you can only eat there.', 'El plato que solo se come allí.'],
  "Douceurs de l'après-midi": ['Afternoon treats', 'Dulces de la tarde'],
  'Une pâtisserie typique, en terrasse.': ['A typical pastry, on a terrace.', 'Un dulce típico, en una terraza.'],
  'Journée détente': ['A relaxing day', 'Día de relax'],
  "Rythme plus calme : spa, café, ou simple flânerie selon l'envie.": ['A slower pace: spa, café or a simple wander, as you like.', 'Un ritmo más tranquilo: spa, café o simplemente pasear, según te apetezca.'],
  'Matinée sans programme': ['A morning with no plans', 'Mañana sin planes'],
  "Un café, un livre, rien d'autre.": ['A coffee, a book, nothing else.', 'Un café, un libro y nada más.'],
  'Brunch tardif': ['Late brunch', 'Brunch tardío'],
  'On se lève tard, on mange bien.': ['Sleep in, eat well.', 'Nos levantamos tarde y comemos bien.'],
  'Détente': ['Unwind', 'Relax'],
  'Spa, sieste ou flânerie, au choix.': ['Spa, nap or a wander, your choice.', 'Spa, siesta o paseo, como prefieras.'],
  'Excursion hors du centre': ['A trip out of the centre', 'Excursión fuera del centro'],
  "Une sortie plus loin pour changer de décor le temps d'une journée.": ['Head further out for a change of scenery for the day.', 'Una escapada más lejos para cambiar de aires durante un día.'],
  'Départ vers les environs': ['Off to the surroundings', 'Rumbo a los alrededores'],
  'Une échappée hors de la ville.': ['A getaway out of the city.', 'Una escapada fuera de la ciudad.'],
  'Table de village': ['A village restaurant', 'Un restaurante de pueblo'],
  'Cuisine régionale, loin des circuits.': ['Regional cooking, off the beaten track.', 'Cocina regional, lejos de los circuitos turísticos.'],
  'Retour par la côte': ['Back along the coast', 'Vuelta por la costa'],
  'Le paysage sur le chemin du retour.': ['The scenery on the way back.', 'El paisaje en el camino de vuelta.'],
  'Shopping et derniers souvenirs': ['Shopping and last souvenirs', 'Compras y últimos recuerdos'],
  'Dernière journée pour ramener un souvenir avant le départ.': ['Last day to pick up a souvenir before you leave.', 'Último día para llevarte un recuerdo antes de irte.'],
  'Derniers achats': ['Last purchases', 'Últimas compras'],
  'Souvenirs et artisanat avant le départ.': ['Souvenirs and crafts before you leave.', 'Recuerdos y artesanía antes de irte.'],
  'Dernier café': ['One last coffee', 'Último café'],
  "Le café d'adieu, à la terrasse préférée.": ['A farewell coffee on your favourite terrace.', 'El café de despedida, en tu terraza favorita.'],
  'Un dernier regard': ['One last look', 'Una última mirada'],
  "Repasser par l'endroit qui a marqué le séjour.": ['Go back to the place that stood out on your trip.', 'Volver al lugar que más te marcó del viaje.'],
};

function text(fr: string | undefined, locale: ItineraryLocale): string | undefined {
  if (fr === undefined || locale === 'fr') return fr;
  const tr = FALLBACK_TEXT[fr];
  if (!tr) return fr;
  return locale === 'es' ? tr[1] : tr[0];
}

/** « 19h00 » → « 19:00 », « Jour 3 » → « Día 3 », « Matin » → « Mañana »… ; le reste passe tel quel. */
function label(value: string | undefined, locale: ItineraryLocale): string | undefined {
  if (value === undefined || locale === 'fr') return value;
  const hour = value.match(/^(\d{1,2})h(\d{2})$/);
  if (hour) return `${hour[1].padStart(2, '0')}:${hour[2]}`;
  const day = value.match(/^Jour (\d+)$/);
  if (day) return dayLabel(locale, Number(day[1]));
  const w = WEEK_WORDS[locale] as Record<string, string>;
  return value in w && value !== 'day' && value !== 'devoted' ? w[value] : value;
}

/**
 * Traduit la trame de SECOURS (en place). À appeler une fois les lieux rattachés :
 * la détection des intitulés génériques travaille sur le texte français, et un
 * intitulé remplacé par le nom d'un vrai lieu n'est plus dans le dictionnaire.
 */
export function localizeFallbackSteps(steps: ItineraryStep[], locale: ItineraryLocale): void {
  if (locale === 'fr') return;
  for (const s of steps) {
    s.name = text(s.name, locale) ?? s.name;
    s.description = text(s.description, locale) ?? s.description;
    s.tips = text(s.tips, locale);
    s.time = label(s.time, locale) ?? s.time;
    s.duration = label(s.duration, locale) ?? s.duration;
    for (const m of s.moments ?? []) {
      m.name = text(m.name, locale) ?? m.name;
      m.description = text(m.description, locale) ?? m.description;
      m.tips = text(m.tips, locale);
      m.time = label(m.time, locale) ?? m.time;
    }
  }
}
