// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** i18n: core strings + per-game dictionaries; missing keys fall back to English. */
export const LANGS = ["en", "pl", "uk", "es", "de"] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_NAMES: Record<Lang, string> = { en: "English", pl: "Polski", uk: "Українська", es: "Español", de: "Deutsch" };
export type Dict = Record<string, string>;

const CORE: Record<Lang, Dict> = {
  en: {
    "settings.title": "Settings", "settings.sound": "Sound", "settings.haptics": "Haptics", "settings.theme": "Theme",
    "settings.theme.system": "Auto", "settings.theme.light": "Light", "settings.theme.dark": "Dark",
    "settings.colorblind": "Colorblind mode", "settings.colorblind.sub": "Adds a pattern to every color",
    "settings.motion": "Reduce motion", "settings.language": "Language", "settings.privacy": "Privacy policy",
    "settings.reset": "Reset progress", "settings.reset.confirm": "Hold to erase all progress", "settings.reset.done": "Progress reset",
    "settings.section.game": "Game", "settings.section.general": "General", "settings.section.about": "About",
    "levels.title": "Levels", "levels.page": "{from}–{to}",
    "common.back": "Back", "common.next": "Next", "common.retry": "Try again", "common.close": "Close", "common.home": "Home",
    "common.continue": "Continue", "common.skip": "Skip", "share.copied": "Copied to clipboard",
    "win.title": "Well done!", "lose.title": "Out of moves", "lose.text": "So close! Try a different order.",
    "gate.title": "Ask a grown-up", "gate.text": "This opens a page outside the app. Press and hold the button for 3 seconds to continue.", "gate.hold": "Hold to continue",
    "rate.title": "Enjoying the game?", "rate.text": "A quick rating helps a small studio a lot.", "rate.yes": "Rate it", "rate.no": "Not now",
  },
  pl: {
    "settings.title": "Ustawienia", "settings.sound": "Dźwięk", "settings.haptics": "Wibracje", "settings.theme": "Motyw",
    "settings.theme.system": "Auto", "settings.theme.light": "Jasny", "settings.theme.dark": "Ciemny",
    "settings.colorblind": "Tryb dla daltonistów", "settings.colorblind.sub": "Dodaje wzór do każdego koloru",
    "settings.motion": "Ogranicz animacje", "settings.language": "Język", "settings.privacy": "Polityka prywatności",
    "settings.reset": "Resetuj postęp", "settings.reset.confirm": "Przytrzymaj, aby usunąć postęp", "settings.reset.done": "Postęp zresetowany",
    "settings.section.game": "Gra", "settings.section.general": "Ogólne", "settings.section.about": "Informacje",
    "levels.title": "Poziomy", "common.back": "Wstecz", "common.next": "Dalej", "common.retry": "Spróbuj ponownie", "common.close": "Zamknij",
    "common.home": "Start", "common.continue": "Kontynuuj", "common.skip": "Pomiń", "share.copied": "Skopiowano",
    "win.title": "Brawo!", "lose.title": "Koniec ruchów", "lose.text": "Tak blisko! Spróbuj innej kolejności.",
    "gate.title": "Zapytaj dorosłego", "gate.text": "To otworzy stronę poza aplikacją. Przytrzymaj przycisk przez 3 sekundy.", "gate.hold": "Przytrzymaj",
    "rate.title": "Podoba Ci się gra?", "rate.text": "Szybka ocena bardzo pomaga małemu studiu.", "rate.yes": "Oceń", "rate.no": "Nie teraz",
  },
  uk: {
    "settings.title": "Налаштування", "settings.sound": "Звук", "settings.haptics": "Вібрація", "settings.theme": "Тема",
    "settings.theme.system": "Авто", "settings.theme.light": "Світла", "settings.theme.dark": "Темна",
    "settings.colorblind": "Режим для дальтоніків", "settings.colorblind.sub": "Додає візерунок до кожного кольору",
    "settings.motion": "Менше анімацій", "settings.language": "Мова", "settings.privacy": "Політика конфіденційності",
    "settings.reset": "Скинути прогрес", "settings.reset.confirm": "Утримуйте, щоб стерти прогрес", "settings.reset.done": "Прогрес скинуто",
    "settings.section.game": "Гра", "settings.section.general": "Загальні", "settings.section.about": "Про гру",
    "levels.title": "Рівні", "common.back": "Назад", "common.next": "Далі", "common.retry": "Ще раз", "common.close": "Закрити",
    "common.home": "Головна", "common.continue": "Продовжити", "common.skip": "Пропустити", "share.copied": "Скопійовано",
    "win.title": "Чудово!", "lose.title": "Ходи скінчились", "lose.text": "Майже! Спробуйте інший порядок.",
    "gate.title": "Попросіть дорослого", "gate.text": "Відкриється сторінка поза застосунком. Утримуйте кнопку 3 секунди.", "gate.hold": "Утримуйте",
    "rate.title": "Подобається гра?", "rate.text": "Швидка оцінка дуже допомагає маленькій студії.", "rate.yes": "Оцінити", "rate.no": "Не зараз",
  },
  es: {
    "settings.title": "Ajustes", "settings.sound": "Sonido", "settings.haptics": "Vibración", "settings.theme": "Tema",
    "settings.theme.system": "Auto", "settings.theme.light": "Claro", "settings.theme.dark": "Oscuro",
    "settings.colorblind": "Modo daltónico", "settings.colorblind.sub": "Añade un dibujo a cada color",
    "settings.motion": "Reducir movimiento", "settings.language": "Idioma", "settings.privacy": "Política de privacidad",
    "settings.reset": "Borrar progreso", "settings.reset.confirm": "Mantén pulsado para borrar el progreso", "settings.reset.done": "Progreso borrado",
    "settings.section.game": "Juego", "settings.section.general": "General", "settings.section.about": "Acerca de",
    "levels.title": "Niveles", "common.back": "Atrás", "common.next": "Siguiente", "common.retry": "Reintentar", "common.close": "Cerrar",
    "common.home": "Inicio", "common.continue": "Continuar", "common.skip": "Saltar", "share.copied": "Copiado",
    "win.title": "¡Muy bien!", "lose.title": "Sin movimientos", "lose.text": "¡Casi! Prueba otro orden.",
    "gate.title": "Pide ayuda a un adulto", "gate.text": "Esto abre una página fuera de la app. Mantén pulsado el botón 3 segundos.", "gate.hold": "Mantén pulsado",
    "rate.title": "¿Te gusta el juego?", "rate.text": "Una valoración rápida ayuda mucho a un estudio pequeño.", "rate.yes": "Valorar", "rate.no": "Ahora no",
  },
  de: {
    "settings.title": "Einstellungen", "settings.sound": "Ton", "settings.haptics": "Vibration", "settings.theme": "Design",
    "settings.theme.system": "Auto", "settings.theme.light": "Hell", "settings.theme.dark": "Dunkel",
    "settings.colorblind": "Farbenblind-Modus", "settings.colorblind.sub": "Fügt jeder Farbe ein Muster hinzu",
    "settings.motion": "Bewegung reduzieren", "settings.language": "Sprache", "settings.privacy": "Datenschutz",
    "settings.reset": "Fortschritt löschen", "settings.reset.confirm": "Halten, um den Fortschritt zu löschen", "settings.reset.done": "Fortschritt gelöscht",
    "settings.section.game": "Spiel", "settings.section.general": "Allgemein", "settings.section.about": "Info",
    "levels.title": "Level", "common.back": "Zurück", "common.next": "Weiter", "common.retry": "Nochmal", "common.close": "Schließen",
    "common.home": "Start", "common.continue": "Weiter", "common.skip": "Überspringen", "share.copied": "Kopiert",
    "win.title": "Super!", "lose.title": "Keine Züge mehr", "lose.text": "Fast! Versuch eine andere Reihenfolge.",
    "gate.title": "Frag einen Erwachsenen", "gate.text": "Das öffnet eine Seite außerhalb der App. Halte den Knopf 3 Sekunden gedrückt.", "gate.hold": "Gedrückt halten",
    "rate.title": "Gefällt dir das Spiel?", "rate.text": "Eine kurze Bewertung hilft einem kleinen Studio sehr.", "rate.yes": "Bewerten", "rate.no": "Später",
  },
};

let lang: Lang = "en";
const dicts: Record<Lang, Dict> = structuredClone(CORE);
const listeners = new Set<() => void>();

export function addTranslations(extra: Partial<Record<Lang, Dict>>) {
  for (const l of LANGS) Object.assign(dicts[l], extra[l] ?? {});
}

export function detectLang(): Lang {
  const nav = (navigator.languages?.[0] || navigator.language || "en").slice(0, 2).toLowerCase();
  return (LANGS as readonly string[]).includes(nav) ? (nav as Lang) : "en";
}

export function setLang(l: Lang) {
  lang = l;
  document.documentElement.lang = l;
  listeners.forEach((f) => f());
}
export const getLang = () => lang;
export const onLangChange = (f: () => void) => { listeners.add(f); return () => listeners.delete(f); };

export function t(key: string, params?: Record<string, string | number>): string {
  return tIn(lang, key, params);
}

/** `t` in a given language (no global switch) — question generators and tests use it. */
export function tIn(l: Lang, key: string, params?: Record<string, string | number>): string {
  let s = dicts[l][key] ?? dicts.en[key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
