#version 300 es
precision highp float;
precision highp int;
layout(location=0) out vec4 o0; // normale, profondeur
layout(location=1) out vec4 o1; // matière, lumière clé, occlusion, écaille
layout(location=2) out vec4 o2; // contre-jour, reflet, param, fresnel
uniform vec2 R; uniform float jaw, ailes, zoom; uniform vec3 cam, vise, soleil; uniform vec4 bande;
#define sat(x) clamp(x,0.,1.)
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba),rr=r1-r2,a2=l2-rr*rr,il=1./l2;vec3 pa=p-a;float y=dot(pa,ba),z=y-l2;vec3 q=pa*l2-ba*y;float x2=dot(q,q),y2=y*y*l2,z2=z*z*l2,k=sign(rr)*rr*rr*x2;if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il-r1;return(sqrt(x2*a2*il)+y*rr)*il-r1;}
// Bézier : x distance, y paramètre
vec2 bez(vec3 p,vec3 A,vec3 B,vec3 C){vec3 a=B-A,b=A-2.*B+C,c=a*2.,d=A-p;float kk=1./dot(b,b),kx=kk*dot(a,b),ky=kk*(2.*dot(a,a)+dot(d,b))/3.,kz=kk*dot(d,a);float P=ky-kx*kx,P3=P*P*P,q=kx*(2.*kx*kx-3.*ky)+kz,h=q*q+4.*P3;vec2 r;
 if(h>=0.){h=sqrt(h);vec2 x=(vec2(h,-h)-q)/2.;vec2 uv=sign(x)*pow(abs(x),vec2(1./3.));float t=sat(uv.x+uv.y-kx);vec3 e=d+(c+b*t)*t;r=vec2(dot(e,e),t);}
 else{float z=sqrt(-P),v=acos(clamp(q/(P*z*2.),-1.,1.))/3.,m=cos(v),n=sin(v)*1.732050808;vec2 t=clamp(vec2(m+m,-n-m)*z-kx,0.,1.);vec3 e=d+(c+b*t.x)*t.x,f=d+(c+b*t.y)*t.y;float d1=dot(e,e),d2=dot(f,f);r=d1<d2?vec2(d1,t.x):vec2(d2,t.y);}
 float t=r.y;for(int i=0;i<2;i++){vec3 e=d+(c+b*t)*t,e1=c+2.*b*t;t=clamp(t-dot(e,e1)/max(dot(e1,e1)+2.*dot(e,b),.02),0.,1.);}vec3 e=d+(c+b*t)*t;return vec2(length(e),t);}
