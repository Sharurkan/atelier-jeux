#version 300 es
precision highp float; precision highp int;
layout(location=0) out vec4 o0; // normale, profondeur
layout(location=1) out vec4 o1; // matière, lumière, occlusion, bord de facette
layout(location=2) out vec4 o2; // contre-jour, identité, hauteur, chaleur
uniform vec2 R; uniform float per,mar,larg, bas, incl, NR, ech, fissure; uniform vec3 soleil; uniform vec4 Ra[40], Rb[40], Rc[40]; uniform float gs, lave, eau, neige, facettes;
float LU; // lumière propre du point touché (fenêtre, cristal, torche)
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
#define sat(x) clamp(x,0.,1.)
vec3 hash3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
// bruit qui se raccorde tous les N en x
float bru(vec3 p,float N){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float s=0.;for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,k>>2);vec3 w=mix(1.-f,f,o),c=i+o;c.x=floor(mod(c.x+.5,N));s+=w.x*w.y*w.z*hash3(c).x;}return s;}
// n : cellules par tour ; q : point en unités de cellule
vec3 vor(vec3 x,float N){vec3 n=floor(x),f=fract(x);float a=9.,b=9.;vec2 id=vec2(0);for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 g=vec3(i,j,k),c=n+g;c.x=floor(mod(c.x+.5,N));vec3 h=hash3(c);vec3 r=g+.5+.8*(h-.5)-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h.xy;}else if(d<b)b=d;}return vec3(sqrt(b)-sqrt(a),id);}
// roche : prisme irrégulier qui s'affine, avec des corniches
float roche(vec3 p,vec4 A,vec4 B){vec3 q=p-A.xyz;q.x-=larg*round(q.x/larg);float e=A.w,H=B.y;float y=sat(q.y/H);float hm=q.y/H*4.+h1(e)*3.+q.x*(h1(e*2.)-.5)*1.4;float marche=floor(hm);float s=mix(1.,B.w,pow(y,.75))*(1.+.2*mix(h1(marche+e*7.),h1(marche+1.+e*7.),smoothstep(.72,1.,hm-marche))-.1);q.x-=(h1(e*5.)-.5)*.6*B.x*y*y;vec2 w=q.xz/(B.xz*s);float d=-9.;for(int i=0;i<8;i++){float a=(float(i)+.8*(h1(e*3.+float(i))-.5))*.7854;d=max(d,dot(w,vec2(cos(a),sin(a)))-(.82+.18*h1(e+float(i)*9.)));}
 d*=min(B.x,B.z)*s;float t=q.y-H+(q.x*(h1(e*11.)-.5)*2.2+q.z*.4);return max(d,t*.6);}
