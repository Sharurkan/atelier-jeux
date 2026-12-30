#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2; // normale et profondeur ; matière, lumière, creux ; trait, reflet, oeil
uniform vec2 R;uniform vec4 vue;uniform float jaw,givre,croc,bosse,mus,svelte;
uniform float rc,rt,rq,rb;uniform vec2 dep,pA1,pA2,pA3,pAF,pB1,pB2,pB3,pBF,pD1,pD2,pD3,pDF,pG1,pG2,pG3,pGF; // pose (poses.mjs) : corps, tête, queue, dos rond ou creux, déplacement ; pattes avant A (devant) et B (au fond), arrière D et G : deux articulations, le pied, la direction des doigts
#define sat(x) clamp(x,0.,1.)
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba),rr=r1-r2,a2=l2-rr*rr,il=1./l2;vec3 pa=p-a;float y=dot(pa,ba),z=y-l2;vec3 q=pa*l2-ba*y;float x2=dot(q,q),y2=y*y*l2,z2=z*z*l2,k=sign(rr)*rr*rr*x2;if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il-r1;return(sqrt(x2*a2*il)+y*rr)*il-r1;}
float seg(vec2 p,vec2 a,vec2 b){vec2 e=b-a,w=p-a;return length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.));}
float dent(vec2 p,vec2 a,vec2 b,vec2 t){vec2 e0=b-a,e1=t-b,e2=a-t,v0=p-a,v1=p-b,v2=p-t;vec2 q0=v0-e0*sat(dot(v0,e0)/dot(e0,e0)),q1=v1-e1*sat(dot(v1,e1)/dot(e1,e1)),q2=v2-e2*sat(dot(v2,e2)/dot(e2,e2));float s=sign(e0.x*e2.y-e0.y*e2.x);vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));return -sqrt(d.x)*sign(d.y);}
// contour gonflé : d au bord, T épaisseur, w largeur de l'arrondi
float gonfle(float d,float z,float T,float w){float i=1.-clamp(-d/w,0.,1.);float h=T*sqrt(max(1.-i*i,0.));z=abs(z);return d>0.?length(vec2(d,max(z-1.,0.))):max(d,(z-h-1.)*.5);}
//CONTOURS
// articulations : le corps bascule autour de la hanche, la tête autour de la nuque
const vec2 H=vec2(510,215),N=vec2(186,150),PV=vec2(114,172);
vec2 enCorps(vec2 p){p=H+rot(-rc)*(p-H);p.y+=rb*smoothstep(290.,395.,p.x)*(1.-smoothstep(405.,520.,p.x));
 p.y+=bosse*smoothstep(196.,300.,p.x)*(1.-smoothstep(330.,500.,p.x))*(1.-smoothstep(70.,250.,p.y));p.y+=svelte*smoothstep(330.,400.,p.x)*(1.-smoothstep(430.,500.,p.x))*smoothstep(170.,250.,p.y);return p;}
vec2 enTete(vec2 p){return N+rot(-rt)*(p-N);}
vec2 enMach(vec2 p){return PV+rot(jaw)*(p-PV);}vec2 deMach(vec2 p){return PV+rot(-jaw)*(p-PV);}
// matière + 20 × partie. parties : 1 corps 2 membres 3 crinière 4 tête 5 queue 6 membres du fond 7 joue
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
// patte : talon, trois doigts bombés et leurs griffes. f = direction des doigts
float patte(vec3 q,vec3 a,float r,vec2 f,inout float g){vec2 w=q.xy-a.xy;f=normalize(f);{vec2 f0=vec2(-.994,.109);float co=dot(f0,f),si=f0.x*f.y-f0.y*f.x;q.xy=a.xy+vec2(co*w.x+si*w.y,co*w.y-si*w.x);f=f0;}vec3 F=vec3(f,0.);float x=ell(q-a-F*r*.35,vec3(r*1.35,r*.9,r*.95)),d=1e3;
 for(int i=0;i<3;i++){float k=float(i);vec3 b=a+F*r*(1.95-.72*k)+vec3(0,r*(.3+.05*k),r*(-.5+.62*k));d=min(d,smin(ell(q-b,vec3(r*.6,r*.52,r*.46)),cone(q,b,a+vec3(-r*.1*k,-r*.2,r*(-.3+.4*k)),r*.42,r*.5),3.));g=min(g,cone(q,b+F*r*.4+vec3(0,r*.02,r*.12),b+F*r*.98+vec3(0,r*.5,r*.12),r*.21,.4));}
 return max(smin(x,d,1.),q.y-a.y-r*.86);}
