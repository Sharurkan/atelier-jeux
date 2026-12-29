#version 300 es
precision highp float;
precision highp int;
layout(location=0) out vec4 o0; // normale, profondeur
layout(location=1) out vec4 o1; // matière, lumière clé, occlusion, écaille
layout(location=2) out vec4 o2; // contre-jour, reflet, param, fresnel
uniform vec2 R; uniform float jaw, zoom; uniform vec3 cam, vise, soleil;
// pose (poses.mjs) : corps penché, tête, ailes (tournées, battues ; proche puis du fond), vent, temps ; corps déplacé, queue ; tête et cou ; pattes (coude ou genou, cheville, pied) : avant et arrière proches, avant et arrière du fond
uniform float ra,hr,an,xn,af,xf,vent,ph,pend; uniform vec2 dep,qs; uniform vec3 tE,kA,kB,kC,kD,p1B,p1C,p1D,p2B,p2C,p2D,p3B,p3C,p3D,p4B,p4C,p4D;
#define sat(x) clamp(x,0.,1.)
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba),rr=r1-r2,a2=l2-rr*rr,il=1./l2;vec3 pa=p-a;float y=dot(pa,ba),z=y-l2;vec3 q=pa*l2-ba*y;float x2=dot(q,q),y2=y*y*l2,z2=z*z*l2,k=sign(rr)*rr*rr*x2;if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il-r1;return(sqrt(x2*a2*il)+y*rr)*il-r1;}
// Bézier : x distance, y paramètre
vec2 bez(vec3 p,vec3 A,vec3 B,vec3 C){vec3 a=B-A,b=A-2.*B+C,c=a*2.,d=A-p;float kk=1./dot(b,b),kx=kk*dot(a,b),ky=kk*(2.*dot(a,a)+dot(d,b))/3.,kz=kk*dot(d,a);float P=ky-kx*kx,P3=P*P*P,q=kx*(2.*kx*kx-3.*ky)+kz,h=q*q+4.*P3;vec2 r;
 if(h>=0.){h=sqrt(h);vec2 x=(vec2(h,-h)-q)/2.;vec2 uv=sign(x)*pow(abs(x),vec2(1./3.));float t=sat(uv.x+uv.y-kx);vec3 e=d+(c+b*t)*t;r=vec2(dot(e,e),t);}
 else{float z=sqrt(-P),v=acos(clamp(q/(P*z*2.),-1.,1.))/3.,m=cos(v),n=sin(v)*1.732050808;vec2 t=clamp(vec2(m+m,-n-m)*z-kx,0.,1.);vec3 e=d+(c+b*t.x)*t.x,f=d+(c+b*t.y)*t.y;float d1=dot(e,e),d2=dot(f,f);r=d1<d2?vec2(d1,t.x):vec2(d2,t.y);}
 float t=r.y;for(int i=0;i<2;i++){vec3 e=d+(c+b*t)*t,e1=c+2.*b*t;t=clamp(t-dot(e,e1)/max(dot(e1,e1)+2.*dot(e,b),.02),0.,1.);}vec3 e=d+(c+b*t)*t;return vec2(length(e),t);}
