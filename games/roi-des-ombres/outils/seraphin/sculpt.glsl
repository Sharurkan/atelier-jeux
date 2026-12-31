#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2; // normale et profondeur ; matière, lumière, creux ; trait, reflet, oeil
uniform vec2 R;uniform vec4 vue;// pose (poses.mjs) : corps penché et déplacé, bassin, vent, crinière, cape, pagne ; jambes (genou, cheville, pied tourné)
uniform float ra,ph,vent,chv,cp,pg,ft1,ft2,al;uniform vec2 dep,bas;uniform vec3 n1,a1,n2,a2;
uniform vec3 aC,aM,aB,bC,bM,bD,bH; // bras libre : coude, main, doigts ; bras à l'épée : coude, main, lame, plat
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
vec3 enBete(vec3 c){c.yz=rot(-.08)*c.yz;c.xz=rot(-.52)*c.xz;return c;}
const vec3 BA=vec3(16,-150,0);
vec3 leve(vec3 p){p.xy-=dep;p.xy=BA.xy+rot(ra)*(p.xy-BA.xy);return p;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float dents(float a,float n){return abs(fract(a*n)-.5)*2.;}
// main de fer griffue, autour d'un manche ou tendue
vec2 griffes(vec3 h,vec3 w,vec3 dir,vec3 bas,float pt,float serre){if(length(h-w-dir*18.)>60.)return vec2(length(h-w-dir*18.)-48.,pt*20.+9.);vec3 l=normalize(cross(dir,bas));float d=ell(h-w-dir*6.,vec3(12,10,12));
 for(int i=0;i<4;i++){float k=float(i)-1.5;vec3 a=w+dir*12.+l*k*6.4-bas*3.,m=a+dir*mix(17.,9.,serre)+l*k*3.5*(1.-serre)-bas*mix(7.,3.,serre),b=m+dir*mix(12.,1.,serre)+bas*mix(9.,13.,serre)+l*k*2.*(1.-serre),c=b+dir*mix(9.,-9.,serre)+bas*mix(16.,7.,serre);d=min(d,min(cone(h,a,m,5.2,4.4),cone(h,m,b,4.6,3.6)));d=min(d,cone(h,b,b+(c-b)*.62,3.7,2.9));}
 vec3 a=w+dir*3.+l*10.,m=a+dir*12.+l*9.+bas*6.;d=min(d,min(cone(h,a,m,5.,4.),cone(h,m,m+dir*9.+bas*9.,4.,3.)));return vec2(d,pt*20.+1.);}
// épée géante : m la main, dir vers la pointe. a : le long, travers, épaisseur
vec3 enEpee(vec3 p,vec3 m,vec3 dir,vec3 haut){vec3 w=p-m;haut=normalize(haut-dir*dot(haut,dir));return vec3(dot(w,dir),dot(w,haut),dot(w,cross(dir,haut)));}
vec2 epee(vec3 a){float b=length(a-vec3(50,0,0))-245.;if(b>20.)return vec2(b,202.);float y=abs(a.y),x=a.x-112.;
 float w=x<34.?mix(9.,25.,sat(x/34.)):25.*pow(sat((168.-x)/134.),.72);float f=max(max(y-w,max(-x,x-166.)),abs(a.z)-1.-4.4*sat((w-y)/12.))*.75;vec2 r=vec2(f,209.);
 float g=corne(vec3(a.x,y,a.z),vec3(104,0,0),vec3(98,30,0),vec3(140,58,0),8.);g=min(g,corne(vec3(a.x,y,a.z),vec3(98,0,0),vec3(84,20,0),vec3(98,40,0),6.));g=min(g,ell(a-vec3(104,0,0),vec3(13,11,9)));
 g=min(g,cone(a,vec3(-150,0,0),vec3(-186,0,0),7.,.5));g=min(g,length(a-vec3(-148,0,0))-7.5);for(int i=0;i<4;i++)g=min(g,length(vec2(a.x+110.-52.*float(i),max(length(a.yz)-5.6,0.)))-1.8);r=U(r,vec2(g,202.));
 return U(r,vec2(cone(a,vec3(-150,0,0),vec3(104,0,0),4.2,4.6),209.));}
float gA=0.,gB=0.,gD=1e3;
float plume(vec3 q,float L,float W){float a=q.x,t=sat(a/L);float w=W*sat(.35+a/40.)*pow(1.-t,.55)+.2;float y=abs(q.y);float d=max(y-w,max(-a,a-L));return max(d*.72,(abs(q.z+.42*q.y)-1.6-.9*sat((w-y)/5.))*.75);}
// une aile vue de face : racine, poignet, angles et longueurs de la première et de la dernière plume
vec2 aile(vec3 q,vec2 A,vec2 B,float a0,float a1,float l0,float l1,float z0,float n){vec3 c=vec3((A+B)*.5+vec2(70,-10),z0);float bo=length(q-c)-(l0+90.);if(bo>50.)return vec2(bo,308.);vec2 r=vec2(1e3,0.);
 for(int k=0;k<2;k++){float m=k==0?n:n-2.;for(int i=0;i<13;i++){float f=float(i);if(f>=m)break;float t=f/(m-1.);vec2 o=mix(B,A,pow(t,1.15)*.9);float an=mix(a0,a1,pow(t,.85))+.02*sin(ph*1.-f*.5)*vent*.4,L=mix(l0,l1,pow(t,.8))*(k==0?1.-.05*mod(f,2.):.46),W=(k==0?21.:17.)*mix(1.,.8,t);
  vec2 v=q.xy-o,e=vec2(cos(an),-sin(an));vec2 u=vec2(dot(v,e),dot(v,vec2(-e.y,e.x)));u.y-=.00062*u.x*u.x*(k==0?1.:.6);float d=plume(vec3(u,q.z-z0-(k==0?0.:9.)+t*13.),L,W);if(d<r.x){r=vec2(d,k==0?308.:330.);if(d<gD){gD=d;gA=sat(u.x/L);gB=u.y;}}}}
 vec2 M=mix(A,B,.5)+vec2(-6,-16);float d=min(cone(q,vec3(A,z0+6.),vec3(M,z0+12.),12.,10.),cone(q,vec3(M,z0+12.),vec3(B,z0+12.),10.,8.));d=min(d,corne(q,vec3(B,z0+12.),vec3(B+vec2(10,-26),z0+14.),vec3(B+vec2(38,-52),z0+12.),9.));r=U(r,vec2(d,302.));
 d=max(cone(q,vec3(M,z0+12.),vec3(B,z0+12.),13.,10.5),abs(dot(q.xy-mix(M,B,.5),normalize(B-M)))-16.);return U(r,vec2(d,309.));}
vec2 bras(vec3 h,vec3 e,vec3 c,vec3 m,float pt){vec3 v=normalize(m-c),v0=normalize(c-e),o=normalize(c-(e+m)*.5+vec3(.01));float L=length(m-c),t=dot(h-c,v),t0=dot(h-e,v0),L0=length(c-e);
 float d=cone(h,e,c,13.5,9.5);d=smin(d,length(h-e-vec3(1,0,0))-18.5,5.);d=smin(d,cone(h,mix(e,c,.42)-o*4.,mix(e,c,.72)-o*3.,10.5,9.),4.);d=smin(d,cone(h,mix(e,c,.4)+o*4.,mix(e,c,.75)+o*3.,9.5,8.),4.);
 d=smin(d,cone(h,c,m,10.5,6.8),4.);d=smin(d,cone(h,mix(c,m,.12),mix(c,m,.42),12.2,9.5),4.);vec2 r=vec2(d,pt*20.+1.);
 float b=max(cone(h,c,m,14.6,9.6),abs(t-L*.66)-L*.24);r=U(r,vec2(b,pt*20.+2.));r=U(r,vec2(max(cone(h,c,m,15.6,10.8),min(abs(t-L*.42),abs(t-L*.9))-1.9),pt*20.+9.));
 return U(r,vec2(max(cone(h,e,c,17.6,14.6),abs(t0-L0*.66)-2.6),pt*20.+2.));}
vec3 enCasque(vec3 h){vec3 g=h-vec3(-16,-290,0);g.xz=rot(-.36)*g.xz;g.xy=rot(-.05)*g.xy;return g/1.16;}
vec3 lame(vec3 h){return enEpee(h,bM,normalize(bD),bH);}
// parties : 13 auréole 15 et 16 ailes
// parties : 1 buste 2 casque 3 crinière 5 jambe proche 6 jambe du fond 7 étoffe 8 bras proche 9 bras du fond 10 épée 11 épaulières 12 tassettes
vec2 map(vec3 cc){vec3 p=enBete(cc),h=leve(p),q=vec3(h.xy,abs(h.z));vec2 r=vec2(1e3,0.);float d;
 // taille fine, pectoraux, abdominaux, dos large
 d=cone(h,vec3(16,-150,0),vec3(5,-196,0),21.5,24.);d=smin(d,ell(h-vec3(2,-222,0),vec3(27,34,41)),14.);
 d=smin(d,ell(q-vec3(8,-219,31),vec3(16,25,12)),16.);d=smin(d,cone(q,vec3(2,-264,6),vec3(4,-248,38),11.,11.),8.);
 {float a=ell(q-vec3(-20,-233,19.5),vec3(15.5,17,20.5));d=smin(d,a,2.6);}
 for(int i=0;i<4;i++){float n=float(i),y=-206.+14.2*n;d=smin(d,ell(q-vec3(-20.4+2.6*n+.6*n*n,y,8.2),vec3(8.,8.2,9.2-.4*n)),2.6);}
 d=smin(d,ell(q-vec3(-6,-174,20),vec3(13,20,8)),3.);for(int i=0;i<3;i++){float n=float(i);d=smin(d,cone(q,vec3(-13.+2.*n,-206.+11.*n,24.),vec3(-4.+2.*n,-211.+11.*n,33.-n*2.),4.4,3.6),1.8);}
 d=smin(d,cone(h,vec3(0,-250,0),vec3(-9,-276,0),14.,12.),6.);d=smin(d,cone(q,vec3(-20,-251,5),vec3(-3,-256,38),4.,3.4),4.);r=vec2(d,21.);
 {vec3 w=h-vec3(-6,-256,0);w.xy=rot(.5)*w.xy;float a=length(vec2(length(w.xz)-21.,w.y))-2.7;a=min(a,ell(w-vec3(-22,3,0),vec3(4,7,5.5)));r=U(r,vec2(a,22.));}
 // visage
 vec3 g=enCasque(h),gq=vec3(g.xy,abs(g.z));d=ell(g-vec3(3,-5,0),vec3(21,21,17));d=smin(d,cone(g,vec3(-6,3,0),vec3(-13,19,0),14.5,6.2),6.);d=smin(d,cone(gq,vec3(1,9,10),vec3(-9,19,4),5.,4.),4.);
 d=smin(d,ell(gq-vec3(-17,-4.2,7),vec3(3.4,2.4,6.5)),2.);d=smin(d,cone(g,vec3(-19.5,-2,0),vec3(-24.5,8,0),1.6,2.4),1.6);d=smin(d,ell(g-vec3(-17.6,14.6,0),vec3(3.,3.4,5.)),3.);d=smin(d,cone(gq,vec3(-14,5,10),vec3(-6,4,14),3.4,3.),3.);r=U(r,vec2(d,41.));
 r=U(r,vec2(max(ell(g-vec3(3,-5,0),vec3(23.4,23.4,20.4)),abs(g.y+11.+.12*g.x)-1.6),42.));r=U(r,vec2(ell(g-vec3(-20.5,-10,0),vec3(2.6,4.6,3.2)),53.));
 // cheveux : calotte, mèches du front, longue chevelure au vent
 {d=ell(g-vec3(6,-8,0),vec3(25.5,25.,21.5));d=max(d,min(-g.x-5.,g.y+15.+.25*g.x));
  for(int i=0;i<7;i++){float n=float(i),z=-15.+5.*n;d=min(d,corne(g,vec3(-6.-.02*z*z*-1.,-27.+.03*z*z,z*.8),vec3(-25.+.05*z*z,-24.+.03*z*z,z*1.1),vec3(-22.+.05*z*z,-9.+.035*z*z+3.*sin(n*2.2),z*1.25+2.5*sin(n*3.1)),5.2));}
  d=min(d,corne(gq,vec3(-6,-16,17),vec3(-13,4,23),vec3(-7,30,21),5.4));d=min(d,corne(gq,vec3(2,-12,19),vec3(0,14,26),vec3(8,42,24),6.4));r=U(r,vec2(d,69.));
  float f=1e3;for(int i=0;i<10;i++){float n=float(i),s=n/9.;vec3 a=vec3(-2.+15.*s,-314.+32.*s,9.*sin(n*2.3)),b=a+vec3(40.+10.*sin(n*1.7),-20.+44.*s-10.*chv+vent*sin(ph-n*.7),16.*sin(n*2.1)),c=a+vec3(78.+20.*sin(n*1.9)-20.*s+22.*chv,34.+72.*s+14.*sin(n*2.6)-46.*chv+2.*vent*sin(ph-1.2-n*.7),24.*sin(n*2.7));f=smin(f,corne(h,a,b,c,11.5),2.5);}r=U(r,vec2(f,69.));}
 {vec3 q=cc;q.xy-=dep;q.xy=vec2(14,-150)+rot(ra)*(q.xy-vec2(14,-150));vec2 e=q.xy-vec2(-2,-306.);float R0=length(e),an=atan(e.y,e.x)+.12*sin(ph);
  float z=q.z+34.;d=length(vec2(R0-66.,z))-3.6;r=U(r,vec2(d,262.));d=length(vec2(R0-52.,z))-1.8;r=U(r,vec2(d,273.));
  float n=16.,s=6.28318/n,k=floor(an/s+.5),a=an-k*s,g0=mod(k,2.)<.5?1.:0.,L=g0>.5?62.:32.;vec2 u=vec2(R0*cos(a)-74.,R0*sin(a));float t=sat(u.x/L),w=(g0>.5?7.5:5.)*(t<.25?mix(.35,1.,t*4.):(1.-t)/.75);d=max(max(abs(u.y)-w,max(-u.x,u.x-L))*.7,abs(z)-2.8);r=U(r,vec2(d,g0>.5?273.:262.));
  for(int i=0;i<2;i++){float sg=i==0?1.:-1.,y=i==0?.9:.84;vec3 w=q;gD=i==0?1e3:gD;w.x=(q.x-20.)*sg/y;w.y=(q.y+226.)/y;w.z=q.z;float zz=i==0?-46.:-66.;
   vec2 f=aile(w,vec2(6,-8),vec2(112,-122.-14.*al),1.16+.16*al,-.12+.10*al,372.,150.,zz,11.);f.x*=y;r=U(r,f);
   f=aile(w,vec2(8,8),vec2(136,-34.-16.*al),.42+.20*al,-.74+.10*al,322.,130.,zz-22.,10.);f.x*=y;r=U(r,f);
   f=aile(w,vec2(4,26),vec2(92,42.-12.*al),-.36+.22*al,-1.36+.10*al,262.,110.,zz-44.,9.);f.x*=y;r=U(r,f);}}
 // bassin, tassettes en pointe, étoffe
 r=U(r,vec2(ell(h-vec3(16,-146,0),vec3(26,17,29)),247.));for(int i=0;i<3;i++){float n=float(i);vec3 a=vec3(-2.+18.*n,-150,27.+5.*sin(n*1.6)),b=a+vec3(-10.+14.*n,66.-7.*n,20);vec3 x=vec3(h.xy,abs(h.z)),v=normalize(b-a);float t=dot(x-a,v)/length(b-a);vec3 w=x-a-v*dot(x-a,v);vec3 no=normalize(vec3(-.35+.45*n,-.15,.9));float e=dot(w,no);w-=no*e;float la=13.*sqrt(sat(1.05-t))*smoothstep(-.12,.1,t)+1.;float y=length(w);d=max(max(y-la,abs(e+.02*y*y)-2.6),max(-t*70.-8.,(t-1.)*70.))*.8;r=U(r,vec2(d,y>la-2.8?242.:249.));}
 d=max(ell(h-vec3(16,-148,0),vec3(28.5,20,31.5)),abs(h.y+153.)-3.8);r=U(r,vec2(d,242.));r=U(r,vec2(ell(h-vec3(-12,-152,2),vec3(5,9,8)),253.));
 {vec3 p0=p;p.xy-=bas;float u=sat((p.y+146.)/120.),bo=max(abs(p.z)-15.+3.*u,max(-p.y-146.,p.y+30.-22.*dents(p.z*.06+.3,1.)));r=U(r,vec2(max(abs(p.x+14.+8.*u-20.*pg*u-3.*sin(p.z*.25-ph)*u)-2.2,bo)*.65,147.));p=p0;
  for(int i=0;i<2;i++){float sg=i==0?1.:-1.;u=sat((h.y+150.)/150.);float xs=34.+46.*pow(u,1.4)+26.*cp*u+9.*sin(h.z*.12+u*5.-ph)*u;bo=max(abs(h.z-sg*(16.+16.*u))-13.-9.*u*(1.-.6*u),max(-h.y-152.,h.y-6.+(18.+10.*sg)*abs(h.z-sg*30.)*.06));r=U(r,vec2(max(abs(h.x-xs)-2.2,bo)*.5,147.));}}
 // jambes longues
 for(int i=0;i<2;i++){bool pr=i==0;float z=pr?1.:-1.,pt=pr?5.:6.;vec3 a=pr?a1:a2,n=pr?n1:n2,c=vec3(vec2(16,-148)+bas,z*20.);vec3 v=normalize(a-n),v0=normalize(n-c);float t=dot(p-n,v),t0=dot(p-c,v0),L0=length(n-c);
  r=U(r,vec2(cone(p,c,n,19.,12.5),pt*20.+1.));float j=max(cone(p,n,a,14.5,8.5),4.-t);vec3 o=normalize(n-(c+a)*.5);j=min(j,ell(p-n,vec3(14,14,14)));j=min(j,corne(p,n+o*8.,n+o*16.,n-v*20.+o*17.,8.));vec3 f=a+vec3(-6,7,0),pf=p;pf.xy=a.xy+rot(pr?ft1:ft2)*(p.xy-a.xy);j=min(j,ell(pf-f,vec3(15,10,11)));for(int k=0;k<3;k++){float u=float(k);j=min(j,ell(pf-f-vec3(-7.-8.*u,1.+1.6*u,z*u),vec3(11.-u,9.-1.6*u,11.-1.7*u)));}j=min(j,corne(pf,f+vec3(-22,4,z*2.),f+vec3(-31,4,z*3.),f+vec3(-37,8,z*3.),6.));j=max(j,p.y);r=U(r,vec2(j,pt*20.+9.));
  r=U(r,vec2(max(cone(p,n,a,16.2,10.),min(abs(t-9.)-2.6,abs(t-54.)-2.2)),pt*20.+2.));}
 // bras, épée
 {vec3 c=aC,m=aM;r=U(r,bras(h,vec3(4,-236,52),c,m,8.));r=U(r,griffes(h,m,normalize(m-c),normalize(aB),8.,.35));
  c=bC;m=bM;r=U(r,bras(h,vec3(-6,-236,-50),c,m,9.));vec3 a=lame(h);r=U(r,vec2(min(ell(a-vec3(-8,0,0),vec3(13,10,10)),1e3),181.));for(int i=0;i<4;i++){float x=-16.+5.6*float(i);r=U(r,vec2(min(cone(a,vec3(x,-8,5),vec3(x,7,7),4.3,4.),cone(a,vec3(x,7,7),vec3(x,8,-4),4.,3.4)),181.));}r=U(r,epee(a));}
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<46;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>170.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<380;i++){h=map(vec3(q,290.)+rd*t);if(h.x<.1){ok=true;break;}t+=h.x*.65;if(t>600.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,290.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,.6);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.5,l):0.,A=ao(p,n),li=0.,w=0.;vec3 b=enBete(p),c=leve(b);
 if(pt==1.&&m==1.&&c.x<4.){float z=abs(c.z);if(z<.55&&c.y>-246.&&c.y<-158.)li=1.;for(int i=0;i<3;i++){float y=-198.9+14.2*float(i);if(abs(c.y-y-.05*z)<.5&&z<13.)li=1.;}if(abs(z-15.4+.3*max(0.,c.y+176.))<.5&&c.y>-210.&&c.y<-158.)li=1.;if(abs(c.y+216.5+.022*(z-19.)*(z-19.))<.8&&z>2.&&z<37.)li=1.;}
 if(pt==2.&&m==1.){vec3 g=enCasque(c);float z=abs(g.z);if(g.x<-4.){vec2 e=vec2((z-8.2)/4.7,(g.y-1.6+.22*(z-8.2))/2.1);float el=e.x*e.x+e.y*e.y;
  if(el<1.&&e.y>-.62){m=4.;w=2.;}else if(e.y<0.&&el<2.3&&z>2.6)m=12.;else if(abs(e.x)<.8&&e.y>0.&&el<1.5)li=1.;
  if(abs(g.y+4.6+.34*(z-8.)-.02*(z-8.)*(z-8.))<.8-.05*(z-4.)&&z>2.4&&z<14.5)m=12.;if(abs(g.y-13.8+.012*z*z)<.42&&z<4.6)li=1.;else if(abs(g.y-17.4)<.35&&z<2.2)li=1.;}}
 if(pt==11.&&m==9.&&abs(fract((c.x-4.)*.05+.5)-.5)<.03&&c.y>-262.)li=1.;
 
 if(pt==10.&&m==9.){vec3 a=lame(c);float x=a.x-112.,y=abs(a.y),W=x<34.?mix(9.,25.,sat(x/34.)):25.*pow(sat((168.-x)/134.),.72);if(y<W*.26&&x>12.&&x<140.){m=13.;w=y<W*.1?.0:.134;}else if(y<W*.26+1.6&&x>10.&&x<143.)m=12.;}
 if(pt==15.||pt==16.){map(p);float g=gA,y=gB;if(m==8.){if(g>.80+.05*sin(y*.7)){m=11.;}else if(abs(y)<1.1&&g>.1)m=2.;else if(abs(fract((g*9.)+abs(y)*.035)-.5)<.03&&abs(y)>5.)li=1.;}else if(m==10.&&pt==16.){if(g>.88)m=2.;else if(abs(y)<.8)li=1.;}}
 if(pt==7.){key=max(key,0.)+.32*step(.1,sin(c.z*.15+c.y*.018));sh=max(sh,.75);A=max(A,.6);if(abs(fract(c.z*.034+.1*sin(c.y*.04))-.5)<.024)li=1.;}
 if(m==13.&&pt==13.)w=n.z>.7?.0:.134;if(m==13.&&pt==2.)w=.134;if(m==13.&&pt==12.)w=n.z>.9?.0:.2;
 key*=.92;if(m==2.||m==9.)key/=.92;if(pt==9.||pt==6.)key*=.88;
 float sp=pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),14.)*sh;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=vec4(li,sp,m==9.?.5-.5*n.y:.5,w);}
