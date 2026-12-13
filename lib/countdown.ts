// ─── Vote countdowns ─────────────────────────────────────────────────────────
// Pure, so it is unit tested and shared: the Kaiārahi panel, HOME's vote card
// and the vote results page each had their own copy until Dec 2026.
//
//   over a day   → "2d 4h 10m"   (seconds would only be noise)
//   over an hour → "4h 10m 5s"
//   otherwise    → "10m 5s"
//   at or past 0 → "Closed"

export function formatCountdown(ms: number): string {
  if (ms <= 0) return 'Closed'
  const totalSeconds = Math.floor(ms / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (days > 0) return `${days}d ${hours}h ${minutes}m`
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`
  return `${minutes}m ${seconds}s`
}
