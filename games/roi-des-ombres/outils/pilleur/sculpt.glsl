#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2; // normale et profondeur ; matière, lumière, creux ; trait, reflet, oeil
uniform vec2 R;uniform vec4 vue;
// pose (poses.mjs) : buste (angle, déplacement), tête, gueule, oreilles, sac ; jambes : genou, cheville, pied ; bras : coude, main, lame, courbe (1 : devant, 2 : au fond)
uniform float rc,rt,gu,ore,sac;uniform vec2 dep,pF1,pF2;uniform vec3 pK1,pC1,pK2,pC2,pE1,pM1,pL1,pH1,pE2,pM2,pL2,pH2;
#define sat(x) clamp(x,0.,1.)
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba),rr=r1-r2,a2=l2-rr*rr,il=1./l2;vec3 pa=p-a;float y=dot(pa,ba),z=y-l2;vec3 q=pa*l2-ba*y;float x2=dot(q,q),y2=y*y*l2,z2=z*z*l2,k=sign(rr)*rr*rr*x2;if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il-r1;return(sqrt(x2*a2*il)+y*rr)*il-r1;}
float seg(vec2 p,vec2 a,vec2 b){vec2 e=b-a,w=p-a;return length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.));}
float dent(vec2 p,vec2 a,vec2 b,vec2 t){vec2 e0=b-a,e1=t-b,e2=a-t,v0=p-a,v1=p-b,v2=p-t;vec2 q0=v0-e0*sat(dot(v0,e0)/dot(e0,e0)),q1=v1-e1*sat(dot(v1,e1)/dot(e1,e1)),q2=v2-e2*sat(dot(v2,e2)/dot(e2,e2));float s=sign(e0.x*e2.y-e0.y*e2.x);vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));return -sqrt(d.x)*sign(d.y);}
// contour gonflé : d au bord, T épaisseur, w largeur de l'arrondi
float gonfle(float d,float z,float T,float w){float i=1.-clamp(-d/w,0.,1.);float h=T*sqrt(max(1.-i*i,0.));z=abs(z);return d>0.?length(vec2(d,max(z-1.,0.))):max(d,(z-h-1.)*.5);}
// corne courbe en quatre morceaux
float corne(vec3 q,vec3 a,vec3 m,vec3 b,float w){float d=1e3;vec3 u=a;for(int i=1;i<=5;i++){float t=float(i)/5.;vec3 v=mix(mix(a,m,t),mix(m,b,t),t);d=min(d,cone(q,u,v,mix(w,.5,t-.2),mix(w,.5,t)));u=v;}return d;}
// repère : x vers l'arrière, y vers le bas (sol à 0), z vers nous
vec3 enBete(vec3 c){c.yz=rot(-.12)*c.yz;c.xz=rot(-.56)*c.xz;return c;}
const vec3 BA=vec3(22,-82,0);
vec3 leve(vec3 p){p.xy-=dep;p.xy=BA.xy+rot(-rc)*(p.xy-BA.xy);return p;}
vec3 enTete(vec3 h){h.xy=vec2(-12,-148)+rot(-rt)*(h.xy-vec2(-12,-148));return h;}
vec3 baisse(vec3 p){p.xy=BA.xy+rot(rc)*(p.xy-BA.xy);p.xy+=dep;return p;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float dents(float a,float n){return abs(fract(a*n)-.5)*2.;}
// dague courbe et poing. 9 lame, 2 garde, 10 manche, 1 poing
vec2 dague(vec3 p,vec3 m,vec3 dir,vec3 haut,float pt){vec3 w=p-m;if(length(w-dir*30.)>85.)return vec2(length(w-dir*30.)-72.,pt*20.+9.);haut=normalize(haut-dir*dot(haut,dir));vec3 l=cross(dir,haut);vec3 a=vec3(dot(w,dir),dot(w,haut),dot(w,l));
 float t=sat((a.x-14.)/78.),c=26.*t*t-7.*sin(t*3.14),hw=mix(8.,10.,sin(t*2.6))*(1.-pow(t,3.5))+.2;
 float b=max(max(abs(a.y-c)-hw,abs(a.z)-2.6*(1.-.75*sat(abs(a.y-c)/hw))),max(14.-a.x,a.x-92.))*.75;vec2 r=vec2(b,pt*20.+9.);
 r=U(r,vec2(ell(a-vec3(13,0,0),vec3(4.5,14,6)),pt*20.+2.));r=U(r,vec2(min(cone(a,vec3(-20,0,0),vec3(12,0,0),4.4,4.),1e3),pt*20.+10.));r=U(r,vec2(length(a-vec3(-22,0,0))-6.,pt*20.+2.));
 float g=ell(a-vec3(-3,-2,0),vec3(12,9,10));for(int i=0;i<4;i++)g=smin(g,cone(a,vec3(-10.+5.6*float(i),7,-6),vec3(-10.+5.6*float(i),6,7),4.2,3.8),1.6);return U(r,vec2(g,pt*20.+1.));}
float T;
vec2 bras(vec3 h,vec3 e,vec3 c,vec3 m,float pt){float d=cone(h,e,c,12.5,9.5);d=smin(d,ell(h-mix(e,c,.4),vec3(15,16,14)),6.);d=smin(d,cone(h,c,m,10.5,7.),4.);vec3 u=normalize(m-c);float t=dot(h-c,u),L=length(m-c);vec2 r=vec2(d,pt*20.+1.);
 float br=max(cone(h,c,m,13.6,10.5),abs(t-L*.62)-L*.2);return U(r,vec2(br,pt*20.+10.));}
// parties : 1 tête 2 capuche 3 corps 4 yeux 5 sac 6 jambes proche 7 jambe du fond 8 bras proche 9 bras du fond 10 oreilles 11 ceinture 12 pièces
vec4 OE;
vec2 map(vec3 cc){vec3 p=enBete(cc),h=leve(p),q=vec3(h.xy,abs(h.z));vec2 r=vec2(1e3,0.);
 // tête : crâne, pommettes, mâchoire, grand nez crochu
 vec3 ht=enTete(h);vec3 g=ht-vec3(-38,-176,0),gq=vec3(g.xy,abs(g.z));float d=ell(g,vec3(36,33,34));d=smin(d,ell(g-vec3(-12,20.+3.*gu,0),vec3(27,17.+4.*gu,29)),9.);d=smin(d,ell(gq-vec3(-22,8,20),vec3(12,9,12)),7.);
 d=smin(d,ell(gq-vec3(-31,-14,12),vec3(12,5,13)),5.); // arcades
 float nz=corne(g,vec3(-28,-4,0),vec3(-72,-12,0),vec3(-84,22,0),12.);nz=smin(nz,ell(gq-vec3(-38,5,8),vec3(9,7,6)),4.);d=smin(d,nz,6.);r=U(r,vec2(d,21.));
 for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec3 o=vec3(-28.5,-3.5,16.*s);float e=length(g-o)-9.6;if(e<r.x){r=vec2(e,84.);OE=vec4(o,9.6);}}
 // oreilles longues qui percent la capuche
 {vec3 a=vec3(4,-2,30),b=vec3(34,-26.+ore,98),u=normalize(b-a),w=gq-a;float t=dot(w,u)/length(b-a);vec3 v=normalize(vec3(-.55,-.8,.05));v=normalize(v-u*dot(v,u));vec3 n=cross(u,v);float hw=20.*sqrt(sat(t+.12))*(1.-sat(t))*1.45+.3;vec2 c=vec2(dot(w,v),dot(w,n));
  float o=max(max(abs(c.x)-hw,abs(c.y-.012*c.x*c.x)-4.*(1.-.6*sat(t))),max(-t*70.,(t-1.)*70.))*.7;r=U(r,vec2(o-.8,abs(c.x)<hw*.55&&t>.1&&t<.86?208.:201.));}
 // capuche ouverte devant, pointe cassée vers l'arrière
 {float c=ell(g-vec3(5,-5,0),vec3(42,42,42));c=smin(c,corne(ht,vec3(-20,-204,0),vec3(34,-238,0),vec3(66,-196,0),25.),14.);
  float ou=length((g-vec3(-50,5,0))/vec3(1.25,1.06,.92))-37.;c=max(c,-ou);c=max(c,-(d-1.5));
  c=smin(c,max(ell(h-vec3(2,-140,0),vec3(42,36,50)),h.y+118.-15.*dents(atan(h.z,h.x-2.)/6.2832,8.)),7.);r=U(r,vec2(c,47.));}
 // torse penché, ventre, tunique déchirée
 float b=ell(h-vec3(4,-122,0),vec3(29,34,32));b=smin(b,ell(h-vec3(16,-92,0),vec3(27,24,28)),12.);r=U(r,vec2(b,61.));
 {float tu=cone(h,vec3(18,-88,0),vec3(22,-52,0),29.,37.);tu=max(tu,h.y+48.-20.*dents(atan(h.z,h.x-20.)/6.2832+.06,7.));tu=max(tu,-h.y-92.);r=U(r,vec2(tu,67.));
  float ce=max(cone(h,vec3(18,-98,0),vec3(20,-76,0),31.,33.5),abs(h.y+86.)-6.5);r=U(r,vec2(ce,230.));r=U(r,vec2(ell(h-vec3(-14,-86,6),vec3(6,9,9)),222.));
  float po=ell(h-vec3(8,-72,36),vec3(12,13,9));r=U(r,vec2(po,230.));
  float ba=max(ell(h-vec3(4,-122,0),vec3(32.5,37,35.5)),abs(dot(h-vec3(4,-122,0),normalize(vec3(.35,.75,-.62))))-5.);r=U(r,vec2(ba,230.));}
 // sac de butin, noué, ouvert, et pièces
 {vec3 s=vec3(vec2(36,-130)+rot(-sac)*(h.xy-vec2(36,-130)),h.z)-vec3(74,-130,6);float t=ell(s,vec3(42,45,42));t=smin(t,cone(s,vec3(-2,-36,0),vec3(-6,-58,0),17.,22.),9.);t-=1.6*sin(atan(s.z,s.x)*9.)*smoothstep(-10.,-44.,s.y);t=max(t,-60.-s.y+3.*sin(atan(s.z,s.x)*5.));r=U(r,vec2(t,110.));
  r=U(r,vec2(max(cone(s,vec3(-3,-41,0),vec3(-4,-47,0),22.5,22.5),abs(s.y+44.)-3.5),102.));
  float pi=1e3;pi=ell(s-vec3(-6,-60,0),vec3(17,9,17));for(int i=0;i<9;i++){float k=float(i),a=k*2.4;vec3 c=vec3(-6.+cos(a)*(k<1.?0.:13.),-64.-(k<1.?9.:6.*fract(k*.37)),sin(a)*(k<1.?0.:13.));vec3 n=normalize(vec3(cos(a*1.7)*.7,-.6,.8+.3*sin(a)));vec3 w=s-c;float hh=dot(w,n);pi=min(pi,max(length(w-n*hh)-9.5,abs(hh)-1.8));}r=U(r,vec2(pi,242.));}
 // jambes pliées, grands pieds griffus
 for(int i=0;i<2;i++){float n=i==0?1.:0.;vec3 a=baisse(vec3(20,-78,n>0.?17.:-17.)),k=n>0.?pK1:pK2,c=n>0.?pC1:pC2;vec2 fd=n>0.?pF1:pF2;vec3 o=c+vec3(fd,n>0.?4.:-4.);mat2 fr;{vec2 u=normalize(fd),v=normalize(vec2(-34,9));float co=dot(u,v),si=v.x*u.y-v.y*u.x;fr=mat2(co,si,-si,co);}
  float l=cone(p,a,k,18.,12.);l=smin(l,cone(p,k,c,11.5,7.),4.);l=smin(l,cone(p,c,o,8.,8.),5.);l=smin(l,ell(p-o-vec3(-2,1,0),vec3(13,6,14)),5.);l=max(l,p.y);float pt=n>0.?6.:7.;float t=dot(p-k,normalize(c-k))/length(c-k);r=U(r,vec2(l,pt*20.+(p.y<-9.&&t>.25&&t<.86&&fract(t*5.5)>.2&&l<cone(p,a,k,18.,12.)-.5?10.:1.)));
  float gr=1e3;for(int j=0;j<3;j++){float z=float(j-1)*9.;gr=min(gr,corne(p,o+vec3(fr*vec2(-11,0),z),o+vec3(fr*vec2(-19,-2),z*1.15),o+vec3(fr*vec2(-27,5.5),z*1.25),4.6));}r=U(r,vec2(gr,pt*20.+3.));}
 // bras : proche en prise inversée, puis levé ; celui du fond pointe la dague
 {vec3 e=vec3(6,-142,34),c=pE1,m=pM1;r=U(r,bras(h,e,c,m,8.));r=U(r,dague(h,m,normalize(pL1),normalize(pH1),8.));
  e=vec3(0,-140,-32);c=pE2;m=pM2;r=U(r,bras(h,e,c,m,9.));r=U(r,dague(h,m,normalize(pL2),pH2,9.));}
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<60;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>170.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<360;i++){h=map(vec3(q,260.)+rd*t);if(h.x<.1){ok=true;break;}t+=h.x*.6;if(t>520.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,260.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec4 oe=OE;vec3 n=norm(p,.8);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.2,l):0.,A=ao(p,n),li=0.;vec2 ey=vec2(0);vec3 b=leve(enBete(p));if(pt==1.||pt==2.||pt==4.)b=enTete(b);
 if(pt==4.){vec3 d=b-vec3(-38,-176,0)-oe.xyz;ey=vec2(d.z*sign(oe.z)*-1.,d.y)/8.;ey.x=dot(d,vec3(.35,0,.94))/8.;if(d.y<-2.2-.42*(oe.z>0.?-d.z:d.z)||d.y>6.2)m=12.;}
 if(pt==1.&&m==1.){vec3 g=b-vec3(-38,-176,0);float z=g.z,w=30.,u=z/w;
  float hh=(6.+7.*gu)*(1.-u*u),yc=21.+4.*gu-11.*u*u;
  if(g.x<-6.&&g.x>-46.&&abs(u)<1.&&g.y>10.-8.*u*u){float y=g.y-yc;if(abs(y)<hh){m=5.;float s1=1.-dents(z/11.+.25,1.),s2=1.-dents(z/11.+.75,1.);if(y+hh<(7.5+2.5*gu)*s1||hh-y<(6.5+2.*gu)*s2)m=3.;}}
  if(m==1.){vec2 k=vec2(abs(z),g.y);if(g.x<-60.&&length((vec2(abs(z)-4.5,g.y-7.))/vec2(2.6,2.))<1.)m=12.;
   if(abs(k.y-(-20.+.02*k.x*k.x))<.8&&k.x<13.&&g.x<-20.)li=1.;}}
 if(pt==2.){float a=atan(b.z,b.x);if(b.y<-190.&&abs(fract(a*2.2+b.y*.012)-.5)<.03)li=1.;A=max(A,.35);}
 if(pt==5.&&m==10.){vec3 s=vec3(vec2(36,-130)+rot(-sac)*(b.xy-vec2(36,-130)),b.z)-vec3(74,-130,6);vec2 k=vec2(s.x-2.,s.y-8.);if(s.z>0.){float ca=max(abs(k.x),abs(k.y));if(abs(ca-13.)<.6||(ca<17.&&ca>13.&&fract((abs(k.x)>abs(k.y)?k.y:k.x)*.16)<.2))li=1.;}}
 if(pt==3.&&m==1.&&b.x<2.&&b.y>-122.&&abs(b.z)<19.)m=8.;
 if(m!=4.)key*=.86;if(pt==9.||pt==7.)key*=.9;if(m==2.||m==9.)key/=.86;
 float sp=pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),10.)*sh;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=m==4.?vec4(0,ey,1.):vec4(li,sp,.5,0.);}
