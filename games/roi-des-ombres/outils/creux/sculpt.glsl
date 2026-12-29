#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2; // normale et profondeur ; matière, lumière, creux ; trait, reflet, oeil
uniform vec2 R;uniform vec4 vue;// pose (poses.mjs) : corps penché, tête, mâchoire, feu de la main, temps, cape gonflée, robe à la traîne et ondulée ; auréole : tournée, écart entre les épées, rayon, frémissement ; corps, robe et auréole déplacés ; feu ; bras 1 et 2 (coude, poignet, main, paume) ; petits bras (coude, poignet depuis le feu)
uniform float ra,hd,op,fe,ph,cap,tr,ond,hA,hS,hR,hF;uniform vec2 dep,bsn,hC;uniform vec3 O,aC,aW,aG,aB,bC,bW,bG,eC,eO,fC,fO;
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
vec3 enBete(vec3 c){c.yz=rot(-.06)*c.yz;c.xz=rot(-.56)*c.xz;return c;}
// cristal de glace à cinq pans, taillé en pointe
float crist(vec3 p,vec3 a,vec3 b,float w){vec3 v=b-a;float L=length(v);v/=L;vec3 q=p-a;float t=dot(q,v);if(length(q-v*clamp(t,0.,L))>w+26.)return length(q-v*clamp(t,0.,L))-w-6.;vec3 e=normalize(cross(v,vec3(.2,.1,1.))),f=cross(v,e);vec2 k=vec2(dot(q,e),dot(q,f));float d=-1e3;for(int i=0;i<5;i++){float g=float(i)*1.2566+.35;d=max(d,dot(k,vec2(cos(g),sin(g))));}
 float s=t/L;return max(d-w*min(mix(.72,1.,s/.55),(1.-s)/.45),-t)*.8;}
