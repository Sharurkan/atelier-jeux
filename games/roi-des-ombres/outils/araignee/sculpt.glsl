#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2; // normale et profondeur ; matière, lumière, creux ; trait, reflet, oeil
uniform vec2 R;uniform vec4 vue;uniform float reine;
// pose (poses.mjs) : corps cabré, abdomen, crochets, pattes avant levées (devant, au fond), bras de la Reine ; corps déplacé ; décalage du bout de chaque patte (0 à 3 devant, 4 à 7 au fond)
uniform float ra,la,mc,le1,le2,bu;uniform vec2 dep;uniform vec3 p0,p1,p2,p3,p4,p5,p6,p7;
vec3 bout(int i){return i==0?p0:i==1?p1:i==2?p2:i==3?p3:i==4?p4:i==5?p5:i==6?p6:p7;}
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
// repère de la bête : x vers l'arrière, y vers le bas, z vers nous. On la regarde tournée d'un tiers et d'un peu au-dessus.
const float SOL=150.;
vec3 enBete(vec3 c){c.yz=rot(-.16)*c.yz;c.xz=rot(-.56)*c.xz;return c;}
vec3 leve(vec3 p){p.xy-=dep;p.xy=vec2(100,30)+rot(ra)*(p.xy-vec2(100,30));return p;}   // corps levé vers corps au repos
vec3 baisse(vec3 p){p.xy=vec2(100,30)+rot(-ra)*(p.xy-vec2(100,30));p.xy+=dep;return p;}
vec3 enVentre(vec3 p){p.xy-=dep;p.xy=vec2(100,30)+rot(la)*(p.xy-vec2(100,30));return p;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float BAGUE;float POIL;
// segment de patte : poils en dents de scie le long du membre
float seg3(vec3 p,vec3 a,vec3 b,float r1,float r2,float n,float h,out float t){t=sat(dot(p-a,b-a)/dot(b-a,b-a));vec3 ax=normalize(b-a),w=p-a;w-=ax*dot(w,ax);vec3 e=vec3(0,-1,0);e=normalize(e-ax*dot(e,ax)+vec3(1e-4));float c=dot(w,e)/max(length(w),1e-3);return cone(p,a,b,r1,r2)-h*pow(fract(t*n),2.2)*smoothstep(.86,1.,c)*step(.1,t)*step(t,.95);} // épines de poil sur le dessus
float pattes(vec3 p,float cote){float d=1e3;
 for(int i=0;i<4;i++){float k=float(i);vec2 v=cote>0.?(i==0?mix(vec2(-.42,.9),vec2(-.86,.5),le1):i==1?vec2(-.12,1.):i==2?vec2(.34,.94):vec2(.8,.6)):(i==0?vec2(-.93,-.36):i==1?vec2(-.52,-.85):i==2?vec2(.05,-1.):vec2(.75,-.66));v=normalize(v);
  vec3 D=vec3(v.x,0,v.y),A=baisse(vec3(-34.+k*27.,4.,cote*44.));
  float L=i==0?1.1:i==3?1.08:.92,ha=i==0?-128.:cote>0.?(i==1?-74.:-62.):-112.;
  vec3 K=A+D*(108.*L)+vec3(0,ha-6.,0),J=A+D*(178.*L)+vec3(0,16.,0),T=A+D*(214.*L);T.y=SOL;J.y=mix(J.y,SOL-112.,.6);
  if(i==0){vec3 K2=A+D*(cote>0.?40.:70.)+vec3(0,cote>0.?-104.:-120.,0),J2=A+D*(cote>0.?112.:168.)+vec3(0,cote>0.?-190.:-168.,0),T2=A+D*(cote>0.?226.:262.)+vec3(0,cote>0.?-178.:-92.,0);float le=cote>0.?le1:le2;K=mix(K,K2,le);J=mix(J,J2,le);T=mix(T,T2,le);}
  {vec3 o=bout(cote>0.?i:i+4);K+=o*vec3(.35,.5,.35);J+=o*vec3(.75,.9,.75);T+=o;}
  float bb=length(p-(A+T)*.5)-length(A-T)*.5-120.;if(bb>30.){d=min(d,bb);continue;}
  float t0,t1,t2;float a=seg3(p,A,K,15.,13.,4.,12.,t0);a=smin(a,ell(p-mix(A,K,.45),vec3(19,24,19)),8.);float b=seg3(p,K,J,14.,9.5,5.,13.,t1),c=seg3(p,J,T,9.5,1.6,4.,8.,t2);
  float x=smin(smin(a,b,4.),c,3.);
  if(x<d){d=x;BAGUE=a<min(b,c)?(t0>.72&&t0<.9?1.:0.):b<c?((t1>.2&&t1<.4)||(t1>.68&&t1<.86)?1.:0.):(t2>.22&&t2<.44?1.:0.);}}
 return d;}
const vec3 AB=vec3(158,-78,0),RA=vec3(122,94,98);
// corne courbe en quatre morceaux
float corne(vec3 q,vec3 a,vec3 m,vec3 b,float w){float d=1e3;vec3 u=a;for(int i=1;i<=5;i++){float t=float(i)/5.;vec3 v=mix(mix(a,m,t),mix(m,b,t),t);d=min(d,cone(q,u,v,mix(w,.5,t-.2),mix(w,.5,t)));u=v;}return d;}
// la Reine, du bassin à la couronne. h : corps levé, q : même chose en symétrique. parties : 8 corps 9 visage 10 cheveux
vec2 reineBuste(vec3 h,vec3 q){float bb=length(h-vec3(-66,-140,0))-128.;if(bb>20.)return vec2(bb,161.);vec2 r=vec2(1e3,0.);
 float d=cone(h,vec3(-50,-26,0),vec3(-56,-88,0),27.,15.);d=smin(d,ell(h-vec3(-58,-122,0),vec3(19,32,26)),14.);d=smin(d,cone(h,vec3(-58,-142,0),vec3(-62,-170,0),9.,7.),8.);d=smin(d,length(q-vec3(-56,-143,29))-12.,9.);
 vec3 c1=mix(vec3(-62,-102,58),vec3(-88,-130,62),bu),c2=mix(vec3(-112,-112,60),vec3(-142,-146,58),bu);
 d=smin(d,cone(q,vec3(-56,-143,31),c1,11.,8.),4.);float av=cone(q,c1,c2,9.,6.5);d=smin(d,av,3.);d=smin(d,ell(q-c2-vec3(-5,0,0),vec3(11,8,9)),3.);
 r=vec2(d,161.);
 // or : plastron, ceinture, brassards, épaulières à pointes, griffes
 float o=smin(ell(q-vec3(-68,-124,10),vec3(17,18,16)),max(ell(h-vec3(-58,-122,0),vec3(22,34,28.5)),abs(h.y+122.)-14.),5.);
 o=min(o,max(cone(h,vec3(-50,-26,0),vec3(-56,-88,0),30.5,18.),abs(h.y+58.+.12*h.x)-6.));
 {vec3 u=normalize(c2-c1);float t=dot(q-c1,u);o=min(o,max(av-3.2,abs(t-34.)-12.));}
 o=min(o,ell(q-vec3(-56,-150,35),vec3(18,12,17)));for(int i=0;i<3;i++){float k=float(i);o=min(o,corne(q,vec3(-60.+k*9.,-154,38),vec3(-60.+k*12.,-172.-k*2.,54),vec3(-66.+k*24.,-200.+k*12.,62.),6.5));}
 {vec3 u=normalize(c2-c1);for(int i=0;i<4;i++){float k=float(i)-1.5;vec3 b=c2+u*12.+vec3(0,k*2.6,k*5.);o=min(o,corne(q,b,b+u*14.+vec3(0,-7.+k,k*3.),b+u*27.+vec3(0,6,k*1.5),3.8));}}
 r=U(r,vec2(o,169.));
 // tête : visage pâle, cheveux, couronne
 vec3 g=h-vec3(-68,-186,0);float v=smin(ell(g,vec3(16,20,14.5)),ell(g-vec3(-6,13,0),vec3(9,10,8.5)),5.);v=smin(v,ell(g-vec3(-15.5,4,0),vec3(3.5,6,2.4)),3.);r=U(r,vec2(v,188.));
 float ch=max(ell(g-vec3(5,-3,0),vec3(20,22,19)),-(length(vec3(g.x+22.,g.y-5.,g.z)/vec3(1.,1.35,.98))-15.5));
 vec3 w=vec3(h.xy,abs(h.z)*.62);ch=smin(ch,corne(w,vec3(-54,-194,4),vec3(-6,-176,8),vec3(-18,-70,16),21.)*.8,6.);ch=smin(ch,corne(vec3(h.xy,abs(h.z)),vec3(-70,-200,15),vec3(-80,-176,22),vec3(-72,-138,19),6.5),2.);
 r=U(r,vec2(ch,207.));
 float co=max(ell(g-vec3(4,-4,0),vec3(23,25,21.5)),abs(g.y+13.-.25*g.x)-3.2);
 co=min(co,corne(h,vec3(-83,-202,0),vec3(-88,-224,0),vec3(-80,-252,0),5.5));co=min(co,corne(q,vec3(-77,-204,12),vec3(-78,-226,20),vec3(-66,-246,24),5.));co=min(co,corne(q,vec3(-64,-206,19),vec3(-58,-224,32),vec3(-42,-236,38),4.6));
 r=U(r,vec2(co,169.));
 return U(r,vec2(length(h-vec3(-89.5,-198,0))-3.6,171.));}
// parties : 1 abdomen 2 corselet et tête 3 pattes 4 yeux 5 crochets 6 pattes du fond 7 épines
vec4 OE; // centre et rayon de l'oeil touché
vec2 map(vec3 c){vec3 p=enBete(c),h=leve(p),q=vec3(h.xy,abs(h.z));vec2 r=vec2(1e3,0.);
 // abdomen : une goutte, dressée quand elle se cabre
 vec3 e=enVentre(p);float ab=ell(e-AB,RA);ab=smin(ab,cone(e,vec3(232,-52,0),vec3(288,-26,0),44.,7.),34.);
 r=vec2(ab,21.);
 float th=ell(h-vec3(4,0,0),vec3(76,42,58));th=smin(th,ell(h-vec3(-74,-6,0),vec3(54,50,54)),18.);th=smin(th,cone(h,vec3(60,-8,0),vec3(96,-34,0),20.,20.),12.);
 th=smin(th,ell(q-vec3(-108,-32,19),vec3(22,9,20)),8.); // arcades
 r=U(r,vec2(th,47.));
 // yeux : deux grands, puis trois paires
 for(int i=0;i<4;i++){vec4 o=i==0?vec4(-119,-8,20,17.):i==1?vec4(-104,-44,13,8.5):i==2?vec4(-97,-10,50,10.5):vec4(-80,-46,32,8.);float s=h.z<0.?-1.:1.;float d=length(q-o.xyz)-o.w;if(d<r.x){r=vec2(d,84.);OE=vec4(baisse(vec3(o.xy,o.z*s)),o.w);}}
 // mâchoires et crochets
 vec3 m0=vec3(-108,20,20),m1=vec3(-126,58,23),m2=mix(vec3(-136,90,23),vec3(-154,78,32),mc),m3=mix(vec3(-116,128,15),vec3(-166,130,26),mc);
 float t;float ch=seg3(q,m0,m1,21.,18.,3.,4.,t);r=U(r,vec2(ch,41.));
 float cr=1e3;{vec3 g0=m1+vec3(-3,9,0),g1=m2+(m2-(g0+m3)*.5)*.9,u=g0;for(int i=1;i<=6;i++){float w=float(i)/6.;vec3 v=mix(mix(g0,g1,w),mix(g1,m3,w),w);cr=min(cr,cone(q,u,v,mix(12.5,.6,(w-.1667)),mix(12.5,.6,w)));u=v;}}r=U(r,vec2(cr,103.));
 // palpes
 vec3 a0=vec3(-76,20,40),a1=mix(vec3(-122,14,60),vec3(-116,44,74),mc),a2=mix(vec3(-132,66,58),vec3(-158,66,92),mc);float pa=smin(seg3(q,a0,a1,10.,8.5,5.,2.5,t),seg3(q,a1,a2,8.5,5.,5.,2.5,t),3.);r=U(r,vec2(pa,t>.55?48.:41.));
 // épines du dos
 float ep=1e3;for(int i=0;i<5;i++){float k=float(i),x=-.62+k*.33;vec3 b=AB+RA*vec3(x,-sqrt(1.-x*x)*.96,0.);vec3 n=normalize(vec3(x*.8+.35,-1,0.));if(reine>.5){float L=74.-abs(k-2.)*9.;ep=min(ep,corne(e,b-n*4.,b+n*L*.6,b+n*L*.9+vec3(L*.45,4.,0),13.));}else ep=min(ep,cone(e,b,b+n*(30.-abs(k-2.)*3.),9.,.5));}
 r=U(r,vec2(ep,reine>.5?149.:147.));
 if(reine>.5){ // couronne de cornes, joyau, collerette de plaques
  float co=1e3;co=smin(co,max(ell(h-vec3(-72,-30,0),vec3(50,34,56)),h.y+34.),5.);r=U(r,vec2(co,149.));
  r=U(r,vec2(ell(h-vec3(-122,-37,0),vec3(8,12,9)),151.));
  r=U(r,reineBuste(h,q));
  float pl=max(ell(h-vec3(8,-6,0),vec3(74,48,62)),h.y+20.+.0016*(h.x-8.)*(h.x-8.));r=U(r,vec2(pl,149.));}
 float n=pattes(p,1.);float bn=BAGUE;if(n<r.x){r=vec2(n,bn>.5?(reine>.5?69.:68.):61.);}
 float f=pattes(p,-1.);bn=BAGUE;if(f<r.x)r=vec2(f,bn>.5?(reine>.5?129.:122.):127.);
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<60;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>170.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
// crâne peint sur l'abdomen : 0 rien, 1 clair, 2 trou
float crane(vec2 a){float d=length((a-vec2(0,-.08))/vec2(1.,.92))-.36;d=min(d,max(abs(a.x)-.2+.12*(a.y-.3),abs(a.y-.32)-.17));if(d>0.)return 0.;vec2 s=vec2(abs(a.x),a.y);if(length((s-vec2(.155,-.03))/vec2(1.,1.15))<.105)return 2.;if(dent(a,vec2(-.045,.17),vec2(.045,.17),vec2(0,.07))<0.)return 2.;if(a.y>.29&&abs(fract(a.x*8.5+.5)-.5)<.09)return 2.;return 1.;}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<420;i++){h=map(vec3(q,330.)+rd*t);if(h.x<.12){ok=true;break;}t+=h.x*.55;if(t>720.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,330.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec4 oe=OE;vec3 n=norm(p,pt==1.?2.:1.);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.2,l):0.,A=ao(p,n),li=0.;vec2 ey=vec2(0);vec3 b=enBete(p);
 if(pt==4.){vec3 o=p-vec3(0);vec3 d=enBete(p)-oe.xyz;vec3 dx=enBete(vec3(1,0,0)),dy=enBete(vec3(0,1,0));ey=vec2(dot(d,dx),dot(d,dy))/oe.w;}
 if(pt==1.){vec3 v=normalize((enVentre(b)-AB)/RA);vec3 C=normalize(vec3(-.30,-.60,.74)),X=normalize(vec3(C.z,0,-C.x)),Y=normalize(vec3(0,1,0)-C*C.y);vec2 a=vec2(dot(v,X),dot(v,Y));if(dot(v,C)>-.2){float k=crane(reine>.5?a*1.5+vec2(0,-.06):a);if(k==1.)m=8.;else if(k==2.)m=7.;
   else if(reine>.5){vec2 g=a*1.5+vec2(0,-.06);float cy=-.40-.16*abs(1.-2.*fract(g.x*3.3+.5)); // couronne du crâne, puis toile
    if(abs(g.x)<.30&&g.y<-.34&&g.y>cy-.06)m=9.;
    else{float an=atan(a.y,a.x)/6.28318*10.,f=abs(fract(an)-.5),d=length(a)*(1.+.10*(1.-4.*f*f));float ra=abs(fract(d*5.2)-.5)/5.2;
     if(d>.42&&(ra<.009||(.5-f)*.628*length(a)<.008))m=11.;}}}
  if((m==1.||m==11.)&&v.y>.55)m=7.;
  if(reine<.5&&m==1.&&length(v.yz)>.42){float an=atan(v.z,-v.y),w=v.x*6.+.5*sin(an*7.),f=floor(w);if(fract(w)<.075&&sin(an*13.+f*2.4)>.35)li=1.;}} // mèches de poil
 if(pt==9.){vec3 g=leve(b)-vec3(-68,-186,0);float z=abs(g.z);if(g.x<-4.){vec2 e=vec2(z-6.6,g.y-.5+.42*(z-6.6));
   if(length(e/vec2(4.4,1.9))<1.){m=4.;ey=e/6.;}else if(length(e/vec2(6.2,3.4))<1.)m=12.;
   else if(length(vec2(g.z/4.2,(g.y-13.5)/1.5))<1.)m=5.;
   else if(abs(z-6.8)<.55&&g.y>3.&&g.y<13.-abs(z-6.)*2.)m=5.;}
   key=max(key,.0);A=max(A,.8);}
 if(pt==10.){vec3 u=leve(b);if(fract(u.x*.13+u.y*.035+sin(u.y*.05)*.5)<.09&&u.y>-190.)li=1.;}
 if(pt==6.)sh=1.;
 if(m!=4.)key*=.84;if(pt==7.||pt==5.||m==9.)key/=.84;
 if(pt==2.)A=max(A,.6);
 float sp=pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),10.)*sh;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=m==4.?vec4(0,ey,2.):vec4(li,sp,.5,0.);}
