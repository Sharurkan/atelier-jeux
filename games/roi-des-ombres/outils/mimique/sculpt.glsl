#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
uniform vec2 R;uniform vec4 vue;uniform float pose,jaw,langue,tresor;
#define sat(x) clamp(x,0.,1.)
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hs(float n){return fract(sin(n*91.7+3.1)*4375.5);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float bte(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 d=b-a;float h=sat(dot(p-a,d)/dot(d,d));return length(p-a-d*h)-mix(r,s,h);}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
const vec3 L=vec3(118,46,72);
vec3 repere(vec3 p){p.yz=rot(-.3)*p.yz;p.xz=rot(-.56)*p.xz;p.y-=22.;return p;}
vec3 enCouv(vec3 p){p-=vec3(0,-46,-72);p.yz=rot(jaw)*p.yz;return p-vec3(0,0,72);}
float tonneau(vec3 q,float r,float l){return max(max(length(vec2(q.y*1.05,q.z))-r,q.y),abs(q.x)-l);}
// un croc : base en 0, pointe vers +y, courbé vers -z
float croc(vec3 p,float h,float w){float t=sat(p.y/h);p.z+=t*t*h*.22;float d=length(p.xz)-w*(1.-t*t*.55-t*.45);return max(d*.8,max(-p.y-5.,p.y-h));}
// une rangée le long du bord avant et des côtés ; s : +1 vers le bas (haut de la gueule), -1 vers le haut
float crocs(vec3 p,float s,float g){float d=1e3;p.y*=s;
 for(int k=-1;k<=1;k++){float c=floor(p.x/25.+.5)+float(k);if(abs(c)<=4.){float u=hs(c+g),h=mix(21.,33.,u)+(abs(c)==3.?20.:0.)+(abs(c)==1.&&s<0.?7.:0.);vec3 q=p-vec3(c*25.,0.,65.);q.xy=rot((u-.5)*.3)*q.xy;d=min(d,croc(q,h,11.5+(abs(c)==3.?2.5:0.)));}}
 for(int k=0;k<4;k++){float c=float(k);vec3 q=vec3(p.z-(38.-c*28.),p.y,abs(p.x)-110.);d=min(d,croc(q,mix(18.,27.,hs(c+g+9.)),10.));}
 return d;}
vec2 map(vec3 w){vec3 p=repere(w);vec2 r=vec2(1e3,0.);bool ouv=jaw>.02;
 float corps=bte(p,L,5.);if(ouv)corps=max(corps,-bte(p-vec3(0,-16,0),vec3(104,50,58),3.));
 r=U(r,vec2(corps,21.));
 vec3 q=enCouv(p);float couv=tonneau(q,72.,118.);if(ouv)couv=max(couv,-tonneau(q-vec3(0,1.,0),58.,104.));
 r=U(r,vec2(couv*.88,41.));
 // ferrures : cerclages, coins, bordures dorées
 float b=1e3;for(int i=0;i<2;i++){float x=i==0?-70.:70.;b=min(b,bte(p-vec3(x,0,0),vec3(11,49,75.5),2.));}
 b=min(b,max(bte(p,L+3.5,4.),max(104.-abs(p.x),56.-abs(p.z))));
 float cr=bte(p-vec3(0,-40,0),vec3(104,30,58),2.);if(ouv)b=max(b,-cr);
 r=U(r,vec2(b,69.));
 float bord=bte(p-vec3(0,-40,0),vec3(121,7,75),2.);if(ouv)bord=max(bord,-cr);
 float socle=bte(p-vec3(0,43,0),vec3(122,7,76),2.);
 float c=1e3;for(int i=0;i<2;i++){float x=i==0?-70.:70.;c=min(c,max(tonneau(q,76.,200.),abs(q.x-x)-11.));}
 if(ouv)c=max(c,-tonneau(q-vec3(0,1.,0),58.,104.));r=U(r,vec2(c*.88,69.));
 float o=max(max(tonneau(q,75.5,121.),-q.y-9.),-tonneau(q-vec3(0,2,0),58.,104.));if(!ouv)o=max(tonneau(q,77.,122.),-q.y-9.);
 o=min(o,max(max(tonneau(q,75.5,121.5),109.-abs(q.x)),63.-length(vec2(q.y*1.05,q.z))));
 r=U(r,vec2(min(min(bord,socle),o*.88),89.));
 // serrure en écu, accrochée au couvercle
 vec3 s=q-vec3(0,ouv?-13.:-1.,74.);float pl=max(max(abs(s.x)*.86+abs(s.y)*.5,abs(s.y))-(ouv?17.:23.),abs(s.z)-6.);
 float trou=min(length(s.xy-vec2(0,-4))-5.5,max(abs(s.x)-2.6,abs(s.y-5.)-9.));r=U(r,vec2(pl*.8,trou<0.?129.:89.));
 // rivets
 vec3 v=vec3(abs(p.x)-70.,abs(p.y-3.)-22.,p.z-76.);r=U(r,vec2(length(v)-4.4,89.));
 // griffes de fer qui servent de pieds
 for(int i=0;i<3;i++){float k=float(i)-1.;vec3 g=vec3(abs(p.x)-104.-k*13.,p.y-44.,p.z-70.);g.xz=rot(-k*.35)*g.xz;r=U(r,vec2(min(cap(g,vec3(0,-6,0),vec3(0,-1,17),9.,7.5),cap(g,vec3(0,-1,17),vec3(0,9,33),7.,1.))*.9,69.));}
 if(tresor>.5){
  // le vrai coffre : un tas de pièces qui déborde, deux gemmes, une coupe
  float ha=26.+24.*smoothstep(.4,.9,jaw);float d=ell(p-vec3(0,-34,0),vec3(103,ha,58));r=U(r,vec2(max(d,bte(p-vec3(0,-40,0),vec3(103,80,57),2.)),191.));
  float e=1e3;for(int i=0;i<26;i++){float k=float(i),x=-94.+188.*hs(k+1.),z=-40.+88.*hs(k+31.);vec3 g=p-vec3(x,-34.-(ha-2.)*sqrt(max(0.,1.-x*x/11000.-z*z/3400.)),z);g.yz=rot(1.1*(hs(k+61.)-.5)*2.)*g.yz;g.xy=rot(1.1*(hs(k+91.)-.5)*2.)*g.xy;e=min(e,max(length(g.xz)-13.5,abs(g.y)-2.4));}
  // celles qui sont tombées devant
  for(int i=0;i<7;i++){float k=float(i);vec3 g=p-vec3(-84.+27.*k,-41.+(i%2==0?0.:86.),i%2==0?72.:98.+10.*hs(k+7.));g.yz=rot(i%2==0?.5:-.12)*g.yz;g.xy=rot((hs(k+3.)-.5)*.7)*g.xy;e=min(e,max(length(g.xz)-13.,abs(g.y)-2.4));}
  r=U(r,vec2(e*.8,189.));
  for(int i=0;i<3;i++){vec3 g=p-vec3(i==0?-52.:i==1?30.:74.,-40.-ha*(i==1?1.:.84),i==1?30.:22.);g.xz=rot(.6*float(i)+.3)*g.xz;g.y*=.9;vec3 a=abs(g);r=U(r,vec2((max(a.x*.8+a.z*.6,a.z)+a.y*.8-12.)*.7,231.));}
 }
 if(ouv&&tresor<.5){
  // gencives, crocs
  float ge=max(bte(p-vec3(0,-47,0),vec3(113,6,67),5.),-bte(p-vec3(0,-47,0),vec3(97,30,51),3.));
  ge=min(ge,max(bte(q-vec3(0,1,0),vec3(113,6,67),5.),-bte(q-vec3(0,1,0),vec3(97,30,51),3.)));r=U(r,vec2(ge,161.));
  r=U(r,vec2(min(crocs(p-vec3(0,-49,0),-1.,2.),crocs(q-vec3(0,3,0),1.,17.))*.8,181.));
  // langue : elle sort, passe entre les crocs et pend
  float e=langue;vec3 l=p;l.x-=8.*sin(p.y*.04);
  vec3 A=vec3(0,-40,-20),B=vec3(-4,-66,48),C=vec3(-10,-62.+6.*e,92.+16.*e),D=vec3(-20,-20.+22.*e,112.+18.*e),E=vec3(-6,6.+26.*e,124.+26.*e);
  float t=cap(l,A,B,27.,23.);t=smin(t,cap(l,B,C,23.,20.),14.);t=smin(t,cap(l,C,D,20.,15.),14.);t=smin(t,cap(l,D,E,15.,5.),12.);r=U(r,vec2(t*.8,201.));
  // yeux : deux fentes qui percent le couvercle
  vec3 y=vec3(abs(q.x)-39.,q.y+36.,q.z-65.);y.yz=rot(.5)*y.yz;y.xy=rot(-.42)*y.xy;float f=(length(vec3(y.x*.45,y.y,y.z))-9.)*.6;r=U(r,vec2(f,221.));
  float pa=(length(vec3(y.x*.42,y.y,y.z+9.))-14.)*.6;r=U(r,vec2(pa,141.));
 }
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<60;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,14.);if(t>240.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+7.*float(i);o+=(h-map(p+n*h).x)/60.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);float t=0.;vec2 h;bool ok=false;vec3 rd=vec3(0,0,-1);
 for(int i=0;i<420;i++){h=map(vec3(q,320.)+rd*t);if(h.x<.12){ok=true;break;}t+=h.x*.75;if(t>680.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 w=vec3(q,320.)+rd*t,p=repere(w);float pt=floor(h.y/20.),m=0.;vec3 n=norm(w,1.);
 vec3 l=normalize(vec3(.5,-.75,.7));float key=dot(n,l),sh=key>0.?ombre(w+n*1.2,l):0.,A=ao(w,n),li=0.;float sp=pow(max(dot(reflect(rd,n),l),0.),9.)*sh;vec3 x=vec3(li,sp,.5);float ew=0.;
 bool ouv=jaw>.02;vec3 c=enCouv(p);
 if(pt==1.){m=1.;float y=mod(p.y+46.,23.);if(abs(y-11.)<.9)li=1.;float g=sin(p.x*.06+floor((p.y+46.)/23.)*2.)*2.;if(abs(y-17.-g)<.5&&sin(p.x*.05)>.1)li=1.;if(abs(y-5.+g)<.4&&sin(p.x*.043+2.)>.4)li=1.;if(ouv&&bte(p-vec3(0,-16,0),vec3(105,51,59),3.)<1.)m=14.;}
 if(pt==2.){m=2.;float a=atan(-c.y,c.z);if(abs(fract(a*2.2)-.5)<.022)li=1.;if(abs(fract(a*2.2+.02*sin(c.x*.07))-.8)<.012&&sin(c.x*.05+1.)>.2)li=1.;if(ouv&&tonneau(c-vec3(0,1.,0),60.,106.)<0.)m=14.;}
 if(pt==3.)m=8.;if(pt==4.)m=9.;if(pt==6.)m=12.;if(pt==7.)m=7.;if(pt==8.){m=10.;key*=.6;}if(pt==9.)m=tresor>.5?9.:3.;if(pt==10.)m=10.;if(pt==11.&&tresor>.5)m=11.;
 if(m==9.&&pt==9.&&h.y>190.){vec2 g=fract(p.xz/15.+vec2(.5*mod(floor(p.z/15.),2.),0.))-.5;if(abs(length(g)-.43)<.045)li=1.;}
 if(pt==3.||pt==4.){if(ouv&&(tonneau(c-vec3(0,1.,0),60.,106.)<0.))m=14.;}
 o2=vec4(li,sp,m==9.?.5-.5*n.y:.5,0.);
 if(m==11.){A=1.;key=max(key,0.)*.55+.02;sh=1.;}
 if(pt==11.&&tresor<.5){m=4.;vec3 y=vec3(abs(c.x)-39.,c.y+36.,c.z-65.);y.yz=rot(.5)*y.yz;y.xy=rot(-.42)*y.xy;o2=vec4(0,y.x/20.,y.y/9.,2.);}
 o0=vec4(n,-w.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);}
