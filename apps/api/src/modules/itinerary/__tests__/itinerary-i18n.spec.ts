import {
  dayFallbackDescription,
  fallbackSummary,
  itineraryLocale,
  languageRule,
  localizeFallbackSteps,
} from '../itinerary-i18n';
import type { ItineraryStep } from '../itinerary.service';

describe("itinéraire dans la langue de l'app (02/12/2026)", () => {
  it('reconnaît la langue envoyée par l’app, et garde le français sans elle', () => {
    expect(itineraryLocale('es')).toBe('es');
    expect(itineraryLocale('es-ES')).toBe('es');
    expect(itineraryLocale('EN')).toBe('en');
    expect(itineraryLocale(undefined)).toBe('fr');
    expect(itineraryLocale('xx')).toBe('fr');
  });

  it('ne touche pas à la consigne française, ajoute une règle de langue sinon', () => {
    expect(languageRule('fr')).toBe('');
    const rule = languageRule('es');
    expect(rule).toContain('espagnol');
    expect(rule).toContain('ne les traduis pas');
  });

  it('écrit le résumé de secours dans la langue demandée', () => {
    expect(fallbackSummary('fr', 'soirée', 'Marbella', 'date')).toBe(
      'Un itinéraire soirée à Marbella pensé pour un moment date. Chaque étape est un vrai lieu de la ville.',
    );
    expect(fallbackSummary('es', 'soirée', 'Marbella', 'date')).toBe(
      'Un itinerario de noche en Marbella pensado para una cita. Cada etapa es un lugar real de la ciudad.',
    );
    expect(fallbackSummary('en', 'semaine', 'Rome', 'touriste')).toContain('week-long itinerary in Rome');
  });

  it('traduit la trame de secours, sans toucher aux noms de vrais lieux', () => {
    const steps: ItineraryStep[] = [
      { time: '19h00', type: 'bar', name: 'Un bar à cocktails', description: "L'apéro pour démarrer la soirée en douceur.", duration: '1h', emoji: '🍸', tips: 'Réserve une table au calme.' },
      { time: '20h30', type: 'restaurant', name: 'Bajamar', description: "Un restaurant à l'ambiance intimiste pour deux.", duration: '1h30', emoji: '🍽️' },
      { time: 'Jour 2', type: 'musée', name: 'Immersion culturelle', description: '', duration: 'Journée', emoji: '🖼️',
        moments: [{ time: 'Matin', type: 'musée', name: 'Le musée principal', description: '', emoji: '🖼️' }] },
    ];
    localizeFallbackSteps(steps, 'es');
    expect(steps[0]).toMatchObject({ time: '19:00', name: 'Un bar de cócteles', tips: 'Reserva una mesa tranquila.' });
    expect(steps[1].name).toBe('Bajamar');
    expect(steps[1].description).toBe('Un restaurante con ambiente íntimo para dos.');
    expect(steps[2]).toMatchObject({ time: 'Día 2', name: 'Inmersión cultural', duration: 'Todo el día' });
    expect(steps[2].moments?.[0]).toMatchObject({ time: 'Mañana', name: 'El museo principal' });
  });

  it("laisse le français tel quel et passe les autres langues par l'anglais", () => {
    const fr: ItineraryStep[] = [{ time: '19h00', type: 'bar', name: 'Un bar à cocktails', description: '', duration: '1h', emoji: '🍸' }];
    localizeFallbackSteps(fr, 'fr');
    expect(fr[0]).toMatchObject({ time: '19h00', name: 'Un bar à cocktails' });
    const de: ItineraryStep[] = [{ time: '19h00', type: 'bar', name: 'Un bar à cocktails', description: '', duration: '1h', emoji: '🍸' }];
    localizeFallbackSteps(de, 'de');
    expect(de[0]).toMatchObject({ time: '19:00', name: 'A cocktail bar' });
  });

  it('décrit une journée sans détail dans la bonne langue', () => {
    expect(dayFallbackDescription('fr', 'Immersion culturelle')).toBe('Une journée consacrée à immersion culturelle.');
    expect(dayFallbackDescription('es', 'Inmersión cultural')).toBe('Un día dedicado a Inmersión cultural.');
  });
});