vec3 bp(vec3 A,vec3 B,vec3 C,float t){return mix(mix(A,B,t),mix(B,C,t),t);}
float dot2(vec3 v){return dot(v,v);}
float tri(vec3 p,vec3 a,vec3 b,vec3 c){vec3 ba=b-a,pa=p-a,cb=c-b,pb=p-b,ac=a-c,pc=p-c,n=cross(ba,ac);return sqrt((sign(dot(cross(ba,n),pa))+sign(dot(cross(cb,n),pb))+sign(dot(cross(ac,n),pc))<2.)?min(min(dot2(ba*sat(dot(ba,pa)/dot2(ba))-pa),dot2(cb*sat(dot(cb,pb)/dot2(cb))-pb)),dot2(ac*sat(dot(ac,pc)/dot2(ac))-pc)):dot(n,pa)*dot(n,pa)/dot2(n));}
const vec3 N0=vec3(-.18,-.02,0.),N1=vec3(-1.95,.7,0.),N2=vec3(-1.75,-2.0,0.);
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
// matières : 1 peau 2 corne 3 dent 4 oeil 5 gueule 6 langue 7 membrane 8 ventre
vec3 tete(vec3 p){return p;}
const vec3 OE=vec3(.5,.155,.262);
float oeilD(vec3 q){q-=OE;q.xy=rot(.36)*q.xy;return ell(q,vec3(.15,.056,.08));}
const float LH[9]=float[9](.13,.36,.12,.2,.1,.29,.15,.1,.08);
const float LB[8]=float[8](.12,.33,.1,.16,.09,.2,.11,.08);
vec2 crane(vec3 p){
 vec3 q=vec3(p.xy,abs(p.z));
 float d=ell(p-vec3(-.1,.08,0),vec3(.52,.36,.37));
 d=smin(d,cone(p*vec3(1,1.2,1),vec3(.2,.08,0),vec3(1.28,-.03,0),.33,.2),.16);
 d=smax(d,dot(p-vec3(.6,.25,0),normalize(vec3(.16,1.,0))),.07);                       // dessus plat
 d=smax(d,dot(q-vec3(.85,.0,.2),normalize(vec3(.3,.34,.9))),.05);                      // flancs en biseau
 d=smin(d,cone(p,vec3(.3,.29,0),vec3(1.22,.17,0),.085,.075),.05);                      // arête
 d=smin(d,cone(p,vec3(1.28,.03,0),vec3(1.43,-.17,0),.15,.05),.1);                      // bec
 d=smin(d,length(q-vec3(1.26,.12,.12))-.085,.06);
 d=smin(d,cone(q,vec3(.8,-.03,.2),vec3(-.2,.02,.47),.05,.13),.06);                     // pommette
 d=smin(d,ell(q-vec3(-.05,-.17,.3),vec3(.32,.25,.15)),.09);
 d=smin(d,cone(q,vec3(1.34,-.14,.08),vec3(.15,-.2,.38),.05,.07),.05);
 {vec3 w=q-vec3(.52,.15,.36);w.xy=rot(.36)*w.xy;d=smax(d,-ell(w,vec3(.23,.085,.13)),.04);}
 float br=cone(q,vec3(.92,.13,.14),vec3(.28,.335,.36),.045,.105);                       // arcade en V
 br=smin(br,cone(q,vec3(.28,.335,.36),vec3(-.4,.56,.52),.105,.035),.05);d=smin(d,br,.035);
 d=smax(d,-ell(q-vec3(1.36,.125,.19),vec3(.1,.028,.06)),.03);
 d=smax(d,-(ell(p-vec3(.55,-.37,0),vec3(.98,.2,.27))),.05);
 vec2 r=vec2(d,1.);r=U(r,vec2(oeilD(q),4.));
 float e=1e3;
 e=min(e,cone(q,vec3(-.3,.5,.48),vec3(-.78,.78,.62),.07,.004));
 e=min(e,cone(q,vec3(-.16,-.02,.45),vec3(-.85,-.0,.84),.12,.004));
 e=min(e,cone(q,vec3(-.16,-.2,.42),vec3(-.82,-.4,.74),.11,.004));
 vec2 nh=bez(p,vec3(1.08,.2,0),vec3(1.12,.42,0),vec3(.9,.56,0));e=min(e,(nh.x-mix(.085,.004,nh.y))*.85);
 for(int i=0;i<4;i++){float k=float(i);vec3 c=vec3(.78-.3*k,.24+.05*k,0);e=min(e,cone(p,c,c+vec3(-.17,.13+.03*k,0),.055,.004));}
 r=U(r,vec2(e,2.));
 vec2 h=bez(q,vec3(-.2,.33,.25),vec3(-.72,.62,.62),vec3(-1.3,.6,.66));float w1=mix(.2,.135,h.y)*(1.+.08*sin(h.y*36.));
 vec2 h2=bez(q,vec3(-1.3,.6,.66),vec3(-1.95,.58,.7),vec3(-2.2,1.4,.5));float w2=mix(.135,.006,pow(h2.y,.9))*(1.+.08*sin(h2.y*40.+36.)*(1.-h2.y));
 r=U(r,vec2(smin(h.x-w1,h2.x-w2,.04)*.8,2.));
 vec2 g=bez(q,vec3(-.28,.13,.4),vec3(-.8,.12,.75),vec3(-1.4,.42,.86));
 r=U(r,vec2((g.x-mix(.12,.006,g.y)*(1.+.07*sin(g.y*44.)))*.8,2.));
 float t=1e3;
 for(int i=0;i<9;i++){float k=float(i)/8.;vec3 c=mix(vec3(1.36,-.13,.07),vec3(.24,-.23,.32),k);c.z+=.04*sin(k*3.14);float l=LH[i];vec2 v=bez(q,c+vec3(0,.05,0),c+vec3(.03,-l*.5,.015),c+vec3(-.07-l*.12,-l,-.005));t=min(t,(v.x-mix(.036+l*.085,.003,v.y))*.85);}
 return U(r,vec2(t,3.));
}
vec2 machoire(vec3 p){
 p-=vec3(-.02,-.2,0);p.xy=rot(-jaw)*p.xy;vec3 q=vec3(p.xy,abs(p.z));
 float d=cone(p,vec3(-.02,-.07,0),vec3(.55,-.13,0),.27,.18);
 d=smin(d,cone(p,vec3(.55,-.13,0),vec3(1.14,-.05,0),.18,.115),.08);
 d=smin(d,ell(q-vec3(.0,-.12,.29),vec3(.26,.22,.13)),.07);
 d=smin(d,cone(q,vec3(0,.0,.33),vec3(1.14,.0,.08),.09,.06),.07);
 d=smin(d,cone(p,vec3(1.1,-.08,0),vec3(1.2,-.33,0),.1,.02),.08);
 d=smax(d,-ell(p-vec3(.6,.13,0),vec3(.74,.17,.2)),.05);
 vec2 r=vec2(d,1.);
 float e=cone(q,vec3(.0,-.22,.3),vec3(-.42,-.52,.52),.1,.004);
 e=min(e,cone(q,vec3(.36,-.2,.18),vec3(.08,-.46,.3),.07,.004));
 e=min(e,cone(q,vec3(.7,-.18,.11),vec3(.5,-.4,.19),.055,.004));
 r=U(r,vec2(e,2.));float t=1e3;
 for(int i=0;i<8;i++){float k=float(i)/7.;vec3 c=mix(vec3(1.17,.02,.07),vec3(.26,.07,.29),k);float l=LB[i];vec2 v=bez(q,c-vec3(0,.05,0),c+vec3(.04,l*.5,.03),c+vec3(-.04-l*.1,l,.01));t=min(t,(v.x-mix(.034+l*.08,.003,v.y))*.85);}
 r=U(r,vec2(t,3.));
 vec2 l=bez(p,vec3(.1,.02,0),vec3(.6,-.02,0),vec3(1.02,.2,.04));r=U(r,vec2((l.x-mix(.13,.04,l.y))*.8,6.));
 return r;
}
vec2 cou(vec3 p){
 vec2 n=bez(p,N0,N1,N2);
 float rr=mix(.36,.74,smoothstep(0.,1.,n.y));
 float d=n.x-rr;
 vec3 c=bp(N0,N1,N2,n.y),tg=normalize(mix(N1-N0,N2-N1,n.y));vec3 dev=normalize(vec3(-tg.y,tg.x,0.)); // vers le ventre
 vec3 w=normalize(p-c);float v=dot(w,dev);
 float ventre=smoothstep(.62,.72,v);
 float pl=fract(n.y*15.);pl*=smoothstep(1.,.86,pl);
 d-=ventre*(.05*pl*pl+.02)-.0;
 d-=.05*pow(max(0.,1.-abs(v)*1.6),2.)*0.;
 vec2 r=vec2(d*.8,ventre>.5?8.:1.);
 float e=1e3;
 for(int i=0;i<12;i++){float t=(float(i)+.3)/11.5;vec3 a=bp(N0,N1,N2,t),g=normalize(mix(N1-N0,N2-N1,t));vec3 u=vec3(g.y,-g.x,0.);float ra=mix(.36,.74,smoothstep(0.,1.,t));float l=.3+.22*sin(t*3.);vec3 b=a+u*ra*.93;e=min(e,cone(p,b,b+u*l+g*l*.75,.1+.05*t,.004));}
 vec3 q=vec3(p.xy,abs(p.z));
 for(int i=0;i<6;i++){float t=(float(i)+1.)/7.;vec3 a=bp(N0,N1,N2,t),g=normalize(mix(N1-N0,N2-N1,t));float ra=mix(.36,.74,smoothstep(0.,1.,t));vec3 u=normalize(vec3(g.y,-g.x,0.)*.62+vec3(0,0,.8));vec3 b=a+u*ra*.95;e=min(e,cone(q,b,b+u*.16+g*.3,.09,.004));}
 return U(r,vec2(e,2.));
}

