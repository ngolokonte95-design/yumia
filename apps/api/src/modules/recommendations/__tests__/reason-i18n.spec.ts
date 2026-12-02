import { defaultMomentReason, placeReason } from '../reason-i18n';

describe("raisons des suggestions dans la langue de l'app (02/12/2026)", () => {
  it('garde exactement la phrase française', () => {
    expect(placeReason('fr', '🥐', 'Boulangeries', 5, 4.0)).toBe('🥐 Boulangeries à 5 min — à découvrir.');
    expect(placeReason(undefined, '🍽️', 'Restaurants', 3, 4.7)).toBe('🍽️ Restaurants à 3 min — coup de cœur du quartier.');
  });

  it("écrit en espagnol sans le libellé français de l'univers", () => {
    expect(placeReason('es', '🥐', 'Boulangeries', 5, 4.3)).toBe('🥐 a 5 min — muy bien valorado.');
    expect(placeReason('es-ES', '🍽️', 'Restaurants', 2, 4.8)).toBe('🍽️ a 2 min — el favorito del barrio.');
    expect(placeReason('en', '🍸', 'Bars', 7, 3.9)).toBe('🍸 7 min away — worth discovering.');
  });

  it('traduit la phrase d’ensemble par défaut', () => {
    expect(defaultMomentReason('fr')).toBe('Voici trois adresses qui collent à ton moment.');
    expect(defaultMomentReason('en')).toBe('Here are three spots that fit your moment.');
    expect(defaultMomentReason('es')).toBe('Aquí tienes tres sitios que encajan con tu momento.');
  });
});
