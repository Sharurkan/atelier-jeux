#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
uniform vec2 R;uniform vec4 vue;uniform float pose;
#define sat(x) clamp(x,0.,1.)
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba),rr=r1-r2,a2=l2-rr*rr,il=1./l2;vec3 pa=p-a;float y=dot(pa,ba),z=y-l2;vec3 q=pa*l2-ba*y;float x2=dot(q,q),y2=y*y*l2,z2=z*z*l2,k=sign(rr)*rr*rr*x2;if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il-r1;return(sqrt(x2*a2*il)+y*rr)*il-r1;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 main4(vec3 h,vec3 w,vec3 dir,vec3 bas,float pt){if(length(h-w-dir*22.)>62.)return vec2(length(h-w-dir*22.)-50.,pt*20.+1.);vec3 l=normalize(cross(dir,bas));float d=ell(h-w-dir*8.,vec3(12,8,10)),g=1e3;
 for(int i=0;i<5;i++){float k=float(i)-1.5;bool po=i==4;vec3 a=po?w+dir*4.+l*8.:w+dir*14.+l*k*5.2,m=po?a+dir*14.+l*11.+bas*5.:a+dir*(20.-abs(k)*1.5)+l*k*2.6-bas*5.,b=po?m+dir*9.+bas*9.:m+dir*13.+l*k*1.2+bas*13.,c=b+dir*3.+bas*17.;
  d=smin(d,min(cone(h,a,m,4.4,3.5),cone(h,m,b,3.7,2.8)),2.);g=min(g,cone(h,b-bas*1.,c,3.3,.4));}
 return vec2(min(d,g),pt*20.+8.);}
