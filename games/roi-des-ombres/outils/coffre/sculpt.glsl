#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
uniform vec2 R;uniform vec4 vue;uniform float pose;
#define sat(x) clamp(x,0.,1.)
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float bte(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
const vec3 L=vec3(118,46,72); // demi-tailles du bas
vec3 repere(vec3 p){p.yz=rot(-.36)*p.yz;p.xz=rot(.5)*p.xz;p.y-=22.;return p;}
// couvercle : demi-tonneau, charnière derrière. x,y,z dans son propre repère
vec3 enCouv(vec3 p){p-=vec3(0,-46,-72);p.yz=rot(pose*1.25)*p.yz;return p-vec3(0,0,72);}
float tonneau(vec3 q,float r,float l){return max(max(length(vec2(q.y*1.12,q.z))-r,q.y),abs(q.x)-l);}
vec2 map(vec3 w){vec3 p=repere(w);vec2 r=vec2(1e3,0.);
 float corps=bte(p,L,5.);corps=max(corps,-bte(p-vec3(0,-14,0),vec3(106,48,60),3.));if(pose<.5)corps=bte(p,L,5.);
 r=U(r,vec2(corps,21.));
 vec3 q=enCouv(p);float couv=tonneau(q,72.,118.);if(pose>.5)couv=max(couv,-tonneau(q-vec3(0,1.,0),60.,107.));
 r=U(r,vec2(couv*.88,41.));
 // cerclages, coins et bordures de fer
 float b=1e3;for(int i=0;i<2;i++){float x=i==0?-66.:66.;b=min(b,bte(p-vec3(x,0,0),vec3(11,49,75.5),2.));}
 b=min(b,max(bte(p,L+3.5,4.),88.-abs(p.x)-(-8.)-0.));
 float bord=bte(p-vec3(0,-39,0),vec3(121,8,75),2.);if(pose>.5){float cr=bte(p-vec3(0,-40,0),vec3(106,30,60),2.);bord=max(bord,-cr);b=max(b,-cr);}
 float socle=bte(p-vec3(0,42,0),vec3(122,8,76),2.);
 r=U(r,vec2(min(min(b,bord),socle),69.));
 float c=1e3;for(int i=0;i<2;i++){float x=i==0?-66.:66.;c=min(c,max(tonneau(q,76.,200.),abs(q.x-x)-11.));}
 c=min(c,max(tonneau(q,75.5,121.5),108.-abs(q.x)));c=min(c,max(max(tonneau(q,75.5,121.),-q.y-9.),-tonneau(q-vec3(0,2,0),62.,106.)));
 if(pose>.5)c=max(c,-tonneau(q-vec3(0,1.,0),60.,107.));
 r=U(r,vec2(c*.88,89.));
 // serrure
 vec3 s=p-vec3(0,pose>.5?-26.:-44.,78);float pl=max(max(abs(s.x)*.86+abs(s.y)*.5,abs(s.y))-25.,abs(s.z)-5.);r=U(r,vec2(pl*.8,109.));
 r=U(r,vec2((abs(s.x)+abs(s.y)*.72-11.)*.7+max(abs(s.z)-9.,0.),124.));
 // rivets
 vec3 v=vec3(abs(p.x)-66.,abs(p.y-2.)-22.,p.z-76.);r=U(r,vec2(length(v)-4.2,148.));
 if(pose>.5){vec3 o=p-vec3(0,-30,0);float d=1e3;for(int i=0;i<7;i++){float k=float(i);vec3 g=o-vec3(-78.+26.*k,6.*sin(k*2.1)-2.,22.*sin(k*1.7));g.xy=rot(.55*sin(k*2.7+.6))*g.xy;g.yz=rot(.3*sin(k*1.3))*g.yz;g.xz=rot(k*.9)*g.xz;vec3 e=abs(g);float hx=max(e.x*.866+e.z*.5,e.z)-11.-2.*sin(k*3.1);d=min(d,max(hx,(e.y-34.-5.*sin(k*1.9))*.62+max(e.x,e.z)*.72));}r=U(r,vec2(max(d,bte(p-vec3(0,-22,0),vec3(105,40,59),2.)),171.));}
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<60;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,14.);if(t>200.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+7.*float(i);o+=(h-map(p+n*h).x)/60.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);float t=0.;vec2 h;bool ok=false;vec3 rd=vec3(0,0,-1);
 for(int i=0;i<300;i++){h=map(vec3(q,260.)+rd*t);if(h.x<.12){ok=true;break;}t+=h.x*.8;if(t>560.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 w=vec3(q,260.)+rd*t,p=repere(w);float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(w,1.);
 vec3 l=normalize(vec3(-.55,-.8,.62));float key=dot(n,l),sh=key>0.?ombre(w+n*1.2,l):0.,A=ao(w,n),li=0.;float sp=pow(max(dot(reflect(rd,n),l),0.),9.)*sh;
 if(pt==1.){float y=mod(p.y+46.,23.);if(abs(y-11.)<.9)li=1.;float g=sin(p.x*.06+floor((p.y+46.)/23.)*2.)*2.;if(abs(mod(p.y+46.,23.)-17.-g)<.45&&sin(p.x*.05)>.2)li=1.;if(pose>.5&&bte(p-vec3(0,-14,0),vec3(107,49,61),3.)<1.)m=7.;}
 if(pt==2.){vec3 c=enCouv(p);float a=atan(-c.y,c.z);if(abs(fract(a*2.2)-.5)<.022)li=1.;if(pose>.5&&tonneau(c-vec3(0,1.,0),62.,109.)<0.)m=7.;}
 if(pt==6.||pt==8.){m=pt==6.?11.:11.;if(pt==8.){A=1.;key=max(key,.0)*.9+.16;sh=1.;}}
 if(pt==7.)m=8.;
 o0=vec4(n,-w.z/75.);o1=vec4(m,max(key,0.)*sh,A,1.);o2=vec4(li,sp,m==9.?.5-.5*n.y:.5,0.);}
