const SEEN_KEY = 'masc-admin-reviews-seen'

/**
 * « Nouveaux avis » : on retient, dans ce navigateur, le dernier avis que le gérant a vu (le plus grand identifiant).
 * C'est un confort d'affichage, sans effet sur le serveur : sur un autre appareil, tout redevient « nouveau ».
 */
export function readSeenReviewId(): number {
  try {
    return Number(window.localStorage.getItem(SEEN_KEY)) || 0
  } catch {
    return 0
  }
}

export function markReviewsSeen(ids: number[]) {
  const latest = ids.reduce((max, id) => Math.max(max, id), 0)
  if (latest <= readSeenReviewId()) return

  try {
    window.localStorage.setItem(SEEN_KEY, String(latest))
  } catch {
    // Pas de place dans le navigateur : on ne retient rien.
  }
}
