// Injecté dans la page par snap : compte la mémoire graphique demandée par le jeu (textures, tampons, cibles de rendu).
// Estimation : l'alignement et les copies du pilote ne sont pas visibles. window.__vram() → { total, textures, geometrie } en Mo.
(() => {
  const P = window.WebGL2RenderingContext?.prototype;
  if (!P) return;
  const tailles = new Map(), G = WebGL2RenderingContext;
  // octets par pixel ; les formats compressés absents du tableau valent 1 octet (ASTC 4x4, BC7, ETC2 RGBA)
  const O = { [G.R8]: 1, [G.RG8]: 2, [G.RGB8]: 4, [G.RGBA8]: 4, [G.SRGB8]: 4, [G.SRGB8_ALPHA8]: 4, [G.RGBA16F]: 8, [G.RGB16F]: 8, [G.RG16F]: 4, [G.R16F]: 2, [G.R32F]: 4, [G.RG32F]: 8, [G.RGB32F]: 16, [G.RGBA32F]: 16,
    [G.R11F_G11F_B10F]: 4, [G.RGB10_A2]: 4, [G.DEPTH_COMPONENT16]: 2, [G.DEPTH_COMPONENT24]: 4, [G.DEPTH_COMPONENT32F]: 4, [G.DEPTH24_STENCIL8]: 4, [G.DEPTH32F_STENCIL8]: 8, [G.RGBA]: 4, [G.RGB]: 4, [G.RED]: 1, [G.RG]: 2, [G.ALPHA]: 1, [G.LUMINANCE]: 1 };
  const demi = new Set([0x8c00, 0x8c01, 0x8c02, 0x8c03, 0x8c4c, 0x8c4d, 0x83f0, 0x83f1, 0x9274, 0x9275, 0x9276, 0x9277, 0x8d64]); // un demi-octet
  const oct = (f) => O[f] ?? (demi.has(f) ? 0.5 : 1);
  const LIE = { [G.TEXTURE_2D]: G.TEXTURE_BINDING_2D, [G.TEXTURE_3D]: G.TEXTURE_BINDING_3D, [G.TEXTURE_2D_ARRAY]: G.TEXTURE_BINDING_2D_ARRAY };
  const lie = (gl, c) => gl.getParameter(LIE[c] ?? G.TEXTURE_BINDING_CUBE_MAP);
  const somme = (n, w, h, d, f, c) => { let t = 0; for (let i = 0; i < n; i++) t += Math.max(1, w >> i) * Math.max(1, h >> i) * d; return t * oct(f) * (c === G.TEXTURE_CUBE_MAP ? 6 : 1); };
  const mettre = (o, genre, octets, fixe) => { if (o) tailles.set(o, { genre, octets, fixe }); };
  const avant = (nom, fn) => { const f = P[nom]; if (f) P[nom] = function (...a) { try { fn(this, a); } catch { /* mesure seulement */ } return f.apply(this, a); }; };
  avant('texStorage2D', (gl, [c, n, f, w, h]) => mettre(lie(gl, c), 'textures', somme(n, w, h, 1, f, c), true));
  avant('texStorage3D', (gl, [c, n, f, w, h, d]) => mettre(lie(gl, c), 'textures', somme(n, w, h, d, f, c), true));
  avant('texImage2D', (gl, a) => {
    const [c, niveau, f] = a, im = a.at(-1), [w, h] = a.length > 6 ? [a[3], a[4]] : [im?.width || im?.videoWidth || 0, im?.height || im?.videoHeight || 0];
    if (niveau === 0) mettre(lie(gl, c), 'textures', w * h * oct(f) * (LIE[c] ? 1 : 6));
  });
  avant('texImage3D', (gl, [c, niveau, f, w, h, d]) => { if (niveau === 0) mettre(lie(gl, c), 'textures', w * h * d * oct(f)); });
  avant('generateMipmap', (gl, [c]) => { const t = tailles.get(lie(gl, c)); if (t && !t.mip) { t.mip = true; t.octets *= t.fixe ? 1 : 4 / 3; } });
  avant('compressedTexImage2D', (gl, [c, niveau, f, w, h]) => { const o = lie(gl, c), t = niveau ? tailles.get(o) : null, n = w * h * oct(f); if (t) t.octets += n; else mettre(o, 'textures', n); });
  avant('renderbufferStorage', (gl, [c, f, w, h]) => mettre(gl.getParameter(G.RENDERBUFFER_BINDING), 'textures', w * h * oct(f)));
  avant('renderbufferStorageMultisample', (gl, [c, n, f, w, h]) => mettre(gl.getParameter(G.RENDERBUFFER_BINDING), 'textures', Math.max(1, n) * w * h * oct(f)));
  avant('bufferData', (gl, [c, d]) => mettre(gl.getParameter(c === G.ELEMENT_ARRAY_BUFFER ? G.ELEMENT_ARRAY_BUFFER_BINDING : c === G.ARRAY_BUFFER ? G.ARRAY_BUFFER_BINDING : G.UNIFORM_BUFFER_BINDING), 'geometrie', typeof d === 'number' ? d : d?.byteLength || 0));
  for (const n of ['deleteTexture', 'deleteBuffer', 'deleteRenderbuffer']) avant(n, (gl, [o]) => tailles.delete(o));
  window.__vram = () => { const r = { textures: 0, geometrie: 0 }; for (const t of tailles.values()) r[t.genre] += t.octets; const mo = (v) => +(v / 1048576).toFixed(1); return { total: mo(r.textures + r.geometrie), textures: mo(r.textures), geometrie: mo(r.geometrie) }; };
})();
