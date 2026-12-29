#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2; // normale et profondeur ; matière, lumière, creux ; trait, reflet, oeil
uniform vec2 R;uniform vec4 vue;// pose (poses.mjs) : corps penché, tête, gueule, crinière, ailes (angle, ouverture), queue, temps, pieds tournés ; corps et bassin déplacés ; bras (coude, poignet, doigts, dessous) ; pattes (genou, jarret, pied) ; décalage des fissures
uniform float ra,hd,cri,chv,w1,w2,wo,qu,ph,ft1,ft2;uniform vec2 dep,bsn;uniform vec3 aC,aM,aD,aB,bC,bM,bD,bB,n1,j1,f1,n2,j2,f2,kA,kJ;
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
const vec3 BA=vec3(20,-110,0);
vec3 leve(vec3 p){p.xy-=dep;p.xy=BA.xy+rot(ra)*(p.xy-BA.xy);return p;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float ha(float s,float i){return fract(sin(s*12.9+i*78.2)*437.5);}
// bloc de roche taillé : un ellipsoïde rogné par des plans, s change la taille
float bloc(vec3 p,vec3 c,vec3 r,float s){vec3 w=p-c;float L=length(w)-max(r.x,max(r.y,r.z))*1.1;if(L>24.)return L;vec3 q=w/r;q.xy=rot(.5*sin(s*3.1))*q.xy;q.xz=rot(.6*sin(s*5.3))*q.xz;q.yz=rot(.4*sin(s*7.7))*q.yz;
 float d=max(max(q.x-.84-.1*ha(s,1.),-q.x-.84-.1*ha(s,2.)),max(max(q.y-.84-.1*ha(s,3.),-q.y-.84-.1*ha(s,4.)),max(q.z-.84-.1*ha(s,5.),-q.z-.84-.1*ha(s,6.))));
 for(int i=0;i<8;i++){vec3 n=vec3((i&1)==0?1.:-1.,(i&2)==0?1.:-1.,(i&4)==0?1.:-1.);n=normalize(n*(.7+.6*vec3(ha(s,float(i)+7.),ha(s,float(i)+17.),ha(s,float(i)+27.))));d=max(d,dot(q,n)-.86-.1*ha(s,float(i)+37.));}
 for(int i=0;i<4;i++){float a=float(i)*1.571+.785;d=max(d,dot(q,vec3(cos(a),0,sin(a)))-.92);}
 return d*min(r.x,min(r.y,r.z))*.85;}
vec3 enTete(vec3 h){vec3 g=h-vec3(-56,-250,0);g.xz=rot(-.40)*g.xz;g.xy=rot(hd)*g.xy;return g/1.12;}
// membre brûlé : cendre, puis liseré de braise, puis charbon à partir de s0
vec2 membre(vec3 h,vec3 a,vec3 b,float r1,float r2,float pt,float s0){vec3 v=b-a;float t=dot(h-a,v)/dot(v,v);vec3 w=h-a;t+=.09*sin(w.z*.45+w.y*.2)+.05*sin(w.x*.6-w.z*.3);return vec2(cone(h,a,b,r1,r2),pt*20.+(t<s0?1.:t<s0+.10?13.:7.));}
vec2 soude(vec2 a,vec2 b,float k){return vec2(smin(a.x,b.x,k),a.x<b.x?a.y:b.y);}
// main : quatre longues griffes et un pouce
vec2 griffes(vec3 h,vec3 w,vec3 dir,vec3 bas,float pt){if(length(h-w-dir*24.)>62.)return vec2(length(h-w-dir*24.)-50.,pt*20.+7.);vec3 l=normalize(cross(dir,bas));vec2 r=vec2(ell(h-w-dir*7.,vec3(12,9.5,12)),pt*20.+7.);
 for(int i=0;i<4;i++){float k=float(i)-1.5;vec3 a=w+dir*12.+l*k*6.,m=a+dir*(16.-abs(k)*1.5)+l*k*5.-bas*5.,b=m+dir*11.+l*k*2.5+bas*9.;r=soude(r,vec2(min(cone(h,a,m,4.8,3.8),cone(h,m,b,3.9,3.)),r.y),2.);r=U(r,vec2(corne(h,b-dir*2.,b+dir*10.+bas*6.,b+dir*13.+bas*24.,4.),pt*20.+3.));}
 vec3 a=w+dir*4.+l*9.,m=a+dir*9.+l*11.+bas*5.;r=soude(r,vec2(cone(h,a,m,4.6,3.4),r.y),2.);return U(r,vec2(corne(h,m,m+dir*8.+bas*5.,m+dir*9.+bas*18.,3.6),pt*20.+3.));}
// aile : a vers l'arrière, b vers le bas, dans son plan
const vec2 WP=vec2(52,-88),W1=vec2(118,-150),W2=vec2(182,-92),W3=vec2(182,-14),W4=vec2(128,44);
float toile(vec2 u){float d=min(min(dent(u,WP,W1,W2),dent(u,WP,W2,W3)),min(dent(u,WP,W3,W4),dent(u,WP,W4,vec2(4,6))));
 d=max(d,-(length((u-vec2(168,-138))/vec2(1.,1.))-34.));d=max(d,-(length(u-vec2(206,-54))-34.));d=max(d,-(length(u-vec2(174,30))-31.));d=max(d,-(length(u-vec2(70,48))-37.));
 d=max(d,-(length((u-vec2(128,-92))/vec2(1.3,.8))-11.)*.8);d=max(d,-(length((u-vec2(140,-34))/vec2(1.,1.5))-10.)*.8);d=max(d,-(length((u-vec2(92,-22))/vec2(.8,1.5))-9.)*.8);d=max(d,-(length(u-vec2(112,14))-8.));d=max(d,-(length(u-vec2(150,-70))-6.));
 return d+2.6*sin(u.x*.33+u.y*.11)*sin(u.y*.37-u.x*.09);}
vec3 enAile(vec3 h,float s){vec3 w=vec3(h.xy,h.z*s)-vec3(26,-222,20);w.xy=rot(s>0.?w1:w2)*w.xy;w.z-=((s>0.?.10:.55)+wo)*w.x+8.*sin(w.x*.02);return w;}
vec2 aile(vec3 h,float s,float pt){vec3 w=enAile(h,s);if(length(w-vec3(100,-50,0))>190.)return vec2(length(w-vec3(100,-50,0))-170.,pt*20.+8.);vec2 r=vec2(max(toile(w.xy),abs(w.z)-1.1)*.62,pt*20.+8.);
 float o=min(cone(w,vec3(0),vec3(WP,0),9.,6.),cone(w,vec3(WP,0),vec3(WP+vec2(-10,-30),0),5.,.5));o=min(o,corne(w,vec3(WP,0),vec3(80,-140,2),vec3(W1,0),5.5));o=min(o,corne(w,vec3(WP,0),vec3(126,-108,2),vec3(W2,0),5.));o=min(o,corne(w,vec3(WP,0),vec3(126,-58,2),vec3(W3,0),5.));o=min(o,corne(w,vec3(WP,0),vec3(94,-28,2),vec3(W4,0),5.));r=U(r,vec2(o*.8,pt*20.+7.));return r;}
// parties : 1 corps 2 tête 3 crinière 4 aile proche 5 jambe proche 6 jambe du fond 7 aile du fond 8 bras proche 9 bras du fond 10 cornes 11 queue
vec2 map(vec3 cc){vec3 p=enBete(cc),h=leve(p),q=vec3(h.xy,abs(h.z));vec2 r=vec2(1e3,0.);float d;
 // torse décharné : cage, ventre creux, bassin
 vec3 k=h-vec3(4,-204,0);k.xy=rot(.42)*k.xy;d=ell(k,vec3(31,40,34));{float s=k.y+.012*k.z*k.z+.12*k.x;d+=1.9*smoothstep(-.2,.7,sin(s*.52))*smoothstep(6.,14.,abs(k.z)+max(k.x+14.,0.))*smoothstep(38.,20.,abs(k.y));}
 d=smin(d,ell(q-vec3(-12,-218,15),vec3(19,15,17)),8.);d=smin(d,cone(h,vec3(14,-176,0),vec3(28,-138,0),18.,16.),12.);d=smin(d,ell(h-vec3(28,-128,0),vec3(24,19,25)),9.);d=smin(d,ell(q-vec3(8,-228,34),vec3(20,18,18)),9.);d=smin(d,cone(h,vec3(-4,-228,0),vec3(-44,-248,0),17.,13.),10.);r=vec2(d,21.);
 // épines du dos
 {float e=1e3;for(int i=0;i<6;i++){float n=float(i);vec3 a=mix(vec3(18,-240,0),vec3(46,-140,0),n/5.)+vec3(8.*sin(n*.63),0,0);e=min(e,corne(h,a-vec3(6,0,0),a+vec3(14,-8,0),a+vec3(30.-2.*n,-14.+3.*n,0),6.5));}r=U(r,vec2(e,30.));}
 // crâne de bouc
 vec3 g=enTete(h),gq=vec3(g.xy,abs(g.z));float o=cri;d=ell(g-vec3(6,-4,0),vec3(25,20,19));d=smin(d,cone(g,vec3(0,2,0),vec3(-44,15,0),14.,7.5),9.);d=smin(d,cone(gq,vec3(6,8,11),vec3(-20,13,8),7.,4.),5.);d=smin(d,cone(gq,vec3(8,-15,13),vec3(-23,-3,9),7.,4.5),2.5);d=max(d,-max(ell(gq-vec3(-12,-.5,14),vec3(9.5,6.5,7)),-(g.y+2.6+.42*(g.x+13.))));d=max(d,-ell(gq-vec3(-46,11,5.5),vec3(6,3.4,2.4)));r=U(r,vec2(d*1.1,41.));
 r=U(r,vec2(max(ell(gq-vec3(-12,-.5,11.),vec3(8,5.5,5)),-(g.y+2.4+.42*(g.x+13.))),53.));
 {vec3 a=vec3(8,14,0),b=vec3(-34,24.+15.*o,0);d=cone(vec3(g.xy,max(gq.z-6.,0.)),a,b,5.6,3.4);d=smin(d,corne(g,b,b+vec3(-4,12,0),b+vec3(6,27,0),6.),4.);r=U(r,vec2(d*1.05,41.));r=U(r,vec2(max(cone(g,vec3(4,12,0),vec3(-28,18.+7.*o,0),7.+2.*o,4.+3.*o),gq.z-7.),53.));
  float te=1e3;for(int i=0;i<6;i++){float n=float(i),x=-42.+7.*n,z=4.6+.95*n;te=min(te,cone(gq,vec3(x,16.-.5*n,z),vec3(x-1.5,(i==1?30.:24.5)-.7*n,z+.4),2.6,.4));te=min(te,cone(gq,vec3(x+7.,23.+13.*o-(1.6+1.7*o)*n,z+.6),vec3(x+5.,15.+11.*o-(1.+1.6*o)*n,z+.6),2.2,.4));}r=U(r,vec2(te,43.));}
 // oreilles, crinière de charbon
 r=U(r,vec2(corne(gq,vec3(14,-4,17),vec3(26,-6,36),vec3(46,8,46),6.5),41.));
 {float e=1e3;for(int i=0;i<9;i++){float n=float(i),s=n/8.;vec3 a=mix(vec3(-44,-266,0),vec3(12,-236,0),s)+vec3(0,0,8.*sin(n*2.4));e=smin(e,corne(h,a,a+vec3(20,-14.+6.*s,9.*sin(n*2.1)),a+vec3(44.+10.*sin(n*1.7),-14.+24.*s-10.*chv+4.*(sin(n*1.3+ph)-sin(n*1.3)),18.*sin(n*2.6)),9.),3.);}r=U(r,vec2(e,67.));}
 // grandes cornes et petites cornes
 {float e=corne(gq,vec3(8,-17,10),vec3(20,-74,36),vec3(74,-86,46),11.5);e=min(e,corne(gq,vec3(-6,-19,11),vec3(-16,-40,24),vec3(-42,-54,24),6.));r=U(r,vec2(e*1.1,210.));}
 // ailes
 r=U(r,aile(h,1.,4.));r=U(r,aile(h,-1.,7.));
 // bras
 {vec3 s=vec3(8,-226,42),c=aC,w=aM;vec2 b=vec2(smin(cone(h,s,c,13.,8.),ell(h-mix(s,c,.35),vec3(14,18,13)),5.),161.);b=soude(b,membre(h,c,w,9.5,6.,8.,.42),5.);b=U(b,vec2(corne(h,c,c+vec3(12,-4,2),c+vec3(30,-12,4),6.),170.));r=U(r,b);r=U(r,griffes(h,w,normalize(w-c+aD),normalize(aB),8.));
  s=vec3(-4,-226,-40);c=bC;w=bM;b=vec2(cone(h,s,c,12.,8.),181.);b=soude(b,membre(h,c,w,9.,6.,9.,.40),5.);r=U(r,b);r=U(r,griffes(h,w,normalize(w-c+bD),normalize(bB),9.));}
 // pattes de bouc
 for(int i=0;i<2;i++){bool pr=i==0;float z=pr?1.:-1.,pt=pr?5.:6.;vec3 c=vec3(vec2(26,-126)+bsn,20.*z),n=pr?n1:n2,j=pr?j1:j2,f=pr?f1:f2,pf=p;pf.xy=f.xy+rot(pr?ft1:ft2)*(p.xy-f.xy);
  vec2 b=vec2(smin(cone(p,c,n,20.,11.),ell(p-mix(c,n,.35),vec3(21,20,17)),7.),pt*20.+1.);b=soude(b,membre(p,n,j,11.,6.,pt,.45),6.);b=soude(b,vec2(cone(p,j,f,6.5,6.),pt*20.+7.),3.);b=U(b,vec2(corne(p,j,j+vec3(10,-6,0),j+vec3(22,-18,0),5.),pt*20.+10.));
  for(int m=0;m<3;m++){float w=(float(m)-1.)*8.5;vec3 a=f+vec3(0,1,w*.5),e=f+vec3(-20.+abs(w)*.4,2,w*1.5);b=soude(b,vec2(cone(pf,a,e,6.,4.8),pt*20.+7.),3.);r=U(r,vec2(corne(pf,e,e+vec3(-10,-2,w*.2),e+vec3(-17,6.5,w*.3),4.6),pt*20.+3.));}b.x=max(b.x,p.y);r=U(r,b);}
 // queue qui s'effrite, cendres qui s'envolent
 {vec3 p0=p;p.xy-=bsn;vec3 u=vec3(40,-126,0);float x=1e3,y=1e3;for(int i=1;i<=9;i++){float k=float(i)/9.;vec3 v=mix(mix(vec3(40,-126,0),vec3(104,-86,-8),k),mix(vec3(104,-86,-8),mix(vec3(134,-10.+qu*.4,-4),vec3(196,-58.+qu,10),k),k),k);float d=cone(p,u,v,mix(11.,2.6,k-.11),mix(11.,2.6,k));if(i<6)x=min(x,d);else y=min(y,d);u=v;}r=U(r,vec2(x,221.));r=U(r,vec2(y,227.));
  if(length(p-vec3(196,-110.+qu,10))<90.)for(int i=0;i<9;i++){float n=float(i);vec3 f=u+vec3(5.+4.*n+13.*(ha(n,1.)-.5)*(1.+.12*n),-8.-11.5*n-8.*ha(n,2.)+5.*(sin(ph+n*1.4)-sin(n*1.4)),24.*(ha(n,3.)-.5));vec3 w=p-f;w.xy=rot(n*1.9)*w.xy;w.yz=rot(n*1.3)*w.yz;w=abs(w);float z=2.4+3.6*ha(n,4.);r=U(r,vec2((w.x*.45+w.y*.8+w.z*.7-z)*.8,mod(n,3.)<.5?233.:227.));}else r=U(r,vec2(length(p-vec3(196,-110.+qu,10))-78.,227.));p=p0;}
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<44;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>170.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<380;i++){h=map(vec3(q,290.)+rd*t);if(h.x<.1){ok=true;break;}t+=h.x*.65;if(t>640.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,290.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,.6);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.5,l):0.,A=ao(p,n),li=0.,w=0.;vec3 b=enBete(p),c=leve(b);
 if(m==13.)w=pt==2.?(length(vec3(enTete(c).xy,abs(enTete(c).z))-vec3(-13,0.,15))<4.6?.0:.134):.134;
 // bord des ailes qui brûle encore, veines
 if((pt==4.||pt==7.)&&m==8.){vec3 a=enAile(c,pt==4.?1.:-1.);float e=toile(a.xy);if(e>-2.6){m=13.;w=.134;}else if(e>-5.){m=13.;w=.2;}else if(e>-7.)m=12.;else if(abs(fract(atan(a.y-WP.y,a.x-WP.x)*5.+.3*sin(length(a.xy-WP)*.06))-.5)<.02)li=1.;key=max(key,.1);sh=max(sh,.7);A=max(A,.6);}
 // le corps se fend sur la braise
 if(pt==1.&&m==1.){float z=c.z,y=c.y+206.,f=abs(z-4.-6.*(abs(fract(y*.06)-.5)*2.-.5)+.12*y),la=3.6*sat((34.-abs(y))/26.),e=la-f;float x=abs(sin(c.x*.10+c.y*.07+sin(c.y*.13)*1.3+c.z*.06)),k=sin(c.x*.06-c.y*.05+c.z*.04+2.);if(c.x<8.&&e>0.){m=13.;w=e>2.?.0:e>.9?.134:.2;}else if(c.x<8.&&e>-1.3&&abs(y)<34.)m=12.;else if(k>.45){if(x<.16*(k-.4)){m=13.;w=.134;}else if(x<.16*(k-.4)+.05)m=12.;}}
 if((pt==8.||pt==5.)&&m==1.){b-=pt==8.?kA:kJ;float x=abs(sin(b.x*.11+b.y*.06+sin(b.y*.12)*1.2+b.z*.05)),k=sin(b.x*.06-b.y*.07+b.z*.03);if(k>.35){if(x<.18*(k-.3)){m=13.;w=.134;}else if(x<.18*(k-.3)+.05)m=12.;}}
 if(pt==2.&&m==1.){vec3 g=enTete(c);float z=abs(g.z);if(abs(g.z-1.-1.6*sin(g.y*.9)-1.2*sin(g.x*.35))<.5&&g.x<6.&&g.x>-24.&&n.y<.2)li=1.;}
 // anneaux des cornes, pointes encore rouges
 if(pt==10.&&m==10.){vec3 g=enTete(c);float s=length(g-vec3(8,-17,sign(g.z)*10.));if(s>74.){m=13.;w=s>86.?.0:.134;}else if(abs(fract(s*.085)-.5)<.05)li=1.;}
 key*=.9;if(m==10.||m==7.)key/=.85;if(pt==9.||pt==6.||pt==7.)key*=.86;
 float sp=pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),12.)*sh;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=vec4(li,sp,.5,m==13.?w:0.);}