vec3 bp(vec3 A,vec3 B,vec3 C,float t){return mix(mix(A,B,t),mix(B,C,t),t);}
float dot2(vec3 v){return dot(v,v);}
float tri(vec3 p,vec3 a,vec3 b,vec3 c){vec3 ba=b-a,pa=p-a,cb=c-b,pb=p-b,ac=a-c,pc=p-c,n=cross(ba,ac);return sqrt((sign(dot(cross(ba,n),pa))+sign(dot(cross(cb,n),pb))+sign(dot(cross(ac,n),pc))<2.)?min(min(dot2(ba*sat(dot(ba,pa)/dot2(ba))-pa),dot2(cb*sat(dot(cb,pb)/dot2(cb))-pb)),dot2(ac*sat(dot(ac,pc)/dot2(ac))-pc)):dot(n,pa)*dot(n,pa)/dot2(n));}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
// matières : 1 peau 2 corne 3 dent 4 oeil 5 gueule 7 tissu 8 ventre 9 métal 10 cuir 11 cristal ou braise 12 vide
vec3 hash3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
float bru(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float s=0.;for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,k>>2);vec3 w=mix(1.-f,f,o);s+=w.x*w.y*w.z*hash3(i+o).x;}return s;}
// matières : 1 peau 2 corne 3 dent 4 oeil 5 gueule 6 langue 7 membrane 8 ventre 13 crinière
float pique(vec3 p,vec3 a,vec3 m,vec3 b,float r){vec2 v=bez(p,a,m,b);return (v.x-mix(r,.004,v.y))*.8;}
// lame plate et courbe (crinière) : large dans le plan du corps, fine sur le côté
float meche(vec3 p,vec3 a,vec3 m,vec3 b,float r){p.z=(p.z-a.z)*1.9+a.z;b.z=(b.z-a.z)*1.9+a.z;m.z=(m.z-a.z)*1.9+a.z;vec2 v=bez(p,a,m,b);return (v.x-r*(1.-v.y)*(1.+.12*v.y))*.5;}
const vec2 P_CRANE[112]=vec2[112](vec2(99.0,240.0),vec2(98.7,236.9),vec2(98.6,233.6),vec2(99.0,231.0),vec2(100.4,229.3),vec2(102.2,228.3),vec2(104.0,228.0),vec2(105.5,228.7),vec2(106.8,230.2),vec2(108.0,232.0),vec2(109.7,230.4),vec2(111.4,228.7),vec2(113.0,227.0),vec2(114.9,224.9),vec2(116.8,222.8),vec2(118.0,221.0),vec2(118.2,219.7),vec2(117.8,218.8),vec2(117.0,218.0),vec2(115.2,215.6),vec2(113.8,213.3),vec2(113.0,211.0),vec2(113.1,208.4),vec2(113.9,205.9),vec2(115.0,204.0),vec2(116.4,203.1),vec2(118.1,202.9),vec2(120.0,203.0),vec2(119.8,199.0),vec2(119.8,195.4),vec2(120.0,192.0),vec2(120.6,189.0),vec2(121.5,186.4),vec2(122.5,184.0),vec2(127.0,192.0),vec2(130.7,189.3),vec2(134.3,186.6),vec2(138.0,184.0),vec2(142.2,181.2),vec2(146.4,178.5),vec2(150.0,176.0),vec2(152.8,173.8),vec2(155.1,171.8),vec2(157.0,170.0),vec2(159.0,180.0),vec2(160.4,180.9),vec2(161.8,181.4),vec2(163.0,181.0),vec2(164.1,179.4),vec2(165.1,176.9),vec2(166.0,174.0),vec2(168.0,181.0),vec2(170.8,180.4),vec2(173.5,180.0),vec2(176.0,180.0),vec2(178.5,181.0),vec2(180.8,182.4),vec2(183.0,183.0),vec2(184.9,182.4),vec2(186.6,181.1),vec2(189.0,179.0),vec2(192.4,175.7),vec2(196.4,171.7),vec2(201.0,168.0),vec2(206.6,164.8),vec2(212.6,161.8),vec2(219.0,159.0),vec2(216.1,163.3),vec2(213.5,167.6),vec2(211.0,172.0),vec2(209.0,176.8),vec2(207.3,181.6),vec2(205.0,186.0),vec2(201.4,189.8),vec2(197.4,193.0),vec2(194.0,196.0),vec2(191.6,199.0),vec2(189.9,201.7),vec2(188.0,204.0),vec2(185.6,205.6),vec2(183.1,206.7),vec2(181.0,208.0),vec2(179.4,210.0),vec2(178.2,212.2),vec2(177.0,214.0),vec2(175.6,215.3),vec2(174.3,216.2),vec2(173.0,217.0),vec2(168.0,217.0),vec2(164.1,218.9),vec2(160.2,220.8),vec2(156.0,223.0),vec2(151.0,225.5),vec2(145.9,228.2),vec2(141.0,231.0),vec2(136.3,233.9),vec2(132.0,236.9),vec2(128.0,240.0),vec2(124.2,243.4),vec2(120.9,246.8),vec2(118.0,250.0),vec2(115.7,253.2),vec2(113.9,255.9),vec2(112.0,257.5),vec2(109.6,257.3),vec2(107.1,255.8),vec2(105.0,254.0),vec2(103.3,251.9),vec2(102.1,249.4),vec2(101.0,247.0),vec2(100.1,244.7),vec2(99.4,242.5));
float CRANE(vec2 p){vec2 b=abs(p-vec2(158.8,208.2))-vec2(60.2,49.2);float bd=length(max(b,0.));if(bd>14.)return bd;float d=1e9,s=1.;for(int i=0,j=111;i<112;j=i,i++){vec2 e=P_CRANE[j]-P_CRANE[i],w=p-P_CRANE[i];vec2 v=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(v,v));bvec3 k=bvec3(p.y>=P_CRANE[i].y,p.y<P_CRANE[j].y,e.x*w.y>e.y*w.x);if(all(k)||all(not(k)))s=-s;}return s*sqrt(d);}
const vec2 P_JOUE[46]=vec2[46](vec2(167.0,217.0),vec2(169.6,216.9),vec2(172.0,216.6),vec2(174.0,216.0),vec2(175.5,214.9),vec2(176.7,213.5),vec2(178.0,212.0),vec2(179.2,210.1),vec2(180.4,208.2),vec2(183.0,207.0),vec2(187.7,206.8),vec2(193.5,207.2),vec2(200.0,208.0),vec2(198.1,209.9),vec2(196.9,211.5),vec2(197.0,213.0),vec2(199.2,214.1),vec2(202.6,214.9),vec2(206.0,216.0),vec2(209.1,217.6),vec2(212.0,219.5),vec2(215.0,221.5),vec2(211.0,221.5),vec2(207.4,221.6),vec2(204.0,222.0),vec2(201.0,222.8),vec2(198.4,223.8),vec2(196.0,225.0),vec2(203.0,229.0),vec2(201.1,230.6),vec2(199.2,232.3),vec2(197.0,234.0),vec2(194.5,236.2),vec2(191.8,238.4),vec2(189.0,240.0),vec2(185.9,241.0),vec2(182.9,241.4),vec2(180.0,241.0),vec2(177.3,239.3),vec2(174.9,236.8),vec2(173.0,234.0),vec2(172.0,230.7),vec2(171.6,227.2),vec2(171.0,224.0),vec2(169.8,221.3),vec2(168.5,219.1));
float JOUE(vec2 p){vec2 b=abs(p-vec2(191.0,224.1))-vec2(24.0,17.3);float bd=length(max(b,0.));if(bd>14.)return bd;float d=1e9,s=1.;for(int i=0,j=45;i<46;j=i,i++){vec2 e=P_JOUE[j]-P_JOUE[i],w=p-P_JOUE[i];vec2 v=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(v,v));bvec3 k=bvec3(p.y>=P_JOUE[i].y,p.y<P_JOUE[j].y,e.x*w.y>e.y*w.x);if(all(k)||all(not(k)))s=-s;}return s*sqrt(d);}
const vec2 P_MACH[55]=vec2[55](vec2(169.0,216.0),vec2(170.2,220.1),vec2(171.2,224.0),vec2(172.0,228.0),vec2(172.4,232.1),vec2(172.6,236.0),vec2(172.5,240.0),vec2(172.2,244.0),vec2(171.7,248.0),vec2(171.0,252.0),vec2(170.1,256.5),vec2(169.1,260.9),vec2(168.0,265.0),vec2(166.8,268.8),vec2(165.5,272.1),vec2(164.0,275.0),vec2(162.2,277.4),vec2(160.2,279.1),vec2(158.0,280.5),vec2(155.3,281.4),vec2(152.4,281.8),vec2(150.0,282.0),vec2(148.3,282.1),vec2(147.0,282.1),vec2(146.0,282.0),vec2(145.9,283.4),vec2(146.1,284.7),vec2(147.0,286.0),vec2(148.9,287.4),vec2(151.3,288.6),vec2(154.0,289.5),vec2(157.0,289.9),vec2(160.0,290.0),vec2(163.0,289.5),vec2(165.9,288.5),vec2(168.7,287.1),vec2(171.0,285.0),vec2(172.7,282.1),vec2(174.0,278.7),vec2(175.0,275.0),vec2(175.8,270.8),vec2(176.3,266.3),vec2(177.0,262.0),vec2(178.1,257.7),vec2(179.5,253.7),vec2(181.0,250.0),vec2(183.0,246.8),vec2(185.1,244.0),vec2(187.0,241.0),vec2(188.7,237.5),vec2(190.2,233.9),vec2(191.0,230.0),vec2(190.9,225.5),vec2(190.1,220.8),vec2(189.0,216.0));
float MACH(vec2 p){vec2 b=abs(p-vec2(168.4,253.0))-vec2(22.6,37.0);float bd=length(max(b,0.));if(bd>14.)return bd;float d=1e9,s=1.;for(int i=0,j=54;i<55;j=i,i++){vec2 e=P_MACH[j]-P_MACH[i],w=p-P_MACH[i];vec2 v=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(v,v));bvec3 k=bvec3(p.y>=P_MACH[i].y,p.y<P_MACH[j].y,e.x*w.y>e.y*w.x);if(all(k)||all(not(k)))s=-s;}return s*sqrt(d);}
const vec2 P_LANG[24]=vec2[24](vec2(173.0,233.0),vec2(170.5,233.2),vec2(166.6,235.9),vec2(163.0,239.0),vec2(159.9,242.0),vec2(157.2,245.3),vec2(155.0,249.0),vec2(153.6,253.1),vec2(152.7,257.5),vec2(152.0,262.0),vec2(150.9,267.6),vec2(150.0,273.2),vec2(150.0,277.0),vec2(151.7,278.2),vec2(154.3,277.6),vec2(157.0,276.0),vec2(159.8,273.5),vec2(162.5,270.1),vec2(165.0,266.0),vec2(167.0,261.0),vec2(168.6,255.6),vec2(170.0,250.0),vec2(171.7,243.4),vec2(173.0,236.9));
float LANG(vec2 p){vec2 b=abs(p-vec2(161.5,255.6))-vec2(11.5,22.6);float bd=length(max(b,0.));if(bd>14.)return bd;float d=1e9,s=1.;for(int i=0,j=23;i<24;j=i,i++){vec2 e=P_LANG[j]-P_LANG[i],w=p-P_LANG[i];vec2 v=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(v,v));bvec3 k=bvec3(p.y>=P_LANG[i].y,p.y<P_LANG[j].y,e.x*w.y>e.y*w.x);if(all(k)||all(not(k)))s=-s;}return s*sqrt(d);}
const vec2 P_VOLANT[40]=vec2[40](vec2(183.0,197.0),vec2(187.0,192.7),vec2(190.9,188.5),vec2(195.0,184.0),vec2(199.3,179.1),vec2(203.6,174.1),vec2(208.0,169.0),vec2(206.4,173.3),vec2(205.0,177.3),vec2(204.0,181.0),vec2(203.4,184.3),vec2(203.1,187.3),vec2(203.0,190.0),vec2(205.7,189.2),vec2(208.6,188.6),vec2(212.0,188.0),vec2(216.3,187.6),vec2(221.0,187.3),vec2(226.0,187.0),vec2(222.4,189.3),vec2(219.1,191.6),vec2(216.0,194.0),vec2(213.1,196.6),vec2(210.5,199.3),vec2(208.0,202.0),vec2(210.6,202.9),vec2(213.3,203.9),vec2(216.0,205.0),vec2(219.0,206.3),vec2(222.0,207.6),vec2(225.0,209.0),vec2(220.4,209.9),vec2(215.8,210.8),vec2(211.0,212.0),vec2(205.7,213.5),vec2(200.4,215.2),vec2(195.0,217.0),vec2(204.0,209.0),vec2(190.0,204.0),vec2(197.0,200.0));
float VOLANT(vec2 p){vec2 b=abs(p-vec2(204.5,193.0))-vec2(21.5,24.0);float bd=length(max(b,0.));if(bd>14.)return bd;float d=1e9,s=1.;for(int i=0,j=39;i<40;j=i,i++){vec2 e=P_VOLANT[j]-P_VOLANT[i],w=p-P_VOLANT[i];vec2 v=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(v,v));bvec3 k=bvec3(p.y>=P_VOLANT[i].y,p.y<P_VOLANT[j].y,e.x*w.y>e.y*w.x);if(all(k)||all(not(k)))s=-s;}return s*sqrt(d);}
const vec2 P_TOUPET[29]=vec2[29](vec2(137.0,186.0),vec2(138.8,181.1),vec2(140.7,175.9),vec2(143.0,170.0),vec2(145.8,162.8),vec2(148.8,155.1),vec2(152.0,147.0),vec2(153.5,163.0),vec2(155.3,159.0),vec2(157.3,155.1),vec2(160.0,151.0),vec2(163.4,146.5),vec2(167.4,142.1),vec2(172.0,138.0),vec2(177.6,134.4),vec2(183.6,131.4),vec2(190.0,128.5),vec2(186.6,133.5),vec2(183.3,138.4),vec2(180.0,143.0),vec2(176.4,147.4),vec2(172.9,151.5),vec2(170.0,156.0),vec2(168.3,161.4),vec2(167.2,166.9),vec2(166.0,172.0),vec2(164.1,176.5),vec2(162.1,180.3),vec2(160.0,184.0));
float TOUPET(vec2 p){vec2 b=abs(p-vec2(163.5,157.2))-vec2(26.5,28.8);float bd=length(max(b,0.));if(bd>14.)return bd;float d=1e9,s=1.;for(int i=0,j=28;i<29;j=i,i++){vec2 e=P_TOUPET[j]-P_TOUPET[i],w=p-P_TOUPET[i];vec2 v=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(v,v));bvec3 k=bvec3(p.y>=P_TOUPET[i].y,p.y<P_TOUPET[j].y,e.x*w.y>e.y*w.x);if(all(k)||all(not(k)))s=-s;}return s*sqrt(d);}
const vec2 P_NUQUE[52]=vec2[52](vec2(186.0,172.0),vec2(190.8,166.6),vec2(195.4,161.5),vec2(200.0,157.0),vec2(204.8,153.0),vec2(209.4,149.6),vec2(214.0,146.5),vec2(209.0,154.0),vec2(214.6,151.2),vec2(220.1,148.8),vec2(226.0,147.0),vec2(232.5,145.7),vec2(239.2,145.0),vec2(246.0,145.0),vec2(253.0,146.0),vec2(260.0,147.8),vec2(267.0,150.0),vec2(261.8,152.1),vec2(257.1,154.3),vec2(253.0,157.0),vec2(249.7,160.4),vec2(247.2,164.1),vec2(245.0,168.0),vec2(257.0,169.0),vec2(248.0,175.0),vec2(253.3,175.4),vec2(258.5,176.0),vec2(264.0,177.0),vec2(270.2,178.6),vec2(276.5,180.5),vec2(282.0,183.0),vec2(286.4,186.3),vec2(289.9,190.0),vec2(293.0,194.0),vec2(288.7,193.0),vec2(284.7,192.5),vec2(281.0,193.0),vec2(277.7,194.9),vec2(274.7,197.7),vec2(272.0,201.0),vec2(279.0,207.0),vec2(273.6,208.8),vec2(268.1,209.4),vec2(262.0,208.0),vec2(255.0,203.0),vec2(247.7,196.0),vec2(240.0,190.0),vec2(231.9,185.9),vec2(223.7,182.9),vec2(215.0,180.0),vec2(205.5,177.1),vec2(195.9,174.5));
float NUQUE(vec2 p){vec2 b=abs(p-vec2(239.5,177.2))-vec2(53.5,32.2);float bd=length(max(b,0.));if(bd>14.)return bd;float d=1e9,s=1.;for(int i=0,j=51;i<52;j=i,i++){vec2 e=P_NUQUE[j]-P_NUQUE[i],w=p-P_NUQUE[i];vec2 v=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(v,v));bvec3 k=bvec3(p.y>=P_NUQUE[i].y,p.y<P_NUQUE[j].y,e.x*w.y>e.y*w.x);if(all(k)||all(not(k)))s=-s;}return s*sqrt(d);}
const vec2 P_OEIL[24]=vec2[24](vec2(141.0,213.0),vec2(141.2,210.4),vec2(141.9,207.6),vec2(143.0,205.0),vec2(144.7,202.7),vec2(146.8,200.6),vec2(149.0,199.0),vec2(151.3,197.7),vec2(153.7,196.9),vec2(155.5,197.0),vec2(156.7,198.4),vec2(157.3,200.6),vec2(157.5,203.0),vec2(157.1,205.6),vec2(156.2,208.4),vec2(155.0,211.0),vec2(153.5,213.4),vec2(151.9,215.5),vec2(150.0,217.0),vec2(147.7,217.9),vec2(145.4,218.3),vec2(143.5,218.0),vec2(142.2,216.9),vec2(141.3,215.1));
float OEIL(vec2 p){vec2 b=abs(p-vec2(149.2,207.6))-vec2(8.2,10.7);float bd=length(max(b,0.));if(bd>14.)return bd;float d=1e9,s=1.;for(int i=0,j=23;i<24;j=i,i++){vec2 e=P_OEIL[j]-P_OEIL[i],w=p-P_OEIL[i];vec2 v=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(v,v));bvec3 k=bvec3(p.y>=P_OEIL[i].y,p.y<P_OEIL[j].y,e.x*w.y>e.y*w.x);if(all(k)||all(not(k)))s=-s;}return s*sqrt(d);}
const vec2 P_PAUP[39]=vec2[39](vec2(163.0,189.0),vec2(161.2,190.4),vec2(159.3,191.8),vec2(157.0,193.0),vec2(154.1,193.9),vec2(150.9,194.8),vec2(148.0,196.0),vec2(145.3,198.0),vec2(143.0,200.4),vec2(141.0,203.0),vec2(139.4,206.0),vec2(138.2,209.1),vec2(137.5,212.0),vec2(137.5,214.6),vec2(138.1,216.8),vec2(139.0,219.0),vec2(140.3,219.0),vec2(141.3,218.8),vec2(142.0,218.0),vec2(142.0,216.4),vec2(141.6,214.2),vec2(141.5,212.0),vec2(142.0,209.6),vec2(142.8,207.2),vec2(144.0,205.0),vec2(145.8,202.9),vec2(148.0,201.0),vec2(150.0,199.5),vec2(151.8,198.2),vec2(153.5,197.4),vec2(155.0,197.5),vec2(156.3,198.9),vec2(157.5,201.2),vec2(158.5,204.0),vec2(158.7,201.7),vec2(158.9,199.4),vec2(159.5,197.0),vec2(160.5,194.4),vec2(161.7,191.7));
float PAUP(vec2 p){vec2 b=abs(p-vec2(150.2,204.0))-vec2(12.8,15.0);float bd=length(max(b,0.));if(bd>14.)return bd;float d=1e9,s=1.;for(int i=0,j=38;i<39;j=i,i++){vec2 e=P_PAUP[j]-P_PAUP[i],w=p-P_PAUP[i];vec2 v=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(v,v));bvec3 k=bvec3(p.y>=P_PAUP[i].y,p.y<P_PAUP[j].y,e.x*w.y>e.y*w.x);if(all(k)||all(not(k)))s=-s;}return s*sqrt(d);}
const vec2 P_NARINE[12]=vec2[12](vec2(113.0,238.0),vec2(113.2,235.2),vec2(113.6,232.8),vec2(114.5,231.0),vec2(116.0,229.9),vec2(117.9,229.3),vec2(120.0,229.0),vec2(119.5,230.8),vec2(118.9,232.4),vec2(118.0,234.0),vec2(116.6,235.5),vec2(114.9,236.8));
float NARINE(vec2 p){vec2 b=abs(p-vec2(116.5,233.5))-vec2(3.5,4.5);float bd=length(max(b,0.));if(bd>14.)return bd;float d=1e9,s=1.;for(int i=0,j=11;i<12;j=i,i++){vec2 e=P_NARINE[j]-P_NARINE[i],w=p-P_NARINE[i];vec2 v=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(v,v));bvec3 k=bvec3(p.y>=P_NARINE[i].y,p.y<P_NARINE[j].y,e.x*w.y>e.y*w.x);if(all(k)||all(not(k)))s=-s;}return s*sqrt(d);}

