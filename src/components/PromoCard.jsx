import { useEffect, useRef } from 'react';
import { promoCard } from '../vendor/games-core/promo';

/**
 * "More from us" card (vendored core promo.ts): our own apps, every 2nd finished game, never in ?shots.
 * Tapping it opens the store only after the 3-second hold gate. `round` is the count of finished games.
 */
export default function PromoCard({ round }) {
  const hostRef = useRef(null);
  const cardRef = useRef(undefined);

  useEffect(() => {
    // build once per end screen (StrictMode runs effects twice; the counter must move only once)
    if (cardRef.current === undefined) cardRef.current = promoCard(document.body, round);
    const card = cardRef.current;
    const host = hostRef.current;
    if (card && host) host.appendChild(card);
    return () => { card?.remove(); };
  }, [round]);

  return <div ref={hostRef} className="dp-promo w-full" />;
}
