// Monstres dessinés en contours, gonflés en volume puis éclairés et encrés par anime.glsl.
// node pantin.mjs id,id [dossier] : sort <id>-0.png, <id>-1.png et <id>.json, comme rendre.mjs
import { chromium } from 'playwright'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { dirname } from 'node:path'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp';
import { PANTINS } from './pantins.mjs'; import { lisse } from './lisse.mjs';
const D = dirname(fileURLToPath(import.meta.url)) + '/'; const [,, ids, dos = 's', E = '5'] = process.argv; mkdirSync(dos, { recursive: true }); const ech = +E;
setTimeout(() => { console.log('délai dépassé'); process.exit(1); }, 110000);
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
// os : { nom: { p: parent, c: [x, y], r: [repos, attaque] en degrés, d: [[dx, dy], [dx, dy]], k: [1, 1] } }
function place(B, os, pose, P) { if (typeof os === 'function') return os(P).reduce((s, [n, k]) => { const q = place(B, n, pose, P); return [s[0] + q[0] * k, s[1] + q[1] * k]; }, [0, 0]); // une peau tendue entre plusieurs os
  let q = [...P]; while (os) { const o = B.os[os]; const a = (o.r?.[pose] ?? 0) * Math.PI / 180, k = o.k?.[pose] ?? 1, [dx, dy] = o.d?.[pose] ?? [0, 0]; const x = (q[0] - o.c[0]) * k, y = (q[1] - o.c[1]) * k; q[0] = o.c[0] + x * Math.cos(a) - y * Math.sin(a) + dx; q[1] = o.c[1] + x * Math.sin(a) + y * Math.cos(a) + dy; os = o.p; } return q; }
