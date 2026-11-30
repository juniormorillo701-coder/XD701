import * as THREE from 'three';
export { THREE };

const Q = new URLSearchParams(location.search);
export const W = +(Q.get('w') || 720), H = +(Q.get('h') || 1280), PR = +(Q.get('pr') || 1);

// ---------- helpers ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeIO = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const ramp = (t, a, b) => ease((t - a) / (b - a));
export function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// toon gradient (3 bands)
const gdata = new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 255, 255, 255, 255]);
const grad = new THREE.DataTexture(gdata, 3, 1, THREE.RGBAFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.generateMipmaps = false; grad.needsUpdate = true;
const matCache = {};
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!o.map && matCache[key]) return matCache[key];
  const m = new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o });
  if (!o.map) matCache[key] = m; return m;
}
export const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.redraw = (fn) => { ctx.clearRect(0, 0, w, h); fn(ctx, w, h); t.needsUpdate = true; };
  return t;
}

export function mesh(geo, m, parent, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true;
  if (parent) parent.add(o); return o;
}
export const box = (p, w, h, d, c, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'object' ? c : mat(c), p, x, y, z);
export const cyl = (p, rt, rb, h, c, x, y, z, seg = 32) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof c === 'object' ? c : mat(c), p, x, y, z);
export const sph = (p, r, c, x, y, z) => mesh(new THREE.SphereGeometry(r, 32, 20), typeof c === 'object' ? c : mat(c), p, x, y, z);
export const cap = (p, r, l, c, x, y, z) => mesh(new THREE.CapsuleGeometry(r, l, 8, 20), typeof c === 'object' ? c : mat(c), p, x, y, z);

// ---------- renderer with outline post ----------
export function init({ sky = [[0.06, 0.07, 0.2], [0.18, 0.2, 0.42]] } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(PR); renderer.setSize(W, H);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 400);
  const bw = Math.round(W * PR), bh = Math.round(H * PR);
  const depthTex = new THREE.DepthTexture(bw, bh); depthTex.type = THREE.FloatType;
  const rtC = new THREE.WebGLRenderTarget(bw, bh, { depthTexture: depthTex, samples: 0 });
  const rtN = new THREE.WebGLRenderTarget(bw, bh);
  const nMat = new THREE.MeshNormalMaterial();
  const post = new THREE.ShaderMaterial({
    uniforms: { tC: { value: rtC.texture }, tN: { value: rtN.texture }, tD: { value: depthTex }, res: { value: new THREE.Vector2(bw, bh) },
      near: { value: camera.near }, far: { value: camera.far }, thick: { value: 2.2 * PR }, lineCol: { value: new THREE.Color(0x15131f) }, fade: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `varying vec2 vUv; uniform sampler2D tC,tN,tD; uniform vec2 res; uniform float near,far,thick,fade; uniform vec3 lineCol;
      float lin(vec2 uv){ float d=texture2D(tD,uv).x; float z=d*2.-1.; return 2.*near*far/(far+near-z*(far-near)); }
      vec3 nor(vec2 uv){ return texture2D(tN,uv).rgb*2.-1.; }
      vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-0.055, step(0.0031308,c)); }
      void main(){
        vec3 c=texture2D(tC,vUv).rgb;
        float d0=lin(vUv); vec3 n0=nor(vUv);
        float de=0., ne=0.;
        vec2 o[8]; o[0]=vec2(1,0);o[1]=vec2(-1,0);o[2]=vec2(0,1);o[3]=vec2(0,-1);o[4]=vec2(.7,.7);o[5]=vec2(-.7,.7);o[6]=vec2(.7,-.7);o[7]=vec2(-.7,-.7);
        for(int i=0;i<8;i++){ vec2 uv=vUv+o[i]*thick/res; float d=lin(uv); de=max(de,(d-d0)/d0); ne=max(ne,distance(nor(uv),n0)); }
        float e=max(smoothstep(0.04,0.09,de), smoothstep(0.45,0.75,ne));
        c=mix(c,lineCol,e*0.95);
        gl_FragColor=vec4(toSRGB(c)*fade,1.);
      }`, depthTest: false, depthWrite: false });
  const fsScene = new THREE.Scene(); const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  fsScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
  // sky dome follows camera
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(...sky[0]) }, bot: { value: new THREE.Color(...sky[1]) } },
    vertexShader: `varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vP; uniform vec3 top,bot; void main(){ float t=smoothstep(-0.05,0.5,vP.y); gl_FragColor=vec4(mix(bot,top,t),1.); }` });
  const skyM = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), skyMat); skyM.renderOrder = -1; scene.add(skyM);
  function render() {
    skyM.position.copy(camera.position);
    post.uniforms.near.value = camera.near; post.uniforms.far.value = camera.far;
    renderer.setRenderTarget(rtC); renderer.render(scene, camera);
    skyM.visible = false; scene.overrideMaterial = nMat; GLOWS.forEach(g => { g.userData.v = g.visible; g.visible = false; });
    const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
    renderer.setRenderTarget(rtN); renderer.setClearColor(0x8080ff, 1); renderer.render(scene, camera); renderer.setClearColor(0x000000, 1);
    renderer.shadowMap.enabled = sm; scene.overrideMaterial = null; skyM.visible = true; GLOWS.forEach(g => g.visible = g.userData.v);
    renderer.setRenderTarget(null); renderer.render(fsScene, fsCam);
  }
  return { renderer, scene, camera, render, post, skyMat };
}