#define TE tE
const vec2 PB=vec2(-1.,2.4);
vec3 cor(vec3 p){p.xy=PB+rot(ra)*(p.xy-dep-PB);return p;} // du monde vers le corps
vec3 mo(vec3 p){p.xy=PB+rot(-ra)*(p.xy-PB)+dep;return p;}
// point du monde vers le dessin de la tête
vec3 local(vec3 p){vec3 h=p-TE;h.xy=rot(hr)*h.xy;return vec3(170.-h.x*75.,215.-h.y*75.,h.z*75.);}
const vec2 PV=vec2(177.,216.);
vec2 avecM(vec2 p){float a=(1.-jaw)*.62;return PV+rot(a)*(p-PV);}   // vers le repère de la mâchoire ouverte
vec2 deM(vec2 p){float a=(1.-jaw)*.62;return PV+rot(-a)*(p-PV);}
float gonfle(float d,float z,float T,float w){float i=1.-clamp(-d/w,0.,1.);float h=T*sqrt(max(1.-i*i,0.));z=abs(z);return d>0.?length(vec2(d,max(z-.5,0.))):max(d,(z-h-.5)*.5);}
float seg(vec2 p,vec2 a,vec2 b){vec2 e=b-a,w=p-a;return length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.));}
float dent(vec2 p,vec2 a,vec2 b,vec2 t){vec2 e0=b-a,e1=t-b,e2=a-t,v0=p-a,v1=p-b,v2=p-t;vec2 q0=v0-e0*sat(dot(v0,e0)/dot(e0,e0)),q1=v1-e1*sat(dot(v1,e1)/dot(e1,e1)),q2=v2-e2*sat(dot(v2,e2)/dot(e2,e2));float s=sign(e0.x*e2.y-e0.y*e2.x);vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));return -sqrt(d.x)*sign(d.y);}
float quad(vec2 p,vec2 a,vec2 b,vec2 c,vec2 d){return min(dent(p,a,b,c),dent(p,a,c,d));}
float CORNE; // position le long de la corne, pour les anneaux
vec2 tete(vec3 q){
 vec2 p=q.xy,m=avecM(p);float z=q.z;vec2 r=vec2(1e3,1.);
 r=U(r,vec2(gonfle(CRANE(p),z-10.,24.,24.),1.));
 float jo=JOUE(p),ma=MACH(m);r=U(r,vec2(gonfle(min(jo,ma),z-9.,11.,9.),8.));
 r=U(r,vec2(gonfle(VOLANT(p),z-24.,7.,8.),13.));
 r=U(r,vec2(gonfle(TOUPET(p),z+22.,6.,9.),13.));
 r=U(r,vec2(gonfle(NUQUE(p),z+16.,9.,14.),13.));
 {vec2 a=bez(vec3(p,z),vec3(171,188,-9),vec3(178,150,-9),vec3(208,132,-9)),b=bez(vec3(p,z),vec3(208,132,-9),vec3(257,113,-9),vec3(231,74,-9));float w=mix(13.6,8.,a.y),v=mix(8.,.2,pow(b.y,1.15));if(a.x-w<b.x-v)CORNE=a.y;else CORNE=1.+b.y;r=U(r,vec2(smin(a.x-w,b.x-v,.6),2.));}
 {vec2 a=bez(vec3(p,z),vec3(131,192,-32),vec3(133,152,-32),vec3(155,137,-32)),b=bez(vec3(p,z),vec3(155,137,-32),vec3(193,118,-32),vec3(167,92,-32));float w=mix(8.,6.,a.y),v=mix(6.,.2,pow(b.y,1.15));float x=smin(a.x-w,b.x-v,.6);if(x<r.x)CORNE=a.x-w<b.x-v?a.y:1.+b.y;r=U(r,vec2(x,2.));}
 // fond de gueule, langue, dents
 vec2 j1=deM(vec2(153,262)),j2=deM(vec2(150,281)),j3=deM(vec2(165,274)),j4=deM(vec2(172,246));
 float g=min(quad(p,vec2(172,216),vec2(143,231),vec2(149,244),j4),min(quad(p,vec2(149,244),j1,j3,j4),dent(p,j1,j2,j3)));
 r=U(r,vec2(gonfle(g,z+6.,2.,3.),5.));
 r=U(r,vec2(gonfle(LANG(m),z+2.,4.,7.),6.));
 float t=1e3;for(int i=0;i<7;i++){float k=float(i)/6.;vec2 b=mix(vec2(117,253.5),vec2(157,223.5),k)+vec2(0,-1.);float l=(i==0?9.:i==1?11.:i==3?10.:7.5-2.*k),w=3.3-.8*k;vec2 e=vec2(.8,-.6)*w;t=min(t,dent(p,b-e,b+e,b+vec2(3.2,l)));}
 r=U(r,vec2(gonfle(t,z-7.,2.,2.),3.));
 t=dent(m,vec2(146,283),vec2(152,283),vec2(142,270));t=min(t,dent(m,vec2(151,283),vec2(156,282),vec2(149,274)));t=min(t,dent(m,vec2(155,283),vec2(162,280),vec2(156,267)));t=min(t,dent(m,vec2(162,279),vec2(167,271),vec2(160,260)));t=min(t,dent(m,vec2(167,269),vec2(170,260),vec2(163.5,252)));t=min(t,dent(m,vec2(170,258),vec2(172,250),vec2(166.5,245)));
 r=U(r,vec2(gonfle(t,z-4.,2.,2.),3.));
 return r;
}
// colonne : deux courbes pour le cou
const vec3 A0=vec3(1.3,2.95,0.);
#define A1 kA
#define A2 kB
#define B1 kC
#define B2 kD
vec3 cp(float t){return t<.5?bp(A0,A1,A2,t*2.):bp(A2,B1,B2,t*2.-1.);}
float cr(float t){return mix(.98,.42,smoothstep(-.05,.75,t));}
const vec2 VT=vec2(.80,.60);
// plaques en V : x appartenance au ventre, y repère des lignes
vec2 plaque(vec3 p){
 vec2 a=bez(p,A0,A1,A2),b=bez(p,A2,B1,B2);float t=a.x<b.x?a.y*.5:.5+b.y*.5;vec3 c=cp(t),g=normalize(cp(min(t+.02,1.))-cp(max(t-.02,0.)));
 if(p.y<A0.y&&t<.02){c=vec3(A0.x-.1,p.y,0.);g=vec3(0,1,0);t=(p.y-A0.y)/3.9;}
 vec3 F=vec3(g.y,-g.x,0.);vec3 w=normalize(p-c);float f=dot(w,F)*VT.x+w.z*VT.y;float an=acos(clamp(f,-1.,1.));float tl=mix((p.y-A0.y)/3.9,t,smoothstep(3.3,4.1,p.y)*step(-.5,t));return vec2(f+.2*smoothstep(3.3,2.2,p.y),tl*8.6-an*.85);}
