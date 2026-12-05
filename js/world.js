// 場所ごとの小物、舞い落ちるもの、着せ替えアイテム
const World = {
  meshes: {}, props: {}, wear: {},
  build(R) {
    const cache = {};
    const col = c => c.join(',');
    const ball = c => cache['s'+col(c)] ||= R.mesh(sphere(c, 20));
    const turned = (c, profile, key) => cache[key+col(c)] ||= R.mesh(lathe(profile, c, 40));
    const cyl = c => turned(c, [[1,0],[0.92,1],[0.001,1.001]], 'y');
    const cone = c => turned(c, [[1,0],[0.5,0.5],[0.02,1]], 'k');
    const box = c => cache['b'+col(c)] ||= R.mesh(surface(32, 24, (u,v) => {   // 角の丸い箱
      const a = u*6.2832, b = (v-0.5)*Math.PI, d = [Math.cos(b)*Math.sin(a), Math.sin(b), Math.cos(b)*Math.cos(a)];
      const p = d.map(x => Math.sign(x)*Math.abs(x)**0.22), n = norm(d.map(x => Math.sign(x)*Math.abs(x)**1.78));
      return { p, n, c };
    }));
    // 葉のかたまり(でこぼこの球)
    const leafy = c => cache['l'+col(c)] ||= R.mesh((() => {
      const f = p => Math.hypot(...p) - 0.86 - 0.14*Math.sin(p[0]*9)*Math.sin(p[1]*11)*Math.sin(p[2]*10) - 0.05*Math.sin(p[0]*23+p[2]*19);
      return polygonize(f, [-1.15,-1.15,-1.15], [1.15,1.15,1.15], 0.085, p => { const k = 0.8 + 0.35*Math.sin(p[0]*31)*Math.sin(p[1]*27+p[2]*29) + p[1]*0.18; return { c: c.map(x => x*k), fur: 0 }; });
    })());
    const at = (list, mesh, x, y, z, sx, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) => list.push({ mesh, m: M.chain(M.t(x,y,z), M.ry(ry), M.rx(rx), M.rz(rz), M.s(sx,sy,sz)) });
    const tree = (list, x, z, h, leaf) => {
      at(list, cyl([0.36,0.24,0.16]), x, 0, z, 0.13, h, 0.13);
      for (const [dx,dy,dz,r] of [[0,0.25,0,0.62],[0.45,0,0.1,0.42],[-0.42,0.04,-0.1,0.45],[0.05,0.62,-0.05,0.4],[0.1,-0.02,0.4,0.36]]) at(list, leaf, x+dx, h+dy, z+dz, r);
    };
    const pine = (list, x, z, s) => {
      at(list, cyl([0.3,0.2,0.14]), x, 0, z, 0.1*s, 0.5*s, 0.1*s);
      for (let i = 0; i < 3; i++) { at(list, cone([0.14,0.32,0.24]), x, (0.35+i*0.38)*s, z, (0.62-i*0.15)*s, 0.65*s, (0.62-i*0.15)*s); at(list, cone([0.95,0.97,1]), x, (0.68+i*0.38)*s, z, (0.34-i*0.08)*s, 0.34*s, (0.34-i*0.08)*s); }
    };
    // 庭
    let L = this.props.garden = [];
    const wood = [0.72,0.52,0.34], white = [0.95,0.93,0.88];
    at(L, box(wood), -1.8, 0.4, -2.0, 0.5, 0.4, 0.45, 0.5);
    for (const s of [1,-1]) at(L, box([0.65,0.18,0.14]), -1.8 + Math.cos(0.5)*s*0.27, 0.96, -2.0 - Math.sin(0.5)*s*0.27, 0.42, 0.05, 0.56, 0.5, 0, -s*0.66);
    at(L, ball([0.1,0.06,0.04]), -1.8+Math.sin(0.5)*0.44, 0.3, -2.0+Math.cos(0.5)*0.44, 0.22, 0.3, 0.04);
    for (let x = -5; x <= 5; x += 0.42) at(L, box(white), x, 0.33, -3.5, 0.075, 0.36, 0.035);
    for (const y of [0.22,0.5]) at(L, box(white), 0, y, -3.55, 5.1, 0.035, 0.025);
    tree(L, 2.8, -4.3, 1.3, leafy([0.30,0.52,0.18])); tree(L, -3.9, -4.6, 1.1, leafy([0.36,0.58,0.22]));
    for (let i = 0; i < 5; i++) at(L, leafy([0.24,0.46,0.16]), -0.6 + i*0.85 + (i%2)*0.2, 0.2, -3.9, 0.36, 0.28, 0.32);
    // さくら公園
    L = this.props.sakura = [];
    const pink = leafy([0.98,0.74,0.80]), pink2 = leafy([0.95,0.62,0.72]);
    [[-2.6,-3.2,1.2],[2.5,-3.8,1.4],[0.2,-5.8,1.6],[-4.6,-1.6,1.1],[4.5,-1.8,1.2],[-2.2,-6.4,1.3]].forEach(([x,z,h],i) => tree(L, x, z, h, i%2 ? pink2 : pink));
    for (const y of [0.36,0.62]) at(L, box(wood), 1.55, y, -2.1 - (y > 0.5 ? 0.22 : 0), 0.7, y > 0.5 ? 0.09 : 0.035, y > 0.5 ? 0.03 : 0.22, -0.25);
    for (const s of [1,-1]) at(L, box([0.18,0.18,0.2]), 1.55 + s*0.58, 0.18, -2.1 + s*0.14, 0.04, 0.2, 0.18, -0.25);
    // 海辺
    L = this.props.beach = [];
    at(L, box([0.10,0.48,0.66]), 0, -0.03, -14, 22, 0.045, 8.5);
    for (let i = 0; i < 3; i++) at(L, box([0.88,0.94,0.96]), 0, -0.012 - i*0.003, -5.5 - i*1.3, 11, 0.028, 0.04 + i*0.01);
    at(L, cyl(white), -1.9, 0, -1.9, 0.035, 1.5, 0.035, 0, 0, -0.12);
    at(L, cone([0.9,0.28,0.22]), -1.74, 1.34, -1.9, 0.95, 0.42, 0.95, 0, 0, -0.12);
    at(L, ball(white), -1.69, 1.76, -1.9, 0.055);
    for (const [x,z,s] of [[2.6,-3,1],[3.8,-1.4,0.8],[-3.9,-3.6,1.1]]) {
      for (let i = 0; i < 9; i++) at(L, cyl([0.5,0.35,0.2]), x + i*i*0.006*s, i*0.19*s, z, (0.13-i*0.006)*s, 0.2*s, (0.13-i*0.006)*s);
      for (let i = 0; i < 7; i++) { const a = i*0.9; at(L, leafy([0.20,0.50,0.16]), x + 0.5*s + Math.sin(a)*0.5*s, 1.7*s, z + Math.cos(a)*0.5*s, 0.14*s, 0.05*s, 0.58*s, a, 0.35); }
    }
    for (let i = 0; i < 26; i++) { const a = i*2.4, r = 1.5 + (i*0.37%1)*2.6; at(L, ball(i%3 ? [0.96,0.85,0.74] : [0.94,0.62,0.55]), Math.sin(a)*r, 0.008, Math.cos(a)*r, 0.045, 0.014, 0.035, a); }
    // 紅葉の森
    L = this.props.autumn = [];
    const leaves = [leafy([0.86,0.30,0.08]), leafy([0.94,0.62,0.10]), leafy([0.70,0.14,0.08])];
    [[-2.5,-3.0,1.3],[2.7,-3.3,1.2],[0.4,-5.2,1.7],[-4.4,-2.2,1.0],[4.4,-1.2,1.4],[-1.8,-6,1.5],[2.2,-6.2,1.1],[-5,-5,1.6]].forEach(([x,z,h],i) => tree(L, x, z, h, leaves[i%3]));
    at(L, cyl([0.45,0.30,0.18]), 1.6, 0.12, -1.9, 0.13, 1.0, 0.13, 0.4, 0, 1.57);
    for (let i = 0; i < 60; i++) { const a = i*2.4, r = 0.9 + (i*0.618%1)*3; at(L, leaves[i%3], Math.sin(a)*r, 0.01, Math.cos(a)*r, 0.05, 0.007, 0.065, a*3); }
    // 雪
    L = this.props.snow = [];
    [[-2.8,-3.2,1.2],[2.8,-3.5,1.4],[-4.6,-1.4,1.0],[4.6,-1.6,1.1],[0.8,-5.5,1.6],[-1.4,-6.2,1.3]].forEach(([x,z,s]) => pine(L, x, z, s));
    at(L, ball([0.95,0.97,1]), 1.5, 0.3, -1.8, 0.36, 0.33, 0.36); at(L, ball([0.95,0.97,1]), 1.5, 0.78, -1.8, 0.24);
    for (const s of [1,-1]) at(L, ball([0.05,0.04,0.04]), 1.5 + s*0.08, 0.84, -1.58, 0.027);
    at(L, cone([0.95,0.45,0.08]), 1.5, 0.77, -1.57, 0.04, 0.2, 0.04, 0, 1.57);
    at(L, cyl([0.75,0.15,0.12]), 1.5, 0.98, -1.8, 0.16, 0.2, 0.16);

    // 着せ替え(頭の座標系)
    const W = this.wear, group = id => (W[id] = []);
    const put = (L, mesh, x, y, z, sx, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0, gloss = 0.2) => { at(L, mesh, x, y, z, sx, sy, sz, ry, rx, rz); Object.assign(L[L.length-1], { gloss, double: true }); };
    L = group('straw');
    put(L, turned([0.88,0.70,0.36], [[1,0],[0.94,0.07],[0.55,0.1],[0.5,0.42],[0.4,0.52],[0.001,0.55]], 'h'), 0, 0.372, 0.03, 0.27, 0.22, 0.25, 0, -0.08);
    put(L, cyl([0.65,0.12,0.12]), 0, 0.396, 0.028, 0.142, 0.024, 0.132, 0, -0.08);
    L = group('party');
    put(L, cone([0.20,0.55,0.82]), 0.04, 0.40, 0.04, 0.12, 0.24, 0.12, 0, -0.05, -0.18);
    put(L, ball([0.98,0.80,0.2]), 0.083, 0.64, 0.028, 0.032);
    L = group('crown');
    put(L, turned([0.95,0.70,0.16], [[1,0],[1.06,0.55]], 'cr'), 0, 0.395, 0.04, 0.11, 0.12, 0.11, 0, 0, 0, 1);
    for (let i = 0; i < 6; i++) { const a = i*1.047; put(L, cone([0.95,0.70,0.16]), Math.sin(a)*0.115, 0.455, 0.04+Math.cos(a)*0.115, 0.032, 0.075, 0.032, 0,0,0, 1); put(L, ball(i%2 ? [0.8,0.1,0.15] : [0.1,0.35,0.8]), Math.sin(a)*0.119, 0.428, 0.04+Math.cos(a)*0.119, 0.015, 0.015, 0.015, 0,0,0, 1.2); }
    L = group('ribbon');
    for (const s of [1,-1]) put(L, ball([0.92,0.20,0.40]), 0.09 + s*0.048, 0.415, 0.11, 0.055, 0.037, 0.022, 0.2, 0, s*0.45);
    put(L, ball([0.8,0.12,0.3]), 0.09, 0.415, 0.118, 0.022);
    L = group('flower');
    for (let i = 0; i < 6; i++) { const a = i*1.047; put(L, ball([0.99,0.95,0.84]), -0.13 + Math.cos(a)*0.037, 0.375 + Math.sin(a)*0.032, 0.15, 0.03, 0.022, 0.012, -0.4, -0.35, a); }
    put(L, ball([0.98,0.72,0.1]), -0.132, 0.376, 0.163, 0.022, 0.022, 0.014);
    const ring = c => cache['r'+col(c)] ||= R.mesh(surface(40, 8, (u,v) => { const a = u*6.2832, b = -v*6.2832, n = [Math.cos(b)*Math.cos(a), Math.cos(b)*Math.sin(a), Math.sin(b)];
      return { p: [Math.cos(a)+0.12*n[0], Math.sin(a)+0.12*n[1], 0.12*n[2]], n, c }; }));
    for (const [id, c, dark] of [['glasses',[0.35,0.2,0.1],false],['shades',[0.05,0.05,0.05],true]]) {
      L = group(id);
      for (const s of [1,-1]) {
        put(L, ring(c), s*0.108, 0.178, 0.352, 0.052, 0.047, 0.052, s*0.3, 0, 0, 0.6);
        if (dark) put(L, ball([0.03,0.04,0.05]), s*0.108, 0.178, 0.352, 0.052, 0.047, 0.008, s*0.3, 0, 0, 1.4);
        put(L, box(c), s*0.21, 0.19, 0.24, 0.006, 0.006, 0.095, s*0.65);
      }
      put(L, box(c), 0, 0.195, 0.372, 0.05, 0.006, 0.006);
    }
    // 首まわり(体の座標系)
    L = group('bandana');
    put(L, R.mesh(surface(20, 12, (u,v) => { const x = (u-0.5)*2*(1-v)*0.19, y = -v*0.22, z = 0.025*Math.sin(v*3.14) - x*x*2.2;
      return { p: [x,y,z], n: norm([x*3, 0.25, 1]), c: Math.sin((u-0.5)*(1-v)*60)*Math.sin(v*38) > 0.35 ? [0.95,0.93,0.88] : [0.12,0.45,0.42] }; })), 0, 0.21, 0.545, 1, 1, 1, 0, -0.15);

    // 舞い落ちるもの
    this.fall = Object.fromEntries(Object.entries(PLACES).filter(([,p]) => p.fall).map(([k,p]) => [k, ball(p.fall)]));
    this.bits = { mound: ball([0.42,0.29,0.17]), hole: ball([0.12,0.08,0.05]), bone: ball([0.96,0.92,0.80]), coin: ball([0.98,0.76,0.18]), meat: ball([0.62,0.28,0.16]), chili: cone([0.85,0.08,0.05]), stem: cyl([0.2,0.45,0.15]) };
  },
  scene(list, place, time) {
    list.push(...this.props[place]);
    const mesh = this.fall[place];
    if (!mesh) return;
    const snow = place === 'snow';
    for (let i = 0; i < (snow ? 150 : 70); i++) {
      const h = (i*0.7548776)%1, k = (i*0.5698403)%1, y = 3 - ((time*(snow ? 0.28 : 0.2)*(0.7+h*0.6) + h*7) % 3);
      const x = (k-0.5)*7 + Math.sin(time*0.9+i)*0.18, z = ((i*0.381966)%1-0.65)*6 + Math.cos(time*0.7+i*2)*0.12;
      list.push({ mesh, m: M.chain(M.t(x,y,z), M.ry(time+i), M.rx(time*1.7+i*3), M.s(snow ? 0.012 : 0.026, snow ? 0.012 : 0.004, snow ? 0.012 : 0.02)) });
    }
  },
};
