import { useState } from 'react';
import { m } from 'framer-motion';
import { useI18n } from '../i18n/i18n';

/** Home-screen entry to the Grown-ups panel (Learning mode, Parent mode, privacy), behind core's grown-up check. */
export default function GrownupsButton({ onClick }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const open = async () => {
    if (busy) return;
    setBusy(true);
    onClick?.();
    try {
      const { openGrownups } = await import('../grownups/panel');
      await openGrownups();
    } finally {
      setBusy(false);
    }
  };
  return (
    <m.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={open}
      data-testid="grownups"
      className="fixed z-50 flex items-center bg-white/20 backdrop-blur-sm border-2 border-white/30 cursor-pointer text-white font-bold"
      style={{
        bottom: 'var(--safe-inset)',
        left: 'var(--safe-inset)',
        minHeight: '44px',
        padding: '0 var(--sp-12)',
        gap: 'var(--sp-4)',
        borderRadius: 'var(--radius-full)',
        fontSize: 'var(--text-sm)',
      }}
    >
      <span aria-hidden="true">🔑</span>
      {t('grownups.button')}
    </m.button>
  );
}
