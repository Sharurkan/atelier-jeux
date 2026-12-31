#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
uniform vec2 R;uniform vec4 vue;uniform float pose,jaw,genre,incl,lacet;
#define sat(x) clamp(x,0.,1.)
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hs(float n){return fract(sin(n*91.7+3.1)*4375.5);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float bte(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 d=b-a;float h=sat(dot(p-a,d)/dot(d,d));return length(p-a-d*h)-mix(r,s,h);}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}

// Dans tous les lieux : x vers la droite de l'image finie, y vers le haut depuis le sol, z vers nous.
vec3 repere(vec3 p){p.x=-p.x;p.yz=rot(incl)*p.yz;p.xz=rot(lacet)*p.xz;p.y=(genre>49.?40.:genre==20.?92.:130.)-p.y;return p;}
float no3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=dot(i,vec3(1,57,113));return mix(mix(mix(hs(n),hs(n+1.),f.x),mix(hs(n+57.),hs(n+58.),f.x),f.y),mix(mix(hs(n+113.),hs(n+114.),f.x),mix(hs(n+170.),hs(n+171.),f.x),f.y),f.z);}
float ogv(vec2 p,float w,float h){float x=abs(p.x);return p.y>h?length(vec2(x+w*.6,p.y-h))-w*1.6:x-w;} // arche en pointe, sommet à h+1,48w
float tri(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c;vec2 q0=v0-e0*sat(dot(v0,e0)/dot(e0,e0)),q1=v1-e1*sat(dot(v1,e1)/dot(e1,e1)),q2=v2-e2*sat(dot(v2,e2)/dot(e2,e2));float s=sign(e0.x*e2.y-e0.y*e2.x);
 vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));return -sqrt(d.x)*sign(d.y);}
float sg(vec2 p,vec2 a,vec2 b,float r,float s){vec2 d=b-a;float h=sat(dot(p-a,d)/dot(d,d));return length(p-a-d*h)-mix(r,s,h);}
float crane(vec3 p,float k){p/=k;vec3 g=vec3(abs(p.x),p.yz);float c=length(p*vec3(.95,1.05,1.1)-vec3(0,.12,0))-.95;c=smin(c,cap(p,vec3(0,-.3,.35),vec3(0,-1.15,.45),.6,.36),.3);c=smin(c,cap(g,vec3(.5,-.2,.4),vec3(.95,.05,.2),.3,.2),.2);
 c=max(c,-ell(g-vec3(.43,-.05-(g.x-.43)*-.3,1.),vec3(.32,.24,.5)));c=max(c,-ell(g-vec3(0,-.5,1.),vec3(.12,.2,.4)));return c*k*.8;}
float corne(vec3 p,vec3 a,vec3 b,vec3 c,float r){return smin(cap(p,a,b,r,r*.72),cap(p,b,c,r*.72,.8),r*.5)-r*.05*cos(length(p-a)*.75);}
float lame(vec3 p,float l,float w){float t=p.y/l;return max(max(abs(p.x)-w*(1.-.25*t)+max(0.,p.y-l+w*2.)*.55,abs(p.z)+abs(p.x)*.35-w*.42),max(-p.y,p.y-l));}
vec2 epee(vec3 p,float l,float w){vec2 r=vec2(lame(p,l,w)*.8,8.);r=U(r,vec2(bte(p-vec3(0,-2,0),vec3(w*2.6,w*.4,w*.55),1.),9.));r=U(r,vec2(cap(p,vec3(0,-3,0),vec3(0,-l*.24,0),w*.4,w*.36),2.));return U(r,vec2(length(p-vec3(0,-l*.27,0))-w*.62,9.));}
float couronne(vec3 p,float R,float h){float a=atan(p.x,p.z);float y=h*(.45+.55*abs(cos(a*3.)));return max(max(abs(length(p.xz)-R)-R*.12,-p.y),p.y-y)*.6;}
float flamme(vec3 p,float r){p.y/=1.9;p.x+=sin(p.y*.25)*r*.15;float t=sat(p.y/r*.5+.5);return (length(vec3(p.x/(1.05-.8*t),p.y,p.z/(1.05-.8*t)))-r)*.45;}
vec2 bougie(vec3 p,float h){vec2 r=vec2(max(length(p.xz)-6.+1.2*sin(atan(p.x,p.z)*5.)*step(p.y,h*.7),max(-p.y,p.y-h)),3.);return U(r,vec2(flamme(p-vec3(0,h+11.,0),5.5),11.));}

