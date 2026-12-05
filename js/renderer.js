// WebGL2 レンダラー(影・毛並み・芝生・空)
const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC;
uniform mat4 uM, uVP, uL; uniform float uShell, uTime, uWet;
out vec3 vW, vN, vO; out vec4 vC, vS; out float vH;
void main(){
  vec3 p = aP + aN*aC.a*uShell*0.7*(1.0-0.45*uWet);
  vec4 w = uM*vec4(p,1.0);
  w.y -= aC.a*uShell*uShell*(0.45+uWet*0.8);
  w.x += sin(uTime*2.0+aP.y*14.0)*aC.a*uShell*uShell*0.10;
  vW=w.xyz; vN=normalize(mat3(uM)*aN); vO=aP; vC=aC; vH=uShell; vS=uL*w;
  gl_Position=uVP*w;
}`;
const COMMON = `
precision highp float; precision highp sampler2DShadow;
uniform vec3 uEye, uSun, uSunCol, uSky, uFog; uniform sampler2DShadow uMap;
float shadow(vec4 s){
  vec3 c=s.xyz/s.w*0.5+0.5; if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.) return 1.;
  float r=0.; for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++) r+=texture(uMap,vec3(c.xy+vec2(i,j)/1100.,c.z-0.004));
  return r/25.;
}
vec3 tone(vec3 c){ c=(c*(2.51*c+0.03))/(c*(2.43*c+0.59)+0.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
float h3(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
const FS = `#version 300 es
${COMMON}
in vec3 vW, vN, vO; in vec4 vC, vS; in float vH;
uniform float uGloss, uDirt, uWet, uGround, uAlpha; uniform vec3 uG1, uG2; out vec4 o;
void main(){
  vec3 N=normalize(vN), V=normalize(uEye-vW);
  vec3 col=pow(vC.rgb,vec3(2.2)); float a=uAlpha;
  float mott=noise(vO*28.)*0.65+noise(vO*75.)*0.35;
  if(vC.a>0.) col*=0.88+0.24*mott;
  if(vH>0.){
    if(vC.a<0.001) discard;
    vec3 q=vO*210.; q+=noise(vO*19.)*1.8;
    float s=noise(q)*0.75+noise(q*2.1)*0.25;
    a=smoothstep(vH*0.62+0.16, vH*0.62+0.34, s)*(1.0-vH*0.55);
    if(a<0.02) discard;
  }
  if(uGround>0.){
    float n=noise(vW*2.2)*0.6+noise(vW*9.)*0.4;
    col=mix(uG1,uG2,n);
    float path=smoothstep(2.0,1.0,length(vW.xz)+noise(vW*3.)*0.5);
    col=mix(col,uG2*1.2,path*0.5);
  }
  float dirt=uDirt*smoothstep(0.52,0.72,noise(vO*9.+3.));
  col=mix(col,vec3(0.07,0.045,0.025),dirt*0.8);
  col*=1.0-0.3*uWet*step(0.001,vC.a);
  float sh=shadow(vS);
  float furry=step(0.001,vC.a);
  float ndl=dot(N,uSun);
  float diff=mix(max(ndl,0.), clamp((ndl+0.45)/1.45,0.,1.), furry);
  vec3 amb=mix(vec3(0.20,0.17,0.12), uSky, N.y*0.5+0.5);
  float ao=furry>0. ? 0.68+0.42*vH : 1.0;
  vec3 c=col*(amb*ao+uSunCol*diff*(0.25+0.75*sh)*(0.8+0.25*vH));
  float fr=pow(1.-max(dot(N,V),0.),3.);
  c+=uSunCol*fr*furry*0.10*(0.4+vH)*(col+0.12);
  vec3 H=normalize(uSun+V);
  c+=uSunCol*pow(max(dot(N,H),0.),90.)*uGloss*sh;
  c+=uSky*fr*uGloss*0.35;
  if(uGloss>2.) { c=col*1.6; }
  float f=smoothstep(7.,32.,length(vW-uEye));
  c=mix(c,uFog,f);
  if(uAlpha<0.99) { a=uAlpha*(0.15+fr*1.4); c=mix(vec3(0.8,0.9,1.0),vec3(1.0),fr)+pow(max(dot(N,H),0.),60.); }
  o=vec4(tone(c),a);
}`;
const HAIR_VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aT; layout(location=2) in vec3 aN; layout(location=3) in vec3 aC; layout(location=4) in vec2 aS;
uniform mat4 uM, uVP, uL; uniform float uTime, uWet; uniform vec3 uEye;
out vec3 vW, vT, vN, vC, vO; out vec4 vS; out float vU;
void main(){
  vec3 N=normalize(mat3(uM)*aN), T=normalize(mat3(uM)*aT);
  vec3 w=(uM*vec4(aP,1.)).xyz;
  w-=N*max(dot(T,N),0.)*aS.y*0.018*uWet;
  w.y-=aS.y*aS.y*0.012*uWet;
  w.x+=sin(uTime*2.1+aP.y*17.+aP.z*13.)*0.0022*aS.y*aS.y;
  vec3 side=normalize(cross(T,uEye-w));
  w+=side*aS.x*(1.+uWet*0.4);
  vW=w; vT=T; vN=N; vC=aC; vO=aP; vU=aS.y; vS=uL*vec4(w+N*0.012,1.); gl_Position=uVP*vec4(w,1.);
}`;
const HAIR_FS = `#version 300 es
${COMMON}
in vec3 vW, vT, vN, vC, vO; in vec4 vS; in float vU; uniform float uDirt, uWet; out vec4 o;
void main(){
  vec3 col=pow(vC,vec3(2.2)); vec3 N=normalize(vN), T=normalize(vT), V=normalize(uEye-vW);
  col=mix(col,vec3(0.07,0.045,0.025),uDirt*smoothstep(0.52,0.72,noise(vO*9.+3.))*0.8)*(1.-0.3*uWet);
  float sh=shadow(vS);
  float diff=clamp((dot(N,uSun)+0.5)/1.5,0.,1.);
  vec3 amb=mix(vec3(0.20,0.17,0.12),uSky,N.y*0.5+0.5);
  float ao=0.62+0.5*vU;
  vec3 c=col*(amb*ao+uSunCol*diff*(0.22+0.78*sh)*(0.75+0.35*vU));
  vec3 H=normalize(uSun+V);
  float th=dot(normalize(T+N*0.12),H); float sp=pow(sqrt(max(1.-th*th,0.)),70.);
  c+=uSunCol*sp*(0.025+0.07*uWet)*(col+0.15)*sh*diff*vU;
  c+=uSunCol*pow(1.-max(dot(N,V),0.),3.)*vU*0.11*(col+0.1)*(0.4+0.6*sh);
  c=mix(c,uFog,smoothstep(7.,32.,length(vW-uEye)));
  o=vec4(tone(c), 1.-smoothstep(0.45,1.0,vU)*0.8);
}`;
const POST_FS = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D uColor, uDepth; uniform vec2 uPx; uniform float uFocus, uTime; out vec4 o;
float dist(vec2 p){ float z=texture(uDepth,p).r*2.-1.; return 2.*0.1*80./(80.1-z*79.9); }
float coc(float d){ return clamp((d-uFocus-0.55)/2.6,0.,1.) + clamp((uFocus-1.1-d)/0.9,0.,1.)*0.7; }
void main(){
  vec2 uv=v*0.5+0.5; float d=dist(uv), b=coc(d);
  vec3 sum=texture(uColor,uv).rgb; float n=1.;
  if(b>0.02) for(int i=1;i<40;i++){
    float r=sqrt(float(i)/40.), a=float(i)*2.39996;
    vec2 p=uv+vec2(cos(a),sin(a))*r*b*uPx*13.;
    float dd=dist(p), w=dd>=d-0.4?1.:coc(dd);
    sum+=texture(uColor,p).rgb*w; n+=w; }
  vec3 c=sum/n;
  c=mix(vec3(dot(c,vec3(0.3,0.6,0.1))),c,0.94);
  c*=1.-0.22*dot(v*0.65,v*0.65);
  c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.,vec2(12.99,78.23)))*43758.5)-0.5)*0.022;
  o=vec4(c,1.);
}`;
const GRASS_VS = `#version 300 es
layout(location=0) in vec2 aB; layout(location=1) in vec4 aI; layout(location=2) in vec2 aR;
uniform mat4 uVP, uL; uniform float uTime, uH; out vec3 vW; out vec4 vS; out float vT, vR;
void main(){
  float t=aB.y, h=aI.w*uH; float c=cos(aR.x), s=sin(aR.x);
  float bend=(0.35+0.4*aR.y)*t*t + sin(uTime*1.6+aI.x*2.+aI.z)*0.14*t*t;
  vec3 p=aI.xyz+vec3(c*aB.x*0.0085*(1.-t*t)+(-s)*bend*h, t*h*(1.-0.25*bend), s*aB.x*0.0085*(1.-t*t)+c*bend*h);
  vW=p; vT=t; vR=aR.y; vS=uL*vec4(p,1.); gl_Position=uVP*vec4(p,1.);
}`;
const GRASS_FS = `#version 300 es
${COMMON}
in vec3 vW; in vec4 vS; in float vT, vR; uniform vec3 uB1, uB2; out vec4 o;
void main(){
  vec3 col=mix(uB1,uB2*(0.8+0.45*vR),vT);
  vec3 c=col*(uSky*0.9+uSunCol*(0.2+0.7*shadow(vS))*(0.5+0.5*vT));
  c=mix(c,uFog,smoothstep(7.,32.,length(vW-uEye))); o=vec4(tone(c),1.);
}`;
const SKY_VS = `#version 300 es
out vec2 v; void main(){ v=vec2((gl_VertexID<<1)&2, gl_VertexID&2)*2.-1.; gl_Position=vec4(v,0.9999,1.); }`;
const SKY_FS = `#version 300 es
${COMMON}
in vec2 v; uniform vec3 uF, uR, uU; uniform float uNight; uniform vec3 uTree; out vec4 o;
void main(){
  vec3 d=normalize(uF+uR*v.x+uU*v.y);
  vec3 c=mix(uFog, uSky*1.15, smoothstep(0.0,0.45,d.y));
  float cl=noise(d*vec3(3.,8.,3.))*0.65+noise(d*vec3(8.,18.,8.))*0.35;
  c=mix(c,uSunCol*0.45+uSky*0.4,smoothstep(0.52,0.8,cl)*smoothstep(0.03,0.2,d.y));
  for(int i=0;i<2;i++){ float k=float(i);
    float h=0.17-k*0.09+(noise(d*(5.+k*4.)+k*7.)-0.5)*0.16+(noise(d*22.)-0.5)*0.035;
    vec3 tree=uTree*(1.15-k*0.35)*(0.7+0.8*noise(d*38.))*(uSky+uSunCol*0.4);
    c=mix(c,mix(tree,uFog,0.45-k*0.22),smoothstep(h+0.015,h-0.015,d.y)); }
  c=mix(c,uFog,smoothstep(0.0,-0.09,d.y));
  c+=vec3(0.9)*step(0.9965,h3(floor(d*110.)))*uNight*smoothstep(0.15,0.4,d.y);
  c+=uSunCol*pow(max(dot(d,uSun),0.),400.)*0.8;
  o=vec4(tone(c),1.);
}`;

class Renderer {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false });
    if (!gl) throw new Error('WebGL2に対応していないブラウザです');
    this.canvas = canvas;
    this.main = this.program(VS, FS);
    this.depth = this.program(VS, `#version 300 es\nprecision highp float; void main(){}`);
    this.grassP = this.program(GRASS_VS, GRASS_FS);
    this.sky = this.program(SKY_VS, SKY_FS);
    this.size = 1024;
    const tex = this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.size, this.size);
    for (const [k, v] of [['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE'],['COMPARE_MODE','COMPARE_REF_TO_TEXTURE']])
      gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_'+k], gl[v]);
    this.fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
    // 影描画中に自分自身を参照しないためのダミー
    this.dummy = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.dummy);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.shells = 7;
    this.density = 1;
    this.hair = this.program(HAIR_VS, HAIR_FS);
    this.post = this.program(SKY_VS, POST_FS);
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.vaoEmpty = gl.createVertexArray();
    this.makeGrass(30000);
  }
  program(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n);
    }
    return { p, u };
  }
  mesh(m) {
    const gl = this.gl, vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STATIC_DRAW);
    [[0,3,0],[1,3,12],[2,4,24]].forEach(([i,s,o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,s,gl.FLOAT,false,40,o); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, n: m.idx.length };
  }
  free(m) {
    const gl = this.gl; gl.bindVertexArray(m.vao);
    const bufs = [gl.getVertexAttrib(0, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING), gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING)];
    gl.bindVertexArray(null); gl.deleteVertexArray(m.vao); bufs.forEach(b => gl.deleteBuffer(b));
  }
  hairMesh(m) {
    const gl = this.gl, vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STATIC_DRAW);
    [[0,3,0],[1,3,12],[2,3,24],[3,3,36],[4,2,48]].forEach(([i,s,o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,s,gl.FLOAT,false,56,o); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, n: m.idx.length };
  }
  targets(W, H) {
    const gl = this.gl;
    if (this.tw === W && this.th === H) return;
    if (this.t) { this.t.fb.forEach(f => gl.deleteFramebuffer(f)); this.t.rb.forEach(r => gl.deleteRenderbuffer(r)); this.t.tx.forEach(x => gl.deleteTexture(x)); }
    this.tw = W; this.th = H;
    const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    const ms = gl.createFramebuffer(), res = gl.createFramebuffer(), rb = [], tx = [];
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
    for (const [fmt, att] of [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) {
      const r = gl.createRenderbuffer(); rb.push(r); gl.bindRenderbuffer(gl.RENDERBUFFER, r);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, att, gl.RENDERBUFFER, r);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, res); gl.activeTexture(gl.TEXTURE1);
    for (const [fmt, att, filter] of [[gl.RGBA8, gl.COLOR_ATTACHMENT0, gl.LINEAR], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT, gl.NEAREST]]) {
      const t = gl.createTexture(); tx.push(t); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, W, H);
      for (const k of ['MIN','MAG']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}_FILTER`], filter);
      for (const k of ['S','T']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_WRAP_${k}`], gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, att, gl.TEXTURE_2D, t, 0);
    }
    gl.activeTexture(gl.TEXTURE0);
    this.t = { ms, res, rb, tx, fb: [ms, res] };
  }
  makeGrass(count) {
    const gl = this.gl, blade = [];
      for (let i = 0; i < 3; i++) { const a = i/3, b = (i+1)/3; blade.push(-1,a, 1,a, 1,b, -1,a, 1,b, -1,b); }
    const inst = []; let seed = 7;
    const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
    while (inst.length < count*6) {
      const r = Math.pow(rnd(), 0.68)*8.5, a = rnd()*Math.PI*2;
      const h = r < 1.8 ? 0.035 + rnd()*0.055 : 0.06 + rnd()*0.13;
      inst.push(Math.sin(a)*r, 0, Math.cos(a)*r, h, rnd()*6.283, rnd());
    }
    this.grass = gl.createVertexArray(); gl.bindVertexArray(this.grass);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(blade), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inst), gl.STATIC_DRAW);
    [[1,4,0],[2,2,16]].forEach(([i,s,o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,s,gl.FLOAT,false,24,o); gl.vertexAttribDivisor(i,1); });
    gl.bindVertexArray(null);
    this.grassCount = count;
  }
  render(list, cam, env, time) {
    const gl = this.gl, c = this.canvas;
    const dpr = this.dpr;
    const W = Math.round(c.clientWidth*dpr), H = Math.round(c.clientHeight*dpr);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const asp = W/H, fov = asp < 1 ? 0.82 : 0.62;
    const view = M.look(cam.eye, cam.target);
    const vp = this.vp = M.mul(M.persp(fov, asp, 0.1, 80), view);
    const sunPos = env.sun.map((v,i) => v*8 + cam.focus[i]);
    const light = M.mul(M.ortho(2.6, 1, 16), M.look(sunPos, cam.focus));
    const draw = (P, o, shell) => {
      gl.uniformMatrix4fv(P.u.uM, false, o.m);
      gl.uniform1f(P.u.uShell, shell);
      if (P.u.uGloss) gl.uniform1f(P.u.uGloss, o.gloss || 0);
      if (P.u.uDirt) gl.uniform1f(P.u.uDirt, o.fur ? env.dirt : 0);
      gl.uniform1f(P.u.uWet, o.fur ? env.wet : 0);
      if (P.u.uGround) gl.uniform1f(P.u.uGround, o.ground ? 1 : 0);
      if (P.u.uAlpha) gl.uniform1f(P.u.uAlpha, o.alpha ?? 1);
      gl.bindVertexArray(o.mesh.vao);
      gl.drawElements(gl.TRIANGLES, o.mesh.n, gl.UNSIGNED_INT, 0);
    };
    const common = P => {
      gl.useProgram(P.p);
      const u = P.u;
      if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, vp);
      if (u.uL) gl.uniformMatrix4fv(u.uL, false, light);
      if (u.uTime) gl.uniform1f(u.uTime, time);
      for (const [n, v] of [['uEye',cam.eye],['uSun',env.sun],['uSunCol',env.sunCol],['uSky',env.sky],['uFog',env.fog]])
        if (u[n]) gl.uniform3fv(u[n], v);
      if (u.uMap) gl.uniform1i(u.uMap, 0);
      for (const [n, k] of [['uG1','g1'],['uG2','g2'],['uB1','b1'],['uB2','b2'],['uTree','tree']]) if (u[n]) gl.uniform3fv(u[n], env.place[k]);
      if (u.uH) gl.uniform1f(u.uH, env.place.h);
    };
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
    // 影
    gl.bindTexture(gl.TEXTURE_2D, this.dummy);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0,0,this.size,this.size); gl.clear(gl.DEPTH_BUFFER_BIT);
    common(this.depth); gl.uniformMatrix4fv(this.depth.u.uVP, false, light);
    for (const o of list) if (!o.ground && o.alpha === undefined) draw(this.depth, o, o.fur ? 0.45 : 0);
    this.targets(W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, this.t.ms); gl.viewport(0,0,W,H); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    // 本体
    common(this.main);
    for (const o of list) if (o.alpha === undefined) { if (o.double) gl.disable(gl.CULL_FACE); draw(this.main, o, 0); gl.enable(gl.CULL_FACE); }
    common(this.grassP); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.grass);
    if (env.place.h > 0) gl.drawArraysInstanced(gl.TRIANGLES, 0, 18, Math.floor(this.grassCount*this.density));
    common(this.sky);
    const f = norm(sub(cam.target, cam.eye)), r = norm(cross(f,[0,1,0])), u = cross(r,f), t = Math.tan(fov/2);
    gl.uniform3fv(this.sky.u.uF, f); gl.uniform3fv(this.sky.u.uR, r.map(v => v*t*asp)); gl.uniform3fv(this.sky.u.uU, u.map(v => v*t));
    gl.uniform1f(this.sky.u.uNight, env.night);
    gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(this.vaoEmpty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 1本ずつの毛
    gl.disable(gl.CULL_FACE); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    common(this.hair);
    for (const o of list) if (o.hair) {
      gl.uniformMatrix4fv(this.hair.u.uM, false, o.m); gl.uniform1f(this.hair.u.uWet, env.wet); gl.uniform1f(this.hair.u.uDirt, env.dirt);
      gl.bindVertexArray(o.hair.vao); gl.drawElements(gl.TRIANGLES, Math.floor(o.hair.n/9*this.density)*9, gl.UNSIGNED_INT, 0);
    }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    // 下毛と泡
    gl.enable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.colorMask(true,true,true,false);
    common(this.main);
    for (let i = 1; i <= this.shells; i++) for (const o of list) if (o.fur) draw(this.main, o, i/this.shells);
    gl.depthMask(false);
    for (const o of list) if (o.alpha !== undefined) draw(this.main, o, 0);
    gl.depthMask(true); gl.colorMask(true,true,true,true);
    // 背景ぼかし
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.t.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.t.res);
    gl.blitFramebuffer(0,0,W,H, 0,0,W,H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    const P = this.post; gl.useProgram(P.p); gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.t.tx[0]); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.t.tx[1]); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(P.u.uColor, 1); gl.uniform1i(P.u.uDepth, 2); gl.uniform2f(P.u.uPx, dpr/W, dpr/H);
    gl.uniform1f(P.u.uFocus, Math.hypot(...sub(cam.eye, cam.target))); gl.uniform1f(P.u.uTime, time);
    gl.bindVertexArray(this.vaoEmpty); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
