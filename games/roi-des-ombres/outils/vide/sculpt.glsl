#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2; // normale et profondeur ; matière, lumière, creux ; trait, reflet, oeil
uniform vec2 R;uniform vec4 vue;uniform float pose;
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
float corne(vec3 q,vec3 a,vec3 m,vec3 b,float w){float d=1e3;vec3 u=a;for(int i=1;i<=8;i++){float t=float(i)/8.;vec3 v=mix(mix(a,m,t),mix(m,b,t),t);d=min(d,cone(q,u,v,mix(w,.5,t-.125),mix(w,.5,t)));u=v;}return d;}
// repère : x vers l'arrière, y vers le bas (sol à 0), z vers nous
vec3 enBete(vec3 c){c.yz=rot(-.06)*c.yz;c.xz=rot(-.56)*c.xz;return c;}
// cristal de glace à cinq pans, taillé en pointe
float crist(vec3 p,vec3 a,vec3 b,float w){vec3 v=b-a;float L=length(v);v/=L;vec3 q=p-a;float t=dot(q,v);if(length(q-v*clamp(t,0.,L))>w+26.)return length(q-v*clamp(t,0.,L))-w-6.;vec3 e=normalize(cross(v,vec3(.2,.1,1.))),f=cross(v,e);vec2 k=vec2(dot(q,e),dot(q,f));float d=-1e3;for(int i=0;i<5;i++){float g=float(i)*1.2566+.35;d=max(d,dot(k,vec2(cos(g),sin(g))));}
 float s=t/L;return max(d-w*min(mix(.72,1.,s/.55),(1.-s)/.45),-t)*.8;}
