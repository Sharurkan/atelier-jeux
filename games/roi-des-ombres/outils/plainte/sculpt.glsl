#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2; // normale et profondeur ; matière, lumière, creux ; trait, reflet, oeil
uniform vec2 R;uniform vec4 vue;// pose (poses.mjs) : buste penché, bouche, cheveux soulevés, force et moment du vent, mains ; déplacement du buste et du bas de la robe ; coude et poignet proches puis du fond
uniform float ra,cri,chv,vent,ph,mn1,mn2;uniform vec2 dep,bas;uniform vec3 aC,aW,bC,bW;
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
vec3 enBete(vec3 c){c.yz=rot(-.12)*c.yz;c.xz=rot(-.52)*c.xz;return c;}
const vec3 BA=vec3(16,-120,0);
vec3 leve(vec3 p){p.xy-=dep;p.xy=BA.xy+rot(ra)*(p.xy-BA.xy);return p;}
vec3 enTete(vec3 h){vec3 g=h-vec3(-36,-240,0);g.xz=rot(-.42)*g.xz;return g/1.24;} // tête un peu grosse, tournée vers nous
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
// main décharnée : quatre longs doigts, griffes au bout
vec2 main4(vec3 h,vec3 w,vec3 dir,vec3 bas,float pt){if(length(h-w-dir*22.)>62.)return vec2(length(h-w-dir*22.)-50.,pt*20.+1.);vec3 l=normalize(cross(dir,bas));float d=ell(h-w-dir*8.,vec3(12,8,10)),g=1e3;
 for(int i=0;i<5;i++){float k=float(i)-1.5;bool po=i==4;vec3 a=po?w+dir*4.+l*8.:w+dir*14.+l*k*5.2,m=po?a+dir*14.+l*11.+bas*5.:a+dir*(20.-abs(k)*1.5)+l*k*2.6-bas*5.,b=po?m+dir*9.+bas*9.:m+dir*13.+l*k*1.2+bas*13.,c=b+dir*3.+bas*17.;
  d=smin(d,min(cone(h,a,m,4.4,3.5),cone(h,m,b,3.7,2.8)),2.);g=min(g,cone(h,b-bas*1.,c,3.3,.4));}
 return U(vec2(d,pt*20.+1.),vec2(g,pt*20.+3.));}