const f1 = (x) => x.toFixed(2);
function glsl(B, pose) {
  let G = '', H = 'float H(int i,vec2 p){', id = 0, mats = [], peint = '', traits = '', omb = '';
  const poly = (nom, Q, marge = 1) => { const n = Q.length, xs = Q.map((q) => q[0]), ys = Q.map((q) => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, hx = (Math.max(...xs) - Math.min(...xs)) / 2, hy = (Math.max(...ys) - Math.min(...ys)) / 2;
    G += `const vec2 P${nom}[${n}]=vec2[${n}](${Q.map((q) => `vec2(${f1(q[0])},${f1(q[1])})`).join(',')});\nfloat ${nom}(vec2 p){vec2 b=abs(p-vec2(${f1(cx)},${f1(cy)}))-vec2(${f1(hx)},${f1(hy)});if(max(b.x,b.y)>${f1(marge)})return max(b.x,b.y);float d=1e9,s=1.;for(int i=0,j=${n - 1};i<${n};j=i,i++){vec2 e=P${nom}[j]-P${nom}[i],w=p-P${nom}[i];vec2 v=w-e*clamp(dot(w,e)/max(dot(e,e),1e-6),0.,1.);d=min(d,dot(v,v));bvec3 k=bvec3(p.y>=P${nom}[i].y,p.y<P${nom}[j].y,e.x*w.y>e.y*w.x);if(all(k)||all(not(k)))s=-s;}return s*sqrt(d);}\n`; };
  const ligne = (Q, l) => { let s = '1e3'; for (let i = 0; i < Q.length - 1; i++) { const u = (i + .5) / (Q.length - 1), w = l * Math.sin(Math.PI * Math.min(1, .12 + u * .95)) ; s = `min(${s},sg(p,vec2(${f1(Q[i][0])},${f1(Q[i][1])}),vec2(${f1(Q[i + 1][0])},${f1(Q[i + 1][1])}))-${f1(Math.max(.1, w))})`; } return s; };
  const parts = B.parts(pose); const num = {};
  for (const q of parts) {
    const T = (L, f = true, os = q.o) => lisse(L.map((a) => { const b = place(B, os, pose, a); return a.length > 2 ? [...b, 1] : b; }), f);
    if (q.dents) { // [base gauche, base droite, pointe]
      for (const t of q.dents) { poly('A' + id, t.map((a) => place(B, q.o, pose, a))); H += `if(i==${id}){float d=A${id}(p);return d>0.?-1e3:${f1(q.z)}+min(-d,2.);}`; mats.push(q.m ?? 3); id++; } continue; }
    if (q.f) { // plusieurs contours fondus en une seule peau, sans trait entre eux
      const k = f1(q.fk ?? 14); poly(`F${id}_0`, T(q.c), 30); q.f.forEach((e, j) => poly(`F${id}_${j + 1}`, T(e.c, true, e.o), 30));
      G += `float A${id}(vec2 p){float d=F${id}_0(p),e,h;${q.f.map((e, j) => `e=F${id}_${j + 1}(p);h=max(${k}-abs(d-e),0.)/${k};d=min(d,e)-h*h*${k}*.25;`).join('')}return d;}\n`;
    } else poly('A' + id, T(q.c)); const w = q.w ?? 14, t = q.t ?? 10;
    let bo = ''; for (const [x, y, rx, ry, h, os] of q.b ?? []) { const c = place(B, os ?? q.o, pose, [x, y]); bo += `{vec2 e=(p-vec2(${f1(c[0])},${f1(c[1])}))/vec2(${f1(rx)},${f1(ry)});h+=${f1(h)}*sqrt(max(1.-dot(e,e),0.));}`; }
    H += `if(i==${id}){float d=A${id}(p);if(d>0.)return -1e3;float k=1.-min(-d/${f1(w)},1.);float h=${f1(q.z)}+${f1(t)}*sqrt(1.-k*k);${bo}return h;}`;
    if (q.n) num[q.n] = id;
    (q.p ?? []).forEach((e, j) => { const nom = `B${id}_${j}`; poly(nom, T(e.c, true, e.o)); if (e.oeil) { const [x, y] = place(B, e.o ?? q.o, pose, e.oeil); peint += `if(id==${id}&&${nom}(p)<0.){m=4.;o2.yzw=vec3((p-vec2(${f1(x)},${f1(y)}))/${f1(e.r ?? 6)},1.);}`; } else peint += `if(id==${id}&&${nom}(p)<0.)m=${f1(e.m)};`; });
    (q.s ?? []).forEach((e, j) => { const nom = `S${id}_${j}`; poly(nom, T(e)); omb += `if(id==${id}&&${nom}(p)<0.)som=1.;`; });
    for (const e of q.l ?? []) traits += `if(id==${id})li=min(li,${ligne(e.c ? T(e.c, false, e.o) : T(e, false), e.l ?? 1)});`;
    for (const e of q.v ?? []) peint += `if(id==${id}&&${ligne(T(e, false), e.l ?? 1.6)}<0.)m=11.;`; // veines lumineuses
    mats.push(q.m ?? 1); id++;
  }
  H += 'return -1e3;}';
  return { n: id, s: `#version 300 es\nprecision highp float;precision highp int;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;uniform vec2 R;uniform vec4 vue;\n${G}${H}\nconst float M[${id}]=float[${id}](${mats.map(f1).join(',')});float sg(vec2 p,vec2 a,vec2 b){vec2 e=b-a,w=p-a;return length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.));}
void main(){vec2 p=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);float h=-1e3;int id=-1;for(int i=0;i<${id};i++){float x=H(i,p);if(x>h){h=x;id=i;}}
 o0=vec4(0,0,0,99);o1=vec4(0);o2=vec4(0);if(id<0||h<-900.)return;float m=M[id];
 vec2 g=vec2(0);float W=0.;for(int i=0;i<16;i++){float t=float(i)*2.39996,r=.8+3.2*sqrt(float(i)/16.);vec2 v=vec2(cos(t),sin(t));float x=H(id,p+v*r);if(x<-900.)x=h-r*.9;g+=v*(x-h)/r;W+=.5;}g/=W;vec3 n=normalize(vec3(-g,1.));
 ${peint}
 float li=1e3,som=0.;${traits}${omb}
 o0=vec4(n,-h/75.);o1=vec4(m,som,float(id),1.);o2.x=li<0.?1.:0.;}` };
}
// seconde passe : ombres portées et creux, lus dans la carte des hauteurs
const PASSE2 = `#version 300 es
precision highp float;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;uniform sampler2D G0,G1,G2;uniform vec2 R;uniform vec4 vue;
float h(vec2 q){return -texelFetch(G0,ivec2(clamp(q,vec2(0),R-1.)),0).w*75.;}float hs(vec2 q){float z=h(q);return z<-900.?-1e3:z;}
void main(){vec2 p=gl_FragCoord.xy;o0=texelFetch(G0,ivec2(p),0);o1=texelFetch(G1,ivec2(p),0);o2=texelFetch(G2,ivec2(p),0);if(o1.x==0.)return;float e=R.x/vue.z,z=h(p);vec3 n=o0.xyz;vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=1.;
 for(int i=1;i<40;i++){float t=float(i)*1.1;vec2 q=p+vec2(l.x,-l.y)*t*e;if(hs(q)>z+l.z*t*1.15+1.2){sh=0.;break;}}
 float A=0.;for(int i=0;i<40;i++){float f=float(i)+.5,t=f*2.39996,r=sqrt(f/40.)*13.;float d=hs(p+vec2(cos(t),sin(t))*r*e)-z;A+=clamp(d/r-.25,0.,1.);}A=clamp(1.-A/40.*2.6,0.,1.);
 float som=o1.y;vec3 vr=vec3(0,0,1);float sp=pow(max(dot(reflect(-vr,n),l),0.),10.)*sh;vec4 b=o1;o1=vec4(b.x,som>.5?-.3:max(key,0.)*sh,A,1.);
 if(b.x!=4.)o2=vec4(o2.x,sp,b.x==9.?.5-.5*n.y:.5,b.x==13.?(1.-n.z)*1.6:0.);}`;
const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
await Promise.all(ids.split(',').map(async (id) => {
  const B = PANTINS[id], v = B.vue, W = Math.round(v[2] * ech), Ha = Math.round(v[3] * ech);
  const p = await b.newPage({ viewport: { width: W, height: Ha } }); p.on('console', (m) => console.log(id, m.text().slice(0, 600))); p.on('pageerror', (e) => console.log(id, 'ERR', e.message));
  await p.setContent(`<body style="margin:0;background:transparent"><canvas id=c width=${W} height=${Ha} style="display:block"></canvas>`);
  const par = { vue: v, feu: 0, pantin: 1 }; for (const [k, x] of Object.entries({ C1: '#666666', C2: '#c9b8c8', C7: '#3a2a60', C8: '#70508a', C9: '#7a7f9c', C10: '#4a3038', Cg: '#b060ff', Ce: '#ff4040', Cr: '#8a5aff', ...B.coul })) par[k] = hex(x);
  await p.evaluate(({ s2, st, W, H, par }) => {
    const g = document.getElementById('c').getContext('webgl2', { preserveDrawingBuffer: true }); g.getExtension('EXT_color_buffer_float');
    const V = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}';
    const mk = (f) => { const P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, V], [g.FRAGMENT_SHADER, f]]) { const S = g.createShader(t); g.shaderSource(S, s); g.compileShader(S); if (!g.getShaderParameter(S, g.COMPILE_STATUS)) console.log(g.getShaderInfoLog(S)); g.attachShader(P, S); } g.bindAttribLocation(P, 0, 'a'); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) console.log('lien', g.getProgramInfoLog(P)); return P; };
    const q = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, q); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    const cible = () => { const F = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, F); const T = [0, 1, 2].map((i) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, W, H); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0); return t; }); g.drawBuffers([0, 1, 2].map((i) => g.COLOR_ATTACHMENT0 + i)); return { F, T }; };
    const X = cible(), Y = cible(), P2 = mk(s2), P3 = mk(st); g.viewport(0, 0, W, H);
    const passe = (P, F, T) => { g.bindFramebuffer(g.FRAMEBUFFER, F); g.useProgram(P); g.uniform2f(g.getUniformLocation(P, 'R'), W, H); for (const [k, v] of Object.entries(par)) { const l = g.getUniformLocation(P, k); if (l) Array.isArray(v) ? g['uniform' + v.length + 'fv'](l, v) : g.uniform1f(l, v); } T?.forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(g.getUniformLocation(P, 'G' + i), i); }); g.enable(g.SCISSOR_TEST); for (let y = 0; y < H; y += 120) { g.scissor(0, y, W, 120); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); } g.disable(g.SCISSOR_TEST); };
    window.dessine = (s1) => { passe(mk(s1), X.F, null); passe(P2, Y.F, X.T); passe(P3, null, Y.T); const e = g.getError(); if (e) console.log('gl', e); };
  }, { s2: PASSE2, st: readFileSync(D + 'anime.glsl', 'utf8'), W, H: Ha, par });
  const yeux = [], M = (q) => [W - (q[0] - v[0]) * ech, (q[1] - v[1]) * ech];
  for (const pose of [0, 1]) { await p.evaluate((s) => window.dessine(s), glsl(B, pose).s); const o = await p.screenshot({ omitBackground: true }); await sharp(o).flop().png().toFile(`${dos}/${id}-${pose}.png`); yeux[pose] = B.yeux.map(([x, y, r, os]) => [...M(place(B, os, pose, [x, y])), r * ech * 2]); }
  const R = (q, os, pose = 0) => M(place(B, os, pose, q));
  writeFileSync(`${dos}/${id}.json`, JSON.stringify({ pied: M(B.pied), yeux, w: W, h: Ha, tete: R(B.tete, B.osTete), teteA: R(B.tete, B.osTete, 1), torse: M(B.torse), dos: M(B.dos), ech }));
  // le film (poses-<id>.mjs) : mêmes fichiers que sculpteur.mjs
  const film = await import(`./poses-${id}.mjs`).then((m) => m.film(B), () => null);
  if (film) { const J = {}; for (const [nom, poses] of Object.entries(film)) { J[nom] = []; for (const [i, os] of poses.entries()) { const A = { ...B, os }; await p.evaluate((s) => window.dessine(s), glsl(A, 0).s); await sharp(await p.screenshot({ omitBackground: true })).flop().png().toFile(`${dos}/${id}-${nom}${i}.png`); let t = 0; for (let o = B.osTete; o; o = os[o].p) t += os[o].r?.[0] ?? 0; J[nom].push({ yeux: B.yeux.map(([x, y, r, o]) => [...M(place(A, o, 0, [x, y])), r * ech * 2]), tete: M(place(A, B.osTete, 0, B.tete)), dos: M(place(A, 'corps', 0, B.dos)), tour: t * Math.PI / 180 }); } } writeFileSync(`${dos}/${id}-film.json`, JSON.stringify(J)); }
  await p.close();
}));
process.exit(0);
