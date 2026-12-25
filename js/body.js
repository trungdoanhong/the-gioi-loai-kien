// Va chạm theo hình thật: mỗi món là một đa giác lồi nhìn từ trên xuống.
import { shape } from './foods.js';
export const disc = (x, z, r, n = 14) => { const P = Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r / Math.cos(Math.PI / n), z + Math.sin(i / n * 6.2832) * r / Math.cos(Math.PI / n)]); P.c = [x, z]; return P; };
/** Đường bao của món f trên mặt đất. */
export function poly(f, x = f.x, z = f.z, grow = 0) {
  const k = f.s * f.k * f.sp, c = Math.cos(f.ry), s = Math.sin(f.ry), P = (f.hull || shape(f.id).hull).map(([a, b]) => { const l = 1 + grow / (k * Math.hypot(a, b) || 1); return [x + (a * c + b * s) * k * l, z + (b * c - a * s) * k * l]; }); P.c = [x, z]; return P;
}
/** Từ tâm món f đi theo hướng ang thì bao xa tới mép. */
export function edge(f, ang) {
  const P = poly(f, 0, 0), dx = Math.cos(ang), dz = Math.sin(ang); let best = .05;
  for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], ex = bx - ax, ez = bz - az, D = dx * ez - dz * ex; if (Math.abs(D) < 1e-9) continue; const t = (ax * ez - az * ex) / D, u = (ax * dz - az * dx) / D; if (t > best && u >= -.001 && u <= 1.001) best = t; } return best;
}
/** Hai đa giác lấn nhau bao nhiêu. Trả về véc-tơ đẩy B ra khỏi A, hoặc null. */
export function overlap(A, B, gap = 0) {
  let d = 1e9, nx = 0, nz = 0;
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; let x = b[1] - a[1], z = a[0] - b[0]; const l = Math.hypot(x, z); if (l < 1e-6) continue; x /= l; z /= l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of A) { const v = p[0] * x + p[1] * z; a0 = Math.min(a0, v); a1 = Math.max(a1, v); } for (const p of B) { const v = p[0] * x + p[1] * z; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    const o = Math.min(a1 - b0, b1 - a0) + gap; if (o <= 0) return null; if (o < d) { d = o; const s = (B.c[0] - A.c[0]) * x + (B.c[1] - A.c[1]) * z < 0 ? -1 : 1; nx = x * s; nz = z * s; } }
  return { x: nx, z: nz, d };
}
