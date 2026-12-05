// 柴犬のモデル定義
function buildDog() {
  const TAN = [0.77,0.47,0.25], DARK = [0.58,0.31,0.15], CREAM = [0.97,0.91,0.80], PINK = [0.84,0.55,0.50];
  const E = SDF.ellipsoid, C = SDF.cone;

  const body = SDF.union([
    C([0,0,-0.30],[0,0.03,0.22],0.25,0.27), E([0,-0.01,0.25],[0.27,0.29,0.24]),
    E([0.12,-0.02,-0.28],[0.18,0.21,0.21]), E([-0.12,-0.02,-0.28],[0.18,0.21,0.21]),
    C([0,0.08,0.28],[0,0.36,0.44],0.22,0.17)], 0.09);
  const bodyPaint = p => {
    const under = Math.max(smooth(-0.04,-0.18,p[1]), smooth(0.24,0.42,p[2]) * smooth(0.32,0.12,p[1]) * smooth(0.22,0.10,Math.abs(p[0])));
    const back = smooth(0.14,0.28,p[1]) * smooth(0.3,0.05,p[2]);
    const neck = smooth(0.035, 0.065, Math.abs((p[1]-0.245)*0.868 + (p[2]-0.378)*0.497));
    return { c: mix3(mix3(TAN, DARK, back*0.7), CREAM, under), fur: (0.036 + under*0.012) * lerp(p[2] > 0.15 ? 0.15 : 1, 1, neck) };
  };

  const head = SDF.union([
    E([0,0.17,0.05],[0.30,0.27,0.27]),
    E([0.15,0.08,0.10],[0.17,0.135,0.16]), E([-0.15,0.08,0.10],[0.17,0.135,0.16]),
    C([0,0.09,0.22],[0,0.085,0.40],0.13,0.078), E([0,0.025,0.29],[0.09,0.055,0.11])], 0.065);
  const headPaint = p => {
    const ax = Math.abs(p[0]);
    const jaw = smooth(0.115,0.06, p[1] + ax*0.12) * smooth(-0.08,0.08,p[2]);
    const snout = smooth(1.15,0.8, Math.hypot(p[0]/0.13, (p[1]-0.08)/0.11, (p[2]-0.38)/0.15));
    const brow = smooth(1.25,0.65, Math.hypot((ax-0.115)/0.046, (p[1]-0.275)/0.03)) * smooth(0.15,0.22,p[2]);
    const w = clamp(Math.max(jaw, snout, brow));
    const crown = smooth(0.26,0.40,p[1]);
    const nearFace = smooth(0.2,0.34,p[2]) * smooth(0.28,0.15,ax) * smooth(0.36,0.22,p[1]);
    return { c: mix3(mix3(TAN, DARK, crown*0.55), CREAM, w), fur: lerp(0.032, 0.009, Math.max(nearFace, snout)) };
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
    if (p[1] < -0.43 && p[2] > 0.08) d += 0.012 * (Math.exp(-(((p[0]-0.032)/0.009)**2)) + Math.exp(-(((p[0]+0.032)/0.009)**2)));
    return d;
  };
  const front = toes(SDF.union([C([0,0,0],[0,-0.45,0.02],0.12,0.072), E([0,-0.495,0.055],[0.095,0.065,0.12])], 0.05));
  const rear = toes(SDF.union([E([0,-0.05,0],[0.115,0.17,0.15]), C([0,-0.12,-0.04],[0,-0.45,-0.03],0.095,0.07), E([0,-0.50,0.03],[0.095,0.065,0.12])], 0.06));

  const tp = [[0,-0.03,0.04],[0,0.11,-0.10],[0,0.27,-0.10],[0,0.34,0.03],[0.05,0.28,0.13],[0.08,0.18,0.12]];
  const tr = [0.08,0.095,0.10,0.092,0.072,0.04];
  const tail = SDF.union(tp.slice(1).map((p,i) => C(tp[i], p, tr[i], tr[i+1])), 0.035);
  const tailPaint = (p, n) => ({ c: mix3(TAN, CREAM, smooth(0.1,-0.5, n[1]*0.4 + n[2]*-0.1 - smooth(0.0,0.13,p[2])*0.7 + 0.25)), fur: 0.052 });

  // 目の位置は顔の表面を探して決める
  let ez = 0.6; while (head([0.118,0.185,ez]) > 0 && ez > 0) ez -= 0.002;
  let nzz = 0.7; while (head([0,0.115,nzz]) > 0 && nzz > 0) nzz -= 0.002;

  return {
    body: polygonize(body, [-0.42,-0.4,-0.62], [0.42,0.62,0.68], 0.019, bodyPaint),
    head: polygonize(head, [-0.42,-0.15,-0.29], [0.42,0.52,0.54], 0.0135, headPaint),
    earL: ear(1), earR: ear(-1),
    front: polygonize(front, [-0.19,-0.6,-0.19], [0.19,0.17,0.22], 0.015, legPaint),
    rear: polygonize(rear, [-0.19,-0.61,-0.22], [0.19,0.18,0.22], 0.015, legPaint),
    tail: polygonize(tail, [-0.17,-0.15,-0.25], [0.19,0.49,0.27], 0.015, tailPaint),
    eye: sphere([0.07,0.035,0.02]),
    nose: sphere([0.075,0.06,0.058]),
    shine: sphere([1,1,1], 12),
    tongue: sphere([0.90,0.40,0.43]),
    dark: sphere([0.20,0.09,0.07], 16),
    eyeZ: ez, noseZ: nzz, headF: head,
  };
}
