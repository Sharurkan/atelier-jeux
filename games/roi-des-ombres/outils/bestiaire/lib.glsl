#version 300 es
precision highp float;
precision highp int;
layout(location=0) out vec4 o0; // normale, profondeur
layout(location=1) out vec4 o1; // matière, lumière clé, occlusion, écaille
layout(location=2) out vec4 o2; // contre-jour, reflet, param, fresnel
uniform vec2 R; uniform float jaw, ailes, zoom, pose, vr, tex, ech; uniform vec3 cam, vise, soleil; uniform vec4 bande;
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
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
// matières : 1 peau 2 corne 3 dent 4 oeil 5 gueule 7 tissu 8 ventre 9 métal 10 cuir 11 cristal ou braise 12 vide
vec3 hash3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
float bru(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float s=0.;for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,k>>2);vec3 w=mix(1.-f,f,o);s+=w.x*w.y*w.z*hash3(i+o).x;}return s;}
float boite(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float membre(vec3 p,vec3 a,vec3 b,vec3 c,float r0,float r1,float r2){return smin(cone(p,a,b,r0,r1),cone(p,b,c,r1,r2),.07);}
// repère d'une arme tenue en H, pointée vers D : y le long de la lame
vec3 loc(vec3 p,vec3 H,vec3 D){vec3 Y=normalize(D),X=normalize(cross(Y,vec3(-.35,0,1))),Z=cross(X,Y);p-=H;return vec3(dot(p,X),dot(p,Y),dot(p,Z));}
float lame(vec3 q,float a,float L,float w){float k=sat((q.y-a)/(L-a));float l=w*(1.-smoothstep(.78,1.,k))*(1.-.12*k);float d=(abs(q.x)/max(l,.01)+abs(q.z)/(w*.3)-1.)*w*.28;return max(max(d,a-q.y),q.y-L)*.7;}
float griffe(vec3 p,vec3 c,vec3 d,vec3 u,float s,inout float g){d=normalize(d);u=normalize(u);vec3 w=normalize(cross(d,u));float x=length(p-c)-.16*s;
 for(int i=0;i<4;i++){float k=float(i)-1.5;vec3 a=c+(w*k*.09+d*.08)*s,b=a+((d+w*k*.22)*.25+u*.07)*s,e=b+(d*.75-u*.45)*.2*s;x=smin(x,cone(p,a,b,.07*s,.058*s),.03*s);x=smin(x,cone(p,b,e,.058*s,.045*s),.02*s);g=min(g,cone(p,e,e+(d*.55-u*.75)*.27*s,.048*s,.004));}
 vec3 a=c+w*.12*s,b=a+(w*.6+d*.5-u*.3)*.24*s;x=smin(x,cone(p,a,b,.065*s,.05*s),.03*s);g=min(g,cone(p,b,b+(d*.7-u*.6)*.2*s,.045*s,.004));return x;}
float poing(vec3 p,vec3 H,vec3 D,float s){vec3 q=loc(p,H,D);float x=boite(q,vec3(.17,.17,.15)*s,.08*s);for(int i=0;i<4;i++)x=smin(x,length(q-vec3(.1,-.12+.08*float(i),.08)*s)-.07*s,.02*s);return x;}