vec2 porte(vec3 p){float t=genre;vec3 g=vec3(abs(p.x),p.yz);vec2 r=vec2(1e3,0.);bool noir=t>4.5;
 float ouv=ogv(p.xy,62.,130.);
 // l'arche, son liseré, les piliers, les marches
 float a=max(max(ogv(p.xy,97.,136.),-ouv),abs(p.z)-24.);r=U(r,vec2(max(a,-p.y),1.));
 float li=max(max(abs(ouv-5.)-5.,abs(p.z)-29.),-p.y);r=U(r,vec2(li,t==4.?9.:7.));
 float ex=max(max(abs(ogv(p.xy,97.,136.)-3.)-5.,abs(p.z)-29.),126.-p.y);r=U(r,vec2(ex,t==4.?9.:7.));
 float co=length(vec2(g.x-92.,p.z-16.))-15.+1.6*cos(atan(g.x-92.,p.z-16.)*8.);r=U(r,vec2(max(co,max(-p.y,p.y-130.))*.8,1.));
 r=U(r,vec2(min(bte(g-vec3(92,137,14),vec3(23,8,25),3.),bte(g-vec3(92,24,14),vec3(22,9,24),3.)),7.));
 r=U(r,vec2(min(bte(p-vec3(0,7,16),vec3(128,7,58),2.),bte(p-vec3(0,18,8),vec3(112,6,44),2.)),1.));
 if(t==0.||t==1.){ // herse relevée
  float bas=t==0.?96.:60.;float x=p.x-20.*round(p.x/20.);float h=max(max(length(vec2(x,p.z))-3.6,ouv),bas-p.y);h=min(h,max(max(length(vec2(p.y-bas-14.-34.*clamp(round((p.y-bas-14.)/34.),0.,4.),p.z))-3.4,ouv),bas-p.y));
  vec3 e=vec3(x,p.y-bas,p.z);h=min(h,max(cap(e,vec3(0),vec3(0,-17,0),6.5,.6),ouv));r=U(r,vec2(h*.8,8.));}
 if(t==0.){ // deux épées croisées sur un bouclier
  vec3 b=p-vec3(0,226,32);r=U(r,vec2(max(length(b*vec3(1,1,2.2))-36.,-b.z)*.5,7.));r=U(r,vec2(length(vec2(length(b.xy)-35.,b.z))-4.,9.));
  for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec3 e=b-vec3(0,0,20.+4.*s);e.xy=rot(s*.8)*e.xy;r=U(r,epee(e+vec3(0,46,0),104.,8.));}}
 if(t==1.){ // pointes, crâne cornu
  for(int i=0;i<5;i++){float f=.25+.3*float(i);vec2 c=vec2(-58.2,136.);vec2 d=vec2(sin(1.571-f*.62),cos(1.571-f*.62));vec3 b=vec3(c+d*156.,0);r=U(r,vec2(cap(g,b,b+vec3(d*34.,0),10.,.8),8.));}
  r=U(r,vec2(crane(p-vec3(0,238,34),30.),3.));r=U(r,vec2(corne(g,vec3(20,250,30),vec3(66,262,34),vec3(80,312,40),12.)*.8,7.));r=U(r,vec2(length(g-vec3(13,237,52))-5.5,11.));}
 if(t==2.){ // lierre, lanterne, feu de camp
  float l=1e3;for(int i=0;i<26;i++){float k=float(i),s=mod(k,2.)*2.-1.;float y=20.+k*9.6,x=k<13.?s*(84.+18.*hs(k)):0.;if(k>=13.){float th=(k-13.)/13.*3.;x=cos(th)*104.;y=140.+sin(th)*118.;}vec3 b=p-vec3(x,y,30.+7.*hs(k+4.));b.xy=rot(hs(k+9.)*6.)*b.xy;l=min(l,ell(b,vec3(15.,9.,5.)));}r=U(r,vec2(l*.8,10.));
  vec3 b=p-vec3(0,24,-4);float bu=min(cap(b,vec3(-30,4,8),vec3(24,12,-6),7.,6.),cap(b,vec3(30,4,8),vec3(-24,12,-6),7.,6.));r=U(r,vec2(bu,2.));r=U(r,vec2(min(flamme(b-vec3(0,38,0),21.),min(flamme(b-vec3(-19,24,4),12.),flamme(b-vec3(18,26,4),13.))),11.));
  vec3 q=p-vec3(0,176,14);r=U(r,vec2(max(abs(length(q.xy)-9.)-1.5,abs(q.z)-2.)-.5,9.));r=U(r,vec2(bte(q-vec3(0,-20,0),vec3(11,3,11),1.),9.));r=U(r,vec2(ell(q-vec3(0,-33,0),vec3(9,11,9)),11.));r=U(r,vec2(bte(q-vec3(0,-46,0),vec3(11,3,11),1.),9.));}
 if(t==3.){ // le sang coule de l'arche, un autel derrière
  float s=1e3;for(int i=0;i<9;i++){float x=-88.+22.*float(i),h=30.+64.*hs(float(i)+5.);float y=abs(x)<60.?136.+sqrt(max(0.,9900.-(abs(x)+37.)*(abs(x)+37.))):150.;s=smin(s,cap(p,vec3(x,y+18.,28),vec3(x,y-h*.5,30),8.,5.5),14.);s=min(s,length(p-vec3(x,y-h*.5-3.,30))-7.5);}r=U(r,vec2(s*.8,10.));
  vec3 b=p-vec3(0,24,-6);r=U(r,vec2(min(bte(b-vec3(0,20,0),vec3(26,20,16),3.),bte(b-vec3(0,44,0),vec3(42,6,24),2.)),7.));r=U(r,vec2(max(ell(b-vec3(0,62,0),vec3(20,16,18)),b.y-62.),9.));r=U(r,vec2(ell(b-vec3(0,62,0),vec3(17,4,15)),10.));r=U(r,bougie(b-vec3(-33,50,4),20.));r=U(r,bougie(b-vec3(33,50,4),28.));
  r=U(r,vec2(crane(p-vec3(0,246,30),22.),3.));}
 if(t==4.){ // deux battants d'or, l'or déborde
  vec3 b=g-vec3(62,0,24);b.xz=rot(-1.15)*b.xz;float v=max(max(abs(b.x+30.)-30.,abs(b.z)-4.),max(24.-p.y,p.y-168.+max(0.,-b.x)*-.5));r=U(r,vec2(v,2.));r=U(r,vec2(max(max(max(abs(b.x+30.)-32.,abs(b.z)-6.),max(22.-p.y,p.y-170.)),-max(abs(b.x+30.)-23.,abs(p.y-96.)-62.)),9.));
  float ha=max(ell(p-vec3(0,20,-6),vec3(64,62,40)),23.-p.y);r=U(r,vec2(ha,9.5));float e=1e3;for(int i=0;i<30;i++){float k=float(i),x=-58.+116.*hs(k+1.),z=-14.+70.*hs(k+31.);float y=24.+max(0.,z>34.?0.:58.*sqrt(max(0.,1.-x*x/4096.-(z+6.)*(z+6.)/1600.)));vec3 c=p-vec3(x,y,z);c.yz=rot(2.*(hs(k+61.)-.5))*c.yz;c.xy=rot(2.*(hs(k+91.)-.5))*c.xy;e=min(e,max(length(c.xz)-10.5,abs(c.y)-2.));}r=U(r,vec2(e*.8,9.));
  for(int i=0;i<3;i++){vec3 c=abs(p-vec3(i==0?-30.:i==1?6.:34.,i==1?86.:66.,18));r=U(r,vec2((max(c.x*.8+c.z*.6,c.z)+c.y*.8-11.)*.7,11.));}
  r=U(r,vec2(couronne(p-vec3(0,232,28),26.,30.),9.));r=U(r,vec2(ell(p-vec3(0,218,34),vec3(12,12,8)),11.));}
 if(noir){ // une gueule : crocs dans l'arche, yeux dans le noir
  float s=1e3;for(int i=0;i<4;i++){float x=10.+15.*float(i);float y=130.+sqrt(max(0.,9842.-(x+37.)*(x+37.)));s=min(s,cap(g,vec3(x,y+4.,8),vec3(x-2.,y-34.-8.*hs(float(i)),14),8.5,.8));}
  for(int i=0;i<3;i++){float x=16.+19.*float(i);s=min(s,cap(g,vec3(x,22,10),vec3(x-1.,46.+7.*hs(float(i)+3.),14),7.5,.8));}r=U(r,vec2(s*.85,3.));
  vec3 b=g-vec3(25,112,-6);b.xy=rot(-.42)*b.xy;r=U(r,vec2(ell(b,vec3(15,5.5,5)),11.));
  if(t==5.){r=U(r,vec2(couronne(p-vec3(0,234,18),40.,50.),9.));r=U(r,vec2(ell(p-vec3(0,246,60),vec3(8,10,6)),11.));r=U(r,vec2(corne(g,vec3(100,150,14),vec3(132,176,20),vec3(134,226,28),13.)*.8,7.));}
  else{r=U(r,vec2(crane(p-vec3(0,232,32),36.),3.));r=U(r,vec2(couronne(p-vec3(0,262,22),28.,36.),9.));r=U(r,vec2(length(g-vec3(15.5,231,54))-6.5,11.));
   r=U(r,vec2(corne(g,vec3(70,216,10),vec3(128,236,16),vec3(142,322,30),21.)*.8,7.));r=U(r,vec2(corne(g,vec3(104,120,14),vec3(138,138,20),vec3(142,184,28),13.)*.8,7.));for(int i=0;i<3;i++){float f=float(i);r=U(r,vec2(cap(g,vec3(108,44.+24.*f,20),vec3(138,60.+24.*f,30),8.,.8),7.));}}}
 return r;}