export function look(camera, p, t, fov) { camera.position.copy(p); camera.lookAt(t); if (fov && camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } }
export const lerpV = (a, b, t) => a.clone().lerp(b, t);

// ---------- characters ----------
const Z = new THREE.Vector3(0, 0, 1);
function onHead(head, R, m, yaw, pitch, out = 1.0) {
  const n = v3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  m.position.copy(n.clone().multiplyScalar(R * out)); m.quaternion.setFromUnitVectors(Z, n); head.add(m); return m;
}
function disc(r, c, sy = 1) { const g = new THREE.CircleGeometry(r, 28); g.scale(1, sy, 1); return new THREE.Mesh(g, basic(c)); }

export function makeChar(o = {}) {
  const g = new THREE.Group(); const j = {}; g.userData.j = j;
  const kid = !!o.kid;
  const skin = mat(o.skin || 0xf0c39a), top = mat(o.top || 0x6a7fb0), pants = mat(o.pants || 0x34405e), shoe = mat(o.shoes || 0x8a2e2e), hairM = mat(o.hair || 0x5a3a22);
  const legL = kid ? 0.34 : 0.5, legR = kid ? 0.06 : 0.075;
  j.hips = new THREE.Group(); j.hips.position.y = legL + 0.06; g.add(j.hips);
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * (kid ? 0.07 : 0.095), 0, 0); j.hips.add(hip);
    cap(hip, legR, legL / 2 - legR, o.dress ? skin : pants, 0, -legL / 4, 0);
    const knee = new THREE.Group(); knee.position.y = -legL / 2; hip.add(knee);
    cap(knee, legR * 0.95, legL / 2 - legR, (o.dress || o.shorts) ? skin : pants, 0, -legL / 4, 0);
    const sh = sph(knee, 1, shoe, 0, -legL / 2 + 0.01, 0.035); sh.scale.set(legR * 1.35, legR * 0.85, legR * 2.0);
    j[s < 0 ? 'lHip' : 'rHip'] = hip; j[s < 0 ? 'lKnee' : 'rKnee'] = knee;
  }
  j.torso = new THREE.Group(); j.hips.add(j.torso);
  const tw = kid ? 0.13 : 0.18, th = kid ? 0.16 : 0.24;
  j.body = cap(j.torso, tw, th, top, 0, tw + th / 2 - 0.04, 0); j.body.scale.z = 0.8;
  if (o.belly) { const b = sph(j.torso, tw * 0.95, top, 0, tw + 0.02, 0.05); b.scale.set(1, 0.9, 0.8); j.bellyM = b; }
  if (o.dress) { const d = cyl(j.torso, tw * 0.9, tw * 1.75, 0.24, mat(o.dress), 0, -0.02, 0); j.skirt = d; }
  if (o.collar) { for (const s of [-1, 1]) { const c = box(j.torso, 0.09, 0.012, 0.07, mat(o.collar), s * 0.05, tw * 2 + th - 0.1, tw * 0.62); c.rotation.set(-0.5, s * 0.4, s * 0.5); } }
  if (o.hood) { const hd = mesh(new THREE.TorusGeometry(tw * 0.75, 0.04, 10, 24), mat(o.hood), j.torso, 0, tw * 2 + th - 0.07, -0.02); hd.rotation.x = Math.PI / 2; }
  const neckY = tw * 2 + th - 0.04;
  // arms
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * (tw + 0.025), neckY - 0.07, 0); j.torso.add(sh);
    const al = kid ? 0.13 : 0.18, ar = kid ? 0.045 : 0.058;
    cap(sh, ar, al - ar, top, 0, -al / 2, 0);
    const el = new THREE.Group(); el.position.y = -al; sh.add(el);
    cap(el, ar * 0.95, al - ar, o.shortSleeve ? skin : top, 0, -al / 2, 0);
    const hand = sph(el, ar * 1.15, skin, 0, -al - 0.01, 0);
    sh.rotation.z = s * 0.12;
    j[s < 0 ? 'lSh' : 'rSh'] = sh; j[s < 0 ? 'lEl' : 'rEl'] = el; j[s < 0 ? 'lHand' : 'rHand'] = hand;
  }
  // head
  const R = kid ? 0.25 : 0.26;
  j.neck = new THREE.Group(); j.neck.position.y = neckY; j.torso.add(j.neck);
  j.head = new THREE.Group(); j.head.position.y = R * 0.92; j.neck.add(j.head);
  const hs = sph(j.head, R, skin, 0, 0, 0); hs.scale.set(1, 1.03, 0.96);
  sph(j.head, R * 0.18, skin, -R, -0.01, 0); sph(j.head, R * 0.18, skin, R, -0.01, 0);
  const nose = sph(j.head, R * 0.11, mat(o.nose || 0xe4ad86), 0, -R * 0.12, R * 0.98);
  j.eyes = [];
  for (const s of [-1, 1]) {
    const eg = new THREE.Group();
    if (o.smallEyes) { eg.add(disc(R * 0.075, 0x1c1a26, 1.25)); }
    else { const w = disc(R * 0.17, 0xffffff, 1.2); eg.add(w); const p = disc(R * 0.1, 0x1c1a26, 1.2); p.position.z = 0.004; p.position.y = -R * 0.02; eg.add(p); const hl = disc(R * 0.035, 0xffffff); hl.position.set(R * 0.03, R * 0.02, 0.008); eg.add(hl); eg.userData.pupil = p; }
    onHead(j.head, R, eg, s * 0.33, 0.06, 1.0); j.eyes.push(eg);
    const br = box(null, R * 0.3, R * 0.042, R * 0.04, mat(o.brow || o.hair || 0x3a2a1a));
    onHead(j.head, R, br, s * 0.33, o.smallEyes ? 0.22 : 0.34, 1.0); br.castShadow = false; br.userData.base = br.quaternion.clone();
    j[s < 0 ? 'lBrow' : 'rBrow'] = br;
  }
  // mouth: arc (frown default)
  const mg = new THREE.TorusGeometry(R * 0.14, R * 0.025, 8, 20, Math.PI * 0.75); mg.rotateZ(Math.PI * 0.125);
  j.mouth = new THREE.Mesh(mg, basic(0x4a2420)); onHead(j.head, R, j.mouth, 0, -0.42, 0.985);
  j.mouthBase = j.mouth.quaternion.clone();
  if (o.mustache) { const m = cap(null, R * 0.07, R * 0.3, mat(o.mustache), 0, 0, 0); m.rotation.z = Math.PI / 2; const mg2 = new THREE.Group(); mg2.add(m); onHead(j.head, R, mg2, 0, -0.27, 1.0); }
  if (o.beard) { const b = sph(j.head, R * 0.85, mat(o.beard), 0, -R * 0.35, R * 0.18); b.scale.set(1.05, 0.65, 0.9); }
  if (o.glasses) {
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(R * 0.2, R * 0.025, 8, 24), basic(0x2a2a30)); onHead(j.head, R, r, s * 0.33, 0.04, 1.05); }
    const brg = box(null, R * 0.16, R * 0.025, R * 0.02, basic(0x2a2a30)); onHead(j.head, R, brg, 0, 0.08, 1.04);
  }
  if (o.cheeks) for (const s of [-1, 1]) { const c = disc(R * 0.1, 0xf2a0a0); onHead(j.head, R, c, s * 0.52, -0.2, 1.0); }
  // hair
  const hr = R * 1.05;
  const hairPart = (phiS, phiL, thS, thL, rr = hr) => { const m = mesh(new THREE.SphereGeometry(rr, 32, 18, phiS, phiL, thS, thL), hairM, j.head); m.material = hairM; return m; };
  const st = o.hairStyle || 'short';
  if (st === 'old') { // bald top, side/back band
    hairPart(Math.PI * 1.05, Math.PI * 0.9, 1.0, 0.85);
    for (const s of [-1, 1]) { const pf = sph(j.head, R * 0.3, hairM, s * R * 0.86, R * 0.22, -R * 0.22); pf.scale.set(0.55, 0.75, 1.0); }
  } else if (st === 'short') {
    hairPart(0, Math.PI * 2, 0, 0.95); hairPart(Math.PI, Math.PI, 0, 1.75);
    for (let i = 0; i < 3; i++) { const tf = sph(j.head, R * 0.22, hairM, (i - 1) * R * 0.3, R * 0.8, R * 0.45); tf.scale.set(1, 0.6, 1); }
  } else if (st === 'girl' || st === 'woman') {
    hairPart(0, Math.PI * 2, 0, 1.0); hairPart(Math.PI * 0.95, Math.PI * 1.1, 0, st === 'woman' ? 2.5 : 2.45, hr * 1.02);
    for (let i = 0; i < 4; i++) { const b = sph(j.head, R * 0.2, hairM, (i - 1.5) * R * 0.32, R * 0.72, R * 0.58); b.scale.set(1.1, 0.55, 0.8); }
    if (st === 'girl') for (const s of [-1, 1]) { const p = sph(j.head, R * 0.3, hairM, s * R * 1.05, R * 0.05, -R * 0.2); p.scale.set(0.8, 1.15, 0.9); sph(j.head, R * 0.08, mat(o.ribbon || 0xe0506a), s * R * 0.9, R * 0.3, -R * 0.15); }
    if (st === 'woman') sph(j.head, R * 0.38, hairM, 0, R * 0.75, -R * 0.6);
  }
  if (kid) { j.head.scale.setScalar(1.12); }
  g.traverse(m => { if (m.isMesh && m.material && m.material.isMeshBasicMaterial) { m.castShadow = false; } });
  g.userData.R = R;
  return g;
}

