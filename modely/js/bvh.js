// Čtení záznamů pohybu (BVH) a počítání s natočením. Společné pro přípravu dat i prohlížeč.
const Q = {
  mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  inv: a => [-a[0], -a[1], -a[2], a[3]],
  axis: (x, y, z, t) => { const l = Math.hypot(x, y, z) || 1, s = Math.sin(t / 2) / l; return [x * s, y * s, z * s, Math.cos(t / 2)]; },
  norm: a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); },
  rot: (q, v) => { const [x, y, z, w] = q, a = y * v[2] - z * v[1], b = z * v[0] - x * v[2], c = x * v[1] - y * v[0]; return [v[0] + 2 * (w * a + y * c - z * b), v[1] + 2 * (w * b + z * a - x * c), v[2] + 2 * (w * c + x * b - y * a)]; },
  slerp: (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; d = Math.abs(d); if (d > .9995) return Q.norm(a.map((v, i) => v + (b[i] * s - v) * t)); const o = Math.acos(d), k = Math.sin(o), p = Math.sin((1 - t) * o) / k, q = Math.sin(t * o) / k * s; return a.map((v, i) => v * p + b[i] * q); },
  /** Nejkratší natočení směru a do směru b. */
  from: (a, b) => { const l = Math.hypot(...a) * Math.hypot(...b) || 1, d = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / l; if (d < -.9999) return Q.axis(1, 0, 0, Math.PI); return Q.norm([(a[1] * b[2] - a[2] * b[1]) / l, (a[2] * b[0] - a[0] * b[2]) / l, (a[0] * b[1] - a[1] * b[0]) / l, 1 + d]); },
};
const readBvh = text => {
  const t = text.split(/\s+/), J = [], up = []; let i = 0, cur = -1, n = 0;
  for (; t[i] !== 'MOTION'; i++) {
    if (t[i] === 'ROOT' || t[i] === 'JOINT') { J.push({ name: t[i + 1], parent: cur, ch: [], at: [0, 0, 0] }); cur = J.length - 1; i++; }
    else if (t[i] === 'End') { J.push({ name: 'End', parent: cur, ch: [], at: [0, 0, 0] }); cur = J.length - 1; i++; }
    else if (t[i] === 'OFFSET') { J[cur].at = [+t[i + 1], +t[i + 2], +t[i + 3]]; i += 3; }
    else if (t[i] === 'CHANNELS') { const c = +t[i + 1]; for (let k = 0; k < c; k++) J[cur].ch.push([t[i + 2 + k], n++]); i += 1 + c; }
    else if (t[i] === '{') up.push(cur); else if (t[i] === '}') { cur = J[cur].parent; up.pop(); }
  }
  const frames = +t[i + 2], dt = +t[i + 5], data = new Float32Array(frames * n); for (let k = 0; k < data.length; k++) data[k] = +t[i + 6 + k];
  /** Poloha a natočení kloubů ve snímku. */
  const pose = f => { const P = [], R = []; J.forEach((j, a) => { let q = [0, 0, 0, 1], p = [...j.at]; for (const [c, k] of j.ch) { const v = data[f * n + k]; if (c === 'Xposition') p[0] = v; else if (c === 'Yposition') p[1] = v; else if (c === 'Zposition') p[2] = v; else q = Q.mul(q, Q.axis(c[0] === 'X' ? 1 : 0, c[0] === 'Y' ? 1 : 0, c[0] === 'Z' ? 1 : 0, v * Math.PI / 180)); } if (j.parent < 0) { P[a] = p; R[a] = q; } else { const o = Q.rot(R[j.parent], p); P[a] = P[j.parent].map((v, i2) => v + o[i2]); R[a] = Q.mul(R[j.parent], q); } }); return { P, R }; };
  return { J, frames, dt, pose, id: name => J.findIndex(j => j.name === name) };
};
