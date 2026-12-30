// Les quinze autres armes (« Serment brisé » est dans ../arme). Lame vers le haut, garde à y = 0.
// Chacune apporte ses contours, sa forme (GLSL, remplit r) et sa peinture (GLSL, choisit m selon le morceau pt).
// C9 lame, C8 tranchant, C1 plat sombre, C7 garde et métal, C10 cuir ou bois, C2 second métal, Cg éclat, Cr contre-jour
const base = { pied: [0, 0], tete: [0, 0], torse: [0, 0], dos: [0, 0], yeux: [], par: {} };
const sym = (D) => [...D, ...D.filter((q) => q[0] > 0.5).reverse().map(([x, y, n]) => (n ? [-x, y, n] : [-x, y]))];
export const CONTOURS = {
  RI: [[-30, -440, 1], [4, -392], [20, -330], [22, -262, 1], [50, -290, 1], [40, -232], [26, -196, 1], [27, -120, 1], [56, -150, 1], [46, -84], [28, -48, 1], [28, -16, 1], [-24, -16, 1], [-23, -120], [-26, -220], [-34, -320], [-42, -390]],
  RO: [[6, -300, 1], [22, -250], [28, -206, 1], [18, -194, 1], [28, -178, 1], [31, -120], [30, -76, 1], [20, -66, 1], [31, -52, 1], [30, -16, 1], [-24, -16, 1], [-27, -120], [-24, -200], [-12, -262]],
  SE: sym([[0, -334, 1], [20, -270], [28, -200], [25, -110], [28, -16, 1]]),
  CR: [[-52, -336, 1], [-6, -296], [26, -222], [38, -130], [34, -16, 1], [-30, -16, 1], [-24, -110], [-14, -190], [-22, -266]],
  JU: sym([[0, -352, 1], [17, -302], [27, -238], [18, -172], [14, -110], [24, -52], [24, -16, 1]]),
  BR: [[-52, -426, 1], [-24, -388], [-7, -325], [8, -230], [16, -120], [16, -18, 1], [-18, -18, 1], [-18, -120], [-25, -230], [-40, -325], [-60, -396]],
  SO: sym([[0, -436, 1], [17, -384], [26, -328], [14, -282], [12, -254, 1]]),
  SA: [[8, -262, 1], [40, -290], [62, -350, 1], [60, -284], [36, -238], [8, -226, 1]],
  GI: [[4, -434, 1], [30, -372, 1], [24, -348, 1], [46, -306, 1], [35, -268, 1], [50, -212, 1], [36, -172, 1], [47, -108, 1], [33, -62, 1], [38, -16, 1], [-38, -16, 1], [-32, -80, 1], [-50, -132, 1], [-36, -190, 1], [-47, -244, 1], [-32, -292, 1], [-40, -330, 1], [-20, -376, 1]],
  OR: [[-14, -354, 1], [22, -262, 1], [7, -259, 1], [34, -168, 1], [16, -165, 1], [34, -70, 1], [25, -16, 1], [-24, -16, 1], [-12, -74, 1], [-28, -94, 1], [-10, -162, 1], [-30, -184, 1], [-14, -254, 1], [-28, -274, 1]],
  VE: [[106, -404, 1], [60, -434], [-10, -422], [-82, -372], [-132, -290], [-153, -188, 1], [-114, -264], [-62, -316], [0, -346], [60, -350], [106, -338, 1]],
  BA: [[-50, -434, 1], [-16, -384], [2, -300], [15, -180], [19, -18, 1], [-18, -18, 1], [-20, -64], [-50, -100, 1], [-24, -110], [-24, -156], [-62, -206, 1], [-28, -214], [-30, -262], [-74, -318, 1], [-38, -320], [-46, -362], [-84, -404, 1], [-54, -398]],
  TY: sym([[0, -440, 1], [26, -384], [30, -352, 1], [58, -372, 1], [46, -322, 1], [68, -300, 1], [48, -268, 1], [76, -238, 1], [52, -204, 1], [78, -168, 1], [52, -136, 1], [74, -98, 1], [50, -72, 1], [44, -16, 1]]),
  EC: [[108, -410, 1], [72, -449, 1], [42, -424], [12, -447, 1], [-12, -412], [-54, -430, 1], [-64, -384], [-110, -388, 1], [-108, -334], [-148, -314, 1], [-138, -250], [-155, -136, 1], [-108, -240], [-54, -296], [12, -326], [60, -330], [108, -316, 1]],
  NU: [[-50, -366, 1], [-4, -322], [24, -250], [32, -176, 1], [54, -196, 1], [38, -128], [32, -84, 1], [54, -96, 1], [40, -44], [26, -16, 1], [-24, -16, 1], [-16, -56], [-42, -84, 1], [-14, -100], [-8, -170], [-20, -256]],
  AU: sym([[0, -448, 1], [13, -400], [32, -350, 1], [22, -330, 1], [38, -300, 1], [20, -276], [11, -240, 1]]),
  AV: [[10, -236, 1], [54, -250], [80, -300], [86, -396, 1], [62, -330], [66, -306, 1], [48, -300], [36, -282], [10, -270, 1]],
  AW: [[8, -230, 1], [58, -222], [100, -160, 1], [62, -186], [60, -152, 1], [36, -190], [8, -204, 1]],
  DE: sym([[0, -446, 1], [24, -398], [36, -342, 1], [64, -374, 1], [56, -308], [42, -274, 1], [48, -212, 1], [82, -248, 1], [70, -174], [46, -134, 1], [50, -84, 1], [88, -116, 1], [72, -48], [46, -16, 1]]),
};
const F = (nom, ep = 12, pente = .75) => `r=U(r,vec2(plat(p,${nom}(p.xy),${ep.toFixed(1)},${pente.toFixed(2)}),9.));`;
// peinture d'une lame : le tranchant sur le bord, puis ce qu'on lui ajoute (d : distance au bord)
const lame = (nom, bord, plus = '') => `if(pt==0.){float d=-${nom}(p.xy);if(d<${bord.toFixed(1)})m=8.;else if(d<${(bord + 1.4).toFixed(1)})li=1.;${plus}}`;
const manche = (y0, y1, r = 13) => `r=U(r,vec2(fusee(p,${y0.toFixed(1)},${y1.toFixed(1)},${r.toFixed(1)}),70.));`;
const cuir = 'if(pt==3.){if(sin(p.y*.42+atan(p.z,p.x))<-.9)li=1.;}';
const tresse = 'if(pt==3.){float a=atan(p.x,p.z)*13.;vec2 l=abs(fract(vec2(p.y+a,p.y-a)/22.)-.5);if(min(l.x,l.y)<.05)li=1.;if(l.x>.28&&l.y>.28){m=8.;}}';
const barre = (l, r, y = -8) => `r=U(r,vec2(cone(vec3(abs(p.x),p.yz),vec3(0,${y}.,0),vec3(${l}.,${y}.,0),${r.toFixed(1)},${(r * .8).toFixed(1)}),27.));`;
const bague = (y, r = 16.5) => `r=U(r,vec2(max(length(p.xz)-${r.toFixed(1)},abs(p.y-${y.toFixed(1)})-5.),87.));`;
const boule = (y, r = 19) => `r=U(r,vec2(ell(p-vec3(0,${y}.,0),vec3(${r}.,${r}.,${r - 2}.)),87.));`;
const pierre = (y, l, z = 14) => `r=U(r,vec2((abs(p.x)+abs(p.y-(${y.toFixed(1)}))*.72-${l.toFixed(1)})*.7+max(abs(p.z)-${z.toFixed(1)},0.),111.));`;
const hampe = (x, y0, y1, r = 8) => `r=U(r,vec2(max(length(p.xz-vec2(${x.toFixed(1)},0))-${r.toFixed(1)},abs(p.y-(${((y0 + y1) / 2).toFixed(1)}))-${((y1 - y0) / 2).toFixed(1)}),130.));`;
const v3 = (a) => `vec3(${a.map((v) => v.toFixed(1)).join(',')})`;
// corne : suite de points, de plus en plus fine, des deux côtés
const corne = (P, r, m = 27) => `{vec3 g=vec3(abs(p.x),p.yz);float a=1e3;${P.slice(1).map((q, i) => { const n = P.length - 1, e = (k) => Math.max(0.6, r * (1 - k / n) ** 0.8).toFixed(1); return `a=smin(a,cone(g,${v3(P[i])},${v3(q)},${e(i)},${e(i + 1)}),4.);`; }).join('')}r=U(r,vec2(a,${m}.));}`;
// crâne de démon, orbites qui brûlent (os : C2, morceau 7)
const crane = (x, y, k) => `{vec3 q=(p-vec3(${x.toFixed(1)},${y.toFixed(1)},9))/${k.toFixed(2)};vec3 g=vec3(abs(q.x),q.yz);float c=ell(q-vec3(0,-10,0),vec3(21,18,16));c=smin(c,cone(g,vec3(6,-13,9),vec3(21,-21,7),7.,4.),6.);c=smin(c,cone(g,vec3(13,6,7),vec3(20,1,4),6.,5.),5.);c=smin(c,cone(q,vec3(0,2,5),vec3(0,24,9),12.5,7.5),7.);vec3 e=vec3(g.x-10.,g.y+3.+(g.x-10.)*.85,g.z-15.);c=max(c,-ell(e,vec3(8.6,4.8,9)));c=min(c,cone(g,vec3(8,22,11),vec3(9,41,12),3.6,.5));c=min(c,cone(g,vec3(3.4,27,13),vec3(3.6,36,14),2.4,.5));r=U(r,vec2(c*${(k * 0.9).toFixed(2)},142.));r=U(r,vec2(ell(e+vec3(0,0,6),vec3(8,4.4,4))*${k.toFixed(2)},111.));}`;
const os = (x, y, k) => `if(pt==7.||pt==5.){vec2 q=(p.xy-vec2(${x.toFixed(1)},${y.toFixed(1)}))/${k.toFixed(2)};if(pt==5.){if(abs(q.y)<16.&&length((q-vec2(sign(q.x)*8.,-1.5))*vec2(1.,1.4))>2.7)m=8.;}else{if(q.y>8.&&q.y<17.&&abs(abs(q.x)-2.6)<(q.y-7.)*.2)m=1.;if(abs(q.x+1.5*sin(q.y*.5))<.6&&q.y<-9.)li=1.;if(q.y>18.&&q.y<25.&&abs(fract(q.x/4.6)-.5)<.12)li=1.;}}`;
// fissures qui brûlent, et runes gravées de part et d'autre du cœur
const fissure = (d, l = 0.03, e = 3) => `{float v=abs(no2(p.xy*vec2(.075,.036)+3.)-.5);float w=${l}*(1.+${e.toFixed(1)}*smoothstep(-300.,-20.,p.y));if(d>${d.toFixed(1)}&&v<w)m=v<w*.42?11.:8.;}`;
const FORMES = {
  // la lame du Rival : os blanc et sang, l'inverse de celles du héros
  rival: [F('RI', 13, .65) + `r=U(r,vec2(ell(p-vec3(0,-8,4),vec3(24,20,18)),27.));r=U(r,vec2(ell(p-vec3(0,-8,17),vec3(12,12,8)),111.));` + corne([[12, -8, 2], [48, -24, 4], [84, -66, 2], [98, -124, 0]], 15, 42) + corne([[14, 0, 2], [48, 4, 2], [78, -18, 0]], 10, 42) + corne([[10, 6, 4], [34, 26, 4], [40, 58, 2]], 8, 42) + manche(10, 112, 13) + bague(116, 17) + corne([[4, 120, 0], [16, 140, 0], [6, 170, 0]], 9, 42),
    'if(pt==0.){float d=-RI(p.xy);float x=p.x+3.+max(0.,-p.y-250.)*.11,c=5.5*smoothstep(-425.,-290.,p.y);if(d<6.)m=8.;else if(d<7.3)li=1.;else if(abs(x-2.5*sin(p.y*.05))<c)m=11.;else if(abs(x-2.5*sin(p.y*.05))<c+1.8)li=1.;else if(x>0.)m=1.;}if(pt==5.&&abs(p.x)<2.6*(1.-abs(p.y+8.)/13.))m=1.;' + cuir],
  rouille: [F('RO', 9) + `r=U(r,vec2(bte(p-vec3(2,-8,0),vec3(33,8,11),2.),27.));` + manche(0, 104, 14) + `r=U(r,vec2(bte(p-vec3(0,110,0),vec3(17,9,15),3.),87.));`,
    lame('RO', 7, 'float q=no2(p.xy*.055)+.5*no2(p.xy*.14);if(q>.98)m=10.;else if(q>.93)li=1.;') + 'if(pt==3.){float k=fract(p.y/15.);if(k<.12)li=1.;}'],
  service: [F('SE', 11) + barre(52, 9) + `r=U(r,vec2(ell(vec3(abs(p.x)-54.,p.y+8.,p.z),vec3(11,11,10)),87.));` + manche(2, 100) + bague(8) + boule(114, 17),
    lame('SE', 8, 'if(abs(p.x)<4.5&&p.y<-40.&&p.y>-240.){m=1.;if(abs(abs(p.x)-3.8)<.8)li=1.;}') + cuir],
  croc: [F('CR', 15, .8) + `for(int i=0;i<5;i++){float a=float(i)*1.257+.4;vec3 b=vec3(cos(a)*15.,-4.,sin(a)*13.);r=U(r,vec2(cone(p,b,b*vec3(2.,1.,1.6)+vec3(0,-30.-8.*sin(a*3.),0),11.,.6),27.));}` + `r=U(r,vec2(ell(p-vec3(0,2,0),vec3(29,17,22)),27.));` + pierre(0, 11, 24) + manche(14, 104, 14) + `r=U(r,vec2(cone(p,vec3(0,108,0),vec3(-17,140,0),15.,.6),63.));`,
    'if(pt==0.){m=3.;float d=-CR(p.xy);if(abs(d-9.)<.8&&p.x>-10.)li=1.;if(d>14.&&sin(p.y*.11+p.x*.05)>.985)li=1.;if(p.y>-70.&&no2(p.xy*.09)>.58)m=2.;}' + cuir],
  jumelles: [F('JU', 11) + `vec3 g=vec3(abs(p.x),p.yz);float a=cone(g,vec3(0,-6,0),vec3(34,-14,0),10.,7.);a=smin(a,cone(g,vec3(34,-14,0),vec3(46,-52,0),7.,.6),5.);r=U(r,vec2(a,27.));` + pierre(-10, 9, 15) + manche(2, 96, 11.5) + `r=U(r,vec2(tore(p-vec3(0,118,0),17.,5.),87.));`,
    lame('JU', 7, 'float v=abs(p.x);if(v<2.4&&p.y<-36.&&p.y>-300.)m=11.;') + tresse],
  brume: [F('BR', 10, .55) + `r=U(r,vec2(max(ell(p-vec3(0,-8,0),vec3(38,7,30)),-1e3),47.));` + bague(2, 16) + manche(6, 150, 12.5) + bague(154, 15),
    'if(pt==0.){float d=-BR(p.xy);float o=10.+3.*sin(p.y*.09)+1.5*sin(p.y*.23);bool av=p.x>-1.-abs(p.y+120.)*.09-max(0.,-p.y-250.)*.06;if(av&&d<o)m=8.;else if(av&&d<o+1.3)li=1.;}' + tresse],
  soie: [F('SO', 11) + `r=U(r,vec2(plat(p,SA(vec2(abs(p.x),p.y)),8.,.7),9.));` + pierre(-246, 11, 14) + hampe(0, -240, 176, 7.5) + `r=U(r,vec2(max(length(p.xz)-12.,abs(p.y+232.)-9.),87.));` + `{float a=atan(p.z,p.x);float h=abs(mod(p.y+a*7.+22.,44.)-22.)-8.;r=U(r,vec2(max(max(length(p.xz)-10.5,h),abs(p.y+95.)-118.),42.));}` + `{vec3 q=p-vec3(16.+7.*sin(p.y*.05),0,8);q.x-=(p.y+215.)*.12;r=U(r,vec2(max(max(abs(q.x)-6.,abs(q.z)-2.),abs(p.y+165.)-52.)*.7,42.));}` + `r=U(r,vec2(cone(p,vec3(0,174,0),vec3(0,190,0),9.,2.),87.));`,
    lame('SO', 6, 'if(abs(p.x)<1.6)li=1.;')],
  givre: [F('GI', 17, .62) + `for(int i=0;i<3;i++){float k=float(i);vec3 g=vec3(abs(p.x),p.yz);r=U(r,vec2(cris(g,vec3(8,-10,0),vec3(58.+16.*k,-44.+30.*k,6.-6.*k),13.-2.*k),27.));}` + `r=U(r,vec2(cris(p,vec3(0,8,4),vec3(0,-66,17),17.),111.));` + manche(4, 116, 13.5) + `r=U(r,vec2(cris(p,vec3(0,110,0),vec3(0,158,0),19.),87.));`,
    'if(pt==0.){float d=-GI(p.xy);float f=floor((p.y+p.x*.7)/58.),e=fract((p.y+p.x*.7)/58.);float s=mod(f,2.)<.5?1.:-1.;if(d<9.)m=8.;else if(p.x*s>(e-.5)*34.)m=1.;if(abs(p.x*s-(e-.5)*34.)<.9&&d>9.)li=1.;if(e<.03&&d>4.)li=1.;}if(pt==1.&&n.x>.25)m=8.;' + cuir],
  orage: [F('OR', 11) + `vec3 g=vec3(abs(p.x),p.yz);r=U(r,vec2(cone(g,vec3(0,-8,0),vec3(40,4,0),11.,7.),27.));r=U(r,vec2(cone(g,vec3(38,4,0),vec3(58,-34,0),7.5,.6),27.));` + pierre(-8, 12, 15) + manche(4, 98, 12) + bague(102) + `r=U(r,vec2(cone(p,vec3(0,106,0),vec3(0,138,0),14.,.6),87.));`,
    lame('OR', 7, 'float s=9.*(abs(fract(p.y/92.)*2.-1.)*2.-1.);if(abs(p.x-s*.7)<2.1&&p.y<-30.&&p.y>-290.)m=11.;') + cuir],
  veuve: [F('VE', 12, .5) + hampe(88, -384, 186, 8) + `r=U(r,vec2(ell(p-vec3(88,-372,0),vec3(24,32,21)),27.));` + `for(int i=0;i<4;i++){float s=mod(float(i),2.)<.5?1.:-1.,k=float(i/2);vec3 a=vec3(88.+s*14.,-352.+24.*k,8),b=a+vec3(s*34.,-16.+16.*k,4),c=b+vec3(s*4.,42.,0);r=U(r,vec2(min(cone(p,a,b,6.,4.5),cone(p,b,c,4.5,.6)),27.));}` + `r=U(r,vec2((abs(p.x-88.)+abs(p.y+374.)*.72-12.)*.7+max(abs(p.z)-23.,0.),111.));` + `{vec3 q=p-vec3(88,40,0);r=U(r,vec2(fusee(q,-52.,52.,11.5),70.));}` + `r=U(r,vec2(cone(p,vec3(88,180,0),vec3(88,190,0),12.,2.),87.));`,
    'if(pt==0.){float d=-VE(p.xy);vec2 c=p.xy-vec2(60,-180);float a=atan(c.y,c.x);bool bas=length(c)<length(vec2(200,150))-0.&&d<13.&&VE(p.xy+normalize(c)*14.)<0.;if(bas)m=8.;else{float w=abs(fract(a*5.5)-.5);if(w<.018&&d>5.)li=1.;if(abs(fract(length(c)/20.)-.5)<.05&&d>5.&&p.x<40.)li=1.;}}if(pt==3.&&sin(p.y*.42+atan(p.z,p.x-88.))<-.9)li=1.;'],
  braise: [F('BA', 11, .6) + `r=U(r,vec2(ell(p-vec3(0,-8,3),vec3(27,17,20)),27.));r=U(r,vec2(ell(p-vec3(0,-8,16),vec3(15,9,9)),111.));` + corne([[14, -8, 0], [44, -2, 0], [60, -34, 0], [54, -66, 0]], 10) + corne([[12, 0, 4], [30, 16, 4], [36, 38, 4]], 7) + manche(8, 148, 12.5) + bague(152, 15) + corne([[4, 152, 0], [15, 168, 0], [9, 188, 0]], 7),
    'if(pt==0.)sp=0.;if(pt==0.){float d=-BA(p.xy);bool av=BA(p.xy+vec2(9.,0))>0.;if(av)m=8.;else if(BA(p.xy+vec2(10.6,0))>0.)li=1.;else{if(p.x<-20.-max(0.,-p.y-250.)*.12)m=1.;' + fissure(4, 0.028, 1.5) + '}}if(pt==5.&&abs(p.x)<3.*(1.-abs(p.y+8.)/11.))m=1.;' + tresse],
  tyran: [F('TY', 15, .7) + `for(int i=0;i<3;i++){float k=float(i);r=U(r,vec2(ell(p-vec3(0,-104.-92.*k,12),vec3(19.-2.5*k,25.-3.*k,11)),27.));r=U(r,vec2(ell(p-vec3(0,-104.-92.*k,19),vec3(12.-1.8*k,17.-2.4*k,9)),111.));}` + corne([[0, -10, 0], [52, -4, 0], [86, -34, 0], [92, -84, 0]], 21) + corne([[40, 2, 0], [68, 18, 0], [74, 48, 0]], 11) + `{vec3 g=vec3(abs(p.x),p.yz);for(int i=0;i<3;i++){float k=float(i);vec3 b=vec3(9.+15.*k,-20.+2.*k,8);r=U(r,vec2(cone(g,b,b+vec3(3,-27.+4.*k,3),6.5,.6),142.));}}` + manche(12, 104, 14) + boule(116, 17) + corne([[6, 122, 0], [20, 138, 0], [13, 168, 0]], 9),
    'if(pt==0.)sp=0.;if(pt==0.){float d=-TY(p.xy);float w=abs(p.x);if(d<6.)m=8.;else if(d<7.4)li=1.;else{if(w<20.)m=1.;' + fissure(8, 0.026, 1) + '}}if(pt==5.){float k=clamp(floor((-p.y-58.)/92.),0.,2.);vec2 e=vec2(p.x,(p.y+104.+92.*k)*.72);if(length(e)>7.4)m=8.;if(abs(p.x)<3.2*(1.-abs(p.y+104.+92.*k)/17.))m=1.;}' + cuir],
  eclipse: [F('EC', 13, .5) + crane(88, -362, 1.35) + `{vec3 g=vec3(abs(p.x-88.),p.yz);float a=cone(g,vec3(18,-382,6),vec3(42,-398,6),11.,7.);a=smin(a,cone(g,vec3(42,-398,6),vec3(46,-436,6),7.,.6),5.);r=U(r,vec2(a,27.));}` + hampe(88, -340, 176, 6) + `{vec3 q=p-vec3(88,0,0);float i=clamp(floor((q.y+318.)/21.),0.,22.);q.y-=-307.5+21.*i;float b=ell(q,vec3(12,8,12));b=smin(b,cone(vec3(abs(q.x),q.yz),vec3(7,0,0),vec3(21.-.35*i,-8,0),4.5,.6),3.);r=U(r,vec2(b*.8,142.));}` + `r=U(r,vec2(cone(p,vec3(88,164,0),vec3(88,190,0),11.,.6),27.));`,
    'if(pt==0.)sp=0.;if(pt==0.){float d=-EC(p.xy);vec2 c=p.xy-vec2(60,-170);if(d<13.&&EC(p.xy+normalize(c)*14.)<0.)m=8.;else{if(d<4.)li=1.;float g=length(p.xy-vec2(40,-120));if(abs(g-232.)<2.4&&p.x<62.)m=11.;float a=atan(p.y+120.,p.x-40.)*13.;vec2 u=vec2(fract(a)-.5,(g-254.)/22.);if(p.x<52.&&abs(u.y)<.5&&d>6.&&(abs(abs(u.x)-.22*fract(floor(a)*.37+.2))<.055||abs(u.y-.3*sin(floor(a)*2.4)+u.x*.8)<.07)&&abs(u.x)<.34)m=11.;}}' + os(88, -362, 1.35)],
  nuits: [F('NU', 12) + `r=U(r,vec2(ell(p-vec3(0,-6,3),vec3(24,17,18)),27.));r=U(r,vec2(ell(p-vec3(0,-6,15),vec3(12,10,9)),111.));` + corne([[10, -4, 0], [40, 2, 0], [56, -28, 0]], 10) + corne([[12, 2, 6], [30, 18, 6], [26, 44, 6]], 8) + manche(8, 98, 12) + bague(102, 15) + corne([[4, 104, 0], [18, 120, 0], [8, 146, 0]], 8),
    lame('NU', 6, 'else{if(p.x<4.-max(0.,-p.y-200.)*.13)m=1.;' + fissure(7, 0.036, 1) + '}') + 'if(pt==5.&&abs(p.x)<2.6*(1.-abs(p.y+6.)/11.))m=1.;' + tresse],
  aube: [F('AU', 13) + `r=U(r,vec2(plat(vec3(abs(p.x),p.yz),AV(vec2(abs(p.x),p.y)),10.,.7),9.));r=U(r,vec2(plat(vec3(abs(p.x),p.yz),AW(vec2(abs(p.x),p.y)),7.,.6),29.));` + crane(0, -240, 1.02) + corne([[14, -252, 10], [34, -262, 12], [38, -290, 12]], 8) + hampe(0, -220, 172, 8) + `for(int i=0;i<3;i++){float y=-96.+88.*float(i);r=U(r,vec2(max(length(p.xz)-13.,abs(p.y-y)-6.),87.));vec3 g=vec3(abs(p.x),p.yz);r=U(r,vec2(cone(g,vec3(9,y,0),vec3(26,y-14.,0),5.,.6),27.));}` + `r=U(r,vec2(cone(p,vec3(0,164,0),vec3(0,190,0),13.,.6),27.));`,
    'if(pt==0.){float d=-AU(p.xy),v=-AV(vec2(abs(p.x),p.y));if(v>d){if(v<4.)m=8.;else if(v<5.4)li=1.;}else if(d<5.)m=8.;else if(d<6.4)li=1.;else{float w=abs(p.x-2.*sin(p.y*.09)),c=4.6*smoothstep(-425.,-330.,p.y);if(w<c)m=w<c*.4?11.:8.;else if(p.x>0.)m=1.;}}' + 'if(pt==1.&&p.y<-150.&&p.y>-232.&&abs(p.x)>22.){if(AW(vec2(abs(p.x),p.y))>-3.5)m=8.;}if(pt==6.){float a=fract((p.y+atan(p.z,p.x)*9.)/56.);if(a<.13)m=8.;}' + os(0, -240, 1.02)],
  dernier: [F('DE', 16, .7) + crane(0, -30, 1.5) + corne([[24, -52, 8], [58, -48, 10], [92, -76, 8], [104, -128, 4]], 14) + corne([[20, -10, 2], [58, 2, 2], [98, -10, 2], [122, -52, 2]], 15) + corne([[30, 0, 0], [62, 22, 0], [72, 58, 0]], 11) + manche(10, 122, 14) + bague(18, 18) + bague(70, 17) + bague(122, 18) + `r=U(r,vec2(ell(p-vec3(0,144,4),vec3(14,16,14)),111.));` + corne([[10, 124, 0], [25, 142, 2], [17, 166, 4], [5, 176, 6]], 9) + `r=U(r,vec2(cone(p,vec3(0,160,0),vec3(0,189,0),9.,.6),27.));`,
    'if(pt==0.)sp=0.;if(pt==0.){float d=-DE(p.xy),w=abs(p.x);float c=(3.5+7.*no2(vec2(p.y*.05,3.)))*smoothstep(-420.,-300.,p.y);float y=(p.y+20.)/34.,k=floor(y);vec2 u=vec2((w-25.)/8.,fract(y)-.5);if(d<6.)m=8.;else if(d<7.4)li=1.;else if(abs(p.x-3.*sin(p.y*.045))<c)m=abs(p.x-3.*sin(p.y*.045))<c*.36?11.:8.;else if(abs(p.x-3.*sin(p.y*.045))<c+2.)li=1.;else if(p.y>-330.&&abs(u.x)<1.&&abs(u.y)<.36&&(abs(u.x-.7*sin(k*2.1))<.17||abs(u.y-.25*sin(k*3.7)+u.x*.22)<.07))m=8.;else if(w<16.)m=1.;}' + os(0, -30, 1.5) + cuir],
};
const C = (C9, C8, C1, C7, C2, C10, Cg, Cr) => ({ C1, C2, C7, C8, C9, C10, Cg, Ce: Cg, Cr });
const COUL = {
  rival: C('#b9bdd2', '#ffffff', '#7c8099', '#4a1024', '#dcd6e2', '#5a1024', '#ff2448', '#ffb0bc'),
  rouille: C('#94877c', '#c4b8aa', '#6a5c52', '#5a4236', '#7c6a5c', '#7a4a30', '#c08a5a', '#d8c4b0'),
  service: C('#93a5bd', '#e6eff8', '#5c6c84', '#3a4a62', '#7f93ae', '#5a3d30', '#9fc4e8', '#d4e6f8'),
  croc: C('#cfd9c4', '#ffffff', '#4a6a50', '#3f6b4c', '#c0a878', '#4a3626', '#6ff0a0', '#c8ffd8'),
  jumelles: C('#6fae94', '#dcffec', '#2f6650', '#24523f', '#9fd8c0', '#22382f', '#7dffb8', '#c8ffe4'),
  brume: C('#6ea8d4', '#eefaff', '#3f6f9c', '#c79a4a', '#d9b463', '#20385a', '#6fd0ff', '#c8ecff'),
  soie: C('#9094e6', '#f0eeff', '#5a5cae', '#5b4a96', '#e6dcff', '#4a3c7c', '#8fc4ff', '#dcd8ff'),
  givre: C('#7ea2ff', '#f2f8ff', '#4a68d0', '#8fb8ff', '#c0d8ff', '#2a376e', '#9fe4ff', '#d8ecff'),
  orage: C('#5566f4', '#e8e8ff', '#333fae', '#2c3270', '#8f9aff', '#22264e', '#c8d4ff', '#b8c4ff'),
  veuve: C('#7a42c8', '#f4e4ff', '#4a2488', '#4a3478', '#a878e8', '#7a5a8c', '#d07cff', '#dcb8ff'),
  braise: C('#2a1820', '#ff3a22', '#140a10', '#3a2028', '#a8948a', '#4a1420', '#ff7a2a', '#ff6a50'),
  tyran: C('#341022', '#f02a50', '#16070f', '#2c1220', '#c8b4a4', '#4a1626', '#ffb020', '#ff6a88'),
  eclipse: C('#17242c', '#3df0c0', '#0a1216', '#1e3038', '#9aa89c', '#22343a', '#2affb8', '#5affd0'),
  nuits: C('#241840', '#a050ff', '#100a1e', '#2e2050', '#9888b8', '#2c1c4c', '#d04cff', '#b07cff'),
  aube: C('#22102a', '#ff1e6c', '#100814', '#341c40', '#b8a0a8', '#2c1834', '#ff3a80', '#ff6aa0'),
  dernier: C('#1c1016', '#ff1626', '#0a0508', '#30202a', '#b8a498', '#4a1018', '#ff3a1a', '#ff5058'),
};
export const BETES = Object.fromEntries(Object.keys(FORMES).map((id) => [id, { ...base, id, coul: COUL[id] }]));
export const vue = [-160, -450, 320, 640];
export const remplace = (B) => ({ '//FORME': FORMES[B.id][0], '//PEINT': FORMES[B.id][1] });
export const lieu = (B, q) => q;
