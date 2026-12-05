// 距離関数(SDF)からなめらかなメッシュを作る
const SDF = {
  ellipsoid(c, r) {
    return p => {
      const x = p[0]-c[0], y = p[1]-c[1], z = p[2]-c[2];
      const k0 = Math.hypot(x/r[0], y/r[1], z/r[2]);
      const k1 = Math.hypot(x/(r[0]*r[0]), y/(r[1]*r[1]), z/(r[2]*r[2]));
      return k1 ? k0*(k0-1)/k1 : -Math.min(...r);
    };
  },
  // 両端で太さが違うカプセル
  cone(a, b, ra, rb) {
    const ab = sub(b, a), l2 = dot(ab, ab);
    return p => {
      const ap = sub(p, a), t = clamp(dot(ap, ab) / l2);
      return Math.hypot(ap[0]-ab[0]*t, ap[1]-ab[1]*t, ap[2]-ab[2]*t) - lerp(ra, rb, t);
    };
  },
  union(list, k) {
    return p => {
      let d = list[0](p);
      for (let i = 1; i < list.length; i++) {
        const e = list[i](p), h = clamp(0.5 + 0.5*(d-e)/k);
        d = lerp(d, e, h) - k*h*(1-h);
      }
      return d;
    };
  },
};

function gradient(f, p, e = 0.002) {
  return norm([
    f([p[0]+e,p[1],p[2]]) - f([p[0]-e,p[1],p[2]]),
    f([p[0],p[1]+e,p[2]]) - f([p[0],p[1]-e,p[2]]),
    f([p[0],p[1],p[2]+e]) - f([p[0],p[1],p[2]-e])]);
}

// Surface Nets + 表面への投影。paint(p, n) は {c:[r,g,b], fur:長さ} を返す
function polygonize(f, min, max, cell, paint) {
  const n = [0,1,2].map(i => Math.ceil((max[i]-min[i])/cell) + 1);
  const [nx, ny, nz] = n, id = (x,y,z) => x + nx*(y + ny*z);
  const val = new Float32Array(nx*ny*nz);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++)
    val[id(x,y,z)] = f([min[0]+x*cell, min[1]+y*cell, min[2]+z*cell]);
  const vid = new Int32Array(nx*ny*nz).fill(-1), data = [], idx = [];
  let count = 0;
  for (let z = 0; z < nz-1; z++) for (let y = 0; y < ny-1; y++) for (let x = 0; x < nx-1; x++) {
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (let axis = 0; axis < 3; axis++) for (let u = 0; u < 2; u++) for (let v = 0; v < 2; v++) {
      const a = [x,y,z]; a[(axis+1)%3] += u; a[(axis+2)%3] += v;
      const b = a.slice(); b[axis]++;
      const va = val[id(...a)], vb = val[id(...b)];
      if ((va < 0) !== (vb < 0)) {
        const t = va/(va-vb);
        sx += a[0] + (axis===0?t:0); sy += a[1] + (axis===1?t:0); sz += a[2] + (axis===2?t:0); m++;
      }
    }
    if (!m) continue;
    let p = [min[0]+sx/m*cell, min[1]+sy/m*cell, min[2]+sz/m*cell];
    for (let i = 0; i < 2; i++) { const d = f(p), g = gradient(f, p); p = [p[0]-g[0]*d, p[1]-g[1]*d, p[2]-g[2]*d]; }
    const nr = gradient(f, p), col = paint(p, nr);
    data.push(...p, ...nr, ...col.c, col.fur || 0);
    vid[id(x,y,z)] = count++;
  }
  for (let z = 0; z < nz-1; z++) for (let y = 0; y < ny-1; y++) for (let x = 0; x < nx-1; x++) {
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis+1)%3, v = (axis+2)%3, a = [x,y,z];
      if (!a[u] || !a[v]) continue;
      const b = a.slice(); b[axis]++;
      const inA = val[id(...a)] < 0;
      if (inA === (val[id(...b)] < 0)) continue;
      const q = [[1,1],[0,1],[0,0],[1,0]].map(([du,dv]) => { const c = a.slice(); c[u] -= du; c[v] -= dv; return vid[id(...c)]; });
      if (!inA) q.reverse();
      idx.push(q[0],q[1],q[2], q[0],q[2],q[3]);
    }
  }
  return { data: new Float32Array(data), idx: new Uint32Array(idx) };
}

// パラメトリック曲面(球・器・地面など)
function surface(nu, nv, fn) {
  const data = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const r = fn(i/nu, j/nv);
    data.push(...r.p, ...r.n, ...r.c, 0);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j*(nu+1)+i, b = a+nu+1;
    idx.push(a, a+1, b+1, a, b+1, b);
  }
  return { data: new Float32Array(data), idx: new Uint32Array(idx) };
}
function sphere(color, seg = 32) {
  return surface(seg, seg/2, (u, v) => {
    const a = u*Math.PI*2, b = (v-0.5)*Math.PI;
    const p = [Math.cos(b)*Math.sin(a), Math.sin(b), Math.cos(b)*Math.cos(a)];
    return { p, n: p, c: typeof color === 'function' ? color(p) : color };
  });
}
// 回転体。profile は [半径, 高さ] の列
function lathe(profile, color, seg = 64) {
  const L = profile.length - 1;
  return surface(seg, L, (u, v) => {
    const i = Math.round(v*L), a = u*Math.PI*2, [r, y] = profile[i];
    const q = profile[Math.max(0,i-1)], s = profile[Math.min(L,i+1)];
    const nn = norm([s[1]-q[1], -(s[0]-q[0]), 0]);
    return { p: [r*Math.sin(a), y, r*Math.cos(a)], n: [nn[0]*Math.sin(a), nn[1], nn[0]*Math.cos(a)], c: color };
  });
}
