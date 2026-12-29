#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2; // normale et profondeur ; matière, lumière, creux ; trait, reflet, oeil
uniform vec2 R;uniform vec4 vue;// pose (poses.mjs) : corps penché, yeux grands ouverts, yeux fermés, clignements, plumes, vent, main proche ; corps, bas de la cape et yeux de la cape déplacés ; bras ; crosse : haut, pied, lanterne
uniform float ra,ouv,fe,cl,chv,vent,ph,mn1;uniform vec2 dep,bas,yx;uniform vec3 aC,aW,bC,bW,cv,cf,lan;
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
const vec3 BA=vec3(20,-110,0);
vec3 leve(vec3 p){p.xy-=dep;p.xy=BA.xy+rot(ra)*(p.xy-BA.xy);return p;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float dents(float a,float n){return abs(fract(a*n)-.5)*2.;}
vec3 enTete(vec3 h){vec3 g=h-vec3(-62,-240,0);g.xz=rot(-.40)*g.xz;g.xy=rot(-.12)*g.xy;return g/1.22;}
vec3 lant(){return lan;}
// main décharnée : quatre longs doigts, griffes au bout
vec2 main4(vec3 h,vec3 w,vec3 dir,vec3 bas,float pt){if(length(h-w-dir*22.)>62.)return vec2(length(h-w-dir*22.)-50.,pt*20.+1.);vec3 l=normalize(cross(dir,bas));float d=ell(h-w-dir*8.,vec3(12,8,10)),g=1e3;
 for(int i=0;i<5;i++){float k=float(i)-1.5;bool po=i==4;vec3 a=po?w+dir*4.+l*8.:w+dir*14.+l*k*5.2,m=po?a+dir*14.+l*11.+bas*5.:a+dir*(20.-abs(k)*1.5)+l*k*2.6-bas*5.,b=po?m+dir*9.+bas*9.:m+dir*13.+l*k*1.2+bas*13.,c=b+dir*3.+bas*17.;
  d=smin(d,min(cone(h,a,m,4.4,3.5),cone(h,m,b,3.7,2.8)),2.);g=min(g,cone(h,b-bas*1.,c,3.3,.4));}
 return U(vec2(d,pt*20.+1.),vec2(g,pt*20.+3.));}
// parties : 1 masque 2 capuche 3 cape 4 lanterne 5 crosse 6 plumes 8 bras proche 9 bras du fond
vec2 map(vec3 cc){vec3 p=enBete(cc),h=leve(p),q=vec3(h.xy,abs(h.z));vec2 r=vec2(1e3,0.);float d;
 // masque d'os, long et sans bouche
 vec3 g=enTete(h),gq=vec3(g.xy,abs(g.z));d=ell(g-vec3(-10,-2,0),vec3(16,21,16));d=smin(d,cone(g,vec3(-12,8,0),vec3(-20,40,0),12.,3.5),8.);d=smin(d,cone(g,vec3(-25,-6,0),vec3(-26,18,0),2.,1.2),3.);d=max(d,-ell(gq-vec3(-24,-3,8.6),vec3(7,6.4,5.4)));r=vec2(d,21.);
 r=U(r,vec2(length(gq-vec3(-19.5,-3,8.2))-3.6,93.));
 // capuche en pointe cassée
 {float c=ell(g-vec3(4,-3,0),vec3(31,34,29));c=smin(c,corne(g,vec3(4,-22,0),vec3(34,-54,0),vec3(74,-26,0),19.),10.);c=max(c,-ell(g-vec3(-26,8,0),vec3(26,33,20.5)));c=max(c,-ell(g-vec3(-6,4,0),vec3(21,28,21)));c=max(c,g.y-24.-10.*dents(atan(g.z,g.x)/6.2832,7.));r=U(r,vec2(c,47.));}
 r.x*=1.22;
 // cape : dos voûté, plis, lambeaux
 vec3 p0=p;p.xy-=bas;float b=cone(h,vec3(-34,-236,0),vec3(4,-248,0),21.,31.);b=smin(b,cone(h,vec3(4,-248,0),vec3(26,-196,0),31.,37.),14.);b=smin(b,cone(h,vec3(26,-196,0),vec3(26,-116,0),36.,38.),14.);b=smin(b,cone(p,vec3(26,-116,0),vec3(40,-64,0),38.,45.),14.);
 {float a=atan(p.z,p.x-26.);b+=2.8*sin(a*9.+p.y*.02)*smoothstep(-190.,-100.,p.y);
  for(int i=0;i<13;i++){float s=float(i),u=s/12.,z=36.*sin(s*2.4);vec3 a=vec3(-8.+84.*u,-60.+8.*sin(s*1.7),z),e=vec3(-10.+142.*u+8.*sin(s*3.1)+1.2*vent*sin(ph-.5-s*.6),-5.-26.*u*u+8.*sin(s*2.3)+u*1.5*vent*sin(ph-s*.6),z*1.25);b=smin(b,corne(p,a,mix(a,e,.5)+vec3(-8.,16.-6.*u,0),e,17.-3.*u),7.);}}
 p=p0;r=U(r,vec2(b,67.));
 // collerette de plumes : rangée tombante et pointes dressées dans le dos
 if(length(h-vec3(10,-226,0))<150.){float f=1e3;for(int i=0;i<8;i++){float s=float(i);vec3 a=vec3(-36.+12.*s,-240.+3.*abs(s-3.),20.+6.*sin(s*.6)),e=a+vec3(-16.+7.5*s,66.+9.*sin(s*2.3)-3.*s,26.+4.*sin(s*1.9));f=min(f,corne(q,a,a+vec3(-4.+3.*s,20,30),e,12.));}
  for(int i=0;i<6;i++){float s=float(i);vec3 a=vec3(-22.+13.*s,-264.+7.*s,8.+3.*s),e=a+vec3(34.+9.*s,-50.+13.*s-10.*chv+.6*vent*sin(ph-s*.7),18.+4.*sin(s*2.));f=min(f,corne(q,a,a+vec3(4.+5.*s,-32.+5.*s,12),e,12.));}r=U(r,vec2(f,128.));}
 // crosse et lanterne
 vec3 L=lant();{vec3 v=cv,t0=cf,t1=vec3(-94,-196,-46)+v,t2=vec3(-90,-306,-46)+v;float w=cone(h,t0,t1,4.2,5.);w=smin(w,min(cone(h,t1,vec3(-101,-250,-46)+v,5.2,5.),cone(h,vec3(-101,-250,-46)+v,t2,5.,4.8)),3.);w=min(w,cone(h,t1,mix(t1,t2,.5)+vec3(-6,2,0),5.,4.6));vec3 u=t2;for(int i=1;i<=6;i++){float k=float(i)/6.;vec3 x=mix(mix(t2,vec3(-112,-352,-46)+v,k),mix(vec3(-112,-352,-46)+v,L+vec3(0,-44,0),k),k);w=min(w,cone(h,u,x,4.8,4.2));u=x;}
  w=min(w,cone(h,mix(t1,t2,.45)+vec3(-4,0,0),mix(t1,t2,.62)+vec3(22,-6,0),4.,.8));w=min(w,cone(h,t2,t2+vec3(20,-18,0),4.6,.6));r=U(r,vec2(w,110.));
  vec3 l=h-L;if(length(l)<64.){float A=length(l.xz);r=U(r,vec2(max(abs(l.y+37.)-6.,length(vec2(max(abs(l.x)-1.5,0.),l.z))-1.6),82.));float k=cone(l,vec3(0,-32,0),vec3(0,-20,0),3.,19.);k=max(k,l.y+17.);k=min(k,max(A-19.,abs(l.y-21.)-3.2));k=min(k,cone(l,vec3(0,24,0),vec3(0,40,0),8.,.6));
   for(int i=0;i<6;i++){float a=float(i)*1.0472+.35;vec2 c=vec2(cos(a),sin(a));float x=length(vec2(dot(l.xz,c)-16.8+3.*(l.y*l.y/400.)*-1.,dot(l.xz,vec2(-c.y,c.x))))-1.7;k=min(k,max(x,abs(l.y)-20.));}r=U(r,vec2(k*.9,82.));r=U(r,vec2(length(l-vec3(0,1,0))-12.5,93.));}else r=U(r,vec2(length(l)-50.,82.));}
 // manches et mains d'os
 for(int i=0;i<2;i++){bool pr=i==0;float pt=pr?8.:9.;vec3 e=pr?vec3(-2,-214,36):vec3(-10,-216,-34),c=pr?aC:bC,w=pr?aW:bW;
  float a=smin(cone(h,e,c,8.,6.5),cone(h,c,w,6.5,4.8),4.);r=U(r,vec2(a,pt*20.+1.));
  vec3 mi=mix(c,w,.45);float m=cone(h,e,c,17.,16.);m=smin(m,cone(h,c,mi,16.,20.),6.);m=smin(m,corne(h,c+vec3(2,4,0),c+vec3(6,44,2),c+vec3(30,72,0),15.),7.);m=smin(m,corne(h,mi+vec3(4,6,0),mi+vec3(4,36,0),mi+vec3(18,54,0),12.),6.);m=smin(m,corne(h,mix(c,mi,.5)+vec3(0,8,8),mix(c,mi,.5)+vec3(0,36,10),mix(c,mi,.5)+vec3(10,66,8),11.),6.);vec3 u=normalize(w-c);m=max(m,dot(h-mi,u)-2.);m=max(m,-cone(h,mix(c,mi,.5),w,10.,18.));r=U(r,vec2(m,pt*20.+7.));
  r=U(r,main4(h,w,normalize(w-c+vec3(-10,pr?-6.*mn1:0.,0)),normalize(vec3(-.25,1.,.05)),pt));}
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<60;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>170.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<380;i++){h=map(vec3(q,280.)+rd*t);if(h.x<.1){ok=true;break;}t+=h.x*.65;if(t>560.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,280.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,.8);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.2,l):0.,A=ao(p,n),li=0.,w=0.;vec3 b=leve(enBete(p));
 if(pt==1.&&m==1.){vec3 g=enTete(b);float z=abs(g.z);
  if(length((vec2(z,g.y)-vec2(8.6,-3.))/vec2(6.4,6.+1.*ouv))<1.&&g.x<-10.)m=12.;
  // troisième oeil, vertical
  vec2 e=vec2(g.z,g.y+17.)/vec2(3.4+.8*ouv,7.5);float ov=abs(e.x)+e.y*e.y;if(g.x<-8.&&ov<1.){m=ov<.62?(abs(g.z)<.7?12.:13.):12.;w=.2;}
  if(m==1.&&g.x<-10.&&(abs(z-7.5-.8*sin(g.y*.5))<.8&&g.y>4.&&g.y<22.))m=12.;
  if(m==1.&&g.x<-8.&&abs(g.z-3.-.35*(g.y-22.)+1.2*sin(g.y*1.1))<.55&&g.y>16.)li=1.;A=max(A,.6);}
 if(pt==4.&&m==13.){vec3 v=b-lant();w=.2;float o=length(p.xy-enBete(vec3(0)).xy);vec3 f=normalize(v-vec3(0,1,0));vec3 D=normalize(vec3(-.45,.0,.89));vec2 e=vec2(dot(f,normalize(vec3(.89,0,.45))),f.y);if(dot(f,D)>0.){if(abs(e.x)<.17*(1.-abs(e.y)*1.1))m=12.;else if(length(e)<.5)w=.134;}}
 // yeux de la cape, vus de face
 if(pt==3.){vec4 Y[8]=vec4[8](vec4(36,-170,15,.35),vec4(6,-140,11,-.3),vec4(48,-126,12,.15),vec4(18,-104,16,.2),vec4(56,-86,13,-.25),vec4(-6,-82,10,.4),vec4(26,-62,12,-.1),vec4(68,-52,9,.3));
  for(int i=0;i<8;i++){vec2 e=rot(Y[i].w)*(p.xy-Y[i].xy-yx)/Y[i].z;float ou=max(.03,(mix(i%3==1?.14:.44,.66,ouv)+cl*sin(ph+float(i)*1.9))*(1.-fe)),bo=abs(e.y)-ou*(1.-e.x*e.x);if(abs(e.x)<1.25&&bo<.13){m=12.;if(abs(e.x)<.94&&bo<-.04){m=13.;w=.2;float ir=length(e/vec2(1.,1.));if(ir<ou*.95)w=.134;if(abs(e.x)<.13*(1.-abs(e.y)/ou))m=12.;}}else if(abs(e.x)<1.05&&abs(bo-.36)<.035&&e.y<0.)li=1.;}
  if(m==7.){float a=atan(b.z,b.x-26.);if(abs(fract(a*2.4+.0016*b.y)-.5)<.02&&b.y>-150.)li=1.;}}
 if(pt==6.&&abs(fract(b.x*.09+b.y*.03)-.5)<.03)li=1.;
 key*=.9;if(m==2.)key/=.9;if(pt==9.)key*=.9;
 float sp=pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),10.)*sh;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=vec4(li,sp,.5,m==13.?max(w,.12):0.);}