// un étage : 160 de haut, la fenêtre traverse, le jeu y met la lumière
vec2 etage(vec3 p){float t=genre-10.;float R=t<.5?122.:t<1.5?142.:160.;vec3 g=vec3(abs(p.x),p.yz);vec2 r=vec2(1e3,0.);
 float o=max(max(abs(p.z)-R*.75,g.x*.62+abs(p.z)*.785-R*.87),g.x-R);float f=ogv(p.xy-vec2(0,22),40.,42.);
 r=U(r,vec2(max(max(o,-f),max(-p.y,p.y-160.)),1.));
 float ca=max(max(abs(f-5.)-6.,p.z-R*.75-7.),max(-p.z,18.-p.y));r=U(r,vec2(ca,t>1.5?9.:7.));
 float c2=max(max(abs(p.z)-R*.75-9.,g.x*.62+abs(p.z)*.785-R*.87-9.),g.x-R-9.);r=U(r,vec2(max(c2,abs(p.y-8.)-8.),7.));r=U(r,vec2(max(c2+5.,abs(p.y-20.)-5.),1.));
 float cr=g.x-28.*round(g.x/28.);r=U(r,vec2(max(max(c2,abs(p.y-150.)-7.),abs(cr)-8.),7.));
 r=U(r,vec2(max(length(vec2(g.x-R*.63,p.z-R*.75))-9.,max(-p.y,p.y-160.)),7.));
 if(t>.5){r=U(r,vec2(corne(g,vec3(R-6.,40,20),vec3(R+30.,54,30),vec3(R+30.,120,40),15.)*.8,7.));r=U(r,vec2(corne(g,vec3(R-6.,96,20),vec3(R+16.,106,30),vec3(R+14.,146,40),9.)*.8,7.));r=U(r,vec2(crane(g-vec3(R*.63,86,R*.75+14.),17.),3.));}
 if(t>1.5){r=U(r,vec2(corne(g,vec3(52,112,R*.75),vec3(82,132,R*.75+8.),vec3(80,186,R*.75+14.),12.)*.8,3.));for(int i=0;i<3;i++){float x=34.*float(i);r=U(r,vec2(cap(g,vec3(x*.8,132,R*.75+4.),vec3(x,178.-9.*float(i),R*.75+8.),8.,.8),9.));}r=U(r,vec2(ell(p-vec3(0,137,R*.75+9.),vec3(9,11,6)),11.));}
 return r;}

