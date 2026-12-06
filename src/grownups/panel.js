/**
 * Grown-ups panel (DreamPick has no settings screen): Learning mode settings + progress, the Parent mode area and
 * the privacy policy. Opened from the home screen's "Grown-ups" button, only after core `grownUp()` — the Parent-mode
 * PIN when one is set, otherwise the 3-second hold gate. Built with the vendored core's DOM helpers and g-* styles.
 */
import { h } from '../vendor/games-core/dom';
import { addTranslations, t } from '../vendor/games-core/i18n';
import { icon } from '../vendor/games-core/icons';
import { learningSection } from '../vendor/games-core/learning/settings';
import { grownUp, openParentArea } from '../vendor/games-core/parent/screens';
import { coreReady, parent } from './core';

addTranslations({
  en: { 'dp.grownups.title': 'Grown-ups', 'dp.grownups.about': 'About' },
  pl: { 'dp.grownups.title': 'Dla dorosłych', 'dp.grownups.about': 'Informacje' },
  uk: { 'dp.grownups.title': 'Для дорослих', 'dp.grownups.about': 'Про застосунок' },
  es: { 'dp.grownups.title': 'Para adultos', 'dp.grownups.about': 'Información' },
  de: { 'dp.grownups.title': 'Für Erwachsene', 'dp.grownups.about': 'Info' },
});

const host = () => document.body;
let openPanel = null;

/** Ask for a grown-up, then show the panel. Resolves when the panel is closed (or the check failed). */
export async function openGrownups() {
  if (openPanel) return;
  await coreReady;
  if (!(await grownUp(host()))) return;
  await new Promise((resolve) => {
    const scroll = h('div', { class: 'g-scroll g-pm-area-body' });
    const close = () => { panel.remove(); openPanel = null; resolve(); };
    const panel = h('div', { class: 'g-overlay g-pm-area dp-grownups', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dp-grownups-title' },
      h('div', { class: 'g-screen' },
        h('div', { class: 'g-topbar' },
          h('button', { class: 'g-icon-btn', 'aria-label': t('common.back'), onclick: close, html: icon('back') }),
          h('h1', { id: 'dp-grownups-title' }, t('dp.grownups.title')),
          h('div', { class: 'g-spacer' })),
        scroll));
    const build = () => {
      const d = parent.data;
      const privacyHref = `${import.meta.env.BASE_URL}privacy/`;
      scroll.replaceChildren(
        ...learningSection(panel, build),
        h('div', { class: 'g-section-title' }, t('pm.area.title')),
        h('div', { class: 'g-card' },
          h('button', { class: 'g-row g-pm-rowbtn', onclick: () => void openParentArea(host(), build, { verified: true }) },
            h('div', null, h('div', { class: 'g-row-label' }, t('pm.area.title')),
              h('div', { class: 'g-row-sub' }, d.on ? t('pm.set.summary', { n: d.size, m: d.interval }) : t('pm.set.off'))),
            h('span', { class: 'g-pm-state' }, d.on ? t('pm.set.onShort') : t('pm.set.offShort')),
            h('span', { html: icon('chevron') }))),
        h('div', { class: 'g-section-title' }, t('dp.grownups.about')),
        h('div', { class: 'g-card' },
          h('a', { class: 'g-row g-pm-rowbtn', href: privacyHref },
            h('div', { class: 'g-row-label' }, t('settings.privacy')), h('span', { html: icon('chevron') }))),
      );
    };
    build();
    openPanel = panel;
    host().appendChild(panel);
    panel.querySelector('button')?.focus({ preventScroll: true });
  });
}