// pose helpers
export function sit(c, knee = 1.5) { const j = c.userData.j; j.lHip.rotation.x = j.rHip.rotation.x = -1.5; j.lKnee.rotation.x = j.rKnee.rotation.x = knee; }
export function stand(c) { const j = c.userData.j; for (const k of ['lHip', 'rHip', 'lKnee', 'rKnee']) j[k].rotation.set(0, 0, 0); }
export function blink(c, t, period = 3.7, off = 0) {
  const ph = ((t + off) % period); const k = ph < 0.13 ? 0.12 : 1; c.userData.j.eyes.forEach(e => e.scale.y = k);
}
export function eyesClosed(c, k) { c.userData.j.eyes.forEach(e => e.scale.y = k); }
export function sadBrows(c, a = 0.35) { const j = c.userData.j; for (const [b, s] of [[j.lBrow, 1], [j.rBrow, -1]]) { b.quaternion.copy(b.userData.base); b.rotateZ(s * a); } }
export function smile(c, on) { const j = c.userData.j; j.mouth.quaternion.copy(j.mouthBase); if (on) j.mouth.rotateZ(Math.PI); j.mouth.position.y = on ? j.mouth.position.y : j.mouth.position.y; }
export function breathe(c, t, amp = 1) { const j = c.userData.j; j.torso.scale.y = 1 + Math.sin(t * 1.6) * 0.012 * amp; }

