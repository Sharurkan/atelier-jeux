#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2; // normale et profondeur ; matière, lumière, creux ; trait, reflet, oeil
uniform vec2 R;uniform vec4 vue;// pose (poses.mjs) : corps penché, mâchoire ; corps déplacé ; pieds déplacés (proche, fond) ; bras, poignet et poing proches (au sol), puis du fond (sur le corps)
uniform float ra,cri;uniform vec2 dep;uniform vec3 d1,d2,aC,aW,aZ,bC,bW,bZ;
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
const vec3 BA=vec3(20,-100,0);
vec3 leve(vec3 p){p.xy-=dep;p.xy=BA.xy+rot(ra)*(p.xy-BA.xy);return p;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float ha(float s,float i){return fract(sin(s*12.9+i*78.2)*437.5);}
// bloc de roche taillé : un ellipsoïde rogné par des plans, s change la taille
float bloc(vec3 p,vec3 c,vec3 r,float s){vec3 w=p-c;float L=length(w)-max(r.x,max(r.y,r.z))*1.1;if(L>24.)return L;vec3 q=w/r;q.xy=rot(.5*sin(s*3.1))*q.xy;q.xz=rot(.6*sin(s*5.3))*q.xz;q.yz=rot(.4*sin(s*7.7))*q.yz;
 float d=max(max(q.x-.84-.1*ha(s,1.),-q.x-.84-.1*ha(s,2.)),max(max(q.y-.84-.1*ha(s,3.),-q.y-.84-.1*ha(s,4.)),max(q.z-.84-.1*ha(s,5.),-q.z-.84-.1*ha(s,6.))));
 for(int i=0;i<8;i++){vec3 n=vec3((i&1)==0?1.:-1.,(i&2)==0?1.:-1.,(i&4)==0?1.:-1.);n=normalize(n*(.7+.6*vec3(ha(s,float(i)+7.),ha(s,float(i)+17.),ha(s,float(i)+27.))));d=max(d,dot(q,n)-.86-.1*ha(s,float(i)+37.));}
 for(int i=0;i<4;i++){float a=float(i)*1.571+.785;d=max(d,dot(q,vec3(cos(a),0,sin(a)))-.92);}
 return d*min(r.x,min(r.y,r.z))*.85;}
// parties : 1 tronc 2 tête 3 glace 4 yeux 5 jambe proche 6 jambe du fond 8 bras proche 9 bras du fond
vec2 map(vec3 cc){vec3 p=enBete(cc),h=leve(p),q=vec3(h.xy,abs(h.z));vec2 r=vec2(1e3,0.);float d,g;
 // tronc
 d=bloc(h,vec3(22,-104,0),vec3(46,34,52),1.);d=min(d,bloc(h,vec3(8,-148,0),vec3(58,44,60),2.));d=min(d,bloc(h,vec3(0,-212,24),vec3(74,56,62),3.));d=min(d,bloc(h,vec3(0,-212,-26),vec3(74,54,62),4.));d=min(d,bloc(h,vec3(44,-234,0),vec3(64,48,72),5.));d=min(d,bloc(h,vec3(-48,-178,0),vec3(26,24,34),6.));r=vec2(d,21.);
 // tête rentrée dans les épaules, arcade lourde, mâchoire
 float o=12.*cri;d=bloc(h,vec3(-74,-232,0),vec3(36,34,36),7.);d=min(d,bloc(h,vec3(-94,-244,0),vec3(24,12,35),8.));d=min(d,bloc(h,vec3(-102,-224,0),vec3(11,11,9),9.));d=min(d,bloc(h,vec3(-88,-196.+o,0),vec3(30,14,31),10.));r=U(r,vec2(d,41.));
 r=U(r,vec2(ell(h-vec3(-88,-211.+o*.5,0),vec3(20,9.+o*.6,24)),52.));
 {float e=max(ell(q-vec3(-104,-229,17),vec3(8,6.5,10)),-(q.y+231.+.35*(q.z-17.)));r=U(r,vec2(e,93.));}
 {float te=1e3;for(int i=0;i<4;i++){float z=(float(i)-1.5)*13.;te=min(te,cone(h,vec3(-109.+.012*z*z,-206.+o,z),vec3(-111.+.012*z*z,-219.+o,z),4.6,1.));}r=U(r,vec2(te,48.));}
 // glace : cornes, barbe, dos, coeur
 g=corne(q,vec3(-66,-256,28),vec3(-52,-300,84),vec3(-112,-330,72),17.);
 for(int i=0;i<7;i++){float k=float(i)-3.;vec3 a=vec3(-106.+2.6*k*k,-186.+o,k*9.);g=min(g,cone(h,a,a+vec3(3,38.-3.2*abs(k)+7.*sin(k*2.3),0),6.4,.4));}
 if(length(h-vec3(70,-270,0))<150.){g=min(g,crist(h,vec3(34,-262,22),vec3(26,-346,34),19.));g=min(g,crist(h,vec3(70,-262,-4),vec3(92,-362,-8),23.));g=min(g,crist(h,vec3(92,-244,34),vec3(142,-318,54),17.));g=min(g,crist(h,vec3(100,-222,0),vec3(168,-262,0),16.));g=min(g,crist(h,vec3(48,-262,48),vec3(56,-316,78),13.));}
 g=min(g,crist(h,vec3(-60,-176,8),vec3(-92,-172,14),12.));g=min(g,crist(h,vec3(-58,-184,-4),vec3(-84,-196,-8),8.));g=min(g,crist(h,vec3(-58,-164,20),vec3(-80,-154,28),7.));
 // épaules
 float n=bloc(h,vec3(2,-232,92),vec3(48,44,40),11.),f=bloc(h,vec3(-6,-232,-90),vec3(46,42,38),12.);
 g=min(g,crist(h,vec3(10,-262,104),vec3(22,-326,124),15.));g=min(g,crist(h,vec3(-14,-262,108),vec3(-28,-302,128),10.));g=min(g,crist(h,vec3(30,-250,110),vec3(62,-296,138),11.));
 // bras proche, poing au sol
 vec3 c=aC,w=aW,z=aZ;n=min(n,bloc(p,c,vec3(31,40,31),13.));n=min(n,bloc(p,w,vec3(42,54,40),14.));n=min(n,bloc(p,z,vec3(36,30,38),15.));
 for(int i=0;i<4;i++)n=min(n,bloc(p,z+vec3(-28,8,(float(i)-1.5)*17.),vec3(15,24,9.5),16.+float(i)));n=min(n,bloc(p,z+vec3(-14,6,-38),vec3(20,14,11),21.));r=U(r,vec2(n,161.));
 g=min(g,crist(p,w+vec3(28,-20,16),w+vec3(74,-52,30),12.));g=min(g,crist(p,w+vec3(32,8,14),w+vec3(66,-6,26),9.));
 // bras du fond, pris dans une masse de cristaux
 c=bC;w=bW;z=bZ;f=min(f,bloc(h,c,vec3(30,38,30),22.));f=min(f,bloc(h,w,vec3(36,40,34),23.));r=U(r,vec2(f,181.));
 if(length(h-z)<120.){float mm=bloc(h,z,vec3(42,40,40),24.);for(int i=0;i<9;i++){float a=float(i)*2.4,y=1.-(float(i)+.5)/4.5;vec3 v=normalize(vec3(cos(a)*sqrt(1.-y*y),y*.9,sin(a)*sqrt(1.-y*y)));if(dot(v,normalize(w-z))<.45)mm=min(mm,crist(h,z+v*22.,z+v*(64.+12.*ha(float(i),3.)),15.));}g=min(g,mm);}else g=min(g,length(h-z)-85.);
 r=U(r,vec2(g,71.));
 // jambes courtes
 d=bloc(p,vec3(-2,-84,44)+d1*.3+vec3(dep*.6,0),vec3(36,34,32),25.);d=min(d,bloc(p,vec3(-16,-48,48)+d1*.7+vec3(dep*.25,0),vec3(28,30,27),26.));d=min(d,bloc(p,vec3(-26,-15,48)+d1,vec3(38,16,30),27.));r=U(r,vec2(d,101.));
 d=bloc(p,vec3(6,-84,-42)+d2*.3+vec3(dep*.6,0),vec3(34,34,30),28.);d=min(d,bloc(p,vec3(-28,-46,-50)+d2*.7+vec3(dep*.25,0),vec3(27,30,26),29.));d=min(d,bloc(p,vec3(-42,-15,-52)+d2,vec3(38,16,29),30.));r=U(r,vec2(d,127.));
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<44;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>170.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<260;i++){h=map(vec3(q,280.)+rd*t);if(h.x<.15){ok=true;break;}t+=h.x*.85;if(t>560.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,280.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,.6);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.5,l):0.,A=ao(p,n),li=0.;vec3 b=enBete(p),c=leve(b);
 if(pt==9.)m=7.;
 // neige posée sur le dessus des blocs
 if((m==1.||m==7.)&&pt!=2.&&-n.y>.72&&A>.2){m=8.;key=max(key,.4);}
 // veines gelées qui partent du coeur
 if(pt==1.&&m==1.){vec3 v=c-vec3(-62,-176,8);float e=length(v),a=atan(v.y,v.z);if(e<74.&&abs(fract(a*1.432+.10*sin(e*.21)+.06*sin(e*.53))-.5)<.030*(1.2-e/74.)*30./max(e,12.)+.004)m=13.;}
 if((pt==8.||pt==5.)&&m==1.){b-=pt==5.?d1:aW-vec3(18,-104,132);float s=sin(b.x*.09+b.y*.05+sin(b.y*.11)*1.3+b.z*.04);if(abs(s)<.022&&sin(b.x*.05-b.y*.07)>.1)li=1.;}
 key*=.9;if(m==11.||m==8.)key/=.9;
 float sp=pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),10.)*sh;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=vec4(li,sp,.5,m==13.?.2:0.);}
