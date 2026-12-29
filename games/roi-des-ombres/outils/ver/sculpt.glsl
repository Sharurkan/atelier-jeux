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
const vec3 BA=vec3(60,-100,0);
vec3 leve(vec3 p){p.x+=6.*pose;p.xy=BA.xy+rot(.16*pose)*(p.xy-BA.xy);return p;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec3 M(vec3 a,vec3 b){return mix(a,b,pose);}
float ha(float s,float i){return fract(sin(s*12.9+i*78.2)*437.5);}
float d2(vec3 v){return dot(v,v);}
float tri(vec3 p,vec3 a,vec3 b,vec3 c){vec3 ba=b-a,pa=p-a,cb=c-b,pb=p-b,ac=a-c,pc=p-c,n=cross(ba,ac);return sqrt(sign(dot(cross(ba,n),pa))+sign(dot(cross(cb,n),pb))+sign(dot(cross(ac,n),pc))<2.?min(min(d2(ba*sat(dot(ba,pa)/d2(ba))-pa),d2(cb*sat(dot(cb,pb)/d2(cb))-pb)),d2(ac*sat(dot(ac,pc)/d2(ac))-pc)):dot(n,pa)*dot(n,pa)/d2(n));}
vec3 enTete(vec3 h){vec3 g=h-M(vec3(-84,-254,0),vec3(-88,-250,0));g.xz=rot(-.44)*g.xz;g.xy=rot(-.16+.02*pose)*g.xy;return g/1.34;}
// échancrure entre deux doigts
float creux(vec3 p,vec3 w,vec3 a,vec3 b){vec3 m=(a+b)*.5,e=normalize(b-a),o=m-w;o=normalize(o-e*dot(o,e));float L=length(a-b);return length(p-m-o*.50*L)-.70*L;}
vec2 aile(vec3 h,vec3 S,vec3 E,vec3 W,vec3 A,vec3 B,vec3 C,float pt){vec3 c=(W+A+B+C+E)*.2;if(length(h-c)>210.)return vec2(length(h-c)-185.,pt*20.+7.);
 float d=min(tri(h,W,A,B),tri(h,W,B,C));d=min(d,pose<.5?tri(h,W,E,A):tri(h,W,C,E));d-=1.3;d=max(d,-creux(h,W,A,B));d=max(d,-creux(h,W,B,C));d=max(d,-(pose<.5?creux(h,W,E,A):creux(h,W,C,E)));vec2 r=vec2(d*.75,pt*20.+7.);
 float x=corne(h,W,mix(W,A,.55)+vec3(-6,-10,3),A,8.);x=min(x,corne(h,W,mix(W,B,.55)+vec3(0,-9,3),B,6.5));x=min(x,corne(h,W,mix(W,C,.55)+vec3(4,-6,3),C,6.));r=U(r,vec2(x,pt*20.+1.));
 x=smin(cone(h,S,E,20.,11.),ell(h-mix(S,E,.35),vec3(23,21,17)),7.);x=smin(x,cone(h,E,W,11.5,8.5),5.);x=smin(x,ell(h-mix(E,W,.28),vec3(15,17,13)),5.);x=smin(x,ell(h-W,vec3(12,11,12)),4.);vec3 co=normalize(E-(S+W)*.5);r=U(r,vec2(corne(h,E,E+co*20.+vec3(6,0,0),E+co*36.+vec3(22,-4,0),7.),pt*20.+2.));return U(r,vec2(x,pt*20.+1.));}
// parties : 1 corps 2 tête 3 crête 4 aile proche 5 jambe proche 6 jambe du fond 7 aile du fond 8 collerette 11 queue
vec2 map(vec3 cc){vec3 p=enBete(cc),h=leve(p),q=vec3(h.xy,abs(h.z));vec2 r=vec2(1e3,0.);float d,v;
 vec3 N0=vec3(-22,-168,0),N1=M(vec3(-92,-176,0),vec3(-84,-170,0)),N2=vec3(-64,-248,0);
 // corps et cou, ventre à plaques
 vec3 k=h-vec3(0,-148,0);k.xy=rot(.30)*k.xy;d=ell(k,vec3(48,39,35));d=smin(d,cone(h,vec3(26,-138,0),vec3(66,-124,0),30.,26.),12.);d=smin(d,ell(p-vec3(76,-120,0),vec3(33,28,28)),10.);v=ell(k-vec3(-7,7,0),vec3(46,37,26));
 {vec3 u=N0;for(int i=1;i<=6;i++){float t=float(i)/6.;vec3 w=mix(mix(N0,N1,t),mix(N1,N2,t),t),o=normalize(vec3((w-u).y,-(w-u).x,0));o*=o.x>0.?-1.:1.;d=smin(d,cone(h,u,w,mix(31.,17.,t-.16),mix(31.,17.,t)),6.);v=smin(v,cone(h,u+o*4.5,w+o*4.5,mix(29.5,15.5,t-.16),mix(29.5,15.5,t))+.6*0.,5.);u=w;}}
 r=vec2(d,21.);r=U(r,vec2(max(v,abs(h.z)-22.),28.));
 // tête
 vec3 g=enTete(h),gq=vec3(g.xy,abs(g.z));float o=.30+1.05*pose;d=ell(g-vec3(4,-4,0),vec3(25,20,20));d=smin(d,cone(g,vec3(0,2,0),vec3(-37,6,0),15.5,9.),8.);d=smin(d,ell(gq-vec3(-39,2,5),vec3(8,6.5,6)),4.);d=smin(d,cone(gq,vec3(10,-14,13),vec3(-22,-4,9.5),6.5,4.),3.);d=smin(d,ell(gq-vec3(6,9,13),vec3(14,9,8)),5.);d=max(d,g.y-15.);
 d=max(d,-max(ell(gq-vec3(-10,-1.,16),vec3(10,7.5,7)),-(g.y+4.5+.40*(g.x+10.))));d=max(d,-ell(gq-vec3(-44,0,6.5),vec3(4,2.4,2.6)));r=U(r,vec2(d*1.25,41.));
 r=U(r,vec2(max(ell(gq-vec3(-10,-1.,12.5),vec3(9.6,7.2,7)),-(g.y+4.2+.40*(g.x+10.)))*1.25,44.));
 {vec3 a=vec3(12,13,0),b=vec3(-30,15.+20.*o,0);vec3 w=vec3(g.xy,max(gq.z-6.,0.));d=smin(cone(w,a,b,7.,4.6),ell(g-b-vec3(2,0,0),vec3(9,5.6,10.5)),3.);d=smin(d,cone(gq,vec3(-30,17.+20.*o,2),vec3(-33,27.+21.*o,0),4.,.8),3.);r=U(r,vec2(d*1.25,48.));
  r=U(r,vec2(max(cone(g,a+vec3(2,-3,0),mix(a,b,.55)+vec3(0,-4.-4.*o,0),6.+3.*o,4.+4.*o),gq.z-9.)*1.25,pose>.5?53.:54.));r=U(r,vec2(ell(g-mix(a,b,.62)+vec3(0,4.5,0),vec3(15,3.6,6.5))*1.25,45.));
  float te=1e3;for(int i=0;i<6;i++){float n=float(i),x=-40.+7.6*n,z=7.6+1.1*n;te=min(te,cone(gq,vec3(x,12.-.2*n,z),vec3(x-1.5,(i==1?24.:19.)-.5*n,z+.4),2.8,.4));vec3 e=mix(b,a,.04+.15*n);te=min(te,cone(gq,vec3(e.x,e.y-2.5,8.6+.7*n),vec3(e.x-1.5,e.y-(i==0?12.5:9.)+.5*n,9.+.7*n),2.6,.4));}r=U(r,vec2(te*1.25,43.));}
 // cornes, collerette en éventail
 d=corne(gq,vec3(10,-15,10),vec3(58,-26,24),vec3(66,-78,16),9.);d=min(d,corne(gq,vec3(18,-6,16),vec3(38,-12,26),vec3(60,-22,30),5.5));d=min(d,corne(g,vec3(-41,-4,0),vec3(-46,-12,0),vec3(-42,-22,0),4.5));r=U(r,vec2(d*1.25,42.));
 {vec3 w=gq-vec3(14,4,17);w.z-=.55*w.x;float a=atan(w.y,w.x),R0=length(w.xy),lo=40.-9.*abs(sin(a*3.2+.5))+4.*cos(a*2.);float x=max(max(R0-lo,abs(w.z)-1.2),max(a-1.05,-a-.62)*R0*.7);r=U(r,vec2(x*.9,167.));}
 // crête du cou et du dos
 {float e=1e3;for(int i=0;i<10;i++){float n=float(i),t=n/9.;vec3 a=t<.5?mix(mix(N2,N1,t*2.),mix(N1,N0,t*2.),t*2.)+vec3(17.+9.*t,-7.-20.*t,0):mix(vec3(2,-184,0),vec3(92,-146,0),t*2.-1.);float s=13.+7.*sin(t*3.14);e=min(e,corne(vec3(h.xy,h.z*1.9),a,a+vec3(s*.9,-s*.75,0),a+vec3(s*2.1,-s*.75-3.,0),9.));}r=U(r,vec2(e*.75,67.));}
 // ailes
 r=U(r,aile(h,vec3(-6,-170,32),M(vec3(44,-206,92),vec3(46,-246,84)),M(vec3(-30,-22,96),vec3(16,-318,98)),M(vec3(126,-236,112),vec3(92,-428,112)),M(vec3(156,-164,106),vec3(182,-356,112)),M(vec3(126,-94,96),vec3(182,-246,96)),4.));
 r=U(r,aile(h,vec3(-10,-170,-30),M(vec3(18,-214,-84),vec3(20,-246,-80)),M(vec3(-88,-18,-82),vec3(-46,-322,-90)),M(vec3(76,-262,-104),vec3(-30,-440,-104)),M(vec3(108,-186,-98),vec3(70,-420,-104)),M(vec3(70,-104,-88),vec3(110,-310,-90)),7.));
 // griffes du poignet
 for(int s=0;s<2;s++){vec3 W=s==0?M(vec3(-30,-22,96),vec3(16,-318,98)):M(vec3(-88,-18,-82),vec3(-46,-322,-90));float pt=s==0?4.:7.;if(length(h-W)<70.){for(int i=0;i<3;i++){float w=float(i)-1.;vec3 a=W+M(vec3(-6,6,w*8.),vec3(-8,-2.+7.*w,w*4.)),b=a+M(vec3(-15,5,w*5.),vec3(-14,-3.+4.*w,0));r=U(r,vec2(cone(h,a,b,6.4,5.),pt*20.+1.));r=U(r,vec2(corne(h,b,b+M(vec3(-10,-1,w),vec3(-12,-2,0)),b+M(vec3(-19,11,w*2.),vec3(-20,9.+3.*w,0)),4.9),pt*20.+3.));}}}
 // pattes arrière
 for(int i=0;i<2;i++){bool pr=i==0;float z=pr?1.:-1.,pt=pr?5.:6.;vec3 c=vec3(80,-116,20.*z),n=pr?M(vec3(56,-72,42),vec3(60,-76,42)):M(vec3(22,-76,-34),vec3(24,-78,-34)),j=pr?M(vec3(102,-40,46),vec3(110,-42,46)):M(vec3(62,-40,-38),vec3(66,-40,-38)),f=pr?M(vec3(74,-9,48),vec3(82,-9,48)):M(vec3(28,-9,-42),vec3(26,-9,-42));
  d=smin(cone(p,c,n,27.,14.),ell(p-mix(c,n,.4),vec3(29,28,20)),7.);d=smin(d,cone(p,n,j,13.,8.),6.);d=smin(d,cone(p,j,f,8.5,8.),3.);for(int m=0;m<3;m++){float w=(float(m)-1.)*10.;vec3 e=f+vec3(-17.+abs(w)*.4,2,w*1.3);d=smin(d,cone(p,f,e,7.5,6.),3.);r=U(r,vec2(corne(p,e,e+vec3(-11,-3,w*.2),e+vec3(-20,8,w*.3),5.6),pt*20.+3.));}r=U(r,vec2(max(d,p.y),pt*20.+1.));}
 // queue et son panache
 {vec3 a=vec3(98,-118,0),b=vec3(204,-60,-10),c=vec3(262,-120,0),e=M(vec3(206,-214,14),vec3(222,-236,14)),u=a;float x=1e3,y=1e3,s2=1e3;if(length(p-vec3(190,-140,0))<175.){for(int i=1;i<=11;i++){float t=float(i)/11.,s=1.-t;vec3 w=a*s*s*s+b*3.*s*s*t+c*3.*s*t*t+e*t*t*t;x=min(x,cone(p,u,w,mix(23.,4.5,sqrt(t-.09)),mix(23.,4.5,sqrt(t))));vec3 nn=normalize(cross(w-u,vec3(0,0,1)));float s0=7.+6.*s;if(i<10)s2=min(s2,corne(vec3(p.xy,p.z*1.8),mix(u,w,.5)+nn*(mix(19.,4.,sqrt(t))),mix(u,w,.5)+nn*(mix(19.,4.,sqrt(t))+s0),w+nn*(mix(19.,4.,sqrt(t))+s0*1.6),6.5));u=w;}
   for(int i=0;i<5;i++){float n=float(i)-2.;vec3 w=e+vec3(-20.-6.*(2.-abs(n)),-14.+13.*n,8.*n);y=smin(y,corne(vec3(p.xy,p.z),e+vec3(4,4,0),mix(e,w,.6)+vec3(0,-8,0),w+vec3(-14.+6.*abs(n),-8.+4.*n,0),9.),3.);}}else x=length(p-vec3(190,-140,0))-155.;r=U(r,vec2(x,221.));r=U(r,vec2(min(y,s2*.75),227.));}
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<44;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>190.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<400;i++){h=map(vec3(q,300.)+rd*t);if(h.x<.1){ok=true;break;}t+=h.x*.65;if(t>680.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,300.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,.6);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.5,l):0.,A=ao(p,n),li=0.,w=0.;vec3 b=enBete(p),c=leve(b),g=enTete(c);vec2 ey=vec2(0);
 if(m==4.){ey=vec2((g.x+11.5)/8.6,(g.y+.5)/6.6);if(ell(vec3(g.xy,abs(g.z))-vec3(-10,-1.,12.5),vec3(9.6,7.2,7))>-.15&&length(ey)>1.12)m=12.;}
 if(m==13.)w=n.z>.6?.0:.134;
 // plaques du ventre
 if(pt==1.&&m==8.){float s=c.y<-176.?c.y*.92-.35*c.x:c.y*.92-.35*c.x;if(abs(fract(s*.062+.004*abs(c.z))-.5)<.045)li=1.;}
 // écailles : petits arcs semés
 if(m==1.&&(pt==1.||pt==5.||pt==11.||pt==2.)){vec3 u=pt==1.||pt==2.?c:b;vec2 e=vec2(u.x+.6*u.z,u.y)/vec2(13.,10.);e.x+=.5*mod(floor(e.y),2.);vec2 i=floor(e);float a=ha(i.x*1.3+i.y*23.,1.);if(a>.72){vec2 f=fract(e)-vec2(.5,.35);float x=length(f);if(abs(x-.30)<.045&&f.y>.02)li=1.;}}
 // nervures de la collerette et de la crête
 if(pt==8.&&m==7.){vec3 k=vec3(g.xy,abs(g.z))-vec3(14,4,17);if(abs(fract(atan(k.y,k.x)*2.04+.16)-.5)<.05)li=1.;}
 if((pt==4.||pt==7.)&&m==7.){float u=.36+.30*sin(b.x*.03+b.y*.022+1.);key=max(key,pt==4.?u+.14:u);sh=1.;A=max(A,.75);}
 if(m==7.&&(pt==8.||pt==3.)){key=max(key,.42);sh=max(sh,.9);}
 if(m==8.){key=max(key,.10+.9*max(dot(n,normalize(vec3(-.75,-.1,.65))),0.)*.8);sh=max(sh,.85);A=max(A,.6);}
 key*=.92;if(m==8.||m==2.)key/=.9;if(pt==7.||pt==6.)key*=.86;
 float sp=pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),12.)*sh;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=m==4.?vec4(0,ey,1.):vec4(li,sp,.5,m==13.?w:0.);}