vec2 autel(vec3 p){vec3 g=vec3(abs(p.x),p.yz);vec2 r=vec2(min(bte(p-vec3(0,8,0),vec3(150,8,92),3.),bte(p-vec3(0,23,0),vec3(128,8,74),3.)),7.);
 vec3 c=p-vec3(0,72,0);float k=1.-.0022*(c.y+40.)+.00005*c.y*c.y;float b=bte(vec3(c.x/k,c.y,c.z/k),vec3(92,44,48),4.);r=U(r,vec2(b*.8,1.));
 r=U(r,vec2(bte(p-vec3(0,124,0),vec3(124,11,70),4.),7.));r=U(r,vec2(max(abs(bte(p-vec3(0,124,0),vec3(125,4,71),1.))-1.5,abs(p.y-124.)-3.),9.));
 r=U(r,vec2(crane(p-vec3(0,82,48),30.),3.));r=U(r,vec2(length(g-vec3(13,81,66))-5.5,11.));r=U(r,vec2(corne(g,vec3(22,92,44),vec3(58,104,56),vec3(70,68,70),11.)*.8,3.));
 r=U(r,vec2(corne(g,vec3(112,128,40),vec3(146,146,48),vec3(138,204,50),15.)*.8,7.));r=U(r,vec2(corne(g,vec3(112,128,-46),vec3(142,146,-50),vec3(134,196,-50),13.)*.8,7.));
 // la vasque, pleine, qui déborde
 vec3 v=p-vec3(0,176,0);float va=max(abs(length(v*vec3(1,1.25,1.15))-54.)-4.,v.y-3.);r=U(r,vec2(va*.75,9.));r=U(r,vec2(cap(p,vec3(0,130,0),vec3(0,140,0),26.,13.),9.));r=U(r,vec2(max(length(v.xz*vec2(1,1.15))-52.,abs(v.y+4.)-3.),10.));
 float s=1e3;for(int i=0;i<5;i++){float x=-40.+20.*float(i);float z=sqrt(max(0.,2900.-x*x))*.87+3.;s=smin(s,cap(p,vec3(x,176,z),vec3(x*.92,152.-14.*hs(float(i)+2.),z*.86),5.5,4.),8.);}
 for(int i=0;i<7;i++){float x=-96.+32.*float(i),h=20.+52.*hs(float(i)+11.);if(abs(x)<20.)continue;s=min(s,min(cap(p,vec3(x,134,66),vec3(x,130,73),7.,6.),cap(p,vec3(x,130,73),vec3(x,130.-h,73),6.,4.)));s=min(s,length(p-vec3(x,128.-h,73))-6.5);}
 r=U(r,vec2(s*.85,10.));
 r=U(r,bougie(p-vec3(-86,134,34),34.));r=U(r,bougie(p-vec3(-68,134,48),20.));r=U(r,bougie(p-vec3(86,134,34),26.));r=U(r,bougie(p-vec3(104,30,66),30.));r=U(r,bougie(p-vec3(-112,30,64),22.));r=U(r,bougie(p-vec3(74,134,-40),44.));return r;}

vec2 cadeau(vec3 p){vec3 g=vec3(abs(p.x),p.yz);p.y-=40.;g.y-=40.;vec2 r=vec2(bte(p-vec3(0,62,0),vec3(92,58,74),5.),1.);r=U(r,vec2(bte(p-vec3(0,132,0),vec3(102,20,84),6.),2.));
 r=U(r,vec2(min(max(bte(p-vec3(0,62,0),vec3(95,60,77),5.),76.-g.x),max(max(bte(p-vec3(0,132,0),vec3(105,22,87),6.),82.-g.x),68.-abs(p.z))),9.));r=U(r,vec2(max(bte(p-vec3(0,8,0),vec3(98,9,80),3.),-g.y-40.),9.));
 float ru=min(max(bte(p-vec3(0,76,0),vec3(107,79,89),6.),abs(p.x)-17.),max(bte(p-vec3(0,76,0),vec3(107,79,89),6.),abs(p.z)-17.));r=U(r,vec2(ru,10.));
 vec3 b=g-vec3(44,182,0);b.xy=rot(.45)*b.xy;float n=max(abs(length(b.xy*vec2(.72,1.25))-28.)-6.,abs(b.z)-17.);r=U(r,vec2(n*.7-1.,10.));float q=cap(g*vec3(1,1,.7),vec3(12,160,10),vec3(66,152,60),11.,8.);r=U(r,vec2(q*.8,10.));
 vec3 c=abs(p-vec3(0,176,8));r=U(r,vec2((max(c.x*.8+c.z*.6,c.z)+c.y*.8-25.)*.7,11.));return r;}

float embleme(vec2 p,float n){vec2 g=vec2(abs(p.x),p.y);
 if(n<.5){float d=min(tri(g,vec2(8,22),vec2(44,58),vec2(42,2)),tri(g,vec2(-1,24),vec2(46,8),vec2(-1,-54)));d=min(d,tri(g,vec2(30,10),vec2(56,-14),vec2(18,-30)));return max(d,-tri(g,vec2(10,-2),vec2(32,12),vec2(26,-6)));}
 if(n<1.5){float d=min(ell(vec3(p-vec2(0,-14),0),vec3(19,26,9)),length(p-vec2(0,18))-12.);for(int i=0;i<4;i++){float f=float(i);vec2 a=vec2(8,14.-7.*f),b=vec2(38.+3.*f,44.-24.*f),c=vec2(52.-2.*f*f*.6,18.-24.*f);d=min(d,min(sg(g,a,b,4.5,4.),sg(g,b,c,4.,1.)));}return max(d,-tri(g,vec2(3,-14),vec2(9,-8),vec2(8,-20)));}
 if(n<2.5){float a=atan(p.x,p.y);a=mod(a+.5236,1.0472)-.5236;vec2 q=length(p)*vec2(abs(sin(a)),cos(a));float d=max(q.x*1.+abs(q.y-34.)*.42-10.,q.y-58.);d=min(d,sg(q,vec2(0),vec2(0,40),5.,5.));return min(d,sg(q,vec2(0,22),vec2(13,34),4.,2.5));}
 if(n<3.5){float d=max(g.x-9.+max(0.,-p.y-36.)*.5,max(-p.y-56.,p.y-22.));d=min(d,sg(g,vec2(0,24),vec2(34,30),6.,3.));d=min(d,sg(p,vec2(0,24),vec2(0,46),4.5,4.5));return min(d,length(p-vec2(0,52))-7.5);}
 if(n<4.5){float d=min(sg(g,vec2(14,-6),vec2(46,10),12.,8.),sg(g,vec2(46,10),vec2(38,56),8.,1.));d=min(d,tri(g,vec2(-1,16),vec2(28,2),vec2(-1,-54)));d=min(d,tri(g,vec2(-1,50),vec2(13,16),vec2(-1,6)));return max(d,-tri(g,vec2(7,-10),vec2(24,2),vec2(19,-14)));}
 float d=min(tri(g,vec2(-1,22),vec2(25,16),vec2(-1,-60)),min(sg(g,vec2(12,14),vec2(32,34),9.,6.),sg(g,vec2(32,34),vec2(24,64),6.,.8)));d=min(d,min(sg(g,vec2(18,8),vec2(56,20),7.,.8),min(sg(g,vec2(15,-6),vec2(48,-10),6.5,.8),sg(g,vec2(10,-20),vec2(34,-34),5.5,.8))));d=min(d,tri(g,vec2(-1,40),vec2(7,20),vec2(-1,8)));d=max(d,-tri(g,vec2(5,-4),vec2(20,9),vec2(17,-3)));return max(d,-sg(g,vec2(4,-40),vec2(6,-34),1.6,1.6));}