vec2 tete(vec3 q){vec2 p=q.xy,m=enMach(p);float z=q.z;
 float d=smin(gonfle(C_CRANE(p),z,42.,34.),gonfle(C_JOUE(p),z-16.,42.,26.),10.);d=smin(d,ell(q-vec3(29,171,14),vec3(12,10,13)),5.);
 d=smin(d,gonfle(C_MACH(m),z-6.,26.,14.),6.);d=smin(d,gonfle(C_OREILLE(p),z-34.,13.,12.),9.);vec2 r=vec2(d,87.);
 r=U(r,vec2(gonfle(C_LEVRE(m),z-22.,14.,5.),92.));
 r=U(r,vec2(gonfle(OREILLE2(p),z+26.,8.,9.),67.));
 vec2 a=deMach(vec2(70,226)),b=deMach(vec2(102,200));float g=min(dent(p,vec2(112,164),vec2(40,185),a),dent(p,vec2(112,164),a,b));g=min(g,min(dent(p,vec2(114,170),vec2(98,154),vec2(70,166)),dent(p,vec2(114,170),vec2(70,166),vec2(40,184))));
 {vec2 o=(vec2(40,185)+a)*.5;g=max(g,.62*length(a-vec2(40,185))+13.-length(p-o));} // de profil, la gueule est ouverte sur le décor : la joue ne ferme que le fond
 r=U(r,vec2(gonfle(g,z,3.,3.),94.));r=U(r,vec2(gonfle(C_LANGUE(m),z,10.,8.),85.));
 float t=dent(p,vec2(44,185),vec2(50,183),vec2(47,193));t=min(t,dent(p,vec2(52,182),vec2(63,176),vec2(64,203)));t=min(t,dent(p,vec2(66,174),vec2(72,170),vec2(71,184)));t=min(t,dent(p,vec2(74,169),vec2(80,165),vec2(78,177)));t=min(t,dent(p,vec2(82,164),vec2(87,161),vec2(86,172)));t=min(t,dent(p,vec2(89,161),vec2(94,160),vec2(93,170)));
 r=U(r,vec2(gonfle(t,z-20.,3.,2.),83.));
 t=dent(m,vec2(72,225),vec2(83,221),vec2(72,199));t=min(t,dent(m,vec2(85,219),vec2(90,212),vec2(82,207)));t=min(t,dent(m,vec2(91,211),vec2(96,204),vec2(88,200)));t=min(t,dent(m,vec2(97,203),vec2(101,196),vec2(94,193)));t=min(t,dent(m,vec2(102,195),vec2(106,188),vec2(99,186)));
 return U(r,vec2(gonfle(t,z-26.,3.,2.),83.));}