float bte(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cyl(vec3 p,float r,float l){vec2 d=vec2(length(p.xy)-r,abs(p.z)-l);return length(max(d,0.))+min(max(d.x,d.y),0.);} // couché, selon z
vec3 enBete(vec3 c){c.yz=rot(-.12)*c.yz;c.xz=rot(-.58)*c.xz;return c;}
const vec3 LA=vec3(-104,-104,50);
float lame(vec3 p,float l,float w){return max(bte(p-vec3(0,-l*.5,0),vec3(w,l*.5,2.6),1.),(abs(p.x)*.9-p.y-l)*.7);}
// 1 robe 2 capuche 3 vide 4 yeux 5 sac 6 rouleaux 7 lanterne 8-9 mains 10 pèlerine 11 lames 12 fioles
vec2 map(vec3 cc){vec3 p=enBete(cc),q=vec3(p.xy,abs(p.z));vec2 r=vec2(1e3,0.);
 float an=atan(p.z,p.x-12.);
 // robe à plis, ourlet déchiré
 float b=cone(p,vec3(6,-170,0),vec3(14,-20,0),26.,60.);b+=3.2*sin(an*9.+p.y*.02)*smoothstep(-150.,-40.,p.y);
 b=max(b,p.y+16.-13.*abs(sin(an*4.5+.6))-6.*sin(an*11.));r=U(r,vec2(b*.8,21.));
 r=U(r,vec2(max(abs(b+0.)-3.,abs(p.y+98.-.10*p.x)-5.),29.)); // ceinture
 // pèlerine sur les épaules, pointes devant
 float m=cone(p,vec3(-10,-196,0),vec3(4,-150,0),25.,49.);m+=2.4*sin(an*7.)*smoothstep(-190.,-140.,p.y);m=max(m,p.y+128.-12.*abs(sin(an*3.5)));r=U(r,vec2(m*.82,202.));
 // capuche : pointe tombante, ouverture sur le vide
 vec3 h=p-vec3(-30,-220,0);float c=ell(h,vec3(34,38,33));c=smin(c,cone(h,vec3(8,-22,0),vec3(34,-34,0),18.,9.),12.);c=smin(c,cone(h,vec3(34,-34,0),vec3(52,-14,0),9.,2.),7.);c=smin(c,ell(h-vec3(8,24,0),vec3(28,18,32)),12.);
 float tr=ell(h-vec3(-32,5,0),vec3(27,29,24));r=U(r,vec2(max(c,-tr),42.));
 r=U(r,vec2(max(max(abs(c-.5)-2.4,abs(tr-1.)-3.2),h.x-4.),49.));
 r=U(r,vec2(length(h-vec3(-3,3,0))-25.,72.));
 vec3 y=vec3(h.x+25.,h.y-1.,abs(h.z)-10.);y.zy=rot(.38)*y.zy;r=U(r,vec2((length(vec3(y.x,y.y*1.9,y.z*.95))-5.6)*.6,84.));
 // agrafe d'or
 r=U(r,vec2(ell(p-vec3(-46,-182,0),vec3(6,10,10)),49.));
 // le sac : cuir, rabat, sangles d'or
 vec3 s=p-vec3(66,-160,0);s.xy=rot(.08)*s.xy;float sa=bte(s,vec3(32,56,48),14.);r=U(r,vec2(sa,110.));
 r=U(r,vec2(max(bte(s-vec3(2,-30,0),vec3(35,30,51),14.),s.y+6.-8.*cos(s.z*.06)),102.));
 r=U(r,vec2(max(bte(s,vec3(37,60,53),14.),abs(abs(s.z)-26.)-4.5),109.));
 r=U(r,vec2(bte(vec3(s.x-36.,s.y+2.,abs(s.z)-26.),vec3(4,7,8),2.),109.));
 // couverture roulée, parchemins
 vec3 k=p-vec3(58,-236,0);r=U(r,vec2(cyl(k,17.,54.),122.));r=U(r,vec2(max(cyl(k,19.,53.),abs(abs(k.z)-30.)-4.),129.));
 {vec3 g=p-vec3(86,-226,34);g.xy=rot(.3)*g.xy;g=g.xzy;r=U(r,vec2(cyl(g,7.,30.),123.));}
 // armes qui dépassent
 {vec3 g=p-vec3(70,-214,-18);g.xy=rot(-.42)*g.xy;r=U(r,vec2(lame(g-vec3(0,-14,0),84.,8.),227.));r=U(r,vec2(min(bte(g-vec3(0,-14,0),vec3(18,4,5),2.),bte(g,vec3(3.5,16,3.5),1.)),229.));}
 {vec3 g=p-vec3(64,-216,22);g.xy=rot(-.12)*g.xy;r=U(r,vec2(bte(g-vec3(0,-34,0),vec3(3.2,48,3.2),2.),222.));vec3 u=g-vec3(0,-78,0);float ha=max(length(vec2(u.x,u.y))-27.,abs(u.z)-3.);ha=max(ha,-(length(vec2(u.x,u.y+22.))-19.));ha=max(ha,-(length(vec2(u.x,u.y-24.))-17.));r=U(r,vec2(ha*.8,227.));r=U(r,vec2(length(g-vec3(0,-84,0))-6.,229.));}
 // fioles à la ceinture
 for(int i=0;i<2;i++){vec3 g=p-(i==0?vec3(-24,-82,46):vec3(6,-78,57));r=U(r,vec2(length(g)-(i==0?10.:8.5),251.));r=U(r,vec2(bte(g-vec3(0,-12,0),vec3(3.5,5,3.5),1.),249.));}
 // bras : la lanterne devant, la main ouverte au fond
 vec3 e1=vec3(-8,-176,34),c1=vec3(-34,-140,56),w1=vec3(-86,-160,50),e2=vec3(-14,-176,-32),c2=vec3(-46,-136,-46),w2=vec3(-92,-134,-34);
 for(int i=0;i<2;i++){vec3 e=i==0?e1:e2,co=i==0?c1:c2,w=i==0?w1:w2;float a=smin(cone(p,e,co,15.,15.),cone(p,co,mix(co,w,.72),14.,21.),6.);a=smin(a,cone(p,mix(co,w,.4)+vec3(4,8,0),mix(co,w,.5)+vec3(10,36,0),13.,3.),8.);vec3 u=normalize(w-co);a=max(a,dot(p-mix(co,w,.72),u)-1.);float cr=cone(p,mix(co,w,.35),w,8.,20.);r=U(r,vec2(max(a,-cr),i==0?162.:182.));
  r=U(r,vec2(max(max(abs(a)-2.6,abs(dot(p-mix(co,w,.72),u)+2.)-3.5),-cr),i==0?169.:189.));
  r=U(r,vec2(cone(p,co,w,5.,4.2),i==0?168.:188.));}
 r=U(r,main4(p,w1,normalize(vec3(-1,.25,0)),normalize(vec3(.1,1.,-.1)),8.));
 r=U(r,main4(p,w2,normalize(vec3(-1,-.18,.1)),normalize(vec3(.15,-1.,.05)),9.));
 // pièce d'or qui flotte dans la main ouverte
 {vec3 g=p-vec3(-114,-172,-30);g.xz=rot(.5)*g.xz;float d=max(length(g.xy)-13.,abs(g.z)-3.);r=U(r,vec2(d,189.));}
 // lanterne
 vec3 l=p-LA;float to=length(vec2(length(l.xy-vec2(0,-46))-8.,l.z))-2.2;to=min(to,max(ell(l-vec3(0,-24,0),vec3(21,14,21)),l.y+22.));to=min(to,cyl(l.xzy-vec3(0,0,-21),21.,2.5));to=min(to,cyl(l.xzy-vec3(0,0,24),21.,4.));to=min(to,cyl(l.xzy-vec3(0,0,30),13.,4.));
 {vec3 g=l;float a=atan(g.z,g.x);a=mod(a+.3927,1.5708)-.7854+.3927;for(int i=0;i<6;i++){float t=float(i)*1.0472+.3;to=min(to,cone(l,vec3(18.*cos(t),-21,18.*sin(t)),vec3(18.*cos(t),22,18.*sin(t)),1.9,1.9));}}
 r=U(r,vec2(to,149.));
 float fl=smin(ell(l-vec3(0,8,0),vec3(10,12,10)),cone(l,vec3(0,2,0),vec3(3,-17,0),7.,.8),6.);r=U(r,vec2(fl,153.));
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<60;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,16.);if(t>170.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+8.*float(i);o+=(h-map(p+n*h).x)/70.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);vec3 rd=vec3(0,0,-1);float t=0.;vec2 h;bool ok=false;
 for(int i=0;i<360;i++){h=map(vec3(q,260.)+rd*t);if(h.x<.1){ok=true;break;}t+=h.x*.7;if(t>520.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,260.)+rd*t,b=enBete(p);float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,.8);
 vec3 l=normalize(vec3(-.5,-.85,.62));float key=dot(n,l),sh=key>0.?ombre(p+n*1.2,l):0.,A=ao(p,n),li=0.;vec4 x=vec4(0);
 if(pt==9.&&m==9.){vec3 g=b-vec3(-114,-172,-30);g.xz=rot(.5)*g.xz;float d=length(g.xy);if(d<16.&&(abs(d-9.8)<.7||abs(abs(g.x)*1.3+abs(g.y)-5.6)<.7))li=1.;}
 float an=atan(b.z,b.x-12.);
 if(pt==1.&&m==1.){float he=b.y+16.-13.*abs(sin(an*4.5+.6))-6.*sin(an*11.);if(he>-9.)m=9.;else if(abs(fract(an*1.45+.002*b.y)-.5)<.014&&b.y>-90.)li=1.;}
 if(pt==10.&&m==2.){float he=b.y+128.-12.*abs(sin(an*3.5));if(he>-7.)m=9.;}
 if(pt==2.&&m==2.){vec3 g=b-vec3(-30,-220,0);if(abs(g.z)<.7&&g.x>-4.)li=1.;}
 if(pt==5.&&m==10.){if(abs(fract((b.y+b.x*.1)*.045)-.5)<.02)li=1.;}
 if(pt==6.&&m==2.){vec3 k=b-vec3(58,-236,0);if(abs(k.z)>53.){float d=length(k.xy);if(abs(fract(d*.17)-.5)<.12)li=1.;}}
 if(m==11.||m==10.&&pt==12.){A=1.;key=max(key,.3);sh=1.;if(pt==12.&&m==10.)m=13.;x.w=.6;}
 if(m==13.&&pt==7.){vec3 g=b-LA-vec3(0,9,0);x.w=length(g.xy*vec2(1.,.7))/40.;}
 float sp=pow(max(dot(reflect(rd,n),l),0.),10.)*sh;
 // la lanterne éclaire le devant
 float la=max(0.,1.-length(b-LA)/95.);if(m!=4.&&m!=13.&&m!=11.&&m!=12.)key=max(key*sh,.35*step(.35,la*max(0.,dot(normalize(LA-b+vec3(0,0,20)),normalize(vec3(n.x,n.y,n.z))))+la*.3)),sh=1.;
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=vec4(li,sp,m==9.?.5-.5*n.y:.5,m==4.?0.:x.w);if(m==4.)o2=vec4(0,.35,.1,2.);}
