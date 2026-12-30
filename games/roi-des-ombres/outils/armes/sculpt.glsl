#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
uniform vec2 R;uniform vec4 vue;
#define sat(x) clamp(x,0.,1.)
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,e=b-a;return length(q-e*sat(dot(q,e)/dot(e,e)));}
//CONTOURS
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba),h=sat(dot(p-a,ba)/l2);return (length(p-a-ba*h)-mix(r1,r2,h))*.9;}
float bte(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float tore(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
// cristal à six pans, de a (large) à b (pointe)
float cris(vec3 p,vec3 a,vec3 b,float r){vec3 u=b-a;float l=length(u);u/=l;vec3 v=normalize(cross(u,vec3(.13,.1,1))),w=cross(u,v),q=p-a;float h=dot(q,u);vec2 e=abs(vec2(dot(q,v),dot(q,w)));float d=max(e.x*.866+e.y*.5,e.y);return max((d-r*min(1.,(l-h)/l*1.7))*.72,-h-r*.5);}
// lame taillée dans un contour : le bord est aminci
float plat(vec3 p,float d,float ep,float pente){return max(d*.9,(abs(p.z)-min(ep,max(-d,0.)*pente))*.75);}
float fusee(vec3 p,float a,float b,float r){return max(length(p.xz)-r-1.7*sin(p.y*.42+atan(p.z,p.x)),abs(p.y-(a+b)*.5)-(b-a)*.5)*.7;}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float no2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 map(vec3 p){vec2 r=vec2(1e3,0.);
//FORME
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<36;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.5,14.);if(t>90.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<4;i++){float h=2.+6.*float(i);o+=(h-map(p+n*h).x)/45.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);float t=0.;vec2 h;bool ok=false;vec3 rd=vec3(0,0,-1);
 for(int i=0;i<180;i++){h=map(vec3(q,50.)+rd*t);if(h.x<.12){ok=true;break;}t+=h.x*.85;if(t>100.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=vec3(q,50.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,.7);
 vec3 l=normalize(vec3(-.62,-.5,.6));float key=dot(n,l),sh=key>0.?ombre(p+n*1.,l):0.,A=ao(p,n),li=0.;
 float sp=pow(max(dot(reflect(rd,n),l),0.),9.)*sh;
//PEINT
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*mix(.55,1.,sh),A,1.);o2=vec4(li,sp,.5-.5*n.y,0.);}