const vec3 BA=vec3(60,-120,0);
vec3 leve(vec3 p){p.x+=14.*pose;p.xy=BA.xy+rot(.10*pose)*(p.xy-BA.xy);return p;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec3 M(vec3 a,vec3 b){return mix(a,b,pose);}
float ha(float s,float i){return fract(sin(s*12.9+i*78.2)*437.5);}
vec3 enTete(vec3 h){vec3 g=h-M(vec3(-66,-186,0),vec3(-70,-190,0));g.xz=rot(-.44)*g.xz;g.xy=rot(-.30+.22*pose)*g.xy;return g/1.16;}
// pétale de la gueule : repère plié, x vers l'arrière, y vers l'extérieur
vec3 petale(vec3 g){float a=atan(g.z,g.y)+.785,s=floor(a/1.5708+.5)*1.5708;g.yz=rot(s-.785)*g.yz;vec3 q=g-vec3(-10,7,0);q.xy=rot(-(.05+.78*pose))*q.xy;return q;}
// lame de faux : tranche aplatie dans le plan xy
vec2 faux(vec3 h,vec3 a,vec3 m,vec3 b,float pt){vec3 c=(a+m+b)/3.;if(length(h-c)>150.)return vec2(length(h-c)-125.,pt*20.+9.);vec3 n=normalize(cross(m-a,b-m)+vec3(0,0,.001));vec3 w=h-a;float z=dot(w,n);vec3 k=a+w-n*z+n*z*3.;
 vec3 o=normalize(m-(a+b)*.5);float d=corne(k,a,m,b,17.)*.5;vec2 r=vec2(d,pt*20.+9.);r=U(r,vec2(max(corne(a+w-n*z+n*z*4.,a+o*5.,m+o*9.,b,15.)*.45,-d+.0-3.),pt*20.+11.));return r;}
// parties : 1 corps 2 tête 3 pétales 4 tentacules 5 jambe proche 6 jambe du fond 8 faux proche 9 faux du fond 10 carapace 11 queue
vec2 map(vec3 cc){vec3 p=enBete(cc),h=leve(p),q=vec3(h.xy,abs(h.z));vec2 r=vec2(1e3,0.);float d;
 // corps allongé
 vec3 k=h-vec3(-4,-164,0);k.xy=rot(.22)*k.xy;d=ell(k,vec3(46,33,33));{float s=k.x+.10*k.y;d+=1.7*smoothstep(-.1,.8,sin(s*.42))*smoothstep(-6.,8.,k.y)*smoothstep(40.,24.,abs(k.x))*smoothstep(4.,12.,abs(k.z));}
 d=smin(d,cone(h,vec3(24,-152,0),vec3(66,-136,0),19.,15.),12.);d=smin(d,ell(p-vec3(80,-132,0),vec3(31,25,27)),10.);d=smin(d,cone(h,vec3(-26,-176,0),vec3(-58,-186,0),19.,13.),10.);d=smin(d,ell(q-vec3(-18,-176,26),vec3(24,21,19)),8.);r=vec2(d,21.);
 // tête : crâne lisse, crêtes couchées
 vec3 g=enTete(h),gq=vec3(g.xy,abs(g.z));d=ell(g-vec3(10,-2,0),vec3(27,20,20));r=U(r,vec2(d*1.1,41.));d=corne(g,vec3(12,-15,0),vec3(58,-46,0),vec3(122,-34,0),13.);d=min(d,corne(gq,vec3(14,-8,13),vec3(56,-28,34),vec3(106,-6,44),9.5));d=min(d,corne(gq,vec3(12,6,14),vec3(42,6,32),vec3(74,24,38),7.));r=U(r,vec2(d*1.1,210.));
 for(int i=0;i<3;i++){float n=float(i);vec3 e=gq-vec3(-6.+11.*n,-9.-.5*n,15.6+2.2*n-1.6*n*n*.5);e.xy=rot(-.45)*e.xy;r=U(r,vec2(ell(e,vec3(5.6-.9*n,2.3-.3*n,4.))*1.1,53.));}
 // gueule en quatre pétales
 {vec3 w=petale(g);float o=ell(w-vec3(-27,3,0),vec3(34,10.5,15));o=smin(o,corne(w,vec3(-34,5,0),vec3(-58,6,0),vec3(-72,-3,0),8.),5.);float in1=ell(w-vec3(-27,-4.5,0),vec3(32,9.5,12.5));o=max(o,-in1);o=max(o,abs(w.z)-13.5);r=U(r,vec2(o*1.05,61.));
  float te=1e3;for(int i=0;i<6;i++){float x=-8.-9.*float(i),z=12.2*sqrt(max(1.-(x+27.)*(x+27.)/1150.,.05));vec3 a=vec3(x,.5,z);te=min(te,cone(vec3(w.xy,abs(w.z)),a,a+vec3(-3.,-7.5*(.35+.65*pose),-3.5),2.3,.4));}r=U(r,vec2(te*1.05,63.));
  r=U(r,vec2(ell(g-vec3(-14,0,0),vec3(14.+4.*pose,8.+3.*pose,8.+3.*pose))*1.1,73.));}
 // éclats de vide sur l'échine
 {float e=1e3;for(int i=0;i<6;i++){float n=float(i);vec3 a=mix(vec3(-24,-192,0),vec3(78,-152,0),n/5.)+vec3(0,4.-3.*sin(n*.7),0);e=min(e,crist(h,a,a+vec3(22.+3.*n,-40.+4.*abs(n-2.),(mod(n,2.)-.5)*16.),8.5-.5*n));}r=U(r,vec2(e,211.));}
 // tentacules à oeil
 for(int i=0;i<4;i++){float n=float(i),k=mod(n,2.),s=i<2?1.:-1.,o=pose;vec3 a=vec3(2.+22.*k,-186,17.*s),m=a+vec3(8.+34.*k,-92.+18.*k-10.*o,24.*s),b=a+vec3(96.+34.*k+10.*o,-122.+52.*k-24.*o+(s<0.?-16.:0.),44.*s);vec3 u=a;float x=1e3,y=1e3;if(length(h-m)<150.)for(int j=1;j<=10;j++){float t=float(j)/10.;vec3 v=mix(mix(a,m,t),mix(m,b,t),t)+vec3(0,9.*sin(t*8.+n*1.7),0)*t;float d=cone(h,u,v,mix(8.5,1.2,t-.1),mix(8.5,1.2,t));if(j<8)x=min(x,d);else y=min(y,d);u=v;}else x=length(h-m)-130.;r=U(r,vec2(x,81.));r=U(r,vec2(y,93.));}
 // bras en faux
 {vec3 s=vec3(-16,-178,32),c=M(vec3(26,-222,74),vec3(22,-242,78)),w=M(vec3(-14,-234,96),vec3(-22,-318,96));d=smin(cone(h,s,c,15.,9.),ell(h-mix(s,c,.4),vec3(20,16,15)),6.);d=smin(d,cone(h,c,w,10.,8.),4.);d=min(d,corne(h,c,c+vec3(16,-8,2),c+vec3(38,-26,4),7.));r=U(r,vec2(d,161.));r=U(r,vec2(ell(h-w,vec3(13,13,12)),170.));
  r=U(r,faux(h,w,M(vec3(-84,-196,112),vec3(-70,-396,96)),M(vec3(-58,-12,108),vec3(-172,-316,92)),8.));
  s=vec3(-22,-178,-32);c=M(vec3(-6,-232,-66),vec3(-52,-226,-66));w=M(vec3(-84,-236,-72),vec3(-128,-232,-66));d=smin(cone(h,s,c,14.,9.),cone(h,c,w,9.5,7.5),4.);d=min(d,corne(h,c,c+vec3(14,-10,-2),c+vec3(34,-30,-4),7.));r=U(r,vec2(d,181.));r=U(r,vec2(ell(h-w,vec3(12,12,11)),190.));
  r=U(r,faux(h,w,M(vec3(-166,-204,-76),vec3(-214,-236,-62)),M(vec3(-156,-26,-76),vec3(-226,-96,-62)),9.));}
 // pattes arrière
 for(int i=0;i<2;i++){bool pr=i==0;float z=pr?1.:-1.,pt=pr?5.:6.;vec3 c=vec3(80,-130,20.*z),n=pr?M(vec3(58,-82,42),vec3(66,-84,42)):M(vec3(18,-88,-36),vec3(20,-90,-36)),j=pr?M(vec3(108,-46,46),vec3(122,-52,46)):M(vec3(54,-46,-40),vec3(62,-48,-40)),f=pr?M(vec3(80,-8,48),vec3(98,-8,48)):M(vec3(22,-8,-42),vec3(28,-8,-42));
  d=smin(cone(p,c,n,22.,11.),ell(p-mix(c,n,.4),vec3(24,23,17)),7.);d=smin(d,cone(p,n,j,10.5,6.),6.);d=smin(d,cone(p,j,f,6.5,6.),3.);r=U(r,vec2(d,pt*20.+1.));r=U(r,vec2(corne(p,j,j+vec3(12,-8,0),j+vec3(30,-26,0),6.),pt*20.+10.));
  for(int m=0;m<3;m++){float w=(float(m)-1.)*9.;vec3 e=f+vec3(-16.+abs(w)*.4,2,w*1.3);r=U(r,vec2(max(cone(p,f,e,6.,4.6),p.y),pt*20.+1.));r=U(r,vec2(corne(p,e,e+vec3(-11,-3,w*.2),e+vec3(-21,6.5,w*.3),4.8),pt*20.+11.));}}
 // queue à dard
 {vec3 a=vec3(102,-134,0),b=M(vec3(212,-96,-10),vec3(206,-110,-10)),c=M(vec3(236,-240,0),vec3(226,-300,0)),e=M(vec3(160,-262,14),vec3(118,-330,16)),u=a;float x=1e3;if(length(p-vec3(180,-190,0))<170.)for(int i=1;i<=11;i++){float t=float(i)/11.,s=1.-t;vec3 v=a*s*s*s+b*3.*s*s*t+c*3.*s*t*t+e*t*t*t;x=min(x,cone(p,u,v,mix(12.,5.,t-.09),mix(12.,5.,t)));if(mod(float(i),2.)<.5)r=U(r,vec2(cone(p,v,v+normalize(cross(v-u,vec3(0,0,1)))*-13.+(v-u)*.3,5.,.5),230.));u=v;}else x=length(p-vec3(180,-190,0))-150.;r=U(r,vec2(x,221.));
  vec3 v=normalize(M(vec3(-1,.35,.1),vec3(-1,.30,.1)));r=U(r,vec2(ell(p-e,vec3(11,11,10)),230.));if(length(p-e)<100.){vec2 z=faux(p,e,e+v*46.+vec3(0,-20,0),e+v*92.+vec3(0,30,0),11.);r=U(r,z);r=U(r,vec2(corne(p,e,e+v*14.+vec3(0,16,0),e+v*34.+vec3(0,30,0),6.),230.));}}
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<44;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>190.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<400;i++){h=map(vec3(q,300.)+rd*t);if(h.x<.1){ok=true;break;}t+=h.x*.62;if(t>680.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,300.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,.6);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.5,l):0.,A=ao(p,n),li=0.,w=0.;vec3 b=enBete(p),c=leve(b);
 if(m==13.)w=n.z>.80?.0:.134;
 // intérieur des pétales : chair du vide et veines
 if(pt==3.&&m==1.){vec3 g=enTete(c),k=petale(g);if(ell(k-vec3(-27,-4.5,0),vec3(32,9.5,12.5))<.9&&abs(k.z)<12.6){m=8.;float v=abs(k.z-2.2*sin(k.x*.22));if(v<1.2){m=13.;w=.134;}else if(abs(abs(k.z)-6.5-1.2*sin(k.x*.3))<.5)li=1.;}else if(abs(k.z)<1.1&&k.x<-6.){m=13.;w=.134;}else if(abs(k.z)<2.2&&k.x<-4.)m=12.;}
 // des étoiles dans la peau
 if(m==1.&&pt!=2.&&pt!=3.){vec2 u=q/11.;vec2 i=floor(u);float a=ha(i.x*1.7+i.y*31.,1.),z=ha(i.x*3.1+i.y*17.,2.);if(a>.70){vec2 o=u-i-vec2(.25+.5*z,.25+.5*ha(i.x*5.3+i.y*11.,3.));float R1=.07+.13*fract(a*37.);float s=a>.93?min(length(o*vec2(1.,3.2)),length(o*vec2(3.2,1.)))*.55:length(o);if(s<R1){m=13.;w=s<R1*.5||a>.93?.0:.134;}}}
 // jointures de lumière sur la carapace
 if(pt==10.&&m==10.&&abs(fract(length(c-vec3(-66,-186,0))*.055)-.5)<.03)li=1.;
 if(m==9.&&abs(fract((c.x+c.y)*.03)-.5)<.012)li=1.;
 if(m==1.&&n.y>.55&&pt==1.)m=7.;
 key*=.92;if(m==10.||m==9.||m==11.)key/=.88;if(pt==9.||pt==6.)key*=.88;
 float sp=pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),12.)*sh;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=vec4(li,sp,m==9.?.5-.5*n.y:.5,m==13.?w:0.);}
