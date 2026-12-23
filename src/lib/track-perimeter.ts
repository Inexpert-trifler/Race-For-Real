import type { TrackSamplePoint } from "@/types/f1";

/** Distance from the centreline to the generated barrier on this side. */
export function trackPerimeter(s: TrackSamplePoint, side: number): number {
  const half = s.width * 0.5;
  const wall = side < 0 ? s.wallLeftM : s.wallRightM;
  // Street circuits can have Armco directly against the asphalt.
  return wall !== undefined && Number.isFinite(wall) && wall > 0 ? wall : half + 12.5;
}