vec2 etendard(vec3 p){float n=genre-40.;p.y-=60.;p.z-=7.*sin(p.x*.05+1.)*sin(p.y*.022+p.x*.02);
 float bas=26.*abs(p.x)/80.+10.*no3(vec3(p.x*.12+n*7.,1.,2.))*2.+ (abs(fract(p.x/38.+.5)-.5))*22.;float d=max(abs(p.x)-80.,max(bas-p.y+10.,p.y-300.));
 d=max(d,-(length((p.xy-vec2(52.-104.*step(.5,hs(n)),74))*vec2(1.2,.7))-9.));vec2 r=vec2(max(d,abs(p.z)-4.)*.7,1.);
 r=U(r,vec2(max(max(d,abs(p.z)-6.),min(66.-abs(p.x),283.-p.y))*.7,9.));float e=embleme((p.xy-vec2(0,182))/1.02,n);r=U(r,vec2(max(e,abs(p.z)-9.)*.6,11.));return r;}
vec2 mat(vec3 p){vec3 g=vec3(abs(p.x),p.yz);vec2 r=vec2(max(length(p.xz)-7.,max(-p.y,p.y-392.)),2.);r=U(r,vec2(cap(g,vec3(0,364,8),vec3(92,364,8),7.,6.),8.));r=U(r,vec2(length(g-vec3(96,364,8))-11.,9.));r=U(r,vec2(crane(p-vec3(0,378,12),20.),3.));r=U(r,vec2(lame(p-vec3(0,392,0),44.,9.)*.8,8.));return r;}

float bosse(vec3 p){return no3(p*.02)*17.+no3(p*.05)*4.;}
vec2 mine(vec3 p){vec2 r=vec2((p.y-5.*no3(p*.05)-2.)*.8,7.);r.x=max(r.x,-p.z-150.);
 float pa=(-p.z-44.-1.*0.)*-1.;float mu=(p.z+58.-bosse(vec3(p.xy,3.))-.0006*p.x*p.x)*.55;vec2 o=vec2(p.x-70.,p.y);float tr=max(abs(o.x)-46.,o.y-84.);mu=max(mu,-max(tr,-150.-p.z));r=U(r,vec2(mu,1.));
 vec3 g=vec3(abs(o.x),p.yz);r=U(r,vec2(min(bte(g-vec3(50,44,-18),vec3(8,46,9),2.),bte(p-vec3(70,92,-16),vec3(72,9,12),2.)),2.));r=U(r,vec2(cap(g,vec3(46,62,-14),vec3(24,86,-14),5.,5.),2.));
 float z=p.z-16.*round(p.z/16.);r=U(r,vec2(max(bte(vec3(o.x,p.y-6.,z),vec3(34,2.5,4.5),1.),-p.z-140.),2.));r=U(r,vec2(max(length(vec2(g.x-20.,p.y-10.))-3.,-p.z-140.),8.));
 // le wagonnet, plein d'or
 vec3 c=p-vec3(70,0,34);float ev=1.+.006*(c.y-40.);float w=bte(vec3(c.x/ev,c.y-40.,c.z/ev),vec3(30,20,34),3.);w=max(w,-bte(vec3(c.x/ev,c.y-52.,c.z/ev),vec3(26,22,30),2.));r=U(r,vec2(w*.8,8.));r=U(r,vec2(max(abs(w-1.)-1.8,abs(c.y-58.)-3.)*.8,9.));vec3 ro=vec3(abs(c.x)-24.,c.y-17.,abs(c.z)-18.);r=U(r,vec2(max(length(ro.yz)-9.,abs(ro.x)-3.),7.));
 r=U(r,vec2(ell(c-vec3(0,56,0),vec3(29,20,33)),9.5));for(int i=0;i<16;i++){float k=float(i);vec3 e=c-vec3(-22.+44.*hs(k),64.+8.*hs(k+5.),-22.+46.*hs(k+9.));e.xy=rot(hs(k+2.)*3.)*e.xy;e.yz=rot(hs(k+3.)*3.)*e.yz;r=U(r,vec2(bte(e,vec3(7,5,5),2.),9.));}
 // filons et pépites
 for(int i=0;i<13;i++){float k=float(i);float x=-228.+36.*k+12.*hs(k),y=26.+92.*hs(k+3.);if(abs(x-70.)<76.)y=112.+16.*hs(k+3.);vec3 e=p-vec3(x,y,-56.+bosse(vec3(x,y,3.))+.0006*x*x);e.xy=rot(k)*e.xy;vec3 a=abs(e);r=U(r,vec2((max(a.x*.8+a.z*.6,a.z)+a.y*.55-9.-7.*hs(k+8.))*.7,11.));}
 for(int i=0;i<9;i++){float k=float(i);vec3 e=p-vec3(-210.+44.*k,6,20.+46.*hs(k+1.));if(abs(e.x+p.x*0.+(-210.+44.*k-70.)*0.)<900.)r=U(r,vec2(ell(e,vec3(9.+5.*hs(k),7,8)),hs(k+6.)>.45?9.:1.));}
 vec3 l=p-vec3(6,66,6);r=U(r,vec2(min(bte(l-vec3(0,12,0),vec3(8,2.5,8),1.),bte(l-vec3(0,-12,0),vec3(8,2.5,8),1.)),9.));r=U(r,vec2(ell(l,vec3(7,10,7)),11.));r=U(r,vec2(max(length(vec2(length(l.xy-vec2(0,18))-6.,l.z))-1.4,-1e3),8.));r=U(r,vec2(cap(p,vec3(6,86,6),vec3(6,92,-16),2.,2.),2.));return r;}
