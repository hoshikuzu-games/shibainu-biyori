// 毛を1本ずつ生成する(メッシュ表面にランダムに植える)
function growFur(mesh, opt) {
  const { data: d, idx } = mesh;
  let seed = 12345 + idx.length;
  const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
  const tris = [], cum = []; let total = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const v = [idx[i], idx[i+1], idx[i+2]].map(k => k*10);
    const p = v.map(o => [d[o], d[o+1], d[o+2]]);
    const fur = (d[v[0]+9] + d[v[1]+9] + d[v[2]+9]) / 3;
    if (fur < 0.001) continue;
    const area = Math.hypot(...cross(sub(p[1],p[0]), sub(p[2],p[0]))) / 2;
    total += area * (fur < 0.02 ? 2.0 : 1);   // 短い毛の部分は密に
    tris.push([v, p]); cum.push(total);
  }
  const out = [], ind = [];
  const strand = (root, n, dir, len, width, col, droop) => {
    const base = out.length / 14;
    let p = root.slice(), t = dir;
    for (let s = 0; s < 3; s++) {
      const u = s/2, w = width * (1 - u*0.9);
      for (const side of (s < 2 ? [-1, 1] : [0])) out.push(...p, ...t, ...n, ...col, side*w, u);
      t = norm([t[0], t[1] - droop, t[2]]);
      p = [p[0] + t[0]*len/2, p[1] + t[1]*len/2, p[2] + t[2]*len/2];
    }
    ind.push(base,base+1,base+3, base,base+3,base+2, base+2,base+3,base+4);
  };
  const count = Math.round(total * opt.density);
  for (let i = 0; i < count; i++) {
    const r = rnd() * total; let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const m = (lo+hi) >> 1; if (cum[m] < r) lo = m+1; else hi = m; }
    const [v, p] = tris[lo];
    let a = rnd(), b = rnd(); if (a + b > 1) { a = 1-a; b = 1-b; }
    const w = [1-a-b, a, b];
    const at = o => w[0]*d[v[0]+o] + w[1]*d[v[1]+o] + w[2]*d[v[2]+o];
    const root = [at(0), at(1), at(2)], n = norm([at(3), at(4), at(5)]), fur = at(9);
    const scale = opt.mask ? opt.mask(root) : 1;
    if (scale <= 0) continue;
    const f = opt.flow(root), k = dot(f, n);
    let tg = norm([f[0]-n[0]*k, f[1]-n[1]*k, f[2]-n[2]*k]);
    // 毛束ごとに向きをそろえて自然な流れを作る
    const clump = [Math.sin(root[1]*61 + root[2]*47), Math.sin(root[2]*53 + root[0]*67), Math.sin(root[0]*59 + root[1]*43)];
    const lift = 0.22 + rnd()*0.28;
    const dir = norm([0,1,2].map(j => tg[j] + n[j]*lift + clump[j]*0.20 + (rnd()-0.5)*0.3));
    const guard = rnd() < 0.06;
    const len = fur * (opt.len || 1.8) * (0.7 + rnd()*0.6) * (guard ? 1.35 : 1) * scale;
    const light = 0.80 + rnd()*0.38 + clump[0]*0.05;
    const col = [at(6)*light, at(7)*light*(0.99 + rnd()*0.02), at(8)*light];
    strand(root.map((x,j) => x - n[j]*0.002), n, dir, len, 0.0016 + rnd()*0.0012, col, 0.10 + rnd()*0.15);
  }
  for (const w of opt.whiskers || []) strand(w.p, w.n, norm(w.d), w.len, 0.0009, w.c, 0.16);
  // 順番を混ぜて、本数を減らしても偏らないようにする
  for (let i = ind.length/9 - 1; i > 0; i--) {
    const j = Math.floor(rnd()*(i+1));
    for (let k = 0; k < 9; k++) [ind[i*9+k], ind[j*9+k]] = [ind[j*9+k], ind[i*9+k]];
  }
  return { data: new Float32Array(out), idx: new Uint32Array(ind) };
}