vec2 cou(vec3 p){
 vec2 a=bez(p,A0,A1,A2),b=bez(p,A2,B1,B2);float t=a.x<b.x?a.y*.5:.5+b.y*.5;
 float d=smin(a.x-cr(a.y*.5),b.x-cr(.5+b.y*.5),.12);
 vec2 pq=plaque(p);float f=pq.x;float ve=smoothstep(.5,.55,f),pl=fract(pq.y);d-=ve*.03*smoothstep(0.,.9,pl)*smoothstep(1.,.93,pl);
 vec2 r=vec2(d*.85,f>.53?8.:1.);
 float m=1e3;for(int i=0;i<12;i++){float k=.14+float(i)*.074;vec3 e=cp(k),h=normalize(cp(min(k+.02,1.))-cp(max(k-.02,0.)));vec3 u=vec3(-h.y,h.x,0.);float ra=cr(k),l=.46+.4*smoothstep(.1,.95,k);if(i%2==1)l*=.72;m=min(m,meche(p,e+u*ra*.72,e+u*(ra+l*.62)+h*.12,e+u*(ra+l*.72)-h*l*.8+vec3(0,.1+vent*sin(ph-float(i)*.8),0),.25));}
 return U(r,vec2(m,13.));
}
float griffes(vec3 q,vec3 d,vec3 f,inout float g){if(pend>0.)f=normalize(vec3(f.x*(1.-pend*.8),-pend*1.3,f.z*(1.-pend*.4)));d.y+=.03;float x=ell(q-d-f*.1,vec3(.32,.2,.3));vec3 s=normalize(cross(f,vec3(0,1,0)));
 for(int i=0;i<3;i++){float k=float(i)-1.;vec3 u=normalize(f+s*k*.62);vec3 e=d+u*.3+s*k*.14+vec3(0,.03,0),j=e+u*.18-vec3(0,.07,0);x=smin(x,cone(q,d+s*k*.1,e,.15,.135),.05);x=smin(x,cone(q,e,j,.135,.1),.03);g=min(g,pique(q,j,j+u*.26+vec3(0,.1,0),j+u*.36-vec3(0,.28,0),.115));}
 return x;}