vec2 sanctuaire(vec3 p){vec2 r=vec2(max(p.y-3.*no3(p*.05),-p.z-150.)*.8,7.);vec3 q=p-vec3(60,0,-20);float l=length(q.xz);for(int i=0;i<3;i++){float f=float(i);r=U(r,vec2(max(l-104.+22.*f,abs(q.y-5.-9.*f)-5.)*.9,i==1?2.:1.));}
 r=U(r,vec2(max(abs(l-64.)-2.2,abs(q.y-28.6)-1.),11.));
 for(int i=0;i<7;i++){float a=-.35+.62*float(i)-.0;vec3 c=q-vec3(-cos(a)*128.,0,-sin(a)*84.);float h=i==1?64.:i==4?92.:i==6?54.:132.;float co=length(c.xz)-11.+1.1*cos(atan(c.x,c.z)*8.);r=U(r,vec2(max(co,max(-c.y,c.y-h+(h<130.?9.*no3(c*.14)+.4*c.x:0.)))*.8,2.));r=U(r,vec2(bte(c-vec3(0,6,0),vec3(16,7,16),2.),1.));if(h>130.)r=U(r,vec2(bte(c-vec3(0,h,0),vec3(17,6,17),2.),1.));}
 float ar=max(max(abs(length(q.xz*vec2(1,1.52))-128.)-9.,abs(q.y-143.)-6.),q.z+36.);r=U(r,vec2(ar*.7,1.));
 vec3 c=q-vec3(0,84,0);c.xz=rot(.5)*c.xz;vec3 a=abs(c);float hx=max(a.x*.866+a.z*.5,a.z);r=U(r,vec2(max(hx-17.,hx*.9+a.y*.52-26.)*.8,11.));for(int i=0;i<5;i++){float t=float(i)*1.2566+.4;vec3 e=q-vec3(cos(t)*42.,70.+18.*sin(t*2.),sin(t)*42.);e.xy=rot(t)*e.xy;a=abs(e);r=U(r,vec2((max(a.x*.8+a.z*.6,a.z)+a.y*.5-6.)*.75,11.));}
 for(int i=0;i<8;i++){float k=float(i),x=-232.+38.*k;if(x>-60.)x+=150.;vec3 e=p-vec3(x,4,-60.+120.*hs(k+1.));e.xy=rot(hs(k)*2.)*e.xy;r=U(r,vec2(bte(e,vec3(10.+8.*hs(k+2.),9,9),2.),1.));if(hs(k+5.)>.4){vec3 b=e-vec3(8,6,0);a=abs(b);r=U(r,vec2((max(a.x*.8+a.z*.6,a.z)+a.y*.45-8.)*.75,11.));}}
 vec3 s=p-vec3(-128,0,-46);s.xz=rot(.4)*s.xz;r=U(r,vec2(max(max(ogv(s.xy,34.,60.),-ogv(s.xy,22.,58.)),abs(s.z)-10.)*.9,1.));return r;}
vec2 tombe(vec3 c,float k){c.xy=rot((hs(k)-.5)*.42)*c.xy;c.xz=rot((hs(k+4.)-.5)*.7)*c.xz;float h=34.+22.*hs(k+1.);vec2 r;if(mod(k,3.)<.5){r=vec2(min(bte(c-vec3(0,h*.6,0),vec3(6,h*.62,5),2.),bte(c-vec3(0,h*.82,0),vec3(20,6,5),2.)),1.);}else r=vec2(max(ogv(c.xy,18.,h*.62),max(abs(c.z)-6.,-c.y-6.)),1.);return U(r,vec2(bte(c-vec3(0,2,0),vec3(24,5,11),2.),7.));}
vec2 morts(vec3 p){float so=8.*sin(p.x*.02+1.)*cos(p.z*.02)+5.*no3(p*.05);vec2 r=vec2(max(p.y-so,-p.z-160.)*.75,7.);
 for(int i=0;i<13;i++){float k=float(i);float x=-228.+37.*k+14.*hs(k+20.),z=-100.+130.*fract(k*.38+.1);vec3 c=p-vec3(x,2,z);if(abs(x-60.)<34.&&z>-60.)continue;r=U(r,tombe(c,k));}
 for(int i=0;i<7;i++){float k=float(i);vec3 c=p-vec3(-190.+62.*k+18.*hs(k+3.),66,-50.+100.*hs(k+7.));c.xy=rot(3.1416+(hs(k+1.)-.5)*.7)*c.xy;r=U(r,epee(c+vec3(0,14,0)*0.,74.,6.));}
 vec3 q=p-vec3(60,0,-4);r=U(r,vec2(ell(q,vec3(70,30,46)),7.));for(int i=0;i<9;i++){float k=float(i);vec3 c=q-vec3(-44.+88.*hs(k+1.),17.+13.*hs(k+2.)*(1.-abs(hs(k+1.)-.5)),8.+26.*hs(k+5.));c.xz=rot((hs(k)-.5)*1.4)*c.xz;r=U(r,vec2(crane(c,9.5),3.));}
 vec3 e=q-vec3(0,96,-2);e.xy=rot(3.1416+.1)*e.xy;r=U(r,epee(e*.62,74.,8.5)*vec2(1.5,1.));vec3 a=abs(q-vec3(1,92,8));r=U(r,vec2((a.x+a.y+a.z-9.)*.55,11.));
 vec3 t=p-vec3(-140,0,-70);float b=smin(cap(t,vec3(0,-4,0),vec3(6,56,0),13.,8.),cap(t,vec3(6,56,0),vec3(-8,104,0),8.,5.),6.);b=smin(b,cap(t,vec3(6,56,0),vec3(46,92,6),6.,3.),6.);b=smin(b,cap(t,vec3(-8,104,0),vec3(-46,132,4),5.,1.),5.);b=smin(b,cap(t,vec3(-8,104,0),vec3(18,142,0),4.5,1.),5.);b=smin(b,cap(t,vec3(46,92,6),vec3(78,96,8),3.,.8),4.);b=smin(b,cap(t,vec3(46,92,6),vec3(52,128,4),3.,.8),4.);b=smin(b,cap(t,vec3(2,70,0),vec3(-34,84,6),5.,1.),5.);r=U(r,vec2(b*.85,2.));
 for(int i=0;i<6;i++){float k=float(i);vec3 c=p-vec3(-200.+76.*k,12.+16.*hs(k+3.),30.*hs(k+6.));r=U(r,vec2(flamme(c,4.5+2.*hs(k)),11.));}return r;}
