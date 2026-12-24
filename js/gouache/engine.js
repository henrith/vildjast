// Light. A scene is lit by many small lights one after another and the results are added up,
// which gives soft shadows and light in the corners. brush.js then turns the result into paint.
// The work is cut into slices, so the game keeps moving while a new picture is on the easel.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
export { THREE };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function rng(seed) { let a = 0; for (const c of String(seed)) a = (a * 31 + c.charCodeAt(0)) | 0; const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.n = (m, s) => m + s * Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r()); r.r = (a, b) => a + (b - a) * r(); return r; }
export const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }; // hex is sRGB, the result linear

const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const VERT = `varying vec3 vN,vW,vC,vL;varying vec2 vU;varying float vI;
void main(){vec4 p=vec4(position,1.);vec3 n=normal;vI=0.;vC=vec3(1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;{mat3 M=mat3(instanceMatrix);n=M*(n/vec3(dot(M[0],M[0]),dot(M[1],M[1]),dot(M[2],M[2])));}vI=fract(dot(instanceMatrix[3].xyz,vec3(12.9,7.3,3.1)));
#endif
#ifdef USE_INSTANCING_COLOR
vC*=instanceColor;
#endif
#ifdef USE_COLOR
vC*=color;
#endif
vec4 w=modelMatrix*p;vL=position;vW=w.xyz;{mat3 M=mat3(modelMatrix);vN=normalize(M*(n/vec3(dot(M[0],M[0]),dot(M[1],M[1]),dot(M[2],M[2]))));}vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`;
const ALBEDO = `uniform vec3 uCol;uniform int uKind;uniform float uScale;uniform float uGloss,uThin;uniform vec3 uGlow;uniform sampler2D uMap;
varying vec3 vN,vW,vC,vL;varying vec2 vU;varying float vI;${NOISE}
vec3 albedo(inout vec3 N){vec3 c=uCol*vC;vec3 q=vL*uScale;
 if(uKind==1){float pl=floor(q.x*1.);float gr=fbm(vec3(q.x*9.+pl*13.,q.y*1.1,q.z*1.1+pl*7.));float r=vn(vec3(q.x*42.,q.y*1.6,q.z*1.6+pl*3.));c*=.62+.62*gr;c*=.86+.22*r;c*=.86+.28*h3(vec3(pl,1.,2.));float e=abs(fract(q.x)-.5);c*=1.-.6*smoothstep(.47,.5,e);}
 else if(uKind==2){float n=fbm(vW*uScale);float m=fbm(vW*uScale*.23+4.);c*=.78+.24*n+.22*m;N=normalize(N+.10*(vec3(vn(vW*uScale*4.),vn(vW*uScale*4.+9.),vn(vW*uScale*4.+5.))-.5));}
 else if(uKind==3){float n=fbm(vL*uScale*.6);float k=sin(vL.y*uScale*26.)*.5+.5;c*=.80+.34*n;c*=.98+.03*k;}
 else if(uKind==4){float s=vn(vec3(vL.x*uScale*22.,vL.y*uScale*2.2,vL.z*uScale*22.));float t=vn(vec3(vL.x*uScale*7.,vL.y*uScale*1.1,vL.z*uScale*7.));c*=.55+.55*s+.5*t;}
 else if(uKind==5){float mid=abs(vU.x-.5);float ve=smoothstep(.035,.0,mid);float rad=atan(vU.x-.5,vU.y+.02);float side=smoothstep(.10,.0,abs(fract(rad*2.6+.5)-.5)*(.4+vU.y));c*=.80+.4*vn(vec3(vU*5.,vI*40.));c=mix(c,c*1.45+.02,max(ve,side*.7)*.55);}
 else if(uKind==6){vec2 b=vec2(vW.x+vW.z,vW.y)*uScale;b.x+=.5*mod(floor(b.y),2.);vec2 f=abs(fract(b)-.5);float m=smoothstep(.44,.5,max(f.x*1.,f.y));c*=.7+.5*h3(vec3(floor(b),3.))+.12*(vn(vW*40.)-.5);c=mix(c,c*.45,m*.8);}
 else if(uKind==9){vec2 b=vec2(vL.x,vL.y*1.25)*uScale;float ro=floor(b.y);float wv=abs(sin((b.x+.5*mod(ro,2.))*3.1416));float fy=fract(b.y);c*=(.62+.42*wv)*(.80+.28*h3(vec3(floor(b.x+.5*mod(ro,2.)),ro,2.)))*mix(1.,.66,smoothstep(.22,.0,fy));}
 else if(uKind==8){c*=texture2D(uMap,vU).rgb;}
 return max(c,vec3(0.));}`;
