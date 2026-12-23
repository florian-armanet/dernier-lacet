// French formatting of the values shown in the HUD.

const oneDecimal = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Speed in m/s, as whole km/h. */
export function formatSpeed(metresPerSecond: number): string {
  return `${Math.round(metresPerSecond * 3.6)} km/h`;
}

/** Distance in m: km with one decimal, then metres by tens in the last kilometre. */
export function formatDistance(metres: number): string {
  const rounded = Math.ceil(Math.max(0, metres) / 10) * 10;
  return rounded >= 1000 ? `${oneDecimal.format(rounded / 1000)} km` : `${rounded} m`;
}

/** Share 0..1 as a whole percentage. */
export function formatPercent(share: number): string {
  return `${Math.round(share * 100)} %`;
}

/** Position in the ranking: 1er, 2e, 3e... */
export function formatPosition(position: number): string {
  return position === 1 ? '1er' : `${position}e`;
}

/** Time behind the winner, in s. */
export function formatGap(seconds: number): string {
  return `+ ${oneDecimal.format(seconds)} s`;
}

/** Race time in s, as minutes and seconds. */
export function formatTime(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)} min ${String(whole % 60).padStart(2, '0')} s`;
}