float patte(vec3 q,vec3 a,vec3 b,vec3 c,vec3 d,float r0,float r1,inout float g){
 float x=cone(q,a,b,r0,r1);x=smin(x,cone(q,b,c,r1*1.02,r1*.62),.14);x=smin(x,cone(q,c,d,r1*.68,r1*.6),.12);
 for(int i=0;i<4;i++){float k=float(i)-1.5;vec3 e=d+vec3(.24-.05*abs(k),-.02,k*.15),f=e+vec3(.2,-.05,k*.05);x=smin(x,cone(q,d+vec3(0,0,k*.07),e,.13,.1),.06);vec2 h=bez(q,e,e+vec3(.2,.13,k*.03),f+vec3(.14,-.13,k*.03));g=min(g,(h.x-mix(.075,.006,h.y))*.85);}
 return x;}
vec2 corps(vec3 p){
 vec3 q=vec3(p.xy,abs(p.z));float g=1e3;
 float d=ell(p-vec3(-1.85,-2.35,0),vec3(.85,.92,.74));
 d=smin(d,cone(p,vec3(-2.2,-2.35,0),vec3(-3.75,-2.55,0),.8,.6),.4);
 d=smin(d,ell(q-vec3(-1.85,-2.3,.55),vec3(.5,.62,.34)),.25);
 d=smin(d,ell(q-vec3(-3.65,-2.75,.52),vec3(.62,.82,.42)),.25);
 d=smin(d,patte(q,vec3(-1.8,-2.5,.72),vec3(-2.15,-3.35,.95),vec3(-1.55,-4.1,.98),vec3(-1.35,-4.38,.98),.36,.25,g),.2);
 d=smin(d,patte(q,vec3(-3.55,-2.95,.7),vec3(-2.95,-3.5,.98),vec3(-3.75,-3.95,.95),vec3(-3.4,-4.38,.98),.46,.27,g),.2);
 vec3 A=vec3(-3.9,-2.55,0),B=vec3(-6.3,-4.6,.5),C=vec3(-7.1,-1.5,1.1);
 vec2 t=bez(p,A,B,C);d=smin(d,t.x-mix(.55,.035,pow(t.y,.8)),.25);
 for(int i=0;i<11;i++){float k=(float(i)+.4)/11.;vec3 c=bp(A,B,C,k),w=normalize(mix(B-A,C-B,k));vec3 u=normalize(vec3(-w.y,w.x,0.));if(u.y<0.)u=-u;if(k>.5)u=normalize(vec3(w.y,-w.x,0.))*-1.;float ra=mix(.55,.035,pow(k,.8));g=min(g,cone(p,c+u*ra*.85,c+u*(ra+.3-.12*k)+w*.22,.1*(1.-.5*k),.004));}
 for(int i=0;i<6;i++){float k=float(i)/5.;vec3 c=mix(vec3(-2.2,-1.62,0),vec3(-3.75,-1.95,0),k);g=min(g,cone(p,c-vec3(0,.05,0),c+vec3(-.25,.42-.1*k,0),.13,.004));}
 // fer de queue
 g=min(g,cone(p,C+vec3(.03,-.2,-.03),C+vec3(-.25,.5,.05),.12,.004));g=min(g,cone(p,C,C+vec3(.4,.2,.1),.08,.004));g=min(g,cone(p,C,C+vec3(-.5,-.02,0.),.08,.004));
 return U(vec2(d*.85,1.),vec2(g,2.));
}
vec2 aile(vec3 p){
 vec3 q=vec3(p.xy,abs(p.z));
 vec3 E=vec3(-2.35,-1.75,.5),K=vec3(-3.15,-.25,1.15),P=vec3(-2.35,1.45,1.7);
 vec3 F[5];F[0]=vec3(-3.3,3.3,2.3);F[1]=vec3(-5.2,2.7,2.9);F[2]=vec3(-6.5,1.0,3.0);F[3]=vec3(-6.3,-.7,2.4);F[4]=vec3(-4.6,-1.6,1.2);
 float b=cone(q,E,K,.27,.17);b=smin(b,cone(q,K,P,.18,.13),.1);float m=1e3;
 for(int i=0;i<5;i++){vec3 mil=(P+F[i])*.5+vec3(.1,.35,.25)*(1.-float(i)*.12);vec2 f=bez(q,P,mil,F[i]);b=smin(b,f.x-mix(.1,.018,f.y),.04);}
 for(int i=0;i<4;i++){vec3 A=F[i],B=F[i+1],M=(A+B)*.5;float r=length(A-B)*.62;vec3 S=M+normalize(M-P)*r*.72;float t=tri(q,P,A,B)-.018;m=min(m,smax(t,r*.98-length(q-S),.04));}
 m=min(m,tri(q,P,F[4],K)-.018);m=min(m,tri(q,K,F[4],E)-.018);
 vec2 r=vec2(b*.85,1.);r=U(r,vec2(cone(q,P,P+vec3(.45,.6,.1),.13,.004),2.));return U(r,vec2(m*.8,7.));
}
vec2 map(vec3 p){
 vec2 r=vec2(1e3,0.);
 float bt=length(p-vec3(.2,.1,0))-3.1;
 if(bt<.3){vec3 h=(p+vec3(.18,.02,0))/1.3-vec3(.18,.02,0);vec2 c1=crane(h),c2=machoire(h);r=U(r,vec2(c1.x*1.3,c1.y));r=U(r,vec2(c2.x*1.3,c2.y));}else r=U(r,vec2(bt,1.));
 vec2 c=cou(p),k=corps(p);
 float s=k.y==2.?min(c.x,k.x):smin(c.x,k.x,.3);r=U(r,vec2(s,c.x<k.x+(k.y==2.?0.:.12)?c.y:k.y));
 if(r.y==1.||r.y==8.){ }
 float ba=length(p-vec3(-3.6,.6,0))-6.;if(ba<.4)r=U(r,aile(p));
 return r;
}
vec2 mapJ(vec3 p){ // tête raccordée au cou
 vec2 r=map(p);
 return r;
}
vec3 hash3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
// écailles : cellules, x = bord (0 au bord), y = identité
vec2 vor(vec3 x){vec3 n=floor(x),f=fract(x);float a=9.,b=9.;float id=0.;for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 g=vec3(i,j,k);vec3 h=hash3(n+g);vec3 r=g+.5+.38*(h-.5)*2.-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h.x;}else if(d<b)b=d;}return vec2(sqrt(b)-sqrt(a),id);}
float taille(vec3 p){return mix(9.,5.6,sat((-p.x-p.y)*.3));}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=.04,r=1.;for(int i=0;i<40;i++){float h=map(p+l*t).x;r=min(r,9.*h/t);t+=clamp(h,.03,.35);if(r<.02||t>8.)break;}return sat(r);}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<6;i++){float h=.02+.13*float(i);o+=(h-map(p+n*h).x)*s;s*=.75;}return sat(1.-1.15*o);}
void main(){
 vec2 fc=gl_FragCoord.xy;vec2 uv=(2.*fc-R)/R.y;
 vec3 f=normalize(vise-cam),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
 vec3 rd=normalize(uv.x*r+uv.y*u+zoom*f);
 float t=length(cam)-9.;t=max(t,.2);vec2 h;float tm=length(cam)+12.;bool ok=false;
 for(int i=0;i<360;i++){h=map(cam+rd*t);if(h.x<.0007*t){ok=true;break;}t+=h.x*.6;if(t>tm)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);
 if(!ok)return;
 vec3 p=cam+rd*t;float m=h.y;vec3 n=norm(p,m==8.?.012:.0012*t*.3+.0006);
 float ec=1.,id=0.,par=0.;
 if(m==1.){float k=taille(p);vec2 v=vor(p*k);ec=smoothstep(.0,.3,v.x);id=v.y;float e=.012;vec3 g=vec3(vor((p+vec3(e,0,0))*k).x,vor((p+vec3(0,e,0))*k).x,vor((p+vec3(0,0,e))*k).x)-v.x;g-=n*dot(g,n);n=normalize(n-g/e*.02*smoothstep(.45,.0,v.x)*1.6);}
 if(m==5.)ec=1.;
 if(m==7.){n=dot(n,rd)>0.?-n:n;}
 // intérieur de la gueule
 vec3 pw=p;p=(p+vec3(.18,.02,0))/1.3-vec3(.18,.02,0);vec3 pj=p;if(m==1.&&p.x>.02&&p.x<1.25&&abs(p.z)<.27&&p.y<-.1&&p.y>-1.){vec3 q=p-vec3(-.02,-.2,0);q.xy=rot(-jaw)*q.xy;if((p.y>-.42&&ell(p-vec3(.55,-.36,0),vec3(.98,.23,.29))<.02)||ell(q-vec3(.6,.13,0),vec3(.75,.19,.22))<.02)m=5.;}
 if(m==4.){vec3 q=vec3(p.xy,abs(p.z))-OE;q.xy=rot(.36)*q.xy;par=length(vec2(q.x*2.6-.02,q.y*.42));}if(m==2.)par=length(p-vec3(-.1,.1,0));p=pw;vec3 l=normalize(soleil);
 float key=dot(n,l);float sh=key>0.?ombre(p+n*.01,l):0.;
 float A=ao(p,n);
 float fr=pow(1.-sat(-dot(n,rd)),3.);
 vec3 lb=normalize(vec3(-.5,.55,-.9)*vec3(1,1,sign(cam.z)));
 float rim=sat(dot(n,lb))*pow(1.-sat(-dot(n,rd)),1.6);
 float sp=pow(sat(dot(reflect(rd,n),l)),28.)*sh;
 


 if(m==7.)par=vor(p*1.6).x;
 o0=vec4(n,t);o1=vec4(m,key*mix(.0,1.,sh),A,ec);o2=vec4(rim,sp,m==1.?id:par,fr);
}