float patte(vec3 q,vec3 a,vec3 b,vec3 c,vec3 d,float r0,float r1,float r2,vec3 f,inout float g){
 float x=cone(q,a,b,r0,r1);x=smin(x,cone(q,b,c,r1,r2),.09);x=smin(x,ell(q-mix(b,c,.3)+f*.05,vec3(r1*.95,r1*1.35,r1*.95)),.1);x=smin(x,cone(q,c,d,r2,r2*1.05),.08);return smin(x,griffes(q,d,f,g),.07);}
const vec3 Q0=vec3(-1.45,2.5,0.),Q1=vec3(-2.05,1.0,0.),Q2=vec3(-2.95,1.0,.05);
vec3 Q3,Q4,Q5,Q6,Q7,Q8,Q9,QF; // la queue se balance
void queue(){vec3 s=vec3(qs,0.);Q3=vec3(-3.85,1.0,.1);Q4=vec3(-3.75,1.85,.2);Q5=vec3(-3.65,2.5,.3);Q6=vec3(-2.95,2.88,.35);Q7=vec3(-2.0,3.4,.4);Q8=vec3(-2.42,3.92,.45);Q9=vec3(-2.72,4.25,.5);QF=vec3(-3.35,4.08,.5);Q3+=s*.3;Q4+=s*.7;Q5+=s;Q6+=s;Q7+=s;Q8+=s;Q9+=s;QF+=s;}
vec2 corps(vec3 p,vec3 w){
 float g=1e3,m=1e3;vec3 q=vec3(p.xy,abs(p.z));
 float d=ell(p-vec3(1.2,2.95,0),vec3(1.0,1.02,.84));
 d=smin(d,cone(p,vec3(.6,2.9,0),vec3(-.95,2.8,0),.7,.6),.3);
 float ep=ell(q-vec3(.5,2.75,.72),vec3(.52,.74,.36)),cu=ell(q-vec3(-1.0,2.45,.55),vec3(.7,.86,.46));
 d=smin(d,ep,.012);d=smin(d,cu,.012);float l;
 if(p.z>0.){l=patte(w,mo(vec3(.46,2.45,.82)),p1B,p1C,p1D,.4,.25,.17,normalize(vec3(.62,0,.8)),g);
  l=min(l,patte(w,mo(vec3(-1.0,2.15,.68)),p2B,p2C,p2D,.5,.3,.17,normalize(vec3(.5,0,.85)),g));
  m=min(m,meche(w-vec3(p1B.xy-vec2(.34,1.68),0),vec3(.12,1.7,1.),vec3(-.3,1.7,1.02),vec3(-.42,2.12,1.02),.17));m=min(m,meche(w-vec3((p1B.xy+p1C.xy)*.5-vec2(.43,1.27),0),vec3(.28,1.35,1.02),vec3(-.1,1.25,1.05),vec3(-.3,1.62,1.05),.15));m=min(m,meche(w-vec3(p1C.xy-vec2(.52,.86),0),vec3(.42,1.05,1.05),vec3(.12,.92,1.05),vec3(-.04,1.2,1.05),.1));
 }else{l=patte(w,mo(vec3(1.45,2.4,-.55)),p3B,p3C,p3D,.4,.26,.17,normalize(vec3(.9,0,.5)),g);
  l=min(l,patte(w,mo(vec3(-.6,2.2,-.6)),p4B,p4C,p4D,.42,.24,.15,normalize(vec3(.8,0,.5)),g));
  m=min(m,meche(w-vec3(p3B.xy-vec2(1.74,1.65),0),vec3(1.45,1.4,-.75),vec3(1.12,1.3,-.8),vec3(1.0,1.62,-.8),.13));}
 d=smin(d,l,.07);
 vec2 a=bez(p,Q0,Q1,Q2),b=bez(p,Q2,Q3,Q4),c=bez(p,Q4,Q5,Q6),e=bez(p,Q6,Q7,Q8),h=bez(p,Q8,Q9,QF);
 d=smin(d,a.x-mix(.66,.3,pow(a.y,.7)),.2);d=smin(d,b.x-mix(.3,.17,b.y),.05);d=smin(d,c.x-mix(.17,.11,c.y),.04);d=smin(d,e.x-mix(.11,.08,e.y),.03);d=smin(d,h.x-mix(.08,.05,h.y),.03);
 bool ve=false;if(ep>.02&&l>.03&&p.x>.2&&p.y<3.6&&plaque(p).x>.53)ve=true;
 if(p.x<.45&&p.x>-1.&&p.y<2.36&&cu>.03&&l>.05&&ep>.03)ve=true;
 float qa=min(a.x,min(b.x,c.x));if(p.x<-1.7&&qa<.5){vec3 o,n;if(a.x==qa){o=bp(Q0,Q1,Q2,a.y);n=mix(Q1-Q0,Q2-Q1,a.y);}else if(b.x==qa){o=bp(Q2,Q3,Q4,b.y);n=mix(Q3-Q2,Q4-Q3,b.y);}else{o=bp(Q4,Q5,Q6,c.y);n=mix(Q5-Q4,Q6-Q5,c.y);}n=normalize(n);if(dot(normalize(p-o),normalize(vec3(-n.y,n.x,0.)))>.5)ve=true;}
 for(int i=0;i<2;i++){float k=.86+float(i)*.14;vec3 o=vec3(mix(.05,-1.5,k),mix(3.42,3.02,k*k),0);m=min(m,meche(p,o,o+vec3(-.02,.24,0),o+vec3(-.3,.4,0),.1));}
 for(int i=0;i<10;i++){float k=(float(i)+.5)/6.;vec3 o,n;float ra;if(k<1.){o=bp(Q0,Q1,Q2,k);n=mix(Q1-Q0,Q2-Q1,k);ra=mix(.66,.3,pow(k,.7));}else{o=bp(Q2,Q3,Q4,k-1.);n=mix(Q3-Q2,Q4-Q3,k-1.);ra=mix(.3,.2,k-1.);}n=normalize(n);vec3 u=vec3(n.y,-n.x,0.);float z=1.-.32*k;m=min(m,meche(p,o+u*ra*.75,o+u*(ra+.2*z)-n*.0,o+u*(ra+.32*z)+n*.17*z,.095*z));}
 vec3 F=QF;m=min(m,meche(p,F+vec3(.14,.02,0),F+vec3(-.18,.24,0),F+vec3(-.62,-.02,.05),.17));m=min(m,meche(p,F+vec3(.06,.0,0),F+vec3(-.32,-.05,0),F+vec3(-.42,-.72,.05),.19));m=min(m,meche(p,F+vec3(.1,0,0),F+vec3(-.0,.3,0),F+vec3(-.42,.34,.05),.12));m=min(m,meche(p,F+vec3(.02,-.02,0),F+vec3(-.12,-.2,0),F+vec3(-.02,-.42,.05),.09));
 vec2 r=vec2(d*.85,ve?8.:1.);r=U(r,vec2(m,13.));return U(r,vec2(g,2.));
}
// aile : bras, cinq doigts, voile tendue ; gl_par garde la distance au doigt et au poignet
vec2 aile(vec3 q,vec3 E,vec3 K,vec3 P,vec3 F[5],vec3 G[5],float s,out vec2 par){
 float b=cone(q,E,K,.27,.15);b=smin(b,ell(q-mix(E,K,.35),vec3(.34,.24,.24)),.12);b=smin(b,cone(q,K,P,.17,.13),.05);b=smin(b,length(q-P)-.17,.05);float m=1e3;par=vec2(1.,0.);float dm=1e3;
 for(int i=0;i<5;i++){vec2 f=bez(q,P,G[i],F[i]);b=smin(b,f.x-mix(i==0?.12:.085,.012,pow(f.y,.8)),.03);}
 for(int i=0;i<4;i++){vec3 A=F[i],B=F[i+1],M=(A+B)*.5;float r=length(A-B)*.56;vec3 S=M+normalize(M-P)*r*.52;
  vec3 a1=bp(P,G[i],A,.4),a2=bp(P,G[i],A,.72),b1=bp(P,G[i+1],B,.4),b2=bp(P,G[i+1],B,.72);
  float t=min(min(tri(q,P,a1,b1),min(tri(q,a1,a2,b1),tri(q,a2,b2,b1))),min(tri(q,a2,A,b2),tri(q,A,B,b2)))-.018;float x=smax(t,r-length(q-S),.02);
  if(x<m){m=x;vec3 n=normalize(mix(a1,a2,.5)-P),w=q-P;float an=length(w-n*dot(w,n))/max(dot(w,n),.05);vec3 n2=normalize(mix(b1,b2,.5)-P);float an2=length(w-n2*dot(w,n2))/max(dot(w,n2),.05);par=vec2(an/(an+an2),length(w)/length(M-P));}}
 for(int i=0;i<5;i++){vec3 h0=P;for(int j=1;j<=5;j++){vec3 h1=bp(P,G[i],F[i],float(j)/5.);float t2=tri(q,P,h0,h1)-.016;if(i<4)t2=min(t2,1e3);bool sup=i==0;if(sup&&t2<m){m=t2;par=vec2(.02,length(q-P)/length(F[0]-P));}h0=h1;}}
 float t1=min(tri(q,P,F[4],K),tri(q,K,F[4],E))-.016;if(t1<m){m=t1;par=vec2(.45,.5+.12*length(q-K));}
 vec2 r=vec2(b*.85,1.);float gr=1e3;for(int i=0;i<4;i++){vec3 u=normalize(F[i]-P);gr=min(gr,pique(q,F[i]-u*.1,F[i]+u*.1,F[i]+u*.24-vec3(0,.1,0),.045));}r=U(r,vec2(gr,1.));r=U(r,vec2(pique(q,P-vec3(0,.05,0),P+vec3(.22*s,.38,.02),P+vec3(.1*s,.78,.05),.13),1.));return U(r,vec2(m*.8,7.));
}
vec2 PAR;
vec2 map(vec3 w0){
 vec3 p=cor(w0);
 vec2 r=vec2(1e3,0.);
 float bt=length(p-TE-vec3(-.1,.45,0))-2.3;if(bt<.25){vec2 a=tete(local(p));r=vec2(a.x/75.,a.y);}else r=vec2(bt,1.);
 vec2 c=cou(p),k=corps(p,w0);float s=(k.y==2.||k.y==13.||c.y==13.)?min(c.x,k.x):smin(c.x,k.x,.2);float mt=c.x<k.x?c.y:k.y;
 r=U(r,vec2(s,mt));
 vec2 q;
 {vec3 F[5],G[5];F[0]=vec3(-4.65,8.05,1.9);G[0]=vec3(-1.75,7.95,2.);F[1]=vec3(-4.12,6.2,2.);G[1]=vec3(-2.1,7.15,2.05);F[2]=vec3(-3.28,4.62,1.9);G[2]=vec3(-2.0,6.3,1.95);F[3]=vec3(-1.87,3.5,1.6);G[3]=vec3(-1.45,5.2,1.7);F[4]=vec3(-.1,2.95,.9);G[4]=vec3(-.7,4.6,1.3);
  vec3 e=vec3(.32,3.25,.85),pp=p-e;pp.yz=rot(xn)*pp.yz;pp.xy=rot(an)*pp.xy;float bb=length(pp+e-vec3(-2.1,5.5,1.5))-4.2;if(bb<.3){vec2 w=aile(pp+e,e,vec3(-1.05,4.32,1.75),vec3(-.53,6.27,1.6),F,G,1.,q);if(w.x<r.x)PAR=q;r=U(r,w);}else r=U(r,vec2(bb,1.));}
 {vec3 F[5],G[5];F[0]=vec3(4.3,7.4,-2.3);G[0]=vec3(3.7,7.1,-2.2);F[1]=vec3(3.9,5.1,-2.2);G[1]=vec3(3.7,6.0,-2.2);F[2]=vec3(3.15,3.75,-2.);G[2]=vec3(3.2,5.1,-2.1);F[3]=vec3(2.35,3.5,-1.6);G[3]=vec3(2.7,4.8,-1.9);F[4]=vec3(1.7,3.4,-1.2);G[4]=vec3(2.3,4.6,-1.6);
  vec3 e=vec3(1.1,3.3,-.8),pp=p-e;pp.yz=rot(-xf)*pp.yz;pp.xy=rot(af)*pp.xy;float bb=length(pp+e-vec3(2.8,5.3,-1.8))-3.;if(bb<.3){vec2 w=aile(pp+e,e,vec3(2.35,4.65,-1.6),vec3(3.0,6.15,-1.9),F,G,1.,q);if(w.x<r.x)PAR=q;r=U(r,w);}else r=U(r,vec2(bb,1.));}
 if(w0.z>0.&&w0.y<2.6+dep.y)r.x=min(r.x,w0.z+.15);
 return r;
}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l,float mx){float t=.06;for(int i=0;i<90;i++){float h=map(p+l*t).x;if(h<.002)return 0.;t+=clamp(h*.8,.012,.4);if(t>mx)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=.03+.12*float(i);o+=(h-map(p+n*h).x)*s;s*=.72;}return sat(1.-1.1*o);}
void main(){queue();
 vec2 uv=(2.*gl_FragCoord.xy-R)/R.y;vec3 f=normalize(vise-cam),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f),rd=normalize(uv.x*r+uv.y*u+zoom*f);
 float t=length(cam-vise)-8.,tm=t+17.;vec2 h;bool ok=false;for(int i=0;i<420;i++){h=map(cam+rd*t);if(h.x<.0025){ok=true;break;}t+=h.x*.7;if(t>tm)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=cam+rd*t;float m=h.y;PAR=vec2(0);map(p);vec2 par=PAR;vec3 n=norm(p,m==1.||m==8.?.03:.006);if(m==7.&&dot(n,rd)>0.)n=-n;
 vec3 l=normalize(soleil);float key=dot(n,l),sh=key>0.?ombre(p+n*.02,l,m==7.?7.:mix(7.,.5,smoothstep(-.7,-2.3,p.x))):0.;float A=ao(p,n);vec3 w0=p;p=cor(p);
 float fr=1.-sat(-dot(n,rd));float li=m==2.?1.:0.;
 if(m==8.){float s;float qa=min(bez(p,Q0,Q1,Q2).x,bez(p,Q2,Q3,Q4).x);if(p.z>.5&&length(p-TE)<1.3)s=.5;else if(p.x<-1.7){vec2 a=bez(p,Q0,Q1,Q2),b=bez(p,Q2,Q3,Q4),c=bez(p,Q4,Q5,Q6);s=(a.x<b.x&&a.x<c.x?a.y:b.x<c.x?1.+b.y:2.+c.y)*6.5;}else if(p.x<.4&&p.y<2.2)s=p.x*3.6+p.y;else s=plaque(p).y;float e=fract(s);li=min(e,1.-e);}
 if(m==1.){li=1.;vec2 v=plaque(p);if(p.y>3.3&&p.z<TE.z){float e=fract(v.y*1.0);float k=.5-.32*hash3(vec3(floor(v.y),3.,7.)).x;if(v.x>k)li=min(e,1.-e)*1.5;}
  float e=1.;if(w0.z>.5&&w0.y<1.25&&w0.y>.62)e=fract(w0.y*6.5+w0.x*1.6);bool av=abs(w0.x-p1C.x)<abs(w0.x-p2C.x);float lx=av?mix(p1D.x,p1C.x,.4)-.056:mix(p2D.x,p2C.x,.4)+.044;if(e<1.&&hash3(vec3(floor(w0.y*6.5+w0.x*1.6),av?1.:2.,3.)).x>.35){li=min(li,min(e,1.-e)*1.3+max(0.,abs(w0.x-lx)-.09)*2.);}}
 if(length(p-TE)<2.7&&p.y>4.){vec3 q=local(p);
  if(m==2.){li=1.;tete(q);float u=CORNE*5.2;if(CORNE<1.55){float e=fract(u);li=min(e,1.-e)*1.6;}}
  if(m==1.&&q.z>4.){vec2 v=q.xy;if(OEIL(v)<0.){m=4.;par=vec2((v.x-149.5+(v.y-208.)*.35)/8.,(208.-v.y)/11.);}else if(PAUP(v)<0.||NARINE(v)<0.)m=12.;
   float e=min(seg(v,vec2(120,219),vec2(128,216.5)),seg(v,vec2(128,216.5),vec2(137,218)));e=min(e,seg(v,vec2(130,206),vec2(136,197)));e=min(e,seg(v,vec2(166,213),vec2(173,212)));e=min(e,min(seg(v,vec2(168,190),vec2(170,198)),seg(v,vec2(191,190),vec2(201,176))));li=min(li,e*.07+.02);}
 }
 if((m==1.||m==12.)&&p.z>TE.z&&length(p-TE)<1.6){key=dot(n,normalize(vec3(.3,.75,.9)))*.9;sh=1.;A=max(A,.85);}
 if(m==8.&&p.z>TE.z&&length(p-TE)<1.6)A=max(A,.8);
 o0=vec4(n,t);o1=vec4(m,key*sh,A,li);o2=vec4(par,fr,p.z<-.45&&m!=4.&&(p.y<2.2||p.z<-.95)?(p.y<2.2?1.:.6):0.);
}