const LIT = `precision highp float;uniform mat4 uSM;uniform sampler2D uSh;uniform vec3 uLD,uLP,uLC;uniform float uSpot,uTexel,uBias,uFirst,uFogD;uniform vec3 uFog;uniform vec3 cameraWorld;
${ALBEDO}
float shade(vec3 P){vec4 s=uSM*vec4(P,1.);s.xyz/=s.w;s.xyz=s.xyz*.5+.5;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return uSpot>.5?0.:1.;float v=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*uTexel*1.4;v+=step(s.z-uBias,texture2D(uSh,s.xy+o).r);}return v*.25;}
void main(){vec3 N=normalize(vN);vec3 E=normalize(cameraWorld-vW);bool fl=dot(N,E)<0.;if(fl)N=-N;vec3 G=N;vec3 a=albedo(N);
 vec3 L=uLD;float at=1.;if(uSpot>.5){vec3 d=uLP-vW;float r2=dot(d,d);L=d/sqrt(r2);at=1./(r2+.02)*smoothstep(-.15,.35,dot(-L,uLD));}
 float nl=dot(N,L);float s=shade(vW+G*(uSpot>.5?.006:.012)*(uFogD>0.?3.:1.));
 float wr=uKind==7?.45:0.;float dif=max(0.,(nl+wr)/(1.+wr));if(uKind==7)dif=max(0.,(nl+.35)/1.35);
 vec3 c=a*dif;if(uThin>0.){c+=uThin*pow(a,vec3(.75))*vec3(1.25,1.12,.55)*max(0.,-nl);}
 if(uKind==7){c+=a*vec3(.55,.12,.06)*max(0.,.30-abs(nl+.06))*1.1;}
 vec3 H=normalize(L+E);float sp=pow(max(0.,dot(N,H)),mix(10.,260.,uGloss))*uGloss*mix(.5,7.,uGloss);float fr=.05+.95*pow(1.-max(0.,dot(N,E)),5.);if(uKind==4){vec3 D=normalize(vec3(vL.x-.18,-1.1,vL.z*.35));vec3 T=normalize(D-N*dot(D,N)+N*(vn(vec3(vL.x*30.,vL.y*3.,vL.z*30.))-.5)*.5);float th=dot(T,H);float q=sqrt(max(0.,1.-th*th));c+=(vec3(.9,.62,.42)*pow(q,150.)*.11+a*pow(q,24.)*.9)*max(0.,nl+.1)*uGloss*2.;}else c+=sp*fr*4.*step(0.,nl);
 c*=uLC*at*s;c+=uGlow*(uKind==8?a:vC)*uFirst;
 if(uFogD>0.){float d=length(cameraWorld-vW);float f=1.-exp(-pow(d/uFogD,1.35));c=mix(c,vec3(0.),f);c+=uFog*f*uFirst;}
 gl_FragColor=vec4(c,1.);}`;
const GBUF = `precision highp float;uniform vec3 cameraWorld;uniform float uId;${ALBEDO}
layout(location=1) out vec4 o1;void main(){vec3 N=normalize(vN);if(dot(N,cameraWorld-vW)<0.)N=-N;vec3 a=albedo(N);gl_FragColor=vec4(N,length(cameraWorld-vW));o1=vec4(pow(a,vec3(.4545)),uId);}`;

export const HALF = { type: THREE.HalfFloatType };
// the working surfaces for one picture of a given size
export class Board {
  constructor(w, h, { cover = false } = {}) { this.w = w; this.h = h; this.cover = cover; const f = (n = 1, dep = false) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, count: n, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: dep, generateMipmaps: false });
    this.frame = f(1, true); this.acc = f(); this.g = f(2, true); this.g.textures.forEach(t => { t.minFilter = t.magFilter = THREE.NearestFilter; }); this.a = f(); this.b = f(); this.c = f(); }
  dispose() { for (const k of ['frame', 'acc', 'g', 'a', 'b', 'c']) this[k].dispose(); }
}
export const sheet = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false });

