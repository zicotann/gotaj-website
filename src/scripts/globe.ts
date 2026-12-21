// Minimal orthographic globe math - no 3D library, just trigonometry.
// Everything lives on the unit sphere; the projection is scaled by the caller.

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Rotation {
  yaw: number;
  pitch: number;
}

const DEG = Math.PI / 180;

/**
 * Convert longitude/latitude (degrees) to a unit vector, +y = north pole and
 * +z = toward the viewer.
 *
 * The x/z pairing matters: with `x = cos(lat)·sin(lon)`, longitude 0° sits at
 * the viewer-facing +z axis and increasing longitude (east) runs toward +x,
 * which the projection maps to screen-right. The mirrored alternative
 * (`x = cos(lat)·cos(lon)`) puts east on the left and renders the whole globe
 * back-to-front.
 */
export const toVector = (lon: number, lat: number): Vec3 => {
  const l = lon * DEG;
  const p = lat * DEG;
  const cp = Math.cos(p);
  return { x: cp * Math.sin(l), y: Math.sin(p), z: cp * Math.cos(l) };
};

/**
 * Rotate the sphere (yaw about the polar axis, then pitch about the screen-x axis)
 * and project orthographically. Returns screen-space x/y in [-1, 1] and a depth
 * `z` where z > 0 means the point faces the viewer.
 */
export const project = (
  v: Vec3,
  rot: Rotation
): { x: number; y: number; z: number } => {
  const cy = Math.cos(rot.yaw);
  const sy = Math.sin(rot.yaw);
  const x1 = v.x * cy + v.z * sy;
  const z1 = -v.x * sy + v.z * cy;

  const cp = Math.cos(rot.pitch);
  const sp = Math.sin(rot.pitch);
  const y2 = v.y * cp - z1 * sp;
  const z2 = v.y * sp + z1 * cp;

  return { x: x1, y: -y2, z: z2 };
};

/** Rotation that brings a given lon/lat to the centre of the visible disc. */
export const focusRotation = (lon: number, lat: number): Rotation => ({
  yaw: -lon * DEG,
  pitch: lat * DEG,
});

/** Shortest angular distance between two yaws (handles wrap-around at ±180°). */
export const shortestYawDelta = (from: number, to: number): number => {
  let delta = (to - from) % (Math.PI * 2);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
};

/** Spherical linear interpolation between two unit vectors. */
export const slerp = (a: Vec3, b: Vec3, t: number): Vec3 => {
  const dot = Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
  const omega = Math.acos(dot);
  if (omega < 1e-6) return { ...a };
  const so = Math.sin(omega);
  const k1 = Math.sin((1 - t) * omega) / so;
  const k2 = Math.sin(t * omega) / so;
  return {
    x: a.x * k1 + b.x * k2,
    y: a.y * k1 + b.y * k2,
    z: a.z * k1 + b.z * k2,
  };
};
