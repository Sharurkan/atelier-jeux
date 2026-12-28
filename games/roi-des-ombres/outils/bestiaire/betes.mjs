// u : taille dans le jeu. tete, torse, dos : repères des couronnes, veines et pointes des ombres.
// Un monstre = un corps, une variante (vr), des couleurs, une prise de vue.
const debout = { cam: [11, 2.4, 15], vise: [0, 2.05, 0], zoom: 7.6 };
export const BETES = {
  gobelin: { u: 48, tete: [0.6, 2.62, 0, 0.38], torse: [0.1, 1.35, 0.3], dos: [-0.3, 1.7, 0], corps: 'gobelin', par: { ...debout, vise: [.15, 1.75, 0], zoom: 8.8, tex: 2, ech: 7 }, coul: { C1: '#5f9440', C2: '#d8caa0', C7: '#4a2a50', C10: '#6e4630', C9: '#8a90a8', Cg: '#c23048', Ce: '#ffd21f', Cr: '#b8ff6a' } },
  pilleur: { u: 49, tete: [0.5, 2.72, 0, 0.42], torse: [0.1, 1.35, 0.3], dos: [-0.35, 1.8, 0], corps: 'gobelin', par: { ...debout, vise: [.15, 1.75, 0], zoom: 8.8, tex: 2, ech: 7, vr: 1 }, coul: { C1: '#a8568c', C2: '#e2cfae', C7: '#2f5a44', C10: '#54362e', C9: '#a8b0c8', Cg: '#a01850', Ce: '#a6ff4a', Cr: '#ff9adf' } },
  loup: { u: 38, tete: [1.7, 2.55, 0, 0.28], torse: [0.3, 1.55, 0.4], dos: [-0.2, 2.0, 0], corps: 'loup', format: 1.5, par: { cam: [7, 2.6, 17], vise: [-.1, 1.65, 0], zoom: 8.2, tex: 1, ech: 1 }, coul: { C1: '#4d5a78', C2: '#c8ccd8', C9: '#a4b0c8', Cg: '#d8283a', Ce: '#ff3a2a', Cr: '#8ab4ff' } },
  blanc: { u: 39, tete: [1.7, 2.55, 0, 0.28], torse: [0.3, 1.55, 0.4], dos: [-0.2, 2.0, 0], corps: 'loup', format: 1.5, par: { cam: [7, 2.6, 17], vise: [-.1, 1.65, 0], zoom: 8.2, tex: 1, ech: 1, vr: 1 }, coul: { C1: '#c4d8f2', C2: '#5a7aa8', C9: '#a4b0c8', Cg: '#58c8ff', Ce: '#2aa4ff', Cr: '#a8ecff' } },
  tisseuse: { u: 33, tete: [0.75, 1.62, 0, 0.36], torse: [-1.8, 1.9, 0.8], dos: [-1.8, 2.7, 0], corps: 'araignee', format: 1.6, par: { cam: [8, 5.2, 16], vise: [-.2, 1.35, 0], zoom: 7.1, tex: 2, ech: 6 }, coul: { C1: '#5c3488', C2: '#a87ac8', Cg: '#ff5ac8', Ce: '#ff4ab8', Cr: '#d88aff' } },
  reine: { u: 41, tete: [0.9, 3.5, 0, 0.27], torse: [-1.8, 1.9, 0.8], dos: [-1.8, 2.7, 0], corps: 'araignee', format: 1.4, par: { cam: [8, 4.4, 16], vise: [-.2, 1.85, 0], zoom: 6.2, tex: 2, ech: 6, vr: 1 }, coul: { C1: '#8e1f52', C2: '#f0b850', C7: '#2a0c26', Cg: '#ffb020', Ce: '#e01030', Cr: '#ff6ab0' } },
  plainte: { u: 44, tete: [0.25, 3.4, 0, 0.4], torse: [0.1, 1.9, 0.7], dos: [-0.4, 2.5, 0], corps: 'spectre', par: { ...debout, vise: [.1, 1.95, 0], zoom: 8.2 }, coul: { C7: '#3f7fae', C8: '#a8dcf4', C2: '#cfe6f2', Cg: '#7fe0ff', Ce: '#6fe8ff', Cr: '#c0f4ff' } },
  veilleur: { u: 45, tete: [0.2, 3.4, 0, 0.42], torse: [0.1, 1.9, 0.7], dos: [-0.4, 2.5, 0], corps: 'spectre', par: { ...debout, vise: [.2, 1.95, 0], zoom: 8.2, vr: 1 }, coul: { C7: '#5a3f94', C2: '#e0d2e4', C9: '#c89a48', Cg: '#ffc84a', Ce: '#ffcf5a', Cr: '#c8a0ff' } },
  scorie: { u: 46, tete: [0.7, 3.12, 0, 0.38], torse: [0.4, 2.1, 0.6], dos: [-0.5, 3.0, 0], corps: 'golem', par: { ...debout, vise: [.1, 1.95, 0], zoom: 7.6, tex: 3, ech: 2.6, feu: 1 }, coul: { C1: '#54444a', C10: '#3a2c32', Cg: '#ff6a18', Ce: '#ffb030', Cr: '#ff8a50' } },
  colosse: { u: 41, tete: [0.7, 3.15, 0, 0.4], torse: [0.4, 2.1, 0.6], dos: [-0.5, 3.0, 0], corps: 'golem', par: { ...debout, vise: [.2, 2.75, 0], zoom: 5, tex: 3, ech: 1.9, feu: .5, vr: 1 }, coul: { C1: '#47749e', C10: '#26405e', Cg: '#5fe6ff', Ce: '#a8fbff', Cr: '#d0f8ff' } },
  garde: { u: 44, tete: [0.12, 3.7, 0, 0.3], torse: [0.4, 2.35, 0.3], dos: [-0.3, 2.8, 0], corps: 'chevalier', par: { ...debout, vise: [.05, 2.4, 0], zoom: 6.6 }, coul: { C9: '#70748e', C2: '#a88a5a', C7: '#7a2438', C10: '#2c2a3a', Ce: '#ff4a5c', Cr: '#a8a4ff' } },
  rouge: { u: 36, tete: [0.12, 3.72, 0, 0.32], torse: [0.4, 2.35, 0.3], dos: [-0.3, 2.8, 0], corps: 'chevalier', par: { ...debout, vise: [.3, 2.75, 0], zoom: 5.1, vr: 1 }, coul: { C9: '#a81830', C2: '#f0b050', C7: '#4a0c1e', C10: '#241420', Cg: '#ff7a20', Ce: '#ffd860', Cr: '#ff7a6a' } },
  cendre: { u: 42, tete: [0.36, 3.62, 0, 0.28], torse: [0.4, 2.5, 0.3], dos: [-0.35, 2.9, 0], corps: 'demon', par: { ...debout, vise: [-.1, 2.25, 0], zoom: 6.8, tex: 3, ech: 3.6, feu: .9 }, coul: { C1: '#6e2422', C2: '#e0b070', C7: '#3a1420', C8: '#6a1a24', C10: '#3c2228', Cg: '#ff9a28', Ce: '#ffd830', Cr: '#ff8a4a' } },
  seigneur: { u: 34, tete: [0.42, 3.8, 0, 0.33], torse: [0.45, 2.5, 0.35], dos: [-0.4, 2.9, 0], corps: 'demon', par: { ...debout, vise: [.1, 2.95, 0], zoom: 4.9, tex: 3, ech: 3, feu: 1, vr: 1 }, coul: { C1: '#5e1812', C2: '#f0c868', C7: '#2a0c16', C8: '#7a1c14', C9: '#4a3040', Cg: '#ffb020', Ce: '#fff080', Cr: '#ffb050' } },
  vide: { u: 42, tete: [0.36, 3.62, 0, 0.28], torse: [0.4, 2.4, 0.2], dos: [-0.35, 2.9, 0], corps: 'demon', par: { ...debout, vise: [-.1, 2.1, 0], zoom: 7.6, tex: 2, ech: 5, vr: 2 }, coul: { C1: '#3a3494', C2: '#9a90e8', C7: '#181040', C10: '#201848', Cg: '#3ff0e0', Ce: '#6ffff0', Cr: '#6fc8ff' } },
  ver: { u: 24, tete: [-0.35, 0.85, 0, 0.42], torse: [-1.4, -2.2, 0.7], dos: [-2.2, -0.8, 0],
    format: 1.15, pied: [-1.9, -4.5, 0], par: { cam: [3.4, -1.6, 19.5], vise: [-2.75, -.75, 0], zoom: 3.75, tex: 0 }, poses: [{ jaw: .3 }, { jaw: .85 }],
    coul: { C1: '#1f6f88', C2: '#e8c878', C7: '#c0702c', C8: '#d8b070', Cg: '#ffa030', Ce: '#ffd83a', Cr: '#7fe8ff' },
    sculpt: (lis) => {
      let s = lis('../dragon/entier.glsl'); const r = (a, b) => { if (s.split(a).length !== 2) console.log('ver : introuvable', a); s = s.replace(a, b); };
      // grosse tête de jeune, cornes courtes, ailes plus petites
      s = s.replaceAll('1.3-vec3(.18,.02,0)', '1.62-vec3(.18,.02,0)'); r('c1.x*1.3', 'c1.x*1.62'); r('c2.x*1.3', 'c2.x*1.62'); r('-3.1;', '-3.7;');
      r('vec3(-1.3,.6,.66),vec3(-1.95,.58,.7),vec3(-2.2,1.4,.5));float w2=mix(.135', 'vec3(-.55,.52,.52),vec3(-.8,.62,.58),vec3(-1.0,.95,.5));float w2=mix(.135'); r('vec3(-.72,.62,.62),vec3(-1.3,.6,.66))', 'vec3(-.35,.45,.42),vec3(-.55,.52,.52))');
      r('vec3(-.8,.12,.75),vec3(-1.4,.42,.86)', 'vec3(-.5,.1,.62),vec3(-.8,.22,.7)');
      r('vec2 nh=bez(p,vec3(1.08,.2,0),vec3(1.12,.42,0),vec3(.9,.56,0))', 'vec2 nh=bez(p,vec3(1.1,.18,0),vec3(1.12,.25,0),vec3(1.05,.32,0))');
      r('if(ba<.4)r=U(r,aile(p));', 'if(ba<.4){vec3 E=vec3(-2.35,-1.75,0);vec2 a=aile((p-E)/.74+E);r=U(r,vec2(a.x*.74,a.y));}');
      // crête de peau le long du cou et du dos
      r(' return U(r,vec2(e,2.));\n}\n\nfloat patte', ' {vec3 a=bp(N0,N1,N2,n.y),g=normalize(mix(N1-N0,N2-N1,n.y)),u=vec3(g.y,-g.x,0.);float h=dot(p-a,u),l=1.15+.5*sin(n.y*3.1)-.28*abs(sin(n.y*16.));float m=max(max(abs(p.z)-.03,h-l),-h);m=max(m,max(.06-n.y,n.y-.97));r=U(r,vec2(m*.55,7.));}\n return r;\n}\n\nfloat patte');
      return s;
    },
  },
  // Le Roi creux, maître du donjon : le spectre, une couronne, des côtes et un éventail d'épées dans le dos.
  creux: { u: 38, tete: [0.25, 3.75, 0, 0.42], torse: [0.1, 1.9, 0.7], dos: [-0.4, 2.5, 0], corps: 'spectre', format: 1.3, par: { ...debout, vise: [.05, 2.85, 0], zoom: 5.2, feu: .4 },
    coul: { C7: '#463a7c', C8: '#efe4c8', C2: '#e8d9b4', C9: '#d8a840', C10: '#1c1418', Cg: '#4affa0', Ce: '#8dffb0', Cr: '#8dffc0' },
    sculpt: (lis) => {
      let s = lis('spectre.glsl'); const r = (a, b) => { if (s.split(a).length !== 2) console.log('creux : introuvable', a); s = s.replace(a, b); };
      r('r=U(r,vec2(s,11.));', `
  float o=max(abs(h.y-.5+.12*h.x)-.07,abs(length(h.xz+vec2(.02,0))-.43)-.035);
  for(int i=0;i<9;i++){float a=float(i)*.698+.35,l=(i%2==0)?.85:.45;vec3 u=vec3(cos(a),0,sin(a)),B=vec3(-.02,.52-.12*u.x,0)+u*.43;o=min(o,cone(h,B,B+u*.14+vec3(0,l,0),.085,.006));o=min(o,length(h-B-u*.03)-.06);}
  r=U(r,vec2(o*.8,9.));
  float gg=length(h-vec3(.46,.5,0))-.085;r=U(r,vec2(gg,11.));
  // épaules d'or et côtes
  float e2=1e3;for(int i=0;i<3;i++){float k=float(i);e2=min(e2,cone(q,vec3(-.05-.08*k,2.32-.12*k,.5+.12*k),vec3(-.3-.1*k,2.75-.22*k,1.0+.25*k),.12,.005));}r=U(r,vec2(e2*.85,9.));
  // éventail d'épées
  for(int i=0;i<7;i++){float a=(float(i)-3.)*.42;vec3 S=normalize(vec3(-.8,0,.6)),u=vec3(0,cos(a),0)+S*sin(a),O=vec3(-.2,2.5,-.75);vec3 v=p-O;float t=dot(v,u);vec3 n=normalize(cross(u,S.zyx*vec3(-1,1,1)));vec3 w3=normalize(vec3(0,-sin(a),0)+S*cos(a)),nn=cross(u,w3);
   float L=(i==3)?3.0:(i%2==0?2.75:2.45),x=dot(v,w3),z=dot(v,nn),lg=.15*(1.-smoothstep(L-.55,L,t));
   float bl=max(max(abs(x)+abs(z)*2.2-lg,1.45-t),t-L);r=U(r,vec2(bl*.6,9.));r=U(r,vec2(max(max(abs(x)-.022,abs(z)-.075),max(1.6-t,t-L+.7))*.8,11.));
   r=U(r,vec2(max(max(abs(x)-.27,abs(z)-.06),abs(t-1.42)-.05),2.));r=U(r,vec2(max(length(vec2(x,z))-.05,abs(t-1.2)-.2),10.));}`);
      return lis('lib.glsl') + s + lis('fin.glsl');
    } },
};