// érosion : grandes cannelures verticales et cassures
float erosion(vec3 p){float N=floor(larg*2.6),M=floor(larg*6.);float a=abs(bru(vec3(p.x*N/larg,p.y*.9,p.z*2.6),N)*2.-1.),b=abs(bru(vec3(p.x*M/larg,p.y*3.1+7.,p.z*6.),M)*2.-1.);return (a-.4)*.26+(b-.4)*.1;}
float boite(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 pa=p-a,ba=b-a;float h=sat(dot(pa,ba)/dot(ba,ba));return length(pa-ba*h)-mix(r1,r2,h);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
// appareil de pierre : creux des joints
float joints(vec2 u,vec2 t){u/=t;float r=floor(u.y);u.x+=.5*mod(r,2.);vec2 f=abs(fract(u)-.5)*t;vec2 g=t*.5-f;return smoothstep(.022,.004,min(g.x,g.y));}
float ogive(vec2 p,float w,float h){p.x=abs(p.x);float k=max(p.y-h,0.);return max(max(p.x-w+k*k/w*.55,-p.y),p.y-h-w*1.35);} // <0 dedans
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
// matières : 1 pierre 2 sol 3 seconde teinte (neige, feuillage, toit) 4 sombre (vitre, bois) 5 lumineux 7 eau
vec2 forme(vec3 p,vec4 A,vec4 B,vec4 C,out float lu){
 lu=0.;float e=A.w;vec3 q=p-A.xyz;q.x-=larg*round(q.x/larg);
 float R0=max(max(B.x,B.z)*2.2,.6);if(C.x!=9.&&abs(q.x)>R0+1.2)return vec2(abs(q.x)-R0,1.); // trop loin : inutile de détailler
 if(C.x==1.){ // immeuble en ruine
  q.xy=rot(C.y)*q.xy;float H=B.y;float br=floor(bru(vec3(q.x*3.+e,e,q.z*2.),999.)*5.)*.16+bru(vec3(q.x*9.+e,q.y*7.,q.z*5.),999.)*.12;
  float d=boite(q-vec3(0,H*.5,0),vec3(B.x,H*.5,B.z),.015);d=max(d,q.y-H+br*(.5+C.z));float m=1.;
  vec2 t=vec2(B.x*2./floor(B.x*2./.17),.25);vec2 c=vec2((q.x+B.x)/t.x,q.y/t.y),f=fract(c)-.5;float cr=h1(dot(floor(c),vec2(7.1,13.7))+e);
  if(abs(f.x)<.3&&abs(f.y)<.32&&q.z>0.&&cr>.1){d+=.035;if(q.z>B.z-.09){m=4.;lu=step(.8,cr)*(.55+.45*h1(cr*91.));}}
  d+=.02*step(.44,abs(f.y))*-1.;return vec2(d*.7,m);}
 if(C.x==2.){ // arbre tordu
  float H=B.y;float y=max(q.y,0.);vec3 t=q;t.x-=sin(y*1.3+e)*.16*y/H*1.4;t.z-=cos(y*1.1+e)*.08;float an=atan(t.z,t.x);
  float r=B.x*(.42+.95*exp(-y*3.)*(1.+.45*sin(an*4.+e))-.16*y/H);float ec=abs(bru(vec3(an*3.+e,y*1.6+an*.8,e),999.)*2.-1.);float d=max(length(t.xz)-r-ec*.05,q.y-H);
  vec3 top=vec3(sin(H*1.3+e)*.22,H,0);vec2 o=vec2(1e3,3.);
  for(int i=0;i<6;i++){float a=float(i)*1.047+e,w=h1(e+float(i)*3.);vec3 c=top+vec3(cos(a)*B.z*1.05,(w-.3)*B.z*.8,sin(a)*B.z*.6);if(i<4)d=smin(d,cone(q,top*vec3(1,.62+.07*float(i),1),c,.075*B.x*3.,.02),.08);float k=length((q-c)/vec3(1.25,.72,1.))-B.z*(.6+.25*w);o.x=min(o.x,k);}
  if(o.x<.5)o.x+=(bru(vec3(q*4.5)+e,999.)-.5)*.34+(bru(vec3(q*12.)+e,999.)-.5)*.17+(bru(vec3(q*27.)+e,999.)-.5)*.09;return U(vec2(d*.6,1.),vec2(o.x*.55,3.));}
 if(C.x==3.){ // tour de château
  float an=atan(q.x,q.z),H=B.y,r=B.x;float l=length(q.xz);float d=max(l-r*(1.+.12*exp(-q.y*2.)),q.y-H+.24);
  float c=max(l-r*1.2,max(H-.3-q.y,q.y-H+(abs(fract(an*1.592)-.5)<.24?0.:.13)));if(C.y<=0.)c=max(c,-max(l-r,H-.1-q.y));d=min(d,c);d+=.014*joints(vec2(an*r,q.y),vec2(r*.5236,.13));float m=1.;
  if(C.y>0.){float k=max((l-r*1.34*(1.-(q.y-H+.05)/C.y))*.55,H-.05-q.y);k+=.01*step(.5,fract(q.y*8.));if(k<d){d=k;m=3.;}k=length(q.xz)-.012;k=max(k,abs(q.y-H-C.y)-.14);if(k<d){d=k;m=4.;}}
  if(q.z>0.)for(int i=0;i<3;i++){float y=H*(.36+.25*float(i));vec2 w=vec2(q.x-(h1(e+float(i))-.5)*r*.7,q.y-y);float o=ogive(w,.055,.13);if(o<.018&&m==1.)d-=.02*step(0.,o);if(o<0.&&m==1.){d+=.05;if(l>r-.14){m=4.;lu=step(.35,h1(e*3.+float(i)));}}}
  return vec2(d*.6,m);}
 if(C.x==4.){ // rempart, avec arches
  float H=B.y;float d=boite(q-vec3(0,H*.5,0),vec3(B.x,H*.5,B.z),.01);float cr=abs(fract(q.x*2.6)-.5)<.25?0.:.14;d=max(d,q.y-H+cr);d=min(d,boite(q-vec3(0,H-.2,B.z),vec3(B.x,.04,.06),.01));d+=.014*joints(q.xy,vec2(.3,.13));
  float ax=q.x-1.1*clamp(round(q.x/1.1),-floor((B.x-.4)/1.1),floor((B.x-.4)/1.1));float o=ogive(vec2(ax,q.y-.0),.24,H*.42);d=max(d,-o*.8);return vec2(d*.7,1.);}
 if(C.x==5.){ // île flottante : roche à l'envers
  vec3 s=vec3(q.x,-q.y,q.z);s.x+=A.x;s.y+=.02;float d=roche(vec3(s.x,s.y,s.z),vec4(A.x,0,0,e),vec4(B.xyz,.08));float N=999.;d+=(abs(bru(q*vec3(3.,1.4,3.)+e,N)*2.-1.)-.4)*.2*smoothstep(0.,.3,-q.y);float bo=bru(q*vec3(4.,3.,4.)+e,N);d=max(d,q.y-.1*bo);d=max(d,(length(q.xz*vec2(1.,1.3))-B.x*(1.12+.95*min(q.y,0.)/B.y)-.3*(bo-.5))*.6);return vec2(d*.8,q.y>-.07?3.:1.);}
 if(C.x==6.){ // cristal
  q.xy=rot(C.y)*q.xy;q.yz=rot(C.z)*q.yz;float H=B.y;float k=0.;for(int i=0;i<3;i++){float a=float(i)*1.047+e;k=max(k,abs(dot(q.xz,vec2(cos(a),sin(a))))/(.86+.14*h1(e+float(i))));}float d=max(k-B.x*(1.-.25*q.y/H),(k*1.5+q.y-H)*.55);d=max(d,-q.y-.3);lu=.35+.4*sat(q.y/H);return vec2(d*.8,5.);}
 if(C.x==7.){ // colonne de la Tour, avec sa vasque de feu
  float an=atan(q.x,q.z),l=length(q.xz),r=B.x,H=B.y;float d=l-r*(1.-.03*abs(cos(an*7.)));d=min(d,boite(q-vec3(0,.12,0),vec3(r*1.45,.16,r*1.45),.03));d=min(d,max(l-r*1.28,abs(q.y-.36)-.06));float ch=max(l-r*(1.05+.6*sat((q.y-H+.5)*2.)),abs(q.y-H+.25)-.25);if(C.y>0.){d=min(d,ch);d=min(d,boite(q-vec3(0,H+.1,0),vec3(r*1.75,.12,r*1.75),.02));}else d=max(d,q.y-H+.35*bru(q*vec3(6.,2.,6.)+e,999.)+q.x*.5);float m=1.;
  if(C.y>0.){vec3 v=q-vec3(0,C.y,r+.2);float c=max(length(v)-.17,v.y);c=min(c,max(length(v.xz)-.19,abs(v.y)-.018));c=min(c,cone(q,vec3(0,C.y-.3,r-.05),vec3(0,C.y-.12,r+.2),.03,.03));if(c<d){d=c;m=4.;}
   float y=v.y;float f=length(vec3(v.x+sin(y*9.+e)*.03*y*3.,max(-y,0.)+max(y-.05,0.)*.38,v.z))-.12+y*.16;if(f<d){d=f*.7;m=5.;lu=1.;}}
  return vec2(d*.75,m);}
 if(C.x==8.){ // champignon
  float H=B.y;float d=cone(q,vec3(0),vec3(sin(e)*.05,H,0),B.x*.22,B.x*.13);vec3 c=q-vec3(sin(e)*.05,H,0);float k=max(length(c/vec3(1,.75,1))-B.x,-c.y-.02*sin(atan(c.z,c.x)*9.));k=max(k,-(length(c+vec3(0,B.x*.45,0))-B.x*.85));if(k<d){lu=.55;return vec2(k*.6,5.);}lu=.12;return vec2(d*.7,5.);}
 if(C.x==9.){ // grande paroi percée d'ogives
  float w=larg/5.;float x=mod(p.x+w*.5,w)-w*.5;vec3 z=p-A.xyz;float d=z.z;float o=ogive(vec2(x,z.y-B.x),.4,B.y);d=max(d,-o);d=min(d,max(abs(o)-.06,z.z-.07));d+=.014*joints(p.xy,vec2(larg/36.,.16))*step(.06,abs(o));
  if(o<0.){float g=min(abs(x)-.018,abs(abs(mod(z.y,.42)-.21))-.014);d=min(d,max(g,abs(z.z+.06)-.03));}d=min(d,max(abs(z.y-B.x+.3)-.07,z.z-.12));return vec2(d*.7,1.);}
 if(C.x==10.){ // rame de métro échouée
  q.xy=rot(C.y)*q.xy;q.y-=B.y*.5;float d=boite(q,vec3(B.x,B.y*.5,B.z),.1);float m=3.;float x=q.x/.36,f=abs(fract(x)-.5);float id=h1(floor(x)+e);bool po=mod(floor(x),4.)==0.;
  if(q.z>0.){if(!po&&f<.36&&abs(q.y-.09)<.13){d+=.03;m=4.;lu=step(.45,id)*(.6+.4*id);}if(po&&f<.4&&q.y>-.32&&q.y<.24){d+=.025;if(f<.32&&q.y>-.02){m=4.;lu=step(.6,id);}}if(abs(q.y+.14)<.035)m=1.;}
  if(abs(q.x)>B.x-.005&&abs(q.z)<B.z*.7&&abs(q.y-.08)<.15)m=4.;return vec2(d*.8,m);}
 if(C.x==11.){ // sapin
  float H=B.y,y=q.y/H;float n=5.;float k=fract(y*n);float l=length(q.xz);float an=atan(q.z,q.x);float r=B.x*(1.-y*.97)*(1.12-.5*k)*(1.+.16*sin(an*7.+floor(y*n)*2.+e));float d=max((l-r)*.55,max(-q.y+.12,q.y-H));d+=(bru(q*11.+e,999.)-.5)*.05;d=min(d,max(l-B.x*.13,q.y-.2));return vec2(d*.7,1.);}
 return vec2(1e3,1.);}
vec2 sol(vec3 p){float b=1.,ha=0.,m=2.;float mo=(bru(vec3(p.x*30./larg,p.z*3.,2.),30.)-.5)*.05;
 if(gs==0.){float N=13.;vec3 v=vor(vec3(p.x*N/larg,p.z*1.25,.5),N);b=v.x;ha=(v.y-.5)*.09*sat(-p.z*2.)+mo-.13*(1.-smoothstep(.0,.13,b));}
 else if(gs==1.||gs==4.){float ux=p.x*9./larg;vec2 u=vec2(ux+p.z,ux-p.z),k=floor(u),f=abs(fract(u)-.5);float h=h1(dot(vec2(k.x-k.y,floor(mod(k.x+.5,9.))),vec2(7.7,31.3)));if(gs==4.&&mod(k.x+k.y,2.)>.5)m=3.;b=(.5-max(f.x,f.y))*.7;float ca=vor(vec3(p.x*24./larg,p.z*2.,1.5),24.).x;if(h>.6)b=min(b,ca+.01);ha=(h-.5)*.05+mo*.6-.1*(1.-smoothstep(0.,.05,b))-(h>.9?.07:0.);}
 else if(gs==2.){ha=(bru(vec3(p.x*9./larg,p.z*.9,3.),9.)-.5)*.26*sat(.25-p.z*.5)+(bru(vec3(p.x*34./larg,p.z*5.,1.),34.)-.5)*.035;m=3.;if(p.y<-.1-.12*bru(vec3(p.x*28./larg,0.,1.),28.))m=2.;}
 else{float a=abs(bru(vec3(p.x*11./larg+0.,p.z*1.3,4.),11.)*2.-1.),c=abs(bru(vec3(p.x*17./larg,p.z*1.1+9.,7.),17.)*2.-1.);float k=min(a,c);float ou=smoothstep(.42,.58,bru(vec3(p.x*10./larg,p.z*.9,3.),10.));ha=mo*1.4+.055*ou*smoothstep(.07,0.,k)+(bru(vec3(p.x*8./larg,p.z,1.),8.)-.5)*.12*sat(-p.z);b=.5;m=k>.12&&bru(vec3(p.x*13./larg,p.z*1.7,8.),13.)>.45?3.:2.;}
 float bord=.1*(bru(vec3(p.x*20./larg,p.y*2.,5.),20.)-.5)-(gs==0.?.28*(1.-smoothstep(0.,.22,b))*step(-.35,p.z):0.);float f=p.z-bord+max(-p.y,0.)*.25*(bru(vec3(p.x*40./larg,p.y*4.,1.),40.));
 float d=max(p.y-ha,f);if(eau>0.){float e=smoothstep(eau,eau-.1,bru(vec3(p.x*7./larg,p.z*.9,6.),7.));float w=max(p.y+.012-.1*e,f+.05);if(w<d){d=w;m=7.;}}
 return vec2(d,m);}
vec2 map(vec3 p){vec2 d=vec2(1e3,1.);float r=1e3;LU=0.;for(int i=0;i<int(NR);i++){if(Rc[i].x==0.)r=min(r,roche(p,Ra[i],Rb[i]));else{float l;vec2 k=forme(p,Ra[i],Rb[i],Rc[i],l);if(k.x<d.x){d=k;LU=l;}}}
 if(incl==0.&&r<.6)r+=erosion(p)*min(1.,.35+max(p.y,0.)*.5);if(r<d.x){d=vec2(r,1.);LU=0.;}if(incl>0.){vec2 s=sol(p);if(s.x<d.x){d=s;LU=0.;}}return d;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=.04,r=1.;for(int i=0;i<40;i++){float h=map(p+l*t).x;r=min(r,9.*h/t);t+=clamp(h,.03,.35);if(r<.02||t>6.)break;}return sat(r);}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<6;i++){float h=.02+.11*float(i);o+=(h-map(p+n*h).x)*s;s*=.75;}return sat(1.-1.1*o);}