// parties : 1 tête 2 cheveux 3 robe 4 yeux 5 glace 8 bras proche 9 bras du fond
vec2 map(vec3 cc){vec3 p=enBete(cc),h=leve(p),q=vec3(h.xy,abs(h.z));p.xy-=bas;vec2 r=vec2(1e3,0.);
 vec3 g=enTete(h),gq=vec3(g.xy,abs(g.z));float ou=7.*cri;
 // visage creusé, menton tiré par le cri
 float d=ell(g,vec3(25,29,22));d=smin(d,ell(g-vec3(-9,24.+ou,0),vec3(13,15,12)),12.);d=smin(d,ell(gq-vec3(-15,6,13),vec3(7,5,6)),4.);
 d=smin(d,cone(g,vec3(-24,-5,0),vec3(-29,5,0),2.4,3.6),3.);
 d=max(d,-(ell(gq-vec3(-25,-4,10),vec3(9,7.,6.5)))); // orbites
 float bo=ell(g-vec3(-24,20.+ou*.7,0),vec3(13,10.+ou,7.5+cri));r=vec2(max(d,-bo),21.);r=U(r,vec2(max(d+2.5,bo-.5),32.));
 {float o=length(gq-vec3(-19.,-4.,9.5))-3.6;r=U(r,vec2(o,93.));}
 {float te=1e3;for(int i=0;i<4;i++){float z=(float(i)-1.5)*3.6;te=min(te,cone(g,vec3(-24.+.12*z*z,10.5+.12*z*z-ou*.25,z),vec3(-23.5+.12*z*z,18.5-ou*.1,z),1.9,.3));}r=U(r,vec2(te,23.));}
 r.x*=1.24;
 // chevelure emportée vers l'arrière
 {float c=max(ell(g-vec3(5,-5,0),vec3(30,33,28)),-(length((g-vec3(-36,8,0))/vec3(1.1,1.5,1.))-26.))*1.24;
  for(int i=0;i<10;i++){float k=float(i)/9.,s=float(i);vec3 a=vec3(-22.+26.*k,-268.+44.*k,16.*sin(s*2.3)),m=vec3(44.+10.*sin(s*1.7),mix(-318.,-186.,k)-10.*cos(s*2.7)-8.*chv+vent*sin(ph-s*.7),40.*sin(s*2.3+.4)),b=vec3(112.+30.*sin(s*2.1),mix(-316.,-150.,k)+16.*sin(s*1.3)-22.*chv+2.2*vent*sin(ph-1.1-s*.7),34.*sin(s*1.9));c=smin(c,corne(h,a,m,b,14.),4.);}
  c=smin(c,1.24*corne(gq,vec3(-10,-26,16),vec3(-20,4,31),vec3(6,48,30),7.),3.);r=U(r,vec2(c,48.));}
 // diadème de glace
 for(int i=0;i<5;i++){float k=float(i)-2.;vec3 b=vec3(-15.+abs(k)*5.,-27.+abs(k)*2.,k*9.);r=U(r,vec2(1.24*cone(g,b,b+vec3(-6.+abs(k)*5.,-32.+abs(k)*6.,k*5.),4.4,.4),111.));}
 // buste maigre et longue robe qui file en lambeaux
 float n=cone(h,vec3(-16,-206,0),vec3(-32,-226,0),9.,7.5);n=smin(n,length(q-vec3(-8,-200,24))-11.,8.);r=U(r,vec2(n,61.));
 float b=ell(h-vec3(-6,-182,0),vec3(23,30,28));b=smin(b,cone(h,vec3(2,-160,0),vec3(14,-128,0),18.,19.),10.);
 {float an=atan(p.z,p.x-28.);float j=cone(h,vec3(14,-134,0),vec3(24,-94,0),17.,30.);j=smin(j,cone(p,vec3(26,-94,0),vec3(62,-58,0),30.,26.),14.);j+=2.6*sin(an*8.+p.y*.03)*smoothstep(-140.,-90.,p.y);
  for(int i=0;i<13;i++){float s=float(i),u=s/12.,z=24.*sin(s*2.4);vec3 a=vec3(4.+64.*u,-74.+10.*sin(s*1.7),z);vec3 e=vec3(14.+128.*u+10.*sin(s*3.1)+1.2*vent*sin(ph-.5-s*.6),-8.-34.*u*u+10.*sin(s*2.3)+u*1.5*vent*sin(ph-s*.6),z*1.3);j=smin(j,corne(p,a,mix(a,e,.5)+vec3(-10.,20.-6.*u,0),e,15.-3.*u),7.);}
  b=smin(b,j,8.);}
 b=max(b,-(ell(h-vec3(-26,-214,0),vec3(20,20,15))));r=U(r,vec2(b,67.));
 // manches déchirées, bras secs
 for(int i=0;i<2;i++){bool pr=i==0;float pt=pr?8.:9.;vec3 e=pr?vec3(-8,-202,24):vec3(-6,-202,-24),c=pr?aC:bC,w=pr?aW:bW;
  float a=smin(cone(h,e,c,8.,6.5),cone(h,c,w,6.5,4.6),4.);r=U(r,vec2(a,pt*20.+1.));
  vec3 mi=mix(c,w,.42);float m=cone(h,e,c,12.5,14.);m=smin(m,cone(h,c,mi,14.,18.),6.);m=smin(m,corne(h,c+vec3(2,4,0),c+vec3(8,40,2),c+vec3(34,62,0),13.),7.);m=smin(m,corne(h,mi+vec3(4,6,0),mi+vec3(6,34,0),mi+vec3(24,48,0),10.),6.);vec3 u=normalize(w-c);m=max(m,dot(h-mi,u)-2.);m=max(m,-cone(h,mix(c,mi,.5),w,9.,16.));r=U(r,vec2(m,pt*20.+7.));
  r=U(r,main4(h,w,normalize(w-c+vec3(-10,-8.*(pr?mn1:mn2),0)),normalize(vec3(-.25,1.,.05)),pt));}
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<60;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>170.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<360;i++){h=map(vec3(q,260.)+rd*t);if(h.x<.1){ok=true;break;}t+=h.x*.65;if(t>520.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,260.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,.8);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.2,l):0.,A=ao(p,n),li=0.;vec2 ey=vec2(0);vec3 b=leve(enBete(p));
 if(pt==1.&&m==1.){vec3 g=enTete(b);float z=abs(g.z);
  if(g.x<-8.&&length((vec2(z,g.y)-vec2(10.,-4.+.0))/vec2(7.2,6.6))<1.)m=12.;
  if(m==1.&&g.x<-4.&&g.y>0.&&g.y<26.&&abs(z-10.5-.05*g.y+.8*sin(g.y*.5))<.9*(1.-g.y/28.))m=12.;
  if(m==1.&&g.x<-10.&&abs(g.y-(-14.+.35*z))<.7&&z>3.&&z<15.)li=1.;key=max(key,.0);A=max(A,.6);}
 if(pt==1.&&m==12.){}
 if(pt==2.){float a=b.y+.22*b.x+9.*sin(b.x*.035+b.z*.04);if(b.x>-6.&&abs(fract(a*.085)-.5)<.045)li=1.;A=max(A,.45);}
 if(pt==3.&&m==7.){vec3 w=enBete(p);w.xy-=bas;float f=w.y+.30*w.x;if(f>-14.+7.*abs(fract(w.x*.07+w.z*.03)-.5)*4.)m=8.; // givre au bas de la robe
  else if(w.y>-128.){float a=atan(w.z,w.x-28.);if(abs(fract(a*2.1+.0016*w.y)-.5)<.018+.0002*(w.y+128.))li=1.;}}
 if(m!=4.)key*=.88;if(pt==9.)key*=.92;if(m==11.)key/=.88;
 float sp=pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),10.)*sh;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=vec4(li,sp,.5,m==13.?.2:0.);}
