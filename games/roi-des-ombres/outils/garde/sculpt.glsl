#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2; // normale et profondeur ; matière, lumière, creux ; trait, reflet, oeil
uniform vec2 R;uniform vec4 vue;// pose (poses.mjs) : corps penché et déplacé, bassin, vent, crinière, cape, pagne ; jambes (genou, cheville, pied tourné)
uniform float ra,ph,vent,chv,cp,pg,ft1,ft2;uniform vec2 dep,bsn;uniform vec3 n1,a1,n2,a2;
uniform float tt;uniform vec3 aC,aM,aD,aB,aH,bC,bM; // tête haute ; bras à la hache : coude, main, manche, doigts, tranchant ; l'autre bras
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
const vec3 BA=vec3(10,-120,0);
vec3 leve(vec3 p){p.xy-=dep;p.xy=BA.xy+rot(ra)*(p.xy-BA.xy);return p;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float dents(float a,float n){return abs(fract(a*n)-.5)*2.;}
float coque(vec3 p,vec3 R,float e){return abs(ell(p,R))-e;}
// grande hache ébréchée le long de dir, tranchant du côté haut
vec2 hache(vec3 p,vec3 m,vec3 dir,vec3 haut,float pt){vec3 w=p-m;float b=length(w-dir*30.)-165.;if(b>20.)return vec2(b,pt*20.+10.);haut=normalize(haut-dir*dot(haut,dir));vec3 l=cross(dir,haut),a=vec3(dot(w,dir),dot(w,haut),dot(w,l));
 vec2 r=vec2(cone(a,vec3(-78,0,0),vec3(134,0,0),4.4,4.),pt*20.+10.);vec2 u=vec2(a.x-108.,a.y);float L=length(u-vec2(-4,-6));
 float f=max(L-66.,max(4.-u.y,max(34.-length(u-vec2(52,2)),40.-length(u-vec2(-62,4)))));f=max(f,-(length(u-vec2(14,60))-7.));f=max(f,-(length(u-vec2(-22,57))-5.));f=max(f,-dent(u,vec2(30,56),vec2(40,46),vec2(26,40)));
 f=max(f,abs(a.z)-.8-4.*sat((66.-L)/34.))*.75;f=min(f,corne(a,vec3(104,-2,0),vec3(108,-34,0),vec3(84,-52,0),9.));f=min(f,cone(a,vec3(130,0,0),vec3(166,0,0),7.,.4));r=U(r,vec2(f,pt*20.+9.));
 r=U(r,vec2(max(length(a.yz)-7.5,min(abs(a.x-108.)-14.,min(abs(a.x-60.)-3.,abs(a.x+70.)-3.))),pt*20.+2.));r=U(r,vec2(cone(a,vec3(-78,0,0),vec3(-98,0,0),6.5,.6),pt*20.+9.));return r;}
// main de fer griffue, autour d'un manche ou tendue
vec2 griffes(vec3 h,vec3 w,vec3 dir,vec3 bas,float pt,float serre){if(length(h-w-dir*18.)>60.)return vec2(length(h-w-dir*18.)-48.,pt*20.+9.);vec3 l=normalize(cross(dir,bas));float d=ell(h-w-dir*6.,vec3(12,10,12));
 for(int i=0;i<4;i++){float k=float(i)-1.5;vec3 a=w+dir*12.+l*k*6.4-bas*3.,m=a+dir*mix(17.,9.,serre)+l*k*3.5*(1.-serre)-bas*mix(7.,3.,serre),b=m+dir*mix(12.,1.,serre)+bas*mix(9.,13.,serre)+l*k*2.*(1.-serre),c=b+dir*mix(9.,-9.,serre)+bas*mix(16.,7.,serre);d=min(d,min(cone(h,a,m,5.2,4.4),cone(h,m,b,4.6,3.6)));d=min(d,cone(h,b,c,3.7,.4));}
 vec3 a=w+dir*3.+l*10.,m=a+dir*12.+l*9.+bas*6.;d=min(d,min(cone(h,a,m,5.,4.),cone(h,m,m+dir*12.+bas*13.,4.,.4)));return vec2(d,pt*20.+9.);}
// bras : deux tubes de fer, du feu au coude, une lame derrière
vec2 bras(vec3 h,vec3 e,vec3 c,vec3 m,float pt){vec3 v=normalize(m-c),v0=normalize(c-e);float L=length(m-c),t=dot(h-c,v),t0=dot(h-c,v0);float d=max(cone(h,e,c,10.,13.),t0+13.);d=min(d,max(cone(h,c,m,17.,9.5),max(10.-t,t-L*.92)));
 vec3 o=normalize(c-(e+m)*.5);d=min(d,corne(h,c+v*20.+o*9.,c+v*2.+o*24.,c-v*30.+o*38.,8.));vec2 r=vec2(d,pt*20.+9.);r=U(r,vec2(max(cone(h,c,m,18.5,11.),abs(t-13.)-2.6),pt*20.+2.));r=U(r,vec2(max(cone(h,c,m,18.5,11.5),abs(t-L*.86)-2.2),pt*20.+2.));
 return U(r,vec2(min(length(h-c)-7.5,corne(h,c,c+vec3(8,-14,0)+o*6.,c+vec3(24,-30,0)+o*8.,7.)),pt*20.+13.));}
vec3 enCasque(vec3 h){vec3 g=h-vec3(-52,-262.-4.*tt,0);g.xz=rot(-.34)*g.xz;g.xy=rot(-.10)*g.xy;return g/1.12;}
// parties : 1 cage 2 casque 3 flamme 5 jambe proche 6 jambe du fond 7 étoffe 8 bras proche 9 bras du fond 10 hache 11 épaulières 12 bassin
vec2 map(vec3 cc){vec3 p=enBete(cc),h=leve(p),q=vec3(h.xy,abs(h.z));vec2 r=vec2(1e3,0.);float d;
 // cage : cuirasse ouverte en côtes, vide, le feu dedans
 vec3 k=h-vec3(-10,-196,0);k.xy=rot(.30)*k.xy;d=ell(k,vec3(42,46,52));float in1=d+6.;float cage=max(d,-in1);cage=max(cage,k.y-34.);
 float s=k.y+.010*k.z*k.z+8.;float fente=max(max(abs(fract(s/15.)-.5)*15.-3.9,abs(k.z)-37.),max(6.-abs(k.z),max(k.x+4.,abs(s-6.)-29.)));cage=max(cage,-fente);cage=max(cage,-(length(k.xz)-21.-.0*k.y+min(0.,-(k.y+30.)*-.4)));
 r=vec2(cage*.85,29.);r=U(r,vec2(ell(k-vec3(2,2,0),vec3(23,32,28))+1.5*sin(h.y*.2)*sin(h.z*.2+h.x*.1),73.));
 {float cb=max(ell(k,vec3(43.6,47.6,53.6)),abs(k.y-31.)-3.);cb=max(cb,-in1);r=U(r,vec2(cb,22.));}
 // colonne de feu entre la cage et le bassin
 {float f=corne(h,vec3(8,-164,0),vec3(20,-142,6),vec3(20,-118,0),14.);f=smin(f,cone(h,vec3(20,-120,0),vec3(10,-160,-8),17.,6.),5.);f=smin(f,corne(h,vec3(28,-126,14),vec3(34,-150,20),vec3(26,-168,14),8.),4.);r=U(r,vec2(f,73.));}
 // col dressé en pointes
 {vec3 c=h-vec3(-24,-232,0);c.xy=rot(.42)*c.xy;float a=atan(c.z,c.x),rr=length(c.xz);float g=max(abs(rr-27.+.30*c.y)-3.,max(c.y-10.,-c.y-10.-17.*dents(a/6.2832,9.)-13.*cos(a)))*.72;r=U(r,vec2(g,29.));r=U(r,vec2(max(abs(rr-27.+.30*c.y)-4.6,abs(c.y-7.)-2.8)*.8,22.));}
 // casque : crâne effilé, mézail en bec, crêtes
 vec3 g=enCasque(h),gq=vec3(g.xy,abs(g.z));d=ell(g,vec3(27,25,22));d=smin(d,corne(g,vec3(4,-10,0),vec3(30,-24,0),vec3(58,-20,0),16.),8.);d=smin(d,cone(g,vec3(-10,4,0),vec3(-47,19,0),19.,2.5),9.);d=min(d,corne(g,vec3(-34,4,0),vec3(-18,-40,0),vec3(34,-44,0),5.));
 float bas=g.y-15.-4.*dents(g.x*.055,1.)+.25*g.x*-.3;d=max(d,bas);
 float oe=max(abs(g.y+1.+.42*(gq.z-9.)-.05*(g.x+20.))-3.4,max(3.5-gq.z,max(g.x+3.,-40.-g.x)));float d0=d;d=max(d,-oe);
 for(int i=0;i<3;i++){float x=-34.+float(i)*7.;d=max(d,-max(abs(g.x-x-.25*(g.y-12.))-1.3,max(abs(g.y-13.)-3.6-.6*float(i),3.-gq.z)));}
 r=U(r,vec2(d*1.0,49.));r=U(r,vec2(max(d0+3.2,g.y-11.),52.));r=U(r,vec2(max(oe+1.2,d0+1.6),73.));
 {float c=corne(gq,vec3(2,-12,18),vec3(20,-46,40),vec3(76,-52,40),8.5);if(g.z<0.)c=max(c,g.x-40.+3.*sin(g.y*1.3));r=U(r,vec2(c*1.1,42.));}
 // crinière de feu
 {float f=1e3;for(int i=0;i<4;i++){float n=float(i);f=min(f,corne(h,vec3(-32.+9.*n,-226,9.*sin(n*2.)),vec3(-44.+10.*n,-240,10.*sin(n*2.+1.)),vec3(-46.+10.*n,-258,5.*sin(n*3.)),9.));}
  for(int i=0;i<7;i++){float n=float(i);vec3 a=vec3(-30.+6.*n,-276.+7.*n,6.*sin(n*2.3)),b=a+vec3(40.+6.*n,-30.+9.*n-10.*chv+vent*sin(ph-n*.8),14.*sin(n*2.1)),c=a+vec3(92.+20.*sin(n*1.9)+4.*n,-22.+13.*n-24.*chv+2.*vent*sin(ph-1.2-n*.8)+12.*cos(n*2.6),20.*sin(n*2.7));f=smin(f,corne(h,a,b,c,13.),5.);}r=U(r,vec2(f,73.));}
 // bassin et lames de hanche
 vec3 p0=p;p.xy-=bsn;d=ell(p-vec3(22,-112,0),vec3(27,17,30));r=U(r,vec2(d,249.));for(int i=0;i<3;i++){float n=float(i);vec3 a=vec3(6.+17.*n,-116,30.+2.*sin(n*2.));d=corne(vec3(p.xy,abs(p.z)),a,a+vec3(-6.+7.*n,24,14),a+vec3(-10.+13.*n,56.-6.*n,16),13.-n);r=U(r,vec2(d,249.));}r=U(r,vec2(max(ell(p-vec3(22,-112,0),vec3(29,20,32)),abs(p.y+118.)-3.6),242.));
 // cape déchirée qui file, pagne
 {float u=sat((h.y+218.)/170.),xs=30.+104.*pow(u,1.25)+22.*cp*u+11.*sin(h.z*.12+u*3.-ph)*u-.004*h.z*h.z*u;float bo=max(abs(h.z)-38.-34.*u,max(-h.y-220.,h.y+62.-46.*dents(h.z*.027+.13,1.)-12.*sin(h.z*.33)));bo=max(bo,-(length((vec2(h.z,h.y)-vec2(24,-112))/vec2(.6,1.5))-9.));bo=max(bo,-(length((vec2(h.z,h.y)-vec2(-8,-86))/vec2(.6,1.4))-8.));r=U(r,vec2(max(abs(h.x-xs)-2.4,bo)*.55,147.));
  u=sat((p.y+112.)/80.);bo=max(abs(p.z)-17.+4.*u,max(-p.y-112.,p.y+42.-24.*dents(p.z*.055+.3,1.)));r=U(r,vec2(max(abs(p.x+6.+10.*u-20.*pg*u-3.*sin(p.z*.25-ph)*u)-2.2,bo)*.65,147.));}p=p0;
 // épaulières en lames
 {float e=1e3;for(int i=0;i<3;i++){float n=float(i);vec3 c=vec3(0.+4.*n,-222.+15.*n,60.+9.*n),R=vec3(38.-4.*n,20.-n,31.-3.*n);float x=max(ell(q-c,R),q.y-c.y-7.+5.*dents(q.x*.06+.2*n,1.));e=min(e,x);}
  e=min(e,corne(q,vec3(-14,-232,66),vec3(-16,-268,92),vec3(14,-300,106),13.));e=min(e,corne(q,vec3(10,-230,72),vec3(20,-256,104),vec3(54,-276,118),12.));e=min(e,corne(q,vec3(28,-220,70),vec3(48,-232,104),vec3(84,-234,114),10.));r=U(r,vec2(e,229.));}
 // jambes : fente avant, pieds griffus, feu au genou
 for(int i=0;i<2;i++){bool pr=i==0;float z=pr?1.:-1.,pt=pr?5.:6.;vec3 a=pr?a1:a2,n=pr?n1:n2,c=vec3(vec2(22,-112)+bsn,z*20.);vec3 v=normalize(a-n),v0=normalize(n-c);float t=dot(p-n,v),t0=dot(p-n,v0);
  float j=max(cone(p,c,n,20.,14.),t0+9.);j=min(j,max(cone(p,n,a,17.,8.5),8.-t));vec3 o=normalize(n-(c+a)*.5);j=min(j,corne(p,n+v*14.+o*8.,n+o*22.,n-v*24.+o*24.,9.));j=min(j,corne(p,a-v*8.-o*4.,a-o*18.,a-v*26.-o*30.,5.));
  vec3 f=a+vec3(-20,10,z*3.),pf=p;pf.xy=a.xy+rot(pr?ft1:ft2)*(p.xy-a.xy);j=min(j,cone(pf,a,f,9.,7.5));for(int m=0;m<3;m++){float w=(float(m)-1.)*8.;j=min(j,corne(pf,f+vec3(0,-1,w),f+vec3(-14,-7,w*1.5),f+vec3(-31,5.5,w*1.9),6.5));}j=max(j,p.y);r=U(r,vec2(j,pt*20.+9.));
  r=U(r,vec2(min(length(p-n)-8.,corne(p,n,n+vec3(12,-12,0),n+vec3(30,-26,z*4.),7.5)),pt*20.+13.));r=U(r,vec2(max(cone(p,n,a,18.6,10.),abs(t-11.)-2.6),pt*20.+2.));}
 // bras et hache
 {vec3 m=aM,c=aC,D=normalize(aD);r=U(r,bras(h,vec3(4,-208,62),c,m,8.));r=U(r,griffes(h,m-D*2.+vec3(4,-8,3),normalize(m-c),normalize(aB),8.,1.));r=U(r,hache(h,m+vec3(-4,2,0),D,normalize(aH),10.));
  c=bC;m=bM;r=U(r,bras(h,vec3(-6,-208,-58),c,m,9.));r=U(r,griffes(h,m,normalize(m-c+vec3(0,-8,0)),normalize(vec3(-.2,1,.1)),9.,0.));}
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<46;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>170.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<380;i++){h=map(vec3(q,290.)+rd*t);if(h.x<.12){ok=true;break;}t+=h.x*.62;if(t>600.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,290.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,.6);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.5,l):0.,A=ao(p,n),li=0.,w=0.;vec3 b=enBete(p),c=leve(b);
 // éraflures et arêtes
 if(m==9.&&pt==1.&&c.x>-30.&&abs(c.x*.6+c.y*.8+142.+4.*sin(c.z*.2))<.7)li=1.;
 if(m==9.&&pt==11.){float a=c.x*.8+c.y*.5;if(abs(fract(a*.047+.13*sin(c.z*.3))-.5)<.022&&sin(c.x*.13+c.z*.2)>.2)li=1.;}
 if(m==9.&&pt==2.){vec3 g=enCasque(c);float z=abs(g.z);if(abs(g.y+13.+.3*g.x-.1*z*z*.3)<.6&&g.x<6.)li=1.;}
 if(pt==7.){key=max(key,0.)+.32*step(.1,sin(c.z*.17+c.y*.02));sh=max(sh,.75);A=max(A,.6);if(abs(fract(c.z*.04+.1*sin(c.y*.05))-.5)<.028)li=1.;}
 if(m==13.)w=pt==2.?.0:n.z>.965?.0:n.z>.84?.134:.2;
 key*=.9;if(m==2.||m==9.)key/=.9;if(pt==9.||pt==6.)key*=.86;
 float sp=pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),14.)*sh;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=vec4(li,sp,m==9.?.5-.5*n.y:.5,w);}
