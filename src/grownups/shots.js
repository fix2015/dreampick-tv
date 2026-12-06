/**
 * window.__dp: hooks for store screenshots and e2e runs, installed only when the URL contains ?shots
 * (mirrors the games' window.__ec). Learning + Parent mode are off in ?shots (core sets window.__lm / window.__pm
 * to switch them back on when a run needs them); the promo card is hidden unless the URL also has `promo`.
 *
 *   __dp.home()                         back to the home screen
 *   __dp.play(categoryId?, players?)    start a round ('random_mix' by default; 'daily' for the Daily Pick)
 *   __dp.pick(card)                     pick card 0–2 (starts the countdown, like a tap)
 *   __dp.reveal(card = 0, hold = true)  pick and jump straight to the reveal; `hold` keeps it there
 *   __dp.reward()                       go on from the reveal to the reward popup (releases `hold`)
 *   __dp.next()                         the reward popup's Continue
 *   __dp.end(categoryId?, count = 6)    the end screen with `count` collected items (no round played)
 *   __dp.state()                        { screen, phase, index, total, items, category, lm, pm }
 *   __dp.grownups()                     open the Grown-ups panel (asks for a grown-up first)
 */
import { learning, parent } from './core';

const tick = () => new Promise((r) => setTimeout(r, 0));
const until = async (f, ms = 3000) => {
  const t0 = Date.now();
  while (!f() && Date.now() - t0 < ms) await new Promise((r) => setTimeout(r, 20));
  return f();
};

export function installShotHooks(api) {
  window.__dp = {
    home: () => api().goHome(),
    play: async (categoryId = 'random_mix', players = 1) => {
      api().startGame(categoryId, players);
      await until(() => api().screen === 'game' && api().phase === 'choosing');
    },
    pick: (card = 0) => api().selectCard(card),
    reveal: async (card = 0, hold = true) => {
      api().setHoldReveal(hold);
      if (api().phase === 'choosing') api().selectCard(card);
      await until(() => api().phase === 'countdown');
      api().onCountdownComplete();
      await until(() => api().phase === 'reveal');
    },
    reward: async () => {
      api().setHoldReveal(false);
      await tick();
      api().collectReward();
      await until(() => api().phase === 'reward');
    },
    next: () => api().nextQuestion(),
    end: async (categoryId = 'random_mix', count = 6) => {
      api().showEndForShots(categoryId, count);
      await until(() => api().screen === 'end');
    },
    state: () => {
      const a = api();
      return {
        screen: a.screen, phase: a.phase, index: a.currentIndex, total: a.totalQuestions,
        items: a.sessionItems.length, category: a.currentCategory,
        lm: { enabled: learning.enabled, n: learning.data.n }, pm: { enabled: parent.enabled },
      };
    },
    grownups: () => import('./panel').then((m) => m.openGrownups()),
  };
}