void main(){
 float px=larg/per;vec2 s=vec2((gl_FragCoord.x-mar)*px,gl_FragCoord.y*px+bas);float c=cos(incl),i_=sin(incl);
 vec3 rd=vec3(0,-i_,-c),up=vec3(0,c,-i_);vec3 ro=vec3(s.x,0,0)+up*s.y-rd*9.;float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<340;i++){h=map(ro+rd*t);if(h.x<.0012){ok=true;break;}t+=h.x*.5;if(t>22.)break;}
 o0=vec4(0,0,0,99);o1=vec4(0);o2=vec4(0);if(!ok)return;vec3 p=ro+rd*t;if(incl>0.&&p.z<-3.75+.25*bru(vec3(p.x*24./larg,1.,1.),24.)&&p.y<.05)return;
 map(p);float lu=LU;vec3 n=norm(p,.004);float m=h.y;float N=floor(larg*ech);vec3 v=vor(p*vec3(N/larg,ech,ech),N);float bd=smoothstep(0.,.14,v.x);
 n=normalize(n+(hash3(vec3(v.y*91.,v.z*37.,v.y*13.))-.5)*(incl>0.||m==4.||m==5.||m==7.?(m==5.?.12:.05):m==3.?.22:facettes));
 float g=.02;float N2=floor(larg*9.);vec3 q=p*vec3(N2/larg,9.,9.);float b0=bru(q,N2);vec3 gr=vec3(bru(q+vec3(.3,0,0),N2),bru(q+vec3(0,.3,0),N2),bru(q+vec3(0,0,.3),N2))-b0;if(m!=7.)n=normalize(n-gr*(m==5.||m==4.?.1:m==2.?.55:.8*min(1.,.4+facettes)));if(m==1.&&neige>0.&&norm(p,.07).y+.12*(b0-.5)>1.-neige){m=3.;n=normalize(n+vec3(0,.6,0));}
 vec3 l=normalize(soleil);float k=dot(n,l);float sh=k>0.?ombre(p+n*.015,l):0.;float A=ao(p,n);
 // lave dans les fissures
 float ch=0.;float Nm=8.;float ma=bru(vec3(p.x*Nm/larg,p.y*.7,p.z*.9+3.),Nm);if(m==7.||m==3.||m==4.||m==5.)ch=lu;else if(lave<=0.)ch=0.;else if(m==2.&&gs==0.){float b;vec3 w=vor(vec3(p.x*13./larg,p.z*1.25,.5),13.);b=w.x;ch=(1.-smoothstep(.015,.075,b))*smoothstep(.47,.6,ma);if(p.z>-.12)ch*=.9;}
 else{float fi=bru(vec3(p.x*30./larg,p.y*2.7,p.z*3.),30.);ch=(1.-smoothstep(.005,.02+.075*fi*fi,v.x))*smoothstep(fissure,fissure+.12,ma+.3*(1.-sat(p.y*.8))-.35*fi);bd=mix(1.,bd,.6);}if(incl>0.||m!=1.)bd=mix(1.,bd,.12);else bd=mix(1.,bd,.3+facettes);
 float rim=sat(dot(n,normalize(vec3(.75,.55,-.2))))*sat(1.-abs(dot(n,rd))*1.1);
 o0=vec4(n,t);o1=vec4(m,k*sh,A,bd);o2=vec4(rim,v.y,p.y,ch);
}