// l'avant-bras, de l'attaque vers le repos : l'armure le suit
vec2 enBras(vec2 p){vec2 a0=vec2(336,262),b0=vec2(270,336),a=pA1,b=pA2,u=b0-a0,v=b-a;return a0+rot(atan(v.y,v.x)-atan(u.y,u.x))*(p-a);}
float pic(vec3 q,vec2 a,vec2 b,vec2 t){float r=length(a-b)*.5;return cone(q,vec3((a+b)*.5,74.),vec3(t,84.),r,.5);}
vec2 armure(vec3 c){vec2 r=vec2(1e3,0.);vec2 p=c.xy,f=enBras(p);float z=c.z;
 r=U(r,vec2(gonfle(PLASTRON(p),z,69.,40.),169.));r=U(r,vec2(gonfle(SANGLE(p),z,63.,40.),170.));r=U(r,vec2(gonfle(SANGLE2(p),z,62.,9.),170.));
 r=U(r,vec2(gonfle(LAME2(p),z-30.,46.,16.),169.));r=U(r,vec2(gonfle(LAME1(p),z-30.,52.,16.),169.));r=U(r,vec2(gonfle(EPAULE(p),z-30.,60.,26.),169.));
 r=U(r,vec2(min(min(pic(c,vec2(303,92),vec2(327,92),vec2(331,56)),pic(c,vec2(328,107),vec2(350,108),vec2(362,74))),pic(c,vec2(346,124),vec2(364,126),vec2(382,101))),169.));
 r=U(r,vec2(gonfle(BRAS(f),z-56.,29.,20.),189.));r=U(r,vec2(gonfle(COUDE(f),z-56.,36.,16.),189.));r=U(r,vec2(gonfle(POIGNET(f),z-56.,33.,14.),189.));
 float h=1e3;for(int i=0;i<NC;i++){vec4 k=CH[i];vec2 u=p-k.xy;float w=length(u);if(w>16.){h=min(h,w-11.);continue;}float zz=z-mix(74.,24.,smoothstep(float(NC)*.62,float(NC)*.95,float(i)));vec2 q=vec2(dot(u,k.zw),dot(u,vec2(-k.w,k.z)));float s=length(vec2(max(abs(q.x)-3.6,0.),q.y));h=min(h,i%2==0?length(vec2(s-4.2,zz))-1.9:length(vec2(s,max(abs(zz)-3.,0.)))-2.);}
 return U(r,vec2(h,209.));}
// cristal de glace à cinq pans, taillé en pointe
float crist(vec3 p,vec3 a,vec3 b,float w){vec3 v=b-a;float L=length(v);v/=L;vec3 q=p-a;float t=dot(q,v);if(length(q-v*clamp(t,0.,L))>w+26.)return length(q-v*clamp(t,0.,L))-w-6.;vec3 e=normalize(cross(v,vec3(.2,.1,1.))),f=cross(v,e);vec2 k=vec2(dot(q,e),dot(q,f));float d=-1e3;for(int i=0;i<5;i++){float g=float(i)*1.2566+.35;d=max(d,dot(k,vec2(cos(g),sin(g))));}
 float s=t/L;return max(d-w*min(mix(.72,1.,s/.55),(1.-s)/.45),-t)*.8;}
// parure du Loup des neiges : crête, cornes, queue en éclats
float glace(vec3 c,vec3 h,vec3 u){float d=1e3;
 d=min(d,crist(c,vec3(292,104,6),vec3(308,22,14),15.));d=min(d,crist(c,vec3(336,112,0),vec3(388,-22,-6),23.));d=min(d,crist(c,vec3(366,118,18),vec3(434,58,40),14.));d=min(d,crist(c,vec3(394,120,0),vec3(466,6,4),20.));
 d=min(d,crist(c,vec3(440,126,8),vec3(512,44,14),17.));d=min(d,crist(c,vec3(480,134,0),vec3(552,84,0),13.));d=min(d,crist(c,vec3(320,112,30),vec3(338,66,58),11.));
 vec3 g=vec3(h.xy,abs(h.z)),a=vec3(170,100,44),m=vec3(196,2,88),b=vec3(300,-2,84),v=a;for(int i=1;i<=6;i++){float t=float(i)/6.;vec3 w=mix(mix(a,m,t),mix(m,b,t),t);d=min(d,cone(g,v,w,mix(15.,.6,t-.1667),mix(15.,.6,t)));v=w;}
 d=min(d,crist(u,vec3(606,232,6),vec3(634,304,8),11.));d=min(d,crist(u,vec3(642,236,0),vec3(700,300,0),14.));d=min(d,crist(u,vec3(664,214,0),vec3(734,238,4),12.));d=min(d,crist(u,vec3(670,178,0),vec3(730,160,0),11.));d=min(d,crist(u,vec3(656,156,0),vec3(676,96,0),9.));
 return d;}
