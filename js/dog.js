// 柴犬のモデル定義
function buildDog(coat = COATS.red) {
  const TAN = coat.tan, DARK = coat.dark, CREAM = coat.cream, PINK = [0.84,0.55,0.50];
  const E = SDF.ellipsoid, C = SDF.cone;

  const body = SDF.union([
    C([0,-0.01,-0.30],[0,0.04,0.02],0.205,0.215), E([0,-0.025,0.19],[0.245,0.285,0.27]), E([0,0.07,0.17],[0.215,0.19,0.23]),
    E([0.12,-0.01,-0.29],[0.14,0.19,0.19]), E([-0.12,-0.01,-0.29],[0.14,0.19,0.19]),
    E([0.15,-0.02,0.24],[0.10,0.19,0.13]), E([-0.15,-0.02,0.24],[0.10,0.19,0.13]),
    C([0,0.07,0.26],[0,0.36,0.44],0.205,0.15)], 0.075);
  const wob = p => 0.022*Math.sin(p[0]*43+p[2]*29) + 0.016*Math.sin(p[1]*57+p[2]*49+p[0]*23);
  const bodyPaint = q => { const p = [q[0], q[1] + wob(q), q[2]];
    const under = Math.max(smooth(-0.04,-0.18,p[1]), smooth(0.24,0.42,p[2]) * smooth(0.32,0.12,p[1]) * smooth(0.22,0.10,Math.abs(p[0])));
    const back = smooth(0.14,0.28,p[1]) * smooth(0.3,0.05,p[2]);
    const neck = smooth(0.035, 0.065, Math.abs((p[1]-0.245)*0.868 + (p[2]-0.378)*0.497));
    return { c: mix3(mix3(TAN, DARK, back*0.7), CREAM, under), fur: (0.036 + under*0.012) * lerp(p[2] > 0.15 ? 0.15 : 1, 1, neck) };
  };

  const skull = SDF.union([
    E([0,0.175,0.045],[0.265,0.245,0.255]),
    E([0.125,0.085,0.095],[0.145,0.115,0.15]), E([-0.125,0.085,0.095],[0.145,0.115,0.15]),
    C([0,0.105,0.20],[0,0.092,0.44],0.115,0.058), E([0,0.045,0.30],[0.082,0.048,0.14]),
    E([0.075,0.235,0.215],[0.07,0.04,0.06]), E([-0.075,0.235,0.215],[0.07,0.04,0.06])], 0.055);
  const sockets = [E([0.108,0.178,0.31],[0.034,0.026,0.04]), E([-0.108,0.178,0.31],[0.034,0.026,0.04])];
  const head = p => Math.max(skull(p), -Math.min(sockets[0](p), sockets[1](p)));
  const headPaint = q => { const p = [q[0], q[1] + wob(q)*0.45, q[2]];
    const ax = Math.abs(p[0]);
    const jaw = smooth(0.115,0.06, p[1] + ax*0.12) * smooth(-0.08,0.08,p[2]);
    const snout = smooth(1.15,0.8, Math.hypot(p[0]/0.13, (p[1]-0.08)/0.11, (p[2]-0.40)/0.16));
    const brow = smooth(1.25,0.65, Math.hypot((ax-0.092)/0.038, (p[1]-0.262)/0.024)) * smooth(0.15,0.22,p[2]);
    const w = clamp(Math.max(jaw, snout, brow));
    const crown = smooth(0.26,0.40,p[1]);
    const nearFace = smooth(0.2,0.34,p[2]) * smooth(0.28,0.15,ax) * smooth(0.36,0.22,p[1]);
    const rim = smooth(1.35,0.85, Math.hypot((ax-0.108)/0.034, (q[1]-0.178)/0.025)) * smooth(0.2,0.26,q[2]);
    const bridge = smooth(0.07,0.02,ax) * smooth(0.11,0.17,p[1]) * smooth(0.27,0.34,p[2]);
    const c = mix3(mix3(TAN, DARK, Math.max(crown*0.55, bridge*0.45)), CREAM, w);
    const spot = coat.brow ? Math.max(brow, smooth(1.5,0.8, Math.hypot((ax-0.165)/0.06, (p[1]-0.12)/0.05))*0.8) : 0;
    return { c: mix3(mix3(c, coat.brow || c, spot*(1-w*0.3)), mix3(coat.tan, [0.12,0.07,0.04], 0.65), rim*0.85), fur: lerp(lerp(0.027, 0.0085, Math.max(nearFace, snout)), 0.004, rim) };
  };

  const ear = s => {
    const base = C([0,-0.02,0],[s*0.055,0.20,0],0.115,0.022);
    const hollow = C([s*0.008,0.025,0.085],[s*0.045,0.15,0.055],0.056,0.012);
    const f = p => Math.max(base([p[0], p[1], p[2]*1.9]) / 1.45, -hollow(p));
    const paint = p => {
      const inner = smooth(0.028,0.006, hollow(p)) * smooth(-0.005,0.015,p[2]);
      return { c: mix3(mix3(TAN, DARK, smooth(0.05,0.2,p[1])), mix3(PINK, CREAM, 0.25), inner), fur: lerp(0.022,0.006,inner) };
    };
    return polygonize(f, [-0.18,-0.17,-0.1], [0.18,0.26,0.1], 0.0105, paint);
  };

  const legPaint = p => {
    const sock = Math.max(smooth(-0.31,-0.43,p[1]), smooth(0.02,0.09,p[2]) * smooth(-0.12,-0.3,p[1]));
    return { c: mix3(TAN, CREAM, sock), fur: lerp(0.028, 0.014, smooth(-0.3,-0.48,p[1])) };
  };
  const toes = f => p => {
    let d = f(p);
    if (p[1] < -0.43 && p[2] > 0.08) d += 0.013 * (Math.exp(-(((p[0]-0.027)/0.0075)**2)) + Math.exp(-(((p[0]+0.027)/0.0075)**2)) + 0.8*Math.exp(-((p[0]/0.006)**2)));
    return d;
  };
  const front = toes(SDF.union([C([0,0.02,-0.01],[0,-0.22,-0.015],0.108,0.062), C([0,-0.22,-0.015],[0,-0.45,0.015],0.062,0.052), E([0,-0.50,0.05],[0.078,0.055,0.108])], 0.04));
  const rear = toes(SDF.union([E([0,-0.04,0.01],[0.095,0.165,0.14]), C([0,-0.08,0.04],[0,-0.27,-0.085],0.09,0.052), C([0,-0.27,-0.085],[0,-0.47,-0.02],0.052,0.05), E([0,-0.505,0.03],[0.077,0.055,0.105])], 0.045));

  const tp = [[0,-0.03,0.04],[0,0.11,-0.10],[0,0.27,-0.10],[0,0.34,0.03],[0.05,0.28,0.13],[0.08,0.18,0.12]];
  const tr = [0.08,0.095,0.10,0.092,0.072,0.04];
  const tail = SDF.union(tp.slice(1).map((p,i) => C(tp[i], p, tr[i], tr[i+1])), 0.035);
  const tailPaint = (p, n) => ({ c: mix3(TAN, CREAM, smooth(0.1,-0.5, n[1]*0.4 + n[2]*-0.1 - smooth(0.0,0.13,p[2])*0.7 + 0.25)), fur: 0.052 });

  // 目の位置は顔の表面を探して決める
  let ez = 0.6; while (skull([0.108,0.178,ez]) > 0 && ez > 0) ez -= 0.002;
  let nzz = 0.7; while (head([0,0.115,nzz]) > 0 && nzz > 0) nzz -= 0.002;

  // 鼻(穴のある形)
  const nb = SDF.union([E([0,0.004,0],[0.047,0.031,0.032]), E([0,-0.014,-0.004],[0.027,0.024,0.027])], 0.014);
  const holes = [E([0.025,0.001,0.028],[0.012,0.0085,0.022]), E([-0.025,0.001,0.028],[0.012,0.0085,0.022])];
  const nose = p => {
    let d = Math.max(nb(p), -Math.min(holes[0](p), holes[1](p)));
    if (p[2] > 0.015 && p[1] < -0.006) d += 0.003*Math.exp(-((p[0]/0.0025)**2));
    return d;
  };
  const nosePaint = p => {
    const hole = smooth(0.006,0.0, Math.min(holes[0](p), holes[1](p)));
    const g = 0.17 + 0.035*Math.sin(p[0]*900)*Math.sin(p[1]*1100)*Math.sin(p[2]*800);
    return { c: mix3([g, g*0.88, g*0.85], [0.015,0.008,0.008], hole), fur: 0 };
  };
  const iris = p => {
    const r = Math.hypot(p[0], p[1]), a = Math.atan2(p[1], p[0]);
    if (p[2] < 0) return [0.05,0.025,0.015];
    const c = mix3([0.40,0.20,0.07], [0.22,0.10,0.035], smooth(0.45,0.78,r + 0.04*Math.sin(a*23)));
    return mix3(mix3([0.012,0.008,0.006], c, smooth(0.36,0.44,r)), [0.07,0.035,0.022], smooth(0.74,0.86,r));
  };
  const meshes = {
    body: polygonize(body, [-0.42,-0.4,-0.62], [0.42,0.62,0.68], 0.017, bodyPaint),
    head: polygonize(head, [-0.38,-0.12,-0.29], [0.38,0.50,0.56], 0.0105, headPaint),
    earL: ear(1), earR: ear(-1),
    front: polygonize(front, [-0.17,-0.6,-0.17], [0.17,0.17,0.2], 0.012, legPaint),
    rear: polygonize(rear, [-0.17,-0.61,-0.2], [0.17,0.18,0.2], 0.012, legPaint),
    tail: polygonize(tail, [-0.17,-0.15,-0.25], [0.19,0.49,0.27], 0.013, tailPaint),
    eye: sphere(iris, 64),
    nose: polygonize(nose, [-0.062,-0.05,-0.045], [0.062,0.048,0.046], 0.0032, nosePaint),
    lid: surface(48, 10, (u,v) => { const a = u*6.2832, b = -v*6.2832, n = [Math.cos(b)*Math.cos(a), Math.cos(b)*Math.sin(a), Math.sin(b)];
      return { p: [Math.cos(a)+0.13*n[0], Math.sin(a)+0.13*n[1], 0.13*n[2]], n, c: [0.09,0.045,0.028] }; }),
    shine: sphere([1,1,1], 12),
    tongue: sphere([0.80,0.40,0.43]),
    dark: sphere([0.13,0.065,0.05], 16),
  };
  // 毛を植える
  const toNose = p => norm([p[0], p[1]-0.115 - 0.02, p[2]-0.56]);
  const whiskers = [];
  for (const s of [1,-1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const y = 0.088 - j*0.017, z = 0.43 - i*0.026;
    let x = 0.2; while (head([s*x,y,z]) > 0 && x > 0) x -= 0.002;
    whiskers.push({ p: [s*x,y,z], n: [s,0,0], d: [s*0.8, -0.1 - j*0.12, 0.45 - i*0.2], len: 0.055 + ((i*7+j*3)%5)*0.008, c: [0.92,0.89,0.84] });
  }
  const faceMask = p => {
    if (Math.hypot((Math.abs(p[0])-0.108)/0.035, (p[1]-0.178)/0.024) < 1.05 && p[2] > 0.22) return 0;
    if (Math.hypot(p[0]/0.052, (p[1]-0.115)/0.04, (p[2]-0.47)/0.055) < 1) return 0;
    return p[2] > 0.33 && p[1] < 0.08 && p[1] > 0.02 ? 0.4 : 1;
  };
  const down = () => [0,-1,-0.15];
  const tailFlow = p => {
    let best = 0, bd = 1e9;
    for (let i = 0; i < tp.length-1; i++) { const d = C(tp[i], tp[i+1], 0, 0)(p); if (d < bd) { bd = d; best = i; } }
    return norm(sub(tp[best+1], tp[best]));
  };
  const fur = {
    body: growFur(meshes.body, { density: 17000, flow: p => [p[0]*0.5, -0.45 - (p[2] > 0.25 ? 0.7 : 0), -1 + (p[2] > 0.3 ? 0.6 : 0)], len: 1.7 }),
    head: growFur(meshes.head, { density: 17000, flow: toNose, mask: faceMask, whiskers, len: 1.6 }),
    earL: growFur(meshes.earL, { density: 15000, flow: () => [0,1,-0.2], len: 1.4 }),
    earR: growFur(meshes.earR, { density: 15000, flow: () => [0,1,-0.2], len: 1.4 }),
    front: growFur(meshes.front, { density: 14000, flow: down, len: 1.35 }),
    rear: growFur(meshes.rear, { density: 14000, flow: down, len: 1.4 }),
    tail: growFur(meshes.tail, { density: 15000, flow: tailFlow, len: 2.0 }),
  };
  return {
    ...meshes, fur,
    eyeZ: ez, noseZ: nzz, headF: head,
  };
}
