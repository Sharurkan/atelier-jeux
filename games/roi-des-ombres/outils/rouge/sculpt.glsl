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
float corne(vec3 q,vec3 a,vec3 m,vec3 b,float w){float d=1e3;vec3 u=a;for(int i=1;i<=5;i++){float t=float(i)/5.;vec3 v=mix(mix(a,m,t),mix(m,b,t),t);d=min(d,cone(q,u,v,mix(w,.5,t-.2),mix(w,.5,t)));u=v;}return d;}
// repère : x vers l'arrière, y vers le bas (sol à 0), z vers nous
vec3 enBete(vec3 c){c.yz=rot(-.08)*c.yz;c.xz=rot(-.52)*c.xz;return c;}
const vec3 BA=vec3(16,-150,0);
vec3 leve(vec3 p){p.x+=22.*pose;p.xy=BA.xy+rot(-.15*pose)*(p.xy-BA.xy);return p;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float dents(float a,float n){return abs(fract(a*n)-.5)*2.;}
vec3 M(vec3 a,vec3 b){return mix(a,b,pose);}
// main de fer griffue, autour d'un manche ou tendue
vec2 griffes(vec3 h,vec3 w,vec3 dir,vec3 bas,float pt,float serre){if(length(h-w-dir*18.)>60.)return vec2(length(h-w-dir*18.)-48.,pt*20.+9.);vec3 l=normalize(cross(dir,bas));float d=ell(h-w-dir*6.,vec3(12,10,12));
 for(int i=0;i<4;i++){float k=float(i)-1.5;vec3 a=w+dir*12.+l*k*6.4-bas*3.,m=a+dir*mix(17.,9.,serre)+l*k*3.5*(1.-serre)-bas*mix(7.,3.,serre),b=m+dir*mix(12.,1.,serre)+bas*mix(9.,13.,serre)+l*k*2.*(1.-serre),c=b+dir*mix(9.,-9.,serre)+bas*mix(16.,7.,serre);d=min(d,min(cone(h,a,m,5.2,4.4),cone(h,m,b,4.6,3.6)));d=min(d,cone(h,b,c,3.7,.4));}
 vec3 a=w+dir*3.+l*10.,m=a+dir*12.+l*9.+bas*6.;d=min(d,min(cone(h,a,m,5.,4.),cone(h,m,m+dir*12.+bas*13.,4.,.4)));return vec2(d,pt*20.+9.);}
// épée géante : m la main, dir vers la pointe. a : le long, travers, épaisseur
vec3 enEpee(vec3 p,vec3 m,vec3 dir,vec3 haut){vec3 w=p-m;haut=normalize(haut-dir*dot(haut,dir));return vec3(dot(w,dir),dot(w,haut),dot(w,cross(dir,haut)));}
vec2 epee(vec3 a){float b=length(a-vec3(74,0,0))-140.;if(b>20.)return vec2(b,201.);float y=abs(a.y),w=mix(19.,14.,sat((a.x-20.)/110.));w=min(w,(192.-a.x)*.40);w-=3.*step(40.,a.x)*step(a.x,46.);
 float f=max(max(y-w,18.-a.x),abs(a.z)-1.-3.4*sat((w-y)/9.))*.8;vec2 r=vec2(f,201.);
 float g=corne(vec3(a.x,y,a.z),vec3(14,0,0),vec3(10,26,0),vec3(32,42,0),7.5);g=min(g,ell(a-vec3(15,0,0),vec3(9,11,7.5)));g=min(g,length(a-vec3(-30,0,0))-7.5);g=min(g,cone(a,vec3(-34,0,0),vec3(-48,0,0),5.,.5));r=U(r,vec2(g,202.));{float x=a.x+(y-w)*1.25,u=fract(x*.034+step(0.,a.y)*.45),h=.65+.35*sin(floor(x*.034+step(0.,a.y)*.45)*2.4);float e=y-w-2.5-15.*h*pow(1.-u,1.6)*smoothstep(0.,.1,u)*smoothstep(190.,150.,a.x);e=max(max(e*.5,30.-a.x),max(a.x-188.,abs(a.z+1.)-1.6));r=U(r,vec2(e*.8,213.));}return U(r,vec2(cone(a,vec3(-28,0,0),vec3(12,0,0),4.4,4.8),210.));}
vec2 bras(vec3 h,vec3 e,vec3 c,vec3 m,float pt){vec3 v=normalize(m-c),v0=normalize(c-e);float L=length(m-c),t=dot(h-c,v),t0=dot(h-e,v0),L0=length(c-e);float d=cone(h,e,c,12.5,10.);vec2 r=vec2(d,pt*20.+1.);r=U(r,vec2(max(cone(h,e,c,14.,11.5),abs(t0-L0*.62)-2.),pt*20.+2.));
 d=max(cone(h,c,m,16.,9.5),max(4.-t,t-L*.9));vec3 o=normalize(c-(e+m)*.5);d=min(d,ell(h-c,vec3(12,12,12)));d=min(d,corne(h,c+o*4.,c+o*18.,c-v*26.+o*26.,8.));r=U(r,vec2(d,pt*20.+9.));
 r=U(r,vec2(max(cone(h,c,m,17.6,11.),abs(t-7.)-2.6),pt*20.+2.));return U(r,vec2(max(cone(h,c,m,17.6,11.4),abs(t-L*.84)-2.2),pt*20.+2.));}
vec3 enCasque(vec3 h){vec3 g=h-vec3(-16,-290,0);g.xz=rot(-.36)*g.xz;g.xy=rot(-.05)*g.xy;return g/1.1;}
vec3 lame(vec3 h){return enEpee(h,M(vec3(-86,-196,-18),vec3(-104,-226,-26)),normalize(M(vec3(.03,1,0),vec3(-.80,.60,-.04))),M(vec3(.89,0,.45),vec3(-.60,-.80,0)));}
// parties : 1 buste 2 casque 3 crinière 5 jambe proche 6 jambe du fond 7 étoffe 8 bras proche 9 bras du fond 10 épée 11 épaulières 12 tassettes
vec2 map(vec3 cc){vec3 p=enBete(cc),h=leve(p),q=vec3(h.xy,abs(h.z));vec2 r=vec2(1e3,0.);float d;
 // taille fine, plastron bombé à arête, gorgerin
 d=cone(h,vec3(16,-152,0),vec3(4,-194,0),22.,24.);r=vec2(d,21.);
 vec3 k=h-vec3(-2,-222,0);d=ell(k,vec3(37,39,50));d=smin(d,ell(vec3(k.xy,abs(k.z))-vec3(-14,-8,20),vec3(28,24,26)),5.);d=smin(d,cone(k,vec3(-30,-18,0),vec3(-26,24,0),7.,5.),7.);d=max(d,k.y-27.+.10*abs(k.z)-.25*k.x*-.4);r=U(r,vec2(d,29.));
 for(int i=0;i<3;i++){float n=float(i);d=max(cone(h,vec3(16,-150,0),vec3(4,-196,0),25.5,28.),abs(h.y+190.-13.*n+.12*h.x)-4.3);r=U(r,vec2(d,29.));}
 d=max(cone(h,vec3(-4,-246,0),vec3(-12,-272,0),23.,18.),abs(h.y+258.)-9.);r=U(r,vec2(d,29.));r=U(r,vec2(max(cone(h,vec3(-4,-246,0),vec3(-12,-272,0),24.6,19.6),abs(h.y+266.)-2.6),22.));
 // casque effilé, cimier en couronne
 vec3 g=enCasque(h),gq=vec3(g.xy,abs(g.z));d=ell(g,vec3(23,26,20));d=smin(d,cone(g,vec3(-6,3,0),vec3(-25,23,0),17.,5.),7.);d=smin(d,cone(gq,vec3(-2,8,12),vec3(-10,24,9),9.,5.),5.);d=max(d,g.y-25.-.25*g.x);d=min(d,corne(g,vec3(-24,16,0),vec3(-25,-24,0),vec3(6,-40,0),4.6));
 float oe=max(abs(g.y-1.+.40*(gq.z-9.))-2.9,max(3.2-gq.z,max(g.x+3.,-40.-g.x))),d0=d;float fe=max(abs(gq.z-3.6-.0*g.y)-1.2,max(abs(g.y-13.)-8.,g.x+8.));d=max(d,-max(min(oe,fe),-d0-5.));
 r=U(r,vec2(d,49.));r=U(r,vec2(d0+3.4,52.));r=U(r,vec2(max(oe+.9,d0+1.8),53.));
 d=corne(gq,vec3(-4,-12,17),vec3(6,-42,40),vec3(66,-60,36),8.);d=min(d,corne(gq,vec3(6,-2,19),vec3(22,-12,34),vec3(58,-22,36),6.));d=min(d,corne(g,vec3(-22,-6,0),vec3(-16,-44,0),vec3(26,-52,0),6.));r=U(r,vec2(d*1.05,49.));
 r=U(r,vec2(max(ell(g,vec3(24.4,27.4,21.4)),abs(g.y+13.+.18*g.x)-1.7),42.));
 // longue crinière de feu
 {float f=1e3;for(int i=0;i<9;i++){float n=float(i),s=n/8.;vec3 a=vec3(-4.+14.*s,-314.+30.*s,7.*sin(n*2.3)),b=a+vec3(56.+12.*sin(n*1.7),-44.+46.*s-12.*pose,16.*sin(n*2.1)),c=a+vec3(122.+26.*sin(n*1.9)-24.*s+12.*pose,-14.+104.*s+16.*sin(n*2.6)-44.*pose,24.*sin(n*2.7));f=smin(f,corne(h,a,b,c,15.),5.);}r=U(r,vec2(f,73.));}
 // épaulières : deux plaques tranchantes, une aile dressée, le feu derrière
 {float e=1e3,o=1e3;for(int i=0;i<2;i++){float n=float(i);vec3 c=vec3(4.+3.*n,-240.+23.*n,58.+9.*n),R=vec3(42.-7.*n,27.-4.*n,34.-5.*n);vec3 w=q-c;float co=w.y-5.-.16*abs(w.x)+13.*exp(-w.x*w.x/90.)*-1.;co=max(co,-w.y-22.-.45*w.z);float x=max(ell(w,R),co);e=min(e,x);o=min(o,max(ell(w,R+1.8),abs(co+2.)-2.1));}
  e=min(e,corne(q,vec3(-12,-252,66),vec3(-10,-290,98),vec3(22,-330,96),15.));e=min(e,corne(q,vec3(12,-250,70),vec3(30,-276,104),vec3(66,-304,106),13.));e=min(e,corne(q,vec3(32,-236,70),vec3(58,-246,100),vec3(96,-254,100),11.));r=U(r,vec2(e,229.));r=U(r,vec2(o,222.));
  float f=1e3;for(int i=0;i<4;i++){float n=float(i);vec3 a=vec3(24.+7.*n,-244.+9.*n,50.+5.*n);f=min(f,corne(q,a,a+vec3(26.+4.*n,-22.+3.*n,8.*sin(n*2.)),a+vec3(44.+13.*n+12.*pose,-58.+15.*n,10.*sin(n*2.6)),12.));}r=U(r,vec2(f,73.));}
 // bassin, tassettes en pointe, étoffe
 r=U(r,vec2(ell(h-vec3(16,-146,0),vec3(26,17,29)),241.));for(int i=0;i<3;i++){float n=float(i);vec3 a=vec3(-2.+18.*n,-150,27.+5.*sin(n*1.6)),b=a+vec3(-10.+14.*n,66.-7.*n,20);vec3 x=vec3(h.xy,abs(h.z)),v=normalize(b-a);float t=dot(x-a,v)/length(b-a);vec3 w=x-a-v*dot(x-a,v);vec3 no=normalize(vec3(-.35+.45*n,-.15,.9));float e=dot(w,no);w-=no*e;float la=13.*sqrt(sat(1.05-t))*smoothstep(-.12,.1,t)+1.;float y=length(w);d=max(max(y-la,abs(e+.02*y*y)-2.6),max(-t*70.-8.,(t-1.)*70.))*.8;r=U(r,vec2(d,y>la-2.8?242.:249.));}
 d=max(ell(h-vec3(16,-148,0),vec3(28.5,20,31.5)),abs(h.y+153.)-3.8);r=U(r,vec2(d,242.));r=U(r,vec2(ell(h-vec3(-12,-152,2),vec3(5,9,8)),253.));
 {float u=sat((p.y+146.)/120.),bo=max(abs(p.z)-15.+3.*u,max(-p.y-146.,p.y+30.-22.*dents(p.z*.06+.3,1.)));r=U(r,vec2(max(abs(p.x+14.+8.*u-20.*pose*u-3.*sin(p.z*.25)*u)-2.2,bo)*.65,147.));
  u=sat((h.y+252.)/236.);float xs=30.+92.*pow(u,1.35)+34.*pose*u+12.*sin(h.z*.10+u*4.)*u-.003*h.z*h.z*u;bo=max(abs(h.z)-40.-44.*u,max(-h.y-254.,h.y+20.-26.*dents(h.z*.030+.2,1.)-7.*sin(h.z*.31)));r=U(r,vec2(max(abs(h.x-xs)-2.4,bo)*.55,147.));}
 // jambes longues
 for(int i=0;i<2;i++){bool pr=i==0;float z=pr?1.:-1.,pt=pr?5.:6.;vec3 a=pr?M(vec3(34,-16,38),vec3(74,-20,38)):M(vec3(-34,-14,-28),vec3(-66,-14,-28)),n=pr?M(vec3(10,-80,44),vec3(26,-78,46)):M(vec3(-28,-84,-32),vec3(-58,-82,-34)),c=vec3(16,-148,z*20.);vec3 v=normalize(a-n),v0=normalize(n-c);float t=dot(p-n,v),t0=dot(p-c,v0),L0=length(n-c);
  r=U(r,vec2(cone(p,c,n,19.,12.5),pt*20.+1.));float j=max(cone(p,n,a,14.5,8.5),4.-t);j=min(j,max(cone(p,c,n,21.,14.5),L0*.42-t0));vec3 o=normalize(n-(c+a)*.5);j=min(j,ell(p-n,vec3(14,14,14)));j=min(j,corne(p,n+o*8.,n+o*20.,n-v*26.+o*22.,8.5));vec3 f=a+vec3(-6,7,0);j=min(j,ell(p-f,vec3(15,10,11)));for(int k=0;k<3;k++){float u=float(k);j=min(j,ell(p-f-vec3(-7.-8.*u,1.+1.6*u,z*u),vec3(11.-u,9.-1.6*u,11.-1.7*u)));}j=min(j,corne(p,f+vec3(-22,4,z*2.),f+vec3(-31,4,z*3.),f+vec3(-37,8,z*3.),6.));j=max(j,p.y);r=U(r,vec2(j,pt*20.+9.));
  r=U(r,vec2(max(cone(p,n,a,16.2,10.),min(abs(t-9.)-2.6,abs(t-54.)-2.2)),pt*20.+2.));r=U(r,vec2(max(cone(p,c,n,21.4,15.),abs(t0-L0*.68)-2.2),pt*20.+2.));}
 // bras, épée
 {vec3 c=M(vec3(34,-196,82),vec3(52,-206,92)),m=M(vec3(16,-146,98),vec3(96,-176,104));r=U(r,bras(h,vec3(4,-236,52),c,m,8.));r=U(r,griffes(h,m,normalize(m-c),normalize(M(vec3(-.9,.2,-.2),vec3(-.2,1,0))),8.,.35));
  c=M(vec3(-40,-206,-62),vec3(-58,-220,-68));m=M(vec3(-86,-196,-18),vec3(-104,-226,-26));r=U(r,bras(h,vec3(-6,-236,-50),c,m,9.));vec3 a=lame(h);r=U(r,vec2(min(ell(a-vec3(-8,0,0),vec3(13,10,10)),1e3),189.));for(int i=0;i<4;i++){float x=-16.+5.6*float(i);r=U(r,vec2(min(cone(a,vec3(x,-8,5),vec3(x,7,7),4.3,4.),cone(a,vec3(x,7,7),vec3(x,8,-4),4.,3.4)),189.));}r=U(r,epee(a));}
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<46;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>170.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<380;i++){h=map(vec3(q,290.)+rd*t);if(h.x<.1){ok=true;break;}t+=h.x*.65;if(t>600.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,290.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,.6);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.5,l):0.,A=ao(p,n),li=0.,w=0.;vec3 b=enBete(p),c=leve(b);
 // fissures de braise du plastron
 if(pt==1.&&m==9.&&c.y<-194.&&c.y>-250.&&c.x<16.){float z=c.z-3.,y=c.y+222.,k=abs(fract(y*.075)-.5)*2.;float f=abs(z-7.*(k-.5)),la=4.2*sat((26.-abs(y+1.))/22.);float bz=abs(y+8.+.55*abs(z)-3.*(abs(fract(z*.11)-.5)*2.)),lb=2.8*sat((27.-abs(z))/20.);float e=max(la-f,lb-bz);if(e>0.){m=13.;w=e>2.2?.0:e>1.?.134:.2;}else if(e>-1.4&&abs(y)<27.&&abs(z)<29.)m=12.;}
 if(pt==11.&&m==9.&&abs(fract((c.x-4.)*.05+.5)-.5)<.03&&c.y>-262.)li=1.;
 if(pt==2.&&m==9.){vec3 g=enCasque(c);if(abs(g.y+6.+.25*g.x-.02*g.z*g.z)<.55&&g.x<4.)li=1.;}
 if(pt==10.&&m==1.){vec3 a=lame(c);float y=abs(a.y);if(y<2.3&&a.x>26.&&a.x<146.){m=13.;w=y<.9?.0:.134;}else if(y<3.6&&a.x>26.&&a.x<150.)m=12.;else if(a.x>52.&&a.x<140.&&abs(fract(a.x*.05)-.5)<.05&&y<8.)li=1.;}
 if(pt==7.){key=max(key,0.)+.32*step(.1,sin(c.z*.15+c.y*.018));sh=max(sh,.75);A=max(A,.6);if(abs(fract(c.z*.034+.1*sin(c.y*.04))-.5)<.024)li=1.;}
 if(m==13.&&pt==10.){float y=abs(lame(c).y);if(y>9.)w=y<17.?.0:y<22.?.134:.2;}if(m==13.&&pt==3.)w=n.z>.955?.0:n.z>.80?.134:.2;if(m==13.&&pt==2.)w=n.z>.6?.0:.134;if(m==13.&&pt==12.)w=n.z>.9?.0:.2;
 key*=.92;if(m==2.||m==9.)key/=.92;if(pt==9.||pt==6.)key*=.88;
 float sp=pow(max(dot(reflect(vec3(0,0,-1),n),l),0.),14.)*sh;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=vec4(li,sp,m==9.?.5-.5*n.y:.5,w);}
