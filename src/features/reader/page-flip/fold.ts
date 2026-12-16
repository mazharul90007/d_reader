/** How the sheet that is currently turning is being held. */
export type Grip = {
  /** Height of the held point on the page edge: 0 is the top corner, `height` the bottom corner. */
  anchorY: number;
  /** Built-in diagonal lift: 1 peels down from the top corner, -1 up from the bottom, 0 none. */
  lift: -1 | 0 | 1;
  /** Extra vertical offset that follows the finger. */
  dragY: number;
};

export type Fold = {
  /** A point on the fold line, the one closest to the page center. */
  x: number;
  y: number;
  /** Direction of the fold line's normal, pointing at the lifted part of the page. */
  angle: number;
};

/**
 * The paper is pinched at (width, anchorY) and pulled to some point F. Paper folds along
 * the perpendicular bisector of those two points.
 */
export function computeFold(p: number, grip: Grip, width: number, height: number): Fold {
  'worklet';
  const { anchorY } = grip;
  // Zero at both ends, so a flat or fully turned sheet never depends on the grip.
  const arc = Math.sin(p * Math.PI);
  let fx = width - 2 * width * p;
  let fy = anchorY + grip.lift * arc * width * 0.3 + grip.dragY * Math.min(1, arc * 4);

  // The sheet is bound along x = 0, so F can be no farther from either end of the
  // spine than the held point is. Two passes settle both constraints.
  for (let pass = 0; pass < 2; pass++) {
    for (const spineY of [0, height]) {
      const reach = Math.hypot(width, anchorY - spineY);
      const distance = Math.hypot(fx, fy - spineY);
      if (distance > reach) {
        fx = (fx * reach) / distance;
        fy = spineY + ((fy - spineY) * reach) / distance;
      }
    }
  }

  const dx = width - fx;
  const dy = anchorY - fy;
  const angle = Math.hypot(dx, dy) < 0.01 ? 0 : Math.atan2(dy, dx);
  const nx = Math.cos(angle);
  const ny = Math.sin(angle);
  const mx = (width + fx) / 2;
  const my = (anchorY + fy) / 2;
  const offset = (width / 2 - mx) * nx + (height / 2 - my) * ny;
  return { x: width / 2 - offset * nx, y: height / 2 - offset * ny, angle };
}