const vec3 BA=vec3(20,-130,0);
vec3 leve(vec3 p){p.xy-=dep;p.xy=BA.xy+rot(ra)*(p.xy-BA.xy);return p;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
// la robe suit la taille, son bas traîne et ondule
vec3 enRobe(vec3 p){p.xy-=bsn;float u=clamp((p.y+150.)/150.,0.,1.2);p.x-=tr*u*u+ond*u*sin(ph-p.y*.035+p.z*.03);return p;}
float dents(float a,float n){return abs(fract(a*n)-.5)*2.;}
float ha(float s,float i){return fract(sin(s*12.9+i*78.2)*437.5);}
vec2 soude(vec2 a,vec2 b,float k){return vec2(smin(a.x,b.x,k),a.x<b.x?a.y:b.y);}
// main : quatre longues griffes et un pouce
vec2 griffes(vec3 h,vec3 w,vec3 dir,vec3 bas,float pt){if(length(h-w-dir*24.)>62.)return vec2(length(h-w-dir*24.)-50.,pt*20.+1.);vec3 l=normalize(cross(dir,bas));vec2 r=vec2(ell(h-w-dir*7.,vec3(12,9.5,12)),pt*20.+1.);
 for(int i=0;i<4;i++){float k=float(i)-1.5;vec3 a=w+dir*12.+l*k*6.,m=a+dir*(16.-abs(k)*1.5)+l*k*5.-bas*5.,b=m+dir*11.+l*k*2.5+bas*9.;r=soude(r,vec2(min(cone(h,a,m,4.8,3.8),cone(h,m,b,3.9,3.)),r.y),2.);r=U(r,vec2(corne(h,b-dir*2.,b+dir*10.+bas*6.,b+dir*13.+bas*24.,4.),pt*20.+3.));}
 vec3 a=w+dir*4.+l*9.,m=a+dir*9.+l*11.+bas*5.;r=soude(r,vec2(cone(h,a,m,4.6,3.4),r.y),2.);return U(r,vec2(corne(h,m,m+dir*8.+bas*5.,m+dir*9.+bas*18.,3.6),pt*20.+3.));}
vec3 enTete(vec3 h){vec3 g=h-vec3(-34,-324,0);g.xz=rot(-.46)*g.xz;g.xy=rot(hd)*g.xy;return g/1.24;}
// bras d'os : humérus, deux os d'avant-bras, bracelet d'or, manche en loques
vec2 bras(vec3 h,vec3 s,vec3 c,vec3 w,float pt,float man){vec3 v=normalize(w-c),l=normalize(cross(v,vec3(.2,.3,1.)));float L=length(w-c),t=dot(h-c,v);float d=smin(cone(h,s,c,7.5,5.5),length(h-c)-8.5,4.);d=min(d,min(cone(h,c+l*4.,w+l*2.5,4.6,3.6),cone(h,c-l*4.,w-l*2.5,4.2,3.4)));d=smin(d,length(h-w)-6.5,3.);vec2 r=vec2(d,pt*20.+1.);
 r=U(r,vec2(max(cone(h,c,w,11.5,9.5),abs(t-L*.70)-7.),pt*20.+2.));
 if(man>0.){vec3 u=normalize(c-s);vec3 e=mix(s,c,.80);float m=cone(h,s,e,19.*man,13.*man);m=smin(m,corne(h,e+vec3(2,6,0),e+vec3(8,34,0),e+vec3(24,62.*man,0),12.*man),6.);m=smin(m,corne(h,mix(s,e,.5)+vec3(2,8,0),mix(s,e,.5)+vec3(8,34,0),mix(s,e,.5)+vec3(20,54.*man,0),12.*man),6.);vec3 z1=normalize(cross(u,vec3(.1,.2,1.))),z2=cross(u,z1);m=max(m,(dot(h-e,u)-8.+13.*dents(atan(dot(h-e,z1),dot(h-e,z2))/6.2832+.5,5.))*.6);m=max(m,-cone(h,mix(s,e,.5),c,8.,15.*man));r=U(r,vec2(m,pt*20.+7.));}return r;}
// auréole : sept épées, dans le plan de l'image
vec3 enEpee(vec3 cc,int i){vec3 w=cc-vec3(hC,-74);float a=-1.571+hA+(float(i)-3.)*hS;vec2 d=vec2(cos(a),sin(a));return vec3(dot(w.xy,d)-70.-hR-hF*sin(ph+float(i)*2.1),dot(w.xy,vec2(-d.y,d.x)),w.z);}
// parties : 1 os 2 tête 3 âme 4 couronne 5 col et cape 6 épaulières 7 robe 8 bras proche 9 bras du fond 10 épées 11 petit bras proche 12 petit bras du fond
vec2 map(vec3 cc){vec3 p=enBete(cc),h=leve(p),q=vec3(h.xy,abs(h.z));vec2 r=vec2(1e3,0.);float d;
 // cage vide
 vec3 k=h-vec3(2,-240,0);k.xy=rot(.16)*k.xy;d=ell(k,vec3(39,47,45));float s=k.y-.20*k.x+.006*k.z*k.z;float cage=max(d,-d-5.5);cage=max(cage,-(max(abs(fract(s/15.5)-.5)*15.5-4.1,max(abs(k.y+2.)-36.,abs(k.x-40.)<9.?1.:-1.))));cage=max(cage,k.y-33.+.02*k.x*k.x*0.);cage=max(cage,-max(max(-k.x-6.,-1e3)*-1.-26.,max(abs(k.z)-7.,k.y-60.))*1.);r=vec2(cage*.8,21.);
 r=U(r,vec2(cone(h,vec3(-34,-268,0),vec3(-32,-222,0),4.5,3.),21.));
 {float x=1e3;for(int i=0;i<9;i++){float n=float(i);vec3 a=mix(vec3(30,-286,0),vec3(22,-148,0),n/8.)+vec3(9.*sin(n*.42),0,0);x=min(x,ell(h-a,vec3(9,7,10)));x=min(x,cone(h,a,a+vec3(17,-3,0),4.5,.8));}x=min(x,cone(h,vec3(26,-284,0),vec3(-18,-312,0),9.,8.));x=min(x,cone(q,vec3(-22,-276,6),vec3(4,-284,56),5.,5.5));r=U(r,vec2(x,21.));}
 // l'âme
 {float f=ell(h-vec3(0,-232,0),vec3(17,21,19));f=smin(f,corne(h,vec3(0,-240,0),vec3(-4,-262,4),vec3(8,-284,0),13.),6.);f=smin(f,corne(h,vec3(4,-236,8),vec3(12,-256,14),vec3(8,-272,16),8.),5.);r=U(r,vec2(f,73.));
  vec3 u=h-O;float R1=12.+8.*fe;f=length(u)-R1;for(int i=0;i<5;i++){float a=float(i)*1.257+.4;vec3 e=O+vec3(cos(a),-.2,sin(a))*R1*.6;f=smin(f,corne(h,e,e+vec3(6.*cos(a)+4.,-R1*1.2,6.*sin(a)),e+vec3(12.+9.*cos(a)+7.*(sin(ph+a*2.)-sin(a*2.))*step(.001,hF),-R1*2.3-6.*sin(a*2.+ph),6.*sin(a)),R1*.55),4.);}r=U(r,vec2(f,73.));}
 // crâne
 vec3 g=enTete(h),gq=vec3(g.xy,abs(g.z));float o=op;d=ell(g-vec3(4,-7,0),vec3(23,22,19));d=smin(d,ell(g-vec3(-11,8,0),vec3(12,13,13)),6.);d=smin(d,cone(gq,vec3(4,6,14),vec3(-14,7,12),4.5,4.),3.);d=smin(d,cone(gq,vec3(-2,-12,15),vec3(-23,-2.5,5),5.5,4.5),2.5);d=max(d,g.y-17.);
 d=max(d,-max(ell(gq-vec3(-19,1.2,8.6),vec3(9,7.2,6.8)),-(gq.y+3.4-.62*(gq.z-8.6)*-1.)));d=max(d,-ell(vec3(g.xy,gq.z)-vec3(-24,10,1.5),vec3(6,4.4,2.6)));d=max(d,-ell(gq-vec3(0,15,17),vec3(9,7,6)));r=U(r,vec2(d*1.15,41.));r=U(r,vec2(ell(gq-vec3(-12,0,7.6),vec3(6,5.4,5.2)),52.));r=U(r,vec2(ell(gq-vec3(-17.5,1.6,8.2),vec3(3,2.3,3.4)),53.));
 {vec3 a=vec3(2,12,0),b=vec3(-17,24.+15.*o,0);d=cone(vec3(g.xy,max(gq.z-7.,0.)),a,b,4.5,4.6);d=smin(d,cone(g,b,b+vec3(-2,13,0),6.5,1.),4.);r=U(r,vec2(d*1.15,41.));r=U(r,vec2(ell(g-vec3(-6,17.+4.*o,0),vec3(11,5.+6.*o,8)),52.));float te=1e3;for(int i=0;i<4;i++){float n=float(i);vec3 x=vec3(-21.+1.1*n*n,18.5,1.9+3.3*n);te=min(te,cone(gq,x,x+vec3(0,4.4,0),1.9,1.5));x=vec3(-19.+1.1*n*n,21.+14.*o-1.2*n*o,1.8+3.1*n);te=min(te,cone(gq,x,x-vec3(0,4.4,0),1.8,1.4));}r=U(r,vec2(te*1.1,43.));}
 // couronne soudée : lames d'or
 {vec3 w=g-vec3(5,-19,0);w.xy=rot(.10)*w.xy;float R1=length(w.xz*vec2(.86,1.)),a=atan(w.z,w.x);d=max(abs(R1-19.5)-2.,abs(w.y)-5.);r=U(r,vec2(d,82.));d=1e3;for(int i=0;i<9;i++){float b=float(i)*.698+3.1416,L=(i==0?50.:(i%2==0?36.:26.));vec3 e=vec3(cos(b)*22.,-3,sin(b)*19.);d=min(d,corne(w,e,e*vec3(1.22,1,1.22)+vec3(0,-L*.5,0),e*vec3(1.04,1,1.04)+vec3(4,-L,0),5.6));}r=U(r,vec2(d,82.));r=U(r,vec2(min(ell(w-vec3(-23,0,0),vec3(3.5,5.5,4.5)),ell(vec3(w.xy,abs(w.z))-vec3(-9,0,18.6),vec3(4,4.5,3))),93.));}
 // col dressé, manteau
 {vec3 c=h-vec3(8,-296,0);c.xy=rot(-.10)*c.xy;float a=atan(c.z,c.x),rr=length(c.xz),wa=abs(rr-34.+.40*c.y),li=max(c.y-14.,-c.y-26.-24.*dents(a/6.2832+.5,7.)-8.*cos(a));float g1=max(max(wa-2.4,li),-c.x-12.)*.7;r=U(r,vec2(g1,107.));r=U(r,vec2(max(max(wa-3.6,abs(li)-2.4),-c.x-12.)*.7,102.));
  float u=sat((h.y+288.)/270.),xs=40.+112.*pow(u,1.3)+cap*u+13.*sin(h.z*.09+u*4.-ph)*u-.0025*h.z*h.z*u,bo=max(abs(h.z)-52.-46.*u,max(-h.y-290.,h.y+58.-40.*dents(h.z*.022+.2,1.)-10.*sin(h.z*.27)));bo=max(bo,-(length((vec2(h.z,h.y)-vec2(40,-96))/vec2(.6,1.6))-9.));r=U(r,vec2(max(abs(h.x-xs)-2.4,bo)*.5,107.));}
 // épaulières d'or
 {float e=1e3,b=1e3;for(int i=0;i<3;i++){float n=float(i);vec3 c=vec3(8.+3.*n,-292.+13.*n,60.+9.*n),R=vec3(35.-3.*n,19.-n,29.-3.*n);float x=max(ell(q-c,R),q.y-c.y-6.+6.*dents(q.x*.05+.2*n,1.));e=min(e,x);}e=min(e,corne(q,vec3(4,-300,66),vec3(8,-336,96),vec3(46,-366,100),11.));e=min(e,corne(q,vec3(20,-294,70),vec3(44,-314,102),vec3(86,-326,106),10.));r=U(r,vec2(e,122.));}
 // robe
 {p=enRobe(p);float b=cone(p,vec3(20,-150,0),vec3(32,-84,0),29.,46.);b=smin(b,cone(p,vec3(32,-84,0),vec3(48,-52,0),46.,50.),16.);float a=atan(p.z,p.x-30.);b+=2.6*sin(a*9.+p.y*.02)*smoothstep(-140.,-90.,p.y);for(int i=0;i<13;i++){float n=float(i),u=n/12.,z=33.*sin(n*2.4);vec3 a0=vec3(8.+82.*u,-60.+8.*sin(n*1.7),z),e=vec3(-12.+150.*u+8.*sin(n*3.1),-2.-24.*u*u+8.*sin(n*2.3)-8.,z*1.25);b=smin(b,corne(p,a0,mix(a0,e,.5)+vec3(-8.,16.-6.*u,0),e,16.-3.*u),14.);}r=U(r,vec2(max(b,-p.y-156.),147.));
  d=max(cone(p,vec3(20,-154,0),vec3(24,-130,0),32.,36.),abs(p.y+148.)-6.);r=U(r,vec2(d,142.));r=U(r,vec2(ell(p-vec3(-13,-148,4),vec3(5,10,9)),73.));}
 // quatre bras
 {vec3 S=vec3(10,-280,60),c=aC,w=aW;r=U(r,bras(h,S,c,w,8.,1.));r=U(r,griffes(h,w,normalize(w-c+aG),normalize(aB),8.));
  S=vec3(-2,-280,-58);c=bC;w=bW;r=U(r,bras(h,S,c,w,9.,1.));r=U(r,griffes(h,w,normalize(w-c+bG),normalize(vec3(-.2,1,.1)),9.));
  S=vec3(-2,-216,38);c=eC;w=O+eO;r=U(r,bras(h,S,c,w,11.,0.));r=U(r,griffes(h,w,normalize(O+vec3(-4,20,14)-w),normalize(vec3(-.3,-1,-.3)),11.));
  S=vec3(-10,-216,-32);c=fC;w=O+fO;r=U(r,bras(h,S,c,w,12.,0.));r=U(r,griffes(h,w,normalize(O+vec3(-24,18,-8)-w),normalize(vec3(.1,-1,.4)),12.));}
 // auréole
 {float e=1e3,b=1e3,f=1e3;for(int i=0;i<7;i++){vec3 a=enEpee(cc,i);float L=(i==3?146.:(i==2||i==4?122.:(i==1||i==5?106.:92.)));if(length(a-vec3(L*.45,0,0))>L*.75+12.){e=min(e,length(a-vec3(L*.45,0,0))-L*.70);continue;}float y=abs(a.y),w=min(mix(9.,11.5,sat(a.x/L*1.4)),(L-a.x)*.30);w-=2.4*sat(1.-abs(a.x-L*(.45+.3*ha(float(i),3.)))/3.5)*(a.y>0.?1.:0.);
   e=min(e,max(max(y-w,6.-a.x),abs(a.z)-.8-2.6*sat((w-y)/8.))*.75);b=min(b,corne(vec3(a.x,y,a.z),vec3(4,0,0),vec3(2,16,0),vec3(16,27,0),5.));b=min(b,length(a-vec3(-27,0,0))-6.);f=min(f,cone(a,vec3(-25,0,0),vec3(4,0,0),3.8,4.2));}
  r=U(r,vec2(e,209.));r=U(r,vec2(b,202.));r=U(r,vec2(f,210.));}
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<44;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>200.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<420;i++){h=map(vec3(q,300.)+rd*t);if(h.x<.1){ok=true;break;}t+=h.x*.62;if(t>700.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,300.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,.6);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.5,l):0.,A=ao(p,n),li=0.,w=0.;vec3 b=enBete(p),c=leve(b),g=enTete(c);
 if(m==13.)w=pt==2.||pt==4.?(n.z>.7?.0:.134):n.z>.93?.0:n.z>.72?.134:.2;
 // rune qui court sur chaque lame
 if(pt==10.&&m==9.){for(int i=0;i<7;i++){vec3 a=enEpee(p,i);if(abs(a.y)<14.&&a.x>0.&&a.x<150.){float L=(i==3?146.:(i==2||i==4?122.:(i==1||i==5?106.:92.)));if(abs(a.y)<1.7&&a.x>14.&&a.x<L*.66){m=13.;w=abs(a.y)<.7?.0:.134;}else if(abs(a.y)<3.&&a.x>12.&&a.x<L*.66+2.)m=12.;break;}}}
 // broderies d'or de la robe, plis
 if(pt==7.&&m==7.){b=enRobe(b);float a=atan(b.z,b.x-30.);if(abs(fract(a*1.91+.0016*b.y)-.5)<.022&&b.y>-138.)li=1.;float y=b.y+84.+7.*abs(fract(a*3.183)-.5)*2.;if(abs(y)<2.2||(abs(y-9.)<1.&&li<.5))m=2.;}
 if(pt==5.&&m==7.){vec3 v=c;if(n.z<0.||c.y<-292.){m=c.y<-292.&&dot(n.xz,normalize(c.xz-vec2(8,0)))<0.?8.:7.;}key=max(key,0.)+.30*step(.1,sin(c.z*.13+c.y*.016));sh=max(sh,.75);A=max(A,.6);if(m==7.&&c.y>-280.&&abs(fract(c.z*.03+.1*sin(c.y*.03))-.5)<.022)li=1.;}
 if(pt==2.&&m==1.){float z=abs(g.z);if(abs(g.z-6.-1.8*sin(g.y*.9)-.4*(g.y+16.))<.5&&g.y<-5.&&g.x<8.)li=1.;}
 if(pt==6.&&abs(fract((c.x-6.)*.05+.5)-.5)<.03)li=1.;
 // la lueur de l'âme éclaire l'intérieur de la cage
 if(pt==1.&&m==1.&&c.y>-276.&&c.y<-200.&&length(c-vec3(2,-240,0))<52.&&dot(n,normalize(vec3(2,-240,0)-c))>.45){m=13.;w=.2;}
 key*=.92;if(m==2.||m==9.||m==1.)key/=.9;if(pt==9.||pt==12.)key*=.88;
 float sp=pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),12.)*sh;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=vec4(li,sp,m==9.?.5-.5*n.y:.5,m==13.?w:0.);}