float eclat(vec3 e,float r){vec3 a=abs(e);return (max(a.x*.8+a.z*.6,a.z)+a.y*.45-r)*.72;}
vec2 faille(vec3 p){vec2 r=vec2(max(p.y-8.*no3(p*.05)-2.,-p.z-150.)*.75,7.);vec3 q=p-vec3(60,0,-34);
 // la déchirure, debout, bordée de roche
 float y=(q.y-80.)/86.,jag=7.*sin(q.y*.13)+4.*sin(q.y*.31+1.),w=30.*max(0.,1.-y*y),x=abs(q.x-jag),h=abs(q.y-80.)-88.;
 r=U(r,vec2(max(max(x-w,h),abs(q.z)-3.)*.5,11.));r=U(r,vec2(max(max(abs(x-w-6.)-6.-5.*no3(p*.09),h),abs(q.z-3.)-11.-5.*no3(p*.07+3.))*.45,1.));
 for(int i=0;i<10;i++){float k=float(i),sd=mod(k,2.)*2.-1.;vec3 a=q-vec3(sd*(48.+15.*k),-4,-12.+38.*hs(k));r=U(r,vec2(cap(a,vec3(0),vec3(-sd*(10.+14.*hs(k+1.)),38.+62.*hs(k+2.)*(1.-k*.05),0),13.,1.5)*.85+2.*no3(p*.12)-1.,1.));}
 for(int i=0;i<16;i++){float k=float(i),a=k*2.4,l=44.+9.*k;vec3 e=q-vec3(cos(a)*l*1.25,82.+sin(a)*min(l,62.),14.+24.*hs(k));e.xy=rot(k)*e.xy;r=U(r,vec2(eclat(e,4.+6.*hs(k+4.)),mod(k,3.)<.5?1.:11.));}
 for(int i=0;i<9;i++){float k=float(i);vec3 e=p-vec3(-222.+50.*k,10,24.+34.*hs(k+1.));e.xy=rot((hs(k)-.5)*.9)*e.xy;r=U(r,vec2(eclat(e,8.+7.*hs(k+2.)),11.));}return r;}
vec2 forge(vec3 p){vec2 r=vec2((p.y-3.*no3(p*.05))*.8,7.);r.x=max(r.x,-p.z-150.);vec3 q=p-vec3(66,0,-54);vec3 g=vec3(abs(q.x),q.yz);
 // le foyer
 float m=min(bte(q-vec3(0,56,0),vec3(76,56,32),3.),bte(q-vec3(0,128,-4),vec3(44,30,24),3.));m=max(m,-max(ogv(q.xy-vec2(0,14),38.,34.),-q.z-6.));r=U(r,vec2(m*.8,1.));r=U(r,vec2(bte(q-vec3(0,114,4),vec3(84,6,36),2.),2.));r=U(r,vec2(max(max(abs(ogv(q.xy-vec2(0,14),42.,34.))-4.,abs(q.z-33.)-4.),-p.y)*.8,8.));
 r=U(r,vec2(ell(q-vec3(0,16,16),vec3(36,14,18)),1.));for(int i=0;i<7;i++){float k=float(i);r=U(r,vec2(flamme(q-vec3(-27.+9.*k,34.+9.*sin(k*2.+1.),18.+6.*hs(k)),10.+3.*hs(k+3.)),11.));}
 // l'enclume, et la lame encore rouge
 vec3 c=p-vec3(66,0,32);r=U(r,vec2(max(length(c.xz)-20.,abs(c.y-10.)-14.),2.));r=U(r,vec2(min(bte(c-vec3(0,32,0),vec3(13,10,11),2.),bte(c-vec3(4,47,0),vec3(28,7,14),2.)),8.));r=U(r,vec2(cap(c,vec3(-20,48,0),vec3(-52,51,0),7.,1.5),8.));
 vec3 e=c-vec3(48,58,2);e.xy=rot(-1.5708)*e.xy;r=U(r,vec2(lame(e,96.,8.)*.8,11.));r=U(r,vec2(bte(e-vec3(0,-3,0),vec3(16,3,4),1.),9.));r=U(r,vec2(cap(e,vec3(0,-4,0),vec3(0,-24,0),3.4,3.),2.));
 vec3 h=c-vec3(-14,70,8);h.xy=rot(.6)*h.xy;r=U(r,vec2(bte(h,vec3(9,8,14),2.),8.));r=U(r,vec2(cap(h,vec3(0),vec3(-44,0,0),2.6,3.),2.));
 // les armes oubliées
 for(int i=0;i<8;i++){float k=float(i),x=-226.+30.*k;if(x>-50.)x+=196.;vec3 a=p-vec3(x,70.+14.*hs(k+2.),-46.+70.*hs(k+7.));a.xy=rot(3.1416+(hs(k+1.)-.5)*.8)*a.xy;r=U(r,epee(a,78.,6.5));}
 for(int i=0;i<10;i++){float k=float(i);vec3 a=p-vec3(-214.+44.*k,5,34.+26.*hs(k));a.xz=rot(k)*a.xz;r=U(r,vec2(ell(a,vec3(11,7,8)),hs(k+3.)>.6?11.:1.));}return r;}
