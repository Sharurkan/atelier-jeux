#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2; // normale et profondeur ; matière, lumière, creux ; trait, reflet, oeil
uniform vec2 R;uniform vec4 vue;// pose (poses.mjs) : corps penché, gueule, éruption, temps des flammes ; corps déplacé ; pieds déplacés ; bras (coude, poignet, main), griffes, éclat du poignet ; décalage des fissures
uniform float ra,cri,eru,ph;uniform vec2 dep;uniform vec3 d1,d2,aC,aW,aZ,aB,aP,bC,bW,bZ,kT,kA,kB;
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
vec3 enFace(vec3 h){vec3 g=h-vec3(-30,-172,4);g.xz=rot(-.34)*g.xz;g.xy=rot(-.10)*g.xy;return g;}
const vec3 VA=vec3(26,-186,0),VB=vec3(50,-290,0);
// parties : 1 tronc 2 volcan 3 lave et obsidienne 4 face 5 jambe proche 6 jambe du fond 8 bras proche 9 bras du fond
vec2 map(vec3 cc){vec3 p=enBete(cc),h=leve(p),q=vec3(h.xy,abs(h.z));vec2 r=vec2(1e3,0.);float d,g,l=1e3;
 // bassin et ventre, soudés par la lave
 d=bloc(h,vec3(20,-98,0),vec3(44,28,50),1.);d=min(d,bloc(h,vec3(34,-146,0),vec3(52,40,66),2.));r=vec2(d,21.);l=min(l,ell(h-vec3(20,-122,0),vec3(38,22,46)));
 // volcan : cône à pans, cratère ébréché
 {vec3 v=VB-VA;float L=length(v);v/=L;vec3 w=h-VA;float t=dot(w,v);vec3 e=normalize(cross(v,vec3(0,0,1))),f=cross(v,e);vec2 k=vec2(dot(w,e),dot(w,f));float a=atan(k.y,k.x),s=clamp(t/L,-.4,1.1),R0=mix(80.,32.,pow(max(s,0.),.8));float c=-1e3;for(int i=0;i<9;i++){float u=float(i)*.698+.2;c=max(c,dot(k,vec2(cos(u),sin(u)))/(1.+.13*ha(float(i),3.)));}
  float cr=floor(a*1.432+4.5);float to=t-L-9.*ha(cr,8.)+3.;d=max(max((c-R0)*.72,to),-t-34.);d=max(d,-(length(k)-22.+max(0.,L-14.-t)*1.4));r=U(r,vec2(d*.9,41.));l=min(l,max(length(k)-24.,abs(t-L+16.)-6.));}
 // face : gueule de fournaise dans le torse
 vec3 k=enFace(h),kq=vec3(k.xy,abs(k.z));float o=cri;d=bloc(k,vec3(0,0,0),vec3(50,58,68),7.);d=min(d,bloc(kq,vec3(-30,-40.+.0*k.y,24),vec3(24,13,30),8.));d=min(d,bloc(k,vec3(-36,46.+13.*o,0),vec3(25,17,48),10.));d=min(d,bloc(kq,vec3(-20,14,56),vec3(26,30,15),9.));
 {float bo=ell(k-vec3(-44,14.+5.*o+.012*k.z*k.z,0),vec3(44,16.+12.*o,49));d=max(d,-bo);float ye=ell(kq-vec3(-50,-19.-.50*(kq.z-24.),24),vec3(17,8.,17));d=max(d,-ye);r=U(r,vec2(d,81.));
  r=U(r,vec2(ell(k-vec3(-10,14.+5.*o,0),vec3(26,22.+9.*o,48)),93.));float y2=max(ell(kq-vec3(-39,-19.-.50*(kq.z-24.),24),vec3(9,7.5,15)),-(k.y+20.+.62*(kq.z-20.)));r=U(r,vec2(y2,93.));}
 {float te=1e3;for(int i=0;i<6;i++){float n=float(i)-2.5,z=n*13.,x=-43.+.012*z*z;te=min(te,crist(k,vec3(x,-4.+.010*z*z,z),vec3(x-3.,15.+.012*z*z+3.*ha(n,2.),z+1.),7.));te=min(te,crist(k,vec3(x-2.,33.+15.*o,z+6.),vec3(x-5.,17.+12.*o-4.*ha(n,5.),z+5.),7.));}r=U(r,vec2(te,81.));}
 // bave de lave
 for(int i=0;i<3;i++){float n=float(i);vec3 a=vec3(-56,41.+15.*o,-20.+19.*n),b=a+vec3(-4,24.+15.*sin(n*2.+1.+ph)+14.*o,1);l=min(l,min(cone(k,a+vec3(12,-6,0),a,6.,5.),min(cone(k,a,b,4.6,2.6),length(k-b)-4.6)));}
 // éruption
 for(int i=0;i<7;i++){float n=float(i),a=n*2.4;vec3 u=VB+vec3(10.*cos(a),8,12.*sin(a)),m=u+vec3(16.*cos(a)+8.,-46.-10.*sin(n*1.7+ph)-14.*eru,18.*sin(a)),e=u+vec3(44.*cos(a)+34.+10.*n*.5,-66.-22.*sin(n*2.3+1.+ph)-26.*eru,36.*sin(a));l=smin(l,corne(h,u,m,e,14.),6.);}
 // éclats d'obsidienne autour du cratère et sur les épaules
 g=crist(h,vec3(74,-226,30),vec3(126,-300,54),17.);g=min(g,crist(h,vec3(84,-206,-6),vec3(156,-254,-8),18.));g=min(g,crist(h,vec3(82,-184,28),vec3(142,-204,46),14.));g=min(g,crist(h,vec3(66,-226,-34),vec3(100,-306,-58),15.));
 // bras proche : roches tenues par la lave, griffes d'obsidienne
 {vec3 s=vec3(20,-214,92),c=aC,w=aW,z=aZ;d=bloc(h,s,vec3(50,42,42),11.);d=min(d,bloc(h,c,vec3(27,31,27),13.));d=min(d,bloc(h,w,vec3(40,46,38),14.));d=min(d,bloc(h,z,vec3(30,26,33),15.));r=U(r,vec2(d,161.));
  l=min(l,min(cone(h,s,c,20.,18.),min(cone(h,c,w,17.,20.),cone(h,w,z,22.,18.))));vec3 v=normalize(z-w),b=aB;for(int i=0;i<4;i++){float n=float(i)-1.5;vec3 a=z+v*16.+vec3(0,0,n*15.);g=min(g,crist(h,a,a+v*18.+b*30.+vec3(0,0,n*5.),9.));}
  g=min(g,crist(h,s+vec3(4,-28,12),s+vec3(18,-84,34),14.));g=min(g,crist(h,s+vec3(-24,-24,16),s+vec3(-38,-62,36),10.));g=min(g,crist(h,w+vec3(28,-14,14),w+aP,12.));}
 // bras du fond : roche jusqu'au coude, puis main de lave
 {vec3 s=vec3(8,-212,-86),c=bC,w=bW,z=bZ;d=bloc(h,s,vec3(48,42,40),12.);d=min(d,bloc(h,c,vec3(32,32,30),22.));d=min(d,bloc(h,mix(c,w,.55),vec3(24,24,24),23.));r=U(r,vec2(d,187.));
  float x=cone(h,s,c,22.,19.);x=min(x,smin(cone(h,c,w,15.,23.),ell(h-z,vec3(27,24,27)),10.));vec3 v=normalize(z-w);for(int i=0;i<4;i++){float n=float(i)-1.5;vec3 a=z+v*14.+vec3(0,0,n*14.);x=smin(x,corne(h,a,a+v*30.+vec3(0,-8.+3.*abs(n),n*7.),a+v*44.+vec3(0,26,n*8.),10.),4.);}
  for(int i=0;i<4;i++){float n=float(i);vec3 a=mix(w,z,n/3.)+vec3(4.*sin(n*3.),16,6.*sin(n*2.)),b=a+vec3(2,26.+16.*sin(n*2.2+.6+ph*.5)*sin(n*2.2+.6+ph*.5),0);x=smin(x,min(cone(h,a,b,6.,2.4),length(h-b)-4.4),5.);}l=min(l,x);}
 r=U(r,vec2(g,70.));
 // jambes courtes, joints de lave
 d=bloc(p,vec3(4,-78,46)+d1*.3+vec3(dep*.6,0),vec3(36,30,33),25.);d=min(d,bloc(p,vec3(-8,-38,50)+d1*.7+vec3(dep*.25,0),vec3(32,28,30),26.));d=min(d,bloc(p,vec3(-20,-13,50)+d1,vec3(42,14,33),27.));r=U(r,vec2(d,101.));l=min(l,cone(p,vec3(4,-84,46)+d1*.3+vec3(dep*.6,0),vec3(-6,-30,50)+d1*.8+vec3(dep*.2,0),21.,24.));
 d=bloc(p,vec3(24,-78,-44)+d2*.3+vec3(dep*.6,0),vec3(34,30,31),28.);d=min(d,bloc(p,vec3(6,-38,-52)+d2*.7+vec3(dep*.25,0),vec3(30,28,28),29.));d=min(d,bloc(p,vec3(-8,-13,-54)+d2,vec3(40,14,31),30.));r=U(r,vec2(d,127.));l=min(l,cone(p,vec3(24,-84,-44)+d2*.3+vec3(dep*.6,0),vec3(8,-30,-52)+d2*.8+vec3(dep*.2,0),20.,22.));
 r=U(r,vec2(l,73.));return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<44;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>170.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<300;i++){h=map(vec3(q,290.)+rd*t);if(h.x<.15){ok=true;break;}t+=h.x*.8;if(t>600.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,290.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,.6);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.5,l):0.,A=ao(p,n),li=0.,w=0.;vec3 b=enBete(p),c=leve(b);
 if(m==13.)w=pt==4.?(n.z>.55?.0:.134):n.z>.94?.0:n.z>.70?.134:.2;
 // cendre posée sur le dessus des blocs
 if((m==1.||m==7.)&&pt!=4.&&-n.y>.80&&A>.3){m=8.;key=max(key,.3);}
 // coulées qui descendent du cratère
 if(pt==2.&&m!=13.){vec3 v=normalize(VB-VA),d=c-VA;float s=length(VB-VA)-dot(d,v);vec3 e=normalize(cross(v,vec3(0,0,1))),f=cross(v,e);float a=atan(dot(d,f),dot(d,e))*1.1141,x=a+.10*sin(s*.09)+.04*sin(s*.23),i=floor(x),lo=62.+60.*ha(i,4.),la=.17*sat((lo-s)/40.)+.02;float u=abs(fract(x)-.5);if(s<lo&&u<la){m=13.;w=u<la*.45?.0:u<la*.75?.134:.2;}else if(s<lo+4.&&u<la+.035)m=12.;}
 // braises dans les fissures de la roche
 if((pt==8.||pt==1.||pt==5.||pt==9.)&&(m==1.||m==7.)){b-=pt==5.?d1:pt==8.?kA:pt==9.?kB:kT;float s=sin(b.x*.085+b.y*.055+sin(b.y*.12)*1.4+b.z*.05),k=sin(b.x*.05-b.y*.06+b.z*.03);if(k>.15){if(abs(s)<.15*(k-.1)){m=13.;w=abs(s)<.05*(k-.1)?.0:.134;}else if(abs(s)<.15*(k-.1)+.05)m=12.;}}
 key*=.9;if(m==10.)key/=.8;
 float sp=pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),10.)*sh;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=vec4(li,sp,.5,m==13.?w:0.);}