// glow sprite
export const GLOWS = [];
export function glow(color, size, opacity = 0.6) {
  const tex = canvasTex(128, 128, (x, w, h) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size); GLOWS.push(s); return s;
}

export function stars(scene, n = 300, seed = 5) {
  const r = rng(seed); const pts = [];
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, e = 0.12 + r() * 1.2; pts.push(Math.cos(a) * Math.cos(e) * 250, Math.sin(e) * 250, Math.sin(a) * Math.cos(e) * 250); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 1.6 * PR, sizeAttenuation: false, transparent: true, opacity: 0.8, depthWrite: false }));
  scene.add(p); return p;
}

// timeline helpers: map t -> {scene, line index, local time}
export async function loadTimeline(url) {
  const tl = await (await fetch(url)).json();
  tl.at = (t) => {
    let i = 0; while (i + 1 < tl.lines.length && t >= tl.lines[i + 1].s) i++;
    const L = tl.lines[i]; const next = tl.lines[i + 1];
    return { i, L, lt: t - L.s, dur: (next ? next.s : tl.total) - L.s, scene: L.scene };
  };
  tl.word = (line, k) => tl.words.filter(w => w.line === line)[k];
  return tl;
}

export function woodTex(base = '#b47a45', line = '#8e5a2e', rep = 4) {
  const t = canvasTex(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); x.strokeStyle = line; x.lineWidth = 4;
    for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke(); }
    const r = rng(3); for (let i = 0; i < 8; i++) { const sx = r() * w; x.beginPath(); x.moveTo(sx, i * 64); x.lineTo(sx, i * 64 + 64); x.stroke(); }
    x.globalAlpha = 0.12; for (let i = 0; i < 60; i++) { x.fillStyle = r() > .5 ? '#fff' : '#000'; x.fillRect(r() * w, r() * h, 40 + r() * 100, 2); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
}
export function stripeTex(a, b, rep = 6) {
  const t = canvasTex(256, 256, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b; for (let i = 0; i < 4; i++) x.fillRect(i * 64 + 26, 0, 12, h); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, 1); return t;
}
