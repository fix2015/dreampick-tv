/**
 * Bridge between DreamPick TV (React) and the vendored games core (src/vendor/games-core):
 * Learning mode, Parent mode and the "More from us" promo card.
 *
 * - `coreReady` loads both controllers (`learning.init` then `parent.init`, like the games) and the promo list.
 * - `setCoreLang` keeps core `t()` on DreamPick's language (I18nProvider calls it).
 * - `sessionGate()` runs Parent mode's warm-up once home shows.
 * - `levelComplete()` is DreamPick's "level complete" moment (a finished category round): `learning.gate`
 *   (a due Parent checkpoint replaces the question). Daily Pick never gets a question: it goes through
 *   `parent.afterRound` (a due checkpoint only, over the end screen).
 * - `?shots` in the URL switches Learning + Parent mode off (core sets window.__lm / window.__pm).
 */
import { setLang as coreSetLang } from '../vendor/games-core/i18n';
import { learning } from '../vendor/games-core/learning/controller';
import '../vendor/games-core/learning/strings';
import '../vendor/games-core/learning/overlay'; // sets learning.presenter
import '../vendor/games-core/learning/settings'; // sets learning.introPresenter
import { parent } from '../vendor/games-core/parent/controller';
import '../vendor/games-core/parent/strings';
import '../vendor/games-core/parent/screens'; // sets parent.presenter
import { initPromo } from '../vendor/games-core/promo';
import { PROMO_APPS, PROMO_URL } from './promoApps';
import { detectLanguage } from '../i18n/i18n';

export const SLUG = 'dreampick';

const CORE_LANGS = ['en', 'pl', 'uk', 'es', 'de'];

export function setCoreLang(lang) {
  coreSetLang(CORE_LANGS.includes(lang) ? lang : 'en');
}

// before any question is generated (I18nProvider keeps it in sync afterwards)
setCoreLang(detectLanguage());

export const coreReady = (async () => {
  try {
    await Promise.all([
      learning.init(SLUG).then(() => parent.init(SLUG)),
      initPromo({ self: SLUG, url: PROMO_URL, fallback: PROMO_APPS, every: 2 }),
    ]);
  } catch {
    // never block the game on Learning / Parent / promo
  }
})();

/** Parent mode's warm-up (first launch, every new session, and after > 10 min away). */
export function sessionGate() {
  return coreReady.then(() => parent.sessionStart());
}

/** A round is being played (Parent mode's play clock counts only then). */
export function setPlaying(on) {
  if (parent.ready) parent.playing(on);
}

/**
 * A round just finished. `show` brings up the end screen.
 * Category rounds: Learning question (or a due Parent checkpoint) first, then `show`.
 * Daily Pick: `show` at once, a due checkpoint goes over it.
 * @returns {boolean} true when something was shown before `show`
 */
export function levelComplete({ daily, roundNumber, show }) {
  if (!learning.ready) { show(); return false; }
  if (daily) { parent.afterRound(show); return false; }
  return learning.gate(roundNumber, show);
}

export const isShots = () => typeof location !== 'undefined' && new URLSearchParams(location.search).has('shots');

export { learning, parent };