vec2 temple(vec3 p){vec2 r=vec2(max(p.y-2.*no3(p*.05),-p.z-160.)*.85,7.);vec3 q=p-vec3(60,0,-46);vec3 g=vec3(abs(q.x),q.yz);
 for(int i=0;i<4;i++){float f=float(i);r=U(r,vec2(bte(q-vec3(0,4.+8.*f,0),vec3(132.-9.*f,4,62.-9.*f),1.),mod(f,2.)<.5?1.:2.));}
 for(int i=0;i<3;i++){vec3 c=g-vec3(20.+37.*float(i),32,16);r=U(r,vec2(max(length(c.xz)-8.5+.9*cos(atan(c.x,c.z)*8.),abs(c.y-36.)-36.)*.85,2.));r=U(r,vec2(min(bte(c-vec3(0,3,0),vec3(12,3,12),1.),bte(c-vec3(0,72,0),vec3(12,4,12),1.)),9.));}
 r=U(r,vec2(bte(q-vec3(0,70,-24),vec3(98,40,8),1.),1.));r=U(r,vec2(bte(q-vec3(0,112,0),vec3(112,6,28),1.),1.));float t=tri(q.xy,vec2(-114,118),vec2(114,118),vec2(0,166));r=U(r,vec2(max(t,abs(q.z)-26.)*.8,1.));r=U(r,vec2(max(abs(t)-3.,abs(q.z)-29.)*.8,9.));
 // le soleil au fronton, la porte de lumière
 r=U(r,vec2(max(length(q.xy-vec2(0,137))-11.,abs(q.z)-31.),11.));for(int i=0;i<8;i++){vec3 e=q-vec3(0,137,28);e.xy=rot(float(i)*.7854)*e.xy;r=U(r,vec2(cap(e,vec3(0,13,0),vec3(0,22,0),2.6,.6),9.));}
 r=U(r,vec2(max(ogv(q.xy-vec2(0,32),11.,42.),abs(q.z+12.)-6.)*.8,11.));
 // six flammes, une par dieu
 for(int i=0;i<3;i++){vec3 c=g-vec3(58.+48.*float(i),0,80.-22.*float(i));float h=26.+8.*float(i);r=U(r,vec2(cap(c,vec3(0),vec3(0,h,0),6.,3.5),2.));r=U(r,vec2(ell(c-vec3(0,h+4.,0),vec3(12,6,12)),9.));r=U(r,vec2(flamme(c-vec3(0,h+20.,0),8.5),11.));}
 for(int i=0;i<7;i++){float k=float(i),x=-236.+32.*k;if(x>-90.)x+=290.;vec3 a=p-vec3(x,4,-90.+70.*hs(k+1.));float h=30.+90.*hs(k+3.);r=U(r,vec2(max(length(a.xz)-10.+cos(atan(a.x,a.z)*8.),max(-a.y,a.y-h+9.*no3(a*.14)+.4*a.x))*.8,2.));}return r;}
vec2 map(vec3 w){vec3 p=repere(w);if(genre<9.)return porte(p);if(genre<19.)return etage(p);if(genre<29.)return autel(p);if(genre<39.)return cadeau(p);if(genre<45.5)return etendard(p);if(genre<49.)return mat(p);if(genre<50.5)return mine(p);if(genre<51.5)return sanctuaire(p);if(genre<52.5)return morts(p);if(genre<53.5)return faille(p);if(genre<54.5)return forge(p);return temple(p);}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<60;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,14.);if(t>260.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+7.*float(i);o+=(h-map(p+n*h).x)/60.*s;s*=.72;}return sat(1.-1.1*o);}

void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);float t=0.;vec2 h;bool ok=false;vec3 rd=vec3(0,0,-1);
 for(int i=0;i<420;i++){h=map(vec3(q,360.)+rd*t);if(h.x<.12){ok=true;break;}t+=h.x*.78;if(t>800.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 w=vec3(q,360.)+rd*t,p=repere(w);float m=floor(h.y);vec3 n=norm(w,.8);
 vec3 l=normalize(vec3(.5,-.75,.7));float key=dot(n,l),sh=key>0.?ombre(w+n*1.2,l):0.,A=ao(w,n),li=0.;float sp=pow(max(dot(reflect(rd,n),l),0.),9.)*sh;
 if(genre<19.&&m==1.){ // joints de pierre : assises droites, claveaux dans l'arche
  bool arc=genre<9.&&p.y>136.;float u,v;if(arc){vec2 c=vec2(abs(p.x)+48.,p.y-136.);u=atan(c.y,c.x)*9.;v=length(c)-120.;if(abs(fract(u)-.5)<.03)li=1.;}
  else{float as=genre<9.?27.:26.;v=p.y/as;float r=floor(v);u=(p.x+p.z)/(genre<9.?40.:46.)+.5*mod(r,2.)+.2*hs(r);if(abs(fract(v)-.5)>.468)li=1.;if(abs(fract(u)-.5)<.018)li=1.;}
  if(no3(p*.09)>.74&&abs(no3(p*.16+4.)-.5)<.03)li=1.;}
 if(genre>19.&&genre<29.&&(m==1.||m==7.)){if(abs(no3(p*.03+2.)-.5)<.008)li=1.;}
 if(genre>39.&&genre<45.5&&m==1.){if(abs(sin(p.x*.045+sin(p.y*.02)*.6))<.025&&p.y<220.)li=1.;}
 if(genre>49.&&(m==1.||m==7.)){if(abs(no3(p*.045+2.)-.5)<.014)li=1.;}
 if(m==2.&&genre!=51.){if(abs(sin((p.x+p.z)*.16+sin(p.y*.05)))<.05&&sin(p.y*.09)>-.2)li=1.;}
 if(h.y==9.5){vec2 g=fract(p.xy/13.+vec2(.5*mod(floor(p.y/13.),2.),0.))-.5;if(abs(length(g)-.42)<.05)li=1.;}
 if(genre>39.&&genre<45.5&&m!=9.)sp=0.;
 o2=vec4(li,sp,m==9.?.5-.5*n.y:.5,0.);if(m==11.){A=1.;key=max(key,0.)*.55+.02;sh=1.;}
 o0=vec4(n,-w.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);}