vec2 map(vec3 p){p.xy-=dep;
 vec3 c=vec3(enCorps(p.xy),p.z),h=vec3(enTete(c.xy),p.z);vec2 r=vec2(1e3,0.);float g=1e3,x;
 // tronc : contour relevé, puis cage, épaule et cuisse en volume
 float d=gonfle(CORPS(c.xy),c.z,58.,62.);d=smin(d,ell(c-vec3(282,196,0),vec3(66,84,60)),16.);
 float cr=gonfle(CRIN(c.xy),c.z,66.,46.),dos=gonfle(DOS(c.xy),c.z,26.,22.);
 // devant, côté spectateur
 vec3 e0=vec3(286,196,44),e1=vec3(pA1,57.),e2=vec3(pA2,59.),e3=vec3(pA3,59.);
 float ep=smin(ell(c-vec3(292,200,38),vec3(44,62,32)),cone(c,e0,e1,34.*mus,25.*mus),14.);ep=smin(ep,cone(c,e1,e2,22.*mus,15.5*mus),10.);ep=smin(ep,ell(c-mix(e1,e2,.22),vec3(24,24,20)),10.);
 float pa=patte(c,e3,18.*mus,pAF,g);pa=smin(pa,cone(c,e2,e3,15.*mus,16.*mus),7.);ep=smin(ep,pa,8.);
 // derrière, côté spectateur : la cuisse suit le corps, le bas reste au sol
 vec3 f0=vec3(506,206,36),f1=vec3(pD1,46.),f2=vec3(pD2,46.),f3=vec3(pD3,48.);
 float cu=smin(ell(p-vec3(508,212,34),vec3(52,62,34)),cone(p,f0,f1,46.,27.),16.);cu=smin(cu,cone(p,f1,f2,24.*mus,13.*mus),12.);cu=smin(cu,cone(p,f2,f3,13.*mus,12.*mus),6.);cu=smin(cu,patte(p,f3+vec3(-3,8,0),15.5,pDF,g),7.);
 r=vec2(smin(d,min(ep,cu),7.),21.);if(min(ep,cu)<d)r.y=41.;
 r=U(r,vec2(dos,27.));
 // au fond
 vec3 k1=vec3(pB1,-46.),k2=vec3(pB2,-48.),k3=vec3(pB3,-48.);float gf=1e3;
 x=cone(c,vec3(246,216,-34),k1,34.,20.);x=smin(x,cone(c,k1,k2,20.*mus,13.*mus),9.);x=smin(x,cone(c,k2,k3,13.*mus,13.*mus),6.);x=smin(x,patte(c,k3,15.5,pBF,gf),7.);
 vec3 j1=vec3(pG1,-42.),j2=vec3(pG2,-44.),j3=vec3(pG3,-46.);
 float y=cone(p,vec3(476,214,-32),j1,42.,23.);y=smin(y,cone(p,j1,j2,21.,12.),9.);y=smin(y,cone(p,j2,j3,12.,11.5),6.);y=smin(y,patte(p,j3,14.5,pGF,gf),7.);
 r=U(r,vec2(min(x,y),127.));g=min(g,gf);
 // queue, crinière, tête
 vec2 u=vec2(545,190)+rot(-rq)*(p.xy-vec2(545,190));r=U(r,vec2(gonfle(QUEUE(u),p.z,26.,24.),101.));
 vec2 t=tete(h);
 if(t.y==87.&&t.x<cr+14.){float s=smin(t.x,cr,12.);if(cr<t.x)t.y=67.;t.x=s;r=U(r,t);}else{r=U(r,vec2(cr,67.));r=U(r,t);}
 // lames de fer du dos
 if(croc>.5)r=U(r,armure(c));else if(givre>.5)r=U(r,vec2(glace(c,h,vec3(u,p.z)),211.));else{float l=1e3;for(int i=0;i<4;i++){float k=float(i);vec2 b=vec2(350.+k*38.,110.+k*8.);vec2 q=c.xy-b;float s=1.2-.13*k;q.x-=.006*(q.y-16.)*(q.y-16.)-2.;l=min(l,gonfle(dent(q,vec2(-20,18)*s,vec2(17,20)*s,vec2(8.,-36.)*s),c.z,11.,10.)*.8);}
 r=U(r,vec2(l,29.));}
 return U(r,vec2(g,2.));}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<70;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>150.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<340;i++){h=map(vec3(q,130.)+rd*t);if(h.x<.12){ok=true;break;}t+=h.x*.75;if(t>260.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,130.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,pt==1.||pt==2.?2.:1.);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.2,l):0.,A=ao(p,n),li=0.;vec2 ey=vec2(0);
 p.xy-=dep;vec2 c=enCorps(p.xy),e=enTete(c);
 if(pt==3.&&p.z>0.&&min(C_JOUE(e),C_OREILLE(e))<0.)pt=4.;
 if(m==2.)m=croc>.5?7.:8.;
 if(pt==4.){bool ma=C_MACH(enMach(e))<1.&&e.y>168.;
  if(m==7.&&C_OREILLE(e)<0.){if(C_PAV(e)<0.){m=8.;if(TR_cPav(e)<.8)m=12.;}}
  else if(m==7.){if(C_NEZ(e)<0.)m=length((e-vec2(28,168))/vec2(5.,2.))<1.?1.:12.;else if(C_OEIL(e)<0.){m=4.;ey=(e-vec2(87.5,134.5))/vec2(6.5,6.5);}else if(C_CERNE(e)<0.)m=12.;else if(ma)m=8.;else if(C_CLAIR(e)<0.)m=8.;else if(C_GRIS(e)<0.)m=1.;
   if(m==8.||m==1.){if(TR_cTete(e)<0.)li=1.;if(croc>.5&&TR_cicatrice(e)<.5)m=5.;}
   key=mix(key,dot(n,normalize(vec3(-.3,-.5,1.1))),.9);sh=1.;A=max(A,.85);if(m==8.&&!ma&&C_MOYEN(e)<0.)m=2.;if(!ma&&(m==8.||m==2.||m==1.))key=max(key,.45);}}
 if(pt==3.&&TR_crin(c)<0.)li=1.;
 if(pt==1.){if(m==1.&&VENTRE(c)<0.)m=8.;if(m==1.&&TR_corps(c)<0.)li=1.;}
 if(pt==2.&&TR_cuisse(p.xy)<0.&&p.x>450.)li=1.;
 if(pt==5.){vec2 u=vec2(545,190)+rot(-rq)*(p.xy-vec2(545,190));if(FRANGE(u)<0.)m=8.;if(TR_queue(u)<0.)li=1.;}
 if(pt==10.)key/=.84;if(pt==6.){key*=1.;sh=1.;A=max(A,.8);}key*=.84;
 if(pt==2.){vec3 a=vec3(pA3,58.),b=vec3(pD3,48.)+vec3(-3,8,0);float e4=min(length(c-a.xy-vec2(4,0)),length(p.xy-b.xy));if(e4<37.+3.*sin(p.x*.55+p.y*.3))m=8.;}
 if(croc>.5){
  if(pt==8.){if(TR_joint(c)<0.)li=1.;if(TR_fente(c)<.5)li=1.;if(m==9.&&TR_braise(c)<1.)m=5.;for(int i=0;i<NR1;i++)if(length(c-RV1[i])<3.)m=8.;}
  if(pt==9.){vec2 f=enBras(c);for(int i=0;i<NR2;i++)if(length(f-RV2[i])<3.)m=8.;}
  if(pt>7.)key/=.84;}
 float sp=pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),10.)*sh;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=m==4.?vec4(0,ey,2.):vec4(li,sp,m==9.?.5-.5*n.y:.5,0.);}
