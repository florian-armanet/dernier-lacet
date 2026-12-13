// Draft (ADR 0003): strongest about 0.5 m behind a wheel, fading out by about
// 3 m and with lateral offset; several riders ahead stack up to a cap.
import type { EngineParams } from './params';

export interface DraftPosition {
  /** Front wheel position along the road, m. */
  distance: number;
  /** Offset from the road centre, m. */
  lateral: number;
}

/** Drag reduction (0..1) given by one rider ahead. */
export function wheelDraft(
  rider: DraftPosition,
  ahead: DraftPosition,
  params: EngineParams,
): number {
  const gap = ahead.distance - params.bikeLength - rider.distance;
  if (gap < 0 || gap >= params.draftRange) return 0;
  const offset = Math.abs(ahead.lateral - rider.lateral);
  if (offset >= params.draftWidth) return 0;

  const longitudinal =
    gap <= params.draftBestGap
      ? 1
      : 1 - (gap - params.draftBestGap) / (params.draftRange - params.draftBestGap);
  const lateral = 1 - offset / params.draftWidth;
  return params.draftPeak * longitudinal * lateral;
}

/** Total drag reduction (0..cap) a rider gets from all the others. */
export function draftFor(
  rider: DraftPosition,
  others: readonly DraftPosition[],
  params: EngineParams,
): number {
  let exposed = 1;
  for (const other of others) {
    if (other === rider) continue;
    exposed *= 1 - wheelDraft(rider, other, params);
  }
  return Math.min(params.draftCap, 1 - exposed);
}
