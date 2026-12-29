#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2; // normale et profondeur ; matière, lumière, creux ; trait, reflet, oeil
uniform vec2 R;uniform vec4 vue;// pose (poses.mjs) : corps penché, tête, gueule, flammes couchées, ailes levées, souffle des flammes, temps, queue, pagne, sabots tournés ; corps et bassin déplacés ; bras libre (coude, poignet) ; bras au marteau (coude, poignet, main, manche) ; pattes (genou, jarret, sabot) ; décalage des fissures
uniform float ra,hd,cri,chv,al,fla,ph,qu,pg,ft1,ft2;uniform vec2 dep,bsn;uniform vec3 aC,aM,bC,bM,bZ,bD,n1,j1,f1,n2,j2,f2,kA,kB,kJ,kF;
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
const vec3 BA=vec3(20,-120,0);
vec3 leve(vec3 p){p.xy-=dep;p.xy=BA.xy+rot(ra)*(p.xy-BA.xy);return p;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float ha(float s,float i){return fract(sin(s*12.9+i*78.2)*437.5);}
// bloc de roche taillé : un ellipsoïde rogné par des plans, s change la taille
float bloc(vec3 p,vec3 c,vec3 r,float s){vec3 w=p-c;float L=length(w)-max(r.x,max(r.y,r.z))*1.1;if(L>24.)return L;vec3 q=w/r;q.xy=rot(.5*sin(s*3.1))*q.xy;q.xz=rot(.6*sin(s*5.3))*q.xz;q.yz=rot(.4*sin(s*7.7))*q.yz;
 float d=max(max(q.x-.84-.1*ha(s,1.),-q.x-.84-.1*ha(s,2.)),max(max(q.y-.84-.1*ha(s,3.),-q.y-.84-.1*ha(s,4.)),max(q.z-.84-.1*ha(s,5.),-q.z-.84-.1*ha(s,6.))));
 for(int i=0;i<8;i++){vec3 n=vec3((i&1)==0?1.:-1.,(i&2)==0?1.:-1.,(i&4)==0?1.:-1.);n=normalize(n*(.7+.6*vec3(ha(s,float(i)+7.),ha(s,float(i)+17.),ha(s,float(i)+27.))));d=max(d,dot(q,n)-.86-.1*ha(s,float(i)+37.));}
 for(int i=0;i<4;i++){float a=float(i)*1.571+.785;d=max(d,dot(q,vec3(cos(a),0,sin(a)))-.92);}
 return d*min(r.x,min(r.y,r.z))*.85;}
vec3 enTete(vec3 h){vec3 g=h-vec3(-60,-268,0);g.xz=rot(-.42)*g.xz;g.xy=rot(hd)*g.xy;return g/1.28;}
// poing fermé autour de l'axe long
float poing(vec3 h,vec3 w,vec3 ax,vec3 av){if(length(h-w)>60.)return length(h-w)-45.;av=normalize(av-ax*dot(av,ax));vec3 l=cross(ax,av);vec3 q=vec3(dot(h-w,av),dot(h-w,ax),dot(h-w,l));float d=ell(q-vec3(-4,0,0),vec3(17,20,17));
 for(int i=0;i<4;i++){float y=(float(i)-1.5)*9.6;d=smin(d,cone(q,vec3(4,y,14),vec3(17,y,4),6.4,6.6),1.5);d=smin(d,cone(q,vec3(17,y,4),vec3(12,y,-11),6.4,5.4),1.5);}return smin(d,cone(q,vec3(0,-17,8),vec3(17,-14,15),6.4,5.4),2.);}
vec3 enMarteau(vec3 h){vec3 w=h-bZ,d=normalize(bD),e=normalize(cross(d,vec3(.25,.05,1.)));return vec3(dot(w,d),dot(w,e),dot(w,cross(d,e)));}
// aile de feu : un bras d'os, des plumes de flammes
vec2 aile(vec3 h,float s,float pt){vec3 w=vec3(h.xy,h.z*s);if(length(w-vec3(120,-320.-12.*al,70))>220.)return vec2(length(w-vec3(120,-320.-12.*al,70))-200.,pt*20.+13.);float o=al,f=1e3;
 vec3 S=vec3(26,-254,30),W=vec3(74.+(s<0.?-46.:0.),-352.-12.*o,s<0.?84.:64.),T=vec3(s<0.?112.:190.,-424.-22.*o,s<0.?130.:86.);
 for(int i=0;i<10;i++){float n=float(i),k=n/9.;vec3 a=k<.45?mix(S,W,k/.45):mix(W,T,(k-.45)/.55);float L=(k<.5?mix(96.,176.,k*2.):mix(176.,64.,k*2.-1.))*(.88+.2*ha(n,3.)+fla*sin(ph-n*1.9));float an=mix(.62,-.34,k)-.12*o;vec3 d=vec3(cos(an),sin(an),.10+.12*sin(n*2.));vec3 b=a+d*L;vec3 m=mix(a,b,.55)+vec3(-.10,.22,0)*L*(1.-k*.5);a+=d*11.+vec3(0,3,s>0.?-5.:12.);f=smin(f,corne(w,a,m,b,14.-4.*k),6.);}
 vec2 r=vec2(f,pt*20.+13.);float b=min(cone(w,S,W,17.,13.),cone(w,W,T,13.,3.));b=min(b,ell(w-W,vec3(15,15,15)));b=min(b,corne(w,W,W+vec3(-14,-22,0),W+vec3(-42,-28,0),9.));for(int i=0;i<4;i++){vec3 a=mix(W,T,.2+.2*float(i));b=min(b,cone(w,a,a+vec3(-13,-9,0),6.,.5));}return U(r,vec2(b,pt*20.+10.));}
// parties : 1 corps 2 tête 3 feu 4 aile proche 5 jambe proche 6 jambe du fond 7 aile du fond 8 bras proche 9 bras du fond 10 cornes et plaques 11 étoffe 12 marteau
vec2 map(vec3 cc){vec3 p=enBete(cc),h=leve(p),q=vec3(h.xy,abs(h.z));vec2 r=vec2(1e3,0.);float d;
 // torse en V
 d=ell(h-vec3(8,-228,0),vec3(48,46,60));d=smin(d,ell(q-vec3(-22,-236,26),vec3(27,23,28)),6.);d=smin(d,cone(h,vec3(12,-196,0),vec3(22,-142,0),36.,28.),14.);d=smin(d,ell(q-vec3(10,-270,34),vec3(30,20,32)),12.);d=smin(d,cone(h,vec3(-6,-256,0),vec3(-44,-268,0),32.,24.),14.);d=smin(d,ell(h-vec3(26,-130,0),vec3(33,24,38)),8.);
 for(int i=0;i<3;i++){float n=float(i);d=smin(d,ell(q-vec3(-20.+7.*n,-196.+17.*n,10),vec3(10,9.5,11)),3.);}r=vec2(d,21.);
 // tête de taureau
 vec3 g=enTete(h),gq=vec3(g.xy,abs(g.z));float o=cri;d=ell(g-vec3(4,-4,0),vec3(26,23,25));d=smin(d,cone(g,vec3(-6,4,0),vec3(-32,12,0),18.,13.),8.);d=smin(d,ell(gq-vec3(-37,13,6),vec3(9,8,8)),4.);d=smin(d,cone(gq,vec3(8,-17,16),vec3(-26,0,9),8.,5.5),3.);d=max(d,-max(ell(gq-vec3(-14,0,18),vec3(9,6,8)),-(g.y+1.8+.66*(g.x+14.))));d=max(d,-ell(gq-vec3(-45,11,6),vec3(5,3.4,3.4)));r=U(r,vec2(d*1.2,41.));
 r=U(r,vec2(max(ell(gq-vec3(-13,0,15),vec3(8,5.4,5.5)),-(g.y+1.6+.66*(g.x+14.))),53.));
 d=smin(cone(vec3(g.xy,max(gq.z-9.,0.)),vec3(8,16,0),vec3(-28,26.+13.*o,0),8.5,7.),ell(g-vec3(-28,30.+13.*o,0),vec3(12,8,13)),4.);r=U(r,vec2(d*1.2,41.));r=U(r,vec2(max(cone(g,vec3(2,14,0),vec3(-26,20.+6.*o,0),9.+2.*o,7.+3.*o),gq.z-11.),53.));
 {float te=cone(gq,vec3(-33,28.+13.*o,10),vec3(-41,8.+7.*o,14),4.4,.6);for(int i=0;i<4;i++){float n=float(i);te=min(te,cone(gq,vec3(-32.+7.*n,20,9.+1.6*n),vec3(-33.+7.*n,28.+2.*o,9.5+1.6*n),3.1,.5));te=min(te,cone(gq,vec3(-24.+7.*n,28.+(13.-3.*n)*o,10.+1.4*n),vec3(-25.+7.*n,20.+(10.-3.*n)*o,10.5+1.4*n),2.8,.5));}r=U(r,vec2(te*1.2,43.));}
 r=U(r,vec2(max(length(vec2(length(g.xy-vec2(-45,20))-6.5,g.z))-1.7,-1e3)*1.2,42.));
 {float c=corne(gq,vec3(2,-14,17),vec3(6,-34,82),vec3(-46,-84,70),14.);r=U(r,vec2(c*1.2,210.));r=U(r,vec2(max(corne(gq,vec3(2,-14,17),vec3(6,-34,82),vec3(-46,-84,70),16.),abs(length(gq-vec3(2,-14,17))-15.)-2.6)*1.2,202.));r=U(r,vec2(corne(gq,vec3(10,2,22),vec3(18,8,40),vec3(34,20,48),6.5)*1.2,41.));}
 // crinière, couronne et barbe de feu
 {float f=1e3;for(int i=0;i<9;i++){float n=float(i),s=n/8.;vec3 a=vec3(-52.+62.*s,-294.+18.*s,9.*sin(n*2.4));f=smin(f,corne(h,a,a+vec3(16.+12.*s,-38.+16.*s-8.*chv,9.*sin(n*2.1)),a+vec3(44.+30.*s+8.*sin(n*2.7)+60.*fla*sin(ph-n),-70.+42.*s+12.*sin(n*1.9)-14.*chv+90.*fla*cos(ph-n),16.*sin(n*2.6)),14.),5.);}
  for(int i=0;i<5;i++){float n=float(i)-2.;vec3 a=vec3(-24.+1.5*n*n,34.+13.*o,n*6.);f=smin(f,corne(g,a,a+vec3(-6,15,n*2.),a+vec3(8,38.-4.*abs(n)+6.*sin(n*3.)+60.*fla*sin(ph+n),n*3.),7.5)*1.2,3.);}r=U(r,vec2(f,73.));}
 r=U(r,aile(h,1.,4.));r=U(r,aile(h,-1.,7.));
 // éclats d'obsidienne des épaules, plaque
 {float e=bloc(q,vec3(8,-262,78),vec3(38,20,34),5.);e=min(e,crist(q,vec3(-4,-268,82),vec3(-14,-326,112),13.));e=min(e,crist(q,vec3(20,-266,86),vec3(38,-312,124),12.));e=min(e,crist(q,vec3(34,-252,86),vec3(78,-272,124),11.));r=U(r,vec2(e,210.));}
 // bras proche
 {vec3 s=vec3(8,-240,74),c=aC,w=aM,v=normalize(w-c);d=ell(h-s,vec3(34,34,32));d=smin(d,cone(h,s,c,25.,19.),8.);d=smin(d,ell(h-mix(s,c,.55)-vec3(-9,2,4),vec3(19,23,19)),7.);d=smin(d,cone(h,c,w,22.,15.),7.);r=U(r,vec2(d,161.));
  float t=dot(h-c,v),L=length(w-c),k=max(cone(h,c,w,25.,20.),max(L*.38-t,t-L*.92));r=U(r,vec2(k,210.));r=U(r,vec2(max(cone(h,c,w,27.,22.),min(abs(t-L*.40),abs(t-L*.90))-2.6),162.));k=1e3;for(int i=0;i<3;i++){vec3 a=mix(c,w,.42+.18*float(i))+normalize(c-mix(s,w,.5))*14.;k=min(k,cone(h,a,a+normalize(c-mix(s,w,.5))*24.-v*8.,8.,.6));}r=U(r,vec2(k,210.));
  vec3 z=w+v*15.;r=U(r,vec2(poing(h,z,normalize(vec3(.12,.25,1.)),v),161.));float f=1e3;for(int i=0;i<6;i++){float a=float(i)*1.05;vec3 u=z+vec3(13.*cos(a),-6,15.*sin(a));f=smin(f,corne(h,u,u+vec3(8.+5.*cos(a),-18,5.*sin(a)),u+vec3(24.+12.*cos(a),-40.-9.*sin(a*2.)+70.*fla*sin(ph+a*2.),8.*sin(a)),8.),3.);}r=U(r,vec2(f,73.));}
 // bras du fond et marteau
 {vec3 s=vec3(-4,-240,-72),c=bC,w=bM,v=normalize(w-c),z=bZ;d=ell(h-s,vec3(33,33,30));d=smin(d,cone(h,s,c,25.,19.),8.);d=smin(d,cone(h,c,w,21.,14.),7.);r=U(r,vec2(d,181.));float t=dot(h-c,v),L=length(w-c);r=U(r,vec2(max(cone(h,c,w,24.,19.),max(L*.3-t,t-L*.95)),210.));
  vec3 a=enMarteau(h);vec3 D=normalize(bD);r=U(r,vec2(poing(h,z,D,vec3(-.5,0,.8)),181.));
  d=cone(a,vec3(-64,0,0),vec3(128,0,0),6.4,6.);r=U(r,vec2(d,247.));r=U(r,vec2(min(cone(a,vec3(-62,0,0),vec3(-84,0,0),9.5,.6),max(length(a.yz)-8.6,min(abs(a.x+50.)-3.,min(abs(a.x-46.)-3.,abs(a.x-88.)-5.)))),242.));
  if(length(a-vec3(124,0,0))<110.){vec3 b=a-vec3(124,0,0);d=max(bloc(b,vec3(0,0,0),vec3(38,66,36),4.),-(length(b)-14.));d=max(d,-max(abs(abs(b.y)-26.)-2.6,-(max(abs(b.x)-26.,abs(b.z)-24.))));r=U(r,vec2(d,250.));r=U(r,vec2(max(max(abs(b.x)-29.,abs(b.z)-27.),abs(b.y)-36.),253.));d=min(crist(b,vec3(0,46,0),vec3(4,84,0),20.),crist(b,vec3(0,-46,0),vec3(4,-84,0),20.));d=min(d,crist(b,vec3(20,0,0),vec3(56,0,0),13.));r=U(r,vec2(d,250.));}else r=U(r,vec2(length(a-vec3(124,0,0))-92.,250.));}
 // ceinture, étoffe
 r=U(r,vec2(max(ell(h-vec3(24,-142,0),vec3(37,26,41)),abs(h.y+146.+.1*h.x)-6.),222.));r=U(r,vec2(ell(h-vec3(-12,-146,2),vec3(8,14,14)),30.));r=U(r,vec2(ell(h-vec3(-18,-146,2),vec3(4,8,8)),253.));
 {vec3 p0=p;p.xy-=bsn;p.x+=pg*sat((p.y+142.)/70.);float a=atan(p.z,p.x-24.),R=length(p.xz-vec2(24,0)),u=sat((p.y+142.)/70.);d=max(abs(R-37.-9.*u-3.*sin(a*8.)*u)-2.2,max(-p.y-143.,p.y+84.-24.*abs(fract(a*1.114)-.5)*2.-6.*sin(a*3.)))*.6;r=U(r,vec2(d,227.));p=p0;}
 // jambes puissantes, sabots
 for(int i=0;i<2;i++){bool pr=i==0;float z=pr?1.:-1.,pt=pr?5.:6.;vec3 c=vec3(vec2(28,-124)+bsn,28.*z),n=pr?n1:n2,j=pr?j1:j2,f=pr?f1:f2,pf=p;pf.xy=f.xy+rot(pr?ft1:ft2)*(p.xy-f.xy);
  d=smin(cone(p,c,n,34.,21.),ell(p-mix(c,n,.4)+vec3(8,0,0),vec3(30,32,27)),8.);d=smin(d,cone(p,n,j,19.,12.),8.);d=smin(d,cone(p,j,f,12.,12.),5.);r=U(r,vec2(d,pt*20.+1.));
  float k=max(cone(p,j,f+vec3(0,-4,0),15.,17.),-dot(p-mix(j,f,.25),normalize(f-j)));r=U(r,vec2(k,pt*20.+10.));k=max(max(cone(pf,f+vec3(4,-8,0),f+vec3(-10,14,0),16.,21.),max(p.y,pf.y-f.y-14.5)),-max(abs(pf.z-f.z)-1.8,pf.x-f.x+6.));r=U(r,vec2(k,pt*20.+10.));r=U(r,vec2(max(cone(p,j,f+vec3(0,-4,0),17.,19.),abs(dot(p-mix(j,f,.32),normalize(f-j)))-2.4),pt*20.+2.));}
 // queue
 {vec3 p0=p;p.xy-=bsn;vec3 u=vec3(46,-128,0);float x=1e3;for(int i=1;i<=8;i++){float k=float(i)/8.;vec3 v=mix(mix(vec3(46,-128,0),vec3(120,-120,-10),k),mix(vec3(120,-120,-10),mix(vec3(126,-20.+qu*.4,0),vec3(178,-46.+qu,14),k),k),k);x=min(x,cone(p,u,v,mix(12.,5.,k-.12),mix(12.,5.,k)));u=v;}r=U(r,vec2(x,21.));float f=1e3;for(int i=0;i<5;i++){float a=float(i)*1.257;f=smin(f,corne(p,u-vec3(6,0,0),u+vec3(20,-10.+13.*cos(a),13.*sin(a)),u+vec3(54.+8.*sin(a*2.),-46.+20.*cos(a)+80.*fla*sin(ph-a),16.*sin(a)),10.),5.);}r=U(r,vec2(f,73.));p=p0;}
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<44;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>200.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<360;i++){h=map(vec3(q,300.)+rd*t);if(h.x<.12){ok=true;break;}t+=h.x*.7;if(t>680.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,300.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,.6);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.5,l):0.,A=ao(p,n),li=0.,w=0.;vec3 b=enBete(p),c=leve(b);
 if(m==13.){w=n.z>.955?.0:n.z>.78?.134:.2;if(pt==2.||pt==12.)w=n.z>.5?.0:.134;
  if(pt==4.||pt==7.){float x=length(c.xy-vec2(74,-330))/190.;w=x>.16&&n.z>.975-.20*sat(.75-x)?.0:n.z>.82?.134:.2;}}
 // brasier sous la peau : poitrine et bras
 if(m==1.&&(pt==1.||pt==8.||pt==9.||pt==5.||pt==6.)){vec3 u=pt==5.?b-kJ:pt==6.?b-kF:pt==8.?c-kA:pt==9.?c-kB:c;float x=abs(sin(u.x*.075+u.y*.05+sin(u.y*.10)*1.4+u.z*.05)),k=sin(u.x*.045-u.y*.05+u.z*.035+1.);if(k>.40){if(x<.20*(k-.36)){m=13.;w=.134;}else if(x<.20*(k-.36)+.045)m=12.;}
  if(pt==1.&&m==1.&&c.x<8.){float z=abs(c.z);if(c.y>-214.&&c.y<-150.&&z<1.&&n.z>-.5)li=1.;}}
 if(pt==10.&&m==10.){vec3 g=enTete(c);float s=length(vec3(g.xy,abs(g.z))-vec3(2,-14,17));if(c.y<-230.&&length(g)>20.&&s<130.&&abs(c.z)<130.&&abs(fract(s*.075)-.5)<.045&&s>20.&&g.x<30.)li=1.;}
 if(pt==11.&&m==7.&&abs(fract(atan(b.z,b.x-24.)*1.27)-.5)<.04)li=1.;
 key*=.92;if(m==10.||m==2.)key/=.88;if(pt==9.||pt==6.)key*=.88;
 float sp=pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),12.)*sh;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=vec4(li,sp,.5,m==13.?w:0.);}