export class Studio {
  constructor(canvas, { shadow = 2048 } = {}) { const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); r.setPixelRatio(1); r.autoClear = false; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.debug.checkShaderErrors = !!globalThis.LAB;
    const S = this.S = shadow; this.sh = new THREE.WebGLRenderTarget(S, S, { depthTexture: new THREE.DepthTexture(S, S, THREE.UnsignedIntType) }); this.sh.depthTexture.minFilter = this.sh.depthTexture.magFilter = THREE.NearestFilter; this.id = 0; this.passes = new Map();
    this.L = { uSM: { value: new THREE.Matrix4() }, uSh: { value: this.sh.depthTexture }, uLD: { value: V(0, 1, 0) }, uLP: { value: V(0, 0, 0) }, uLC: { value: V(1, 1, 1) }, uSpot: { value: 0 }, uTexel: { value: 1 / S }, uBias: { value: 0.0012 }, uFirst: { value: 0 }, uFogD: { value: 0 }, uFog: { value: V(0, 0, 0) }, cameraWorld: { value: V(0, 0, 0) } };
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad.frustumCulled = false; this.depthMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); }
  // kinds: 0 plain 1 wood 2 plaster/stone/earth 3 cloth 4 hair 5 leaf 6 brick 7 skin 8 picture 9 roof tiles
  // what: how the painter treats it. '' normal, 'fine' small brush, 'leaf' moves in the wind, 'still' foliage that does not, 'water'
  mat(col, { kind = 0, scale = 1, gloss = 0, thin = 0, glow = null, vc = false, map = null, what = '' } = {}) { const u = { ...this.L, uCol: { value: V(...(Array.isArray(col) ? col : lin(col))) }, uKind: { value: kind }, uScale: { value: scale }, uGloss: { value: gloss }, uThin: { value: thin }, uGlow: { value: V(...(glow || [0, 0, 0])) }, uMap: { value: map }, uId: { value: (++this.id * 0.137) % 1 + { '': 0, fine: 2, leaf: 4, still: 6, water: 8 }[what] } };
    const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: LIT, side: THREE.DoubleSide, vertexColors: vc }); m.gb = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: GBUF, side: THREE.DoubleSide, vertexColors: vc, glslVersion: null }); return m; }
  glass(tint = [0.5, 0.46, 0.4], k = 1) { const u = { ...this.L, tint: { value: V(...tint) }, k: { value: k } }; const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fragmentShader: `precision highp float;uniform vec3 uLD,uLP,uLC,tint,cameraWorld;uniform float uSpot,uFirst,k;varying vec3 vN,vW;void main(){vec3 N=normalize(vN),E=normalize(cameraWorld-vW);if(dot(N,E)<0.)N=-N;vec3 L=uLD;float at=1.;if(uSpot>.5){vec3 d=uLP-vW;at=1./(dot(d,d)+.02);L=normalize(d);}float f=pow(1.-max(0.,dot(N,E)),2.6);vec3 H=normalize(L+E);float s=pow(max(0.,dot(N,H)),420.)*26.;gl_FragColor=vec4((tint*f*.55*k*uFirst+s*uLC*at*.35),1.);}` }); m.gb = null; return m; }
  // a pass over the whole picture; each program is built once and kept
  pass(frag, uniforms, target, blend = false) { let m = this.passes.get(frag); if (!m) { m = new THREE.ShaderMaterial({ uniforms: {}, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;varying vec2 v;\n${frag}`, depthTest: false, depthWrite: false, ...(blend ? { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true } : { blending: THREE.NoBlending }) }); this.passes.set(frag, m); }
    for (const k in uniforms) if (m.uniforms[k]) m.uniforms[k].value = uniforms[k].value; else { m.uniforms[k] = { value: uniforms[k].value }; m.uniformsNeedUpdate = true; } this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.qs, this.qc); }
  // P: { scene, cam, sky, lights, fog, dof, board }. Lights:
  // {type:'sun', dir, spread, col, n, box:[centre, radius]}, {type:'dome', cols:(dir)=>rgb, n, box}, {type:'lamp', p, dir, r, col, fov, n}
  // step(done) is awaited between slices; it returns how many lights to do next, or 0 to stop
  async light(P, step = null) {
    const { scene, cam, board: B, sky, lights, fog = null, dof = null } = P, r = this.r, L = this.L, sh = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400), sp = new THREE.PerspectiveCamera(120, 1, 0.03, 40), rnd = rng('light');
    const jobs = lights.flatMap(l => Array.from({ length: l.n }, (_, i) => ({ l, i }))); for (let i = jobs.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [jobs[i], jobs[j]] = [jobs[j], jobs[i]]; }
    r.setRenderTarget(B.acc); r.setClearColor(0, 0); r.clear(); const cp = cam.position.clone(), N = jobs.length, q0 = cam.quaternion.clone(), rt = V(1, 0, 0).applyQuaternion(q0), up = V(0, 1, 0).applyQuaternion(q0); let left = step ? await step(0) : 1e9;
    const set = () => { L.uFogD.value = fog ? fog.d : 0; if (fog) L.uFog.value.set(...fog.col); };
    for (let k = 0; k < N; k++) { if (left <= 0) { left = await step(k / N); if (!left) return false; } left--; set();
      const { l, i } = jobs[k], h1 = ((k * 0.7548776662) + 0.31) % 1, h2 = ((k * 0.5698402909) + 0.77) % 1, u1 = ((i + 0.5) / l.n), u2 = (i * 0.61803398875 + 0.13) % 1; let col = l.col, sc = sh, D;
      if (l.type === 'lamp') { const a = u2 * 6.283, z = u1 * 2 - 1, q = Math.sqrt(1 - z * z), p = V(l.p[0] + l.r * q * Math.cos(a), l.p[1] + l.r * z, l.p[2] + l.r * q * Math.sin(a)); D = V(...l.dir).normalize(); sc = sp; sp.fov = l.fov || 130; sp.position.copy(p); sp.up.set(Math.abs(D.y) > 0.9 ? 1 : 0, Math.abs(D.y) > 0.9 ? 0 : 1, 0); sp.lookAt(p.clone().add(D)); L.uSpot.value = 1; L.uLP.value.copy(p); L.uLD.value.copy(D); L.uBias.value = 0.0006; }
      else { if (l.type === 'sun') { D = V(...l.dir).normalize(); const t = V(0, 1, 0).cross(D).normalize(), b = D.clone().cross(t), a = u2 * 6.283, q = Math.sqrt(u1) * l.spread; D.addScaledVector(t, Math.cos(a) * q).addScaledVector(b, Math.sin(a) * q).normalize(); } else { const y = 0.04 + 0.96 * u1, q = Math.sqrt(1 - y * y), a = u2 * 6.283; D = V(q * Math.cos(a), y, q * Math.sin(a)); col = l.cols(D); }
        const [c, R] = l.box; sh.left = -R; sh.right = R; sh.top = R; sh.bottom = -R; sh.near = 0.1; sh.far = R * 6; sh.position.set(...c).addScaledVector(D, R * 3); sh.up.set(0, Math.abs(D.y) > 0.95 ? 0 : 1, Math.abs(D.y) > 0.95 ? 1 : 0); sh.lookAt(...c); L.uSpot.value = 0; L.uLD.value.copy(D); L.uBias.value = 0.0014; }
      sc.updateProjectionMatrix(); sc.updateMatrixWorld(); L.uSM.value.multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse); L.uTexel.value = 1 / this.S;
      for (const m of scene.children) m.visible = m.userData.on !== false && m.userData.cast; scene.overrideMaterial = this.depthMat; r.setRenderTarget(this.sh); r.setClearColor(0, 0); r.clear(); r.render(scene, sc); scene.overrideMaterial = null; for (const m of scene.children) m.visible = m.userData.on !== false;
      cam.position.copy(cp); cam.quaternion.copy(q0); if (dof) { const a = (k * 0.41421356 % 1) * 6.283, q = Math.sqrt((k * 0.7320508 + 0.2) % 1) * dof.r, px = B.h / (2 * dof.d * Math.tan(cam.fov * Math.PI / 360)); cam.position.addScaledVector(rt, Math.cos(a) * q).addScaledVector(up, Math.sin(a) * q); cam.setViewOffset(B.w, B.h, h1 - 0.5 - Math.cos(a) * q * px, h2 - 0.5 + Math.sin(a) * q * px, B.w, B.h); } else cam.setViewOffset(B.w, B.h, h1 - 0.5, h2 - 0.5, B.w, B.h);
      cam.updateMatrixWorld(); L.cameraWorld.value.copy(cam.position); L.uLC.value.set(col[0] / l.n * N, col[1] / l.n * N, col[2] / l.n * N); L.uFirst.value = 1;
      r.setRenderTarget(B.frame); r.setClearColor(0, 0); r.clear(); if (sky) { this.quad.material = sky; sky.uniforms.inv.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse); sky.uniforms.cam.value.copy(cam.position); r.render(this.qs, this.qc); r.clearDepth(); } r.render(scene, cam);
      this.pass('uniform sampler2D t;uniform float k;void main(){vec4 c=texture2D(t,v);gl_FragColor=vec4(min(c.rgb,vec3(40.))*k,min(c.a,1.)*k);}', { t: { value: B.frame.texture }, k: { value: 1 / N } }, B.acc, true); }
    cam.position.copy(cp); cam.quaternion.copy(q0); cam.clearViewOffset(); cam.updateMatrixWorld(); L.cameraWorld.value.copy(cp); r.setRenderTarget(B.g); r.setClearColor(0, 0); r.clear(); const keep = new Map(); for (const m of scene.children) { keep.set(m, m.material); if (m.userData.on !== false && m.material.gb) m.material = m.material.gb; else m.visible = false; } r.render(scene, cam); for (const [m, k] of keep) { m.material = k; m.visible = true; } return true; }
}
// helpers for filling a scene; every mesh says whether it throws a shadow
export function add(scene, geo, mat, p = [0, 0, 0], rot = [0, 0, 0], sc = 1, { cast = true } = {}) { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...rot); Array.isArray(sc) ? m.scale.set(...sc) : m.scale.setScalar(sc); m.userData = { cast }; m.frustumCulled = false; scene.add(m); return m; }
// many copies of one shape. Fill it with put(px,py,pz, rx,ry,rz, sx,sy,sz, r,g,b), then done()
export class Swarm {
  constructor(scene, geo, mat, max, { cast = true } = {}) { const m = this.m = new THREE.InstancedMesh(geo, mat, max); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); m.userData = { cast }; m.frustumCulled = false; scene.add(m); this.M = m.instanceMatrix.array; this.C = m.instanceColor.array; this.max = max; this.n = 0; }
  clear() { this.n = 0; }
  put(x, y, z, a, b, c, sx, sy, sz, cr, cg, cb) { if (this.n >= this.max) return; const i = this.n++, e = this.M, o = i * 16, A = Math.cos(a), B = Math.sin(a), C = Math.cos(b), D = Math.sin(b), E = Math.cos(c), F = Math.sin(c); // Euler XYZ, as three does it
    e[o] = C * E * sx; e[o + 1] = (A * F + B * E * D) * sx; e[o + 2] = (B * F - A * E * D) * sx; e[o + 3] = 0; e[o + 4] = -C * F * sy; e[o + 5] = (A * E - B * F * D) * sy; e[o + 6] = (B * E + A * F * D) * sy; e[o + 7] = 0; e[o + 8] = D * sz; e[o + 9] = -B * C * sz; e[o + 10] = A * C * sz; e[o + 11] = 0; e[o + 12] = x; e[o + 13] = y; e[o + 14] = z; e[o + 15] = 1; const q = i * 3; this.C[q] = cr; this.C[q + 1] = cg; this.C[q + 2] = cb; }
  // a flat piece whose face looks along (nx,ny,nz), turned by c around that direction
  face(x, y, z, nx, ny, nz, c, s, cr, cg, cb, sy = s) { if (this.n >= this.max) return; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; let ux = nz, uy = 0, uz = -nx, k = Math.hypot(ux, uz); if (k < 1e-4) { ux = 1; uz = 0; k = 1; } ux /= k; uz /= k; const vx = ny * uz, vy = nz * ux - nx * uz, vz = -ny * ux, A = Math.cos(c), B = Math.sin(c), i = this.n++, e = this.M, o = i * 16;
    e[o] = (ux * A + vx * B) * s; e[o + 1] = (uy * A + vy * B) * s; e[o + 2] = (uz * A + vz * B) * s; e[o + 3] = 0; e[o + 4] = (vx * A - ux * B) * sy; e[o + 5] = (vy * A - uy * B) * sy; e[o + 6] = (vz * A - uz * B) * sy; e[o + 7] = 0; e[o + 8] = nx * s; e[o + 9] = ny * s; e[o + 10] = nz * s; e[o + 11] = 0; e[o + 12] = x; e[o + 13] = y; e[o + 14] = z; e[o + 15] = 1; const q = i * 3; this.C[q] = cr; this.C[q + 1] = cg; this.C[q + 2] = cb; }
  done() { const m = this.m; m.count = this.n; m.userData.on = this.n > 0; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, this.n * 16); m.instanceMatrix.needsUpdate = true; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, this.n * 3); m.instanceColor.needsUpdate = true; return this; }
}
export function tidy(scene) { for (const m of [...scene.children]) { scene.remove(m); if (!m.geometry?.userData.keep) m.geometry?.dispose(); m.dispose?.(); for (const x of [m.material, m.material?.gb]) x?.dispose?.(); } }
// heavy shapes are made once and kept
const kept = new Map();
export const memo = (key, make) => { if (!kept.has(key)) { const g = make(); g.userData.keep = true; kept.set(key, g); } return kept.get(key); };
