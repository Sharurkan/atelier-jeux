#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
uniform vec2 R;uniform vec4 vue;uniform float pose,casse;
#define sat(x) clamp(x,0.,1.)
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float cone(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba),h=sat(dot(p-a,ba)/l2);return (length(p-a-ba*h)-mix(r1,r2,h))*.9;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
// ligne brisée de la cassure
float zig(float x){x=x*.055;float f=fract(x);return 15.*abs(f*2.-1.)+9.*abs(fract(x*2.3+.3)*2.-1.)-12.;}
float larg(float y){float t=sat((-y-34.)/386.);return mix(35.,27.,t)*(1.-pow(sat((t-.74)/.26),1.7))+6.*exp(-pow((t-.03)/.05,2.));}
float lame(vec3 p){float w=max(larg(p.y),.4);float x=abs(p.x),z=abs(p.z);float d=(x/w+z/13.-1.)*min(w,13.)*.86;return max(max(d,p.y+30.),-p.y-420.);}
vec2 map(vec3 p){vec2 r=vec2(1e3,0.);
 // la pointe s'est détachée : elle flotte, un peu de travers, retenue par la lumière
 float y0=-262.+zig(p.x);vec3 q=p;q.y+=24.*casse;{float a=.075*casse;vec2 c=vec2(0,-330);q.xy=c+mat2(cos(a),-sin(a),sin(a),cos(a))*(q.xy-c);q.x-=7.*casse;}
 float bas=max(lame(p),-(p.y-y0)),haut=max(lame(q),q.y-(-262.+zig(q.x)));
 r=U(r,vec2(bas*.8,9.));r=U(r,vec2(haut*.8,9.));
 if(casse>.5){vec3 e=p-vec3(26,-292,4);r=U(r,vec2(max(max(abs(e.x*.8+e.y*.5)-5.,abs(e.y*.8-e.x*.5)-9.),abs(e.z)-4.)*.8,9.));e=p-vec3(-30,-268,2);r=U(r,vec2(max(max(abs(e.x*.7-e.y*.6)-4.,abs(e.y*.7+e.x*.6)-7.),abs(e.z)-4.)*.8,9.));}
 // garde : deux ailes recourbées vers la lame, un écusson au centre
 vec3 g=vec3(abs(p.x),p.y,p.z);
 float a=cone(g,vec3(0,-14,0),vec3(52,-10,0),15.,11.);a=smin(a,cone(g,vec3(52,-10,0),vec3(88,-34,0),11.,8.),6.);a=smin(a,cone(g,vec3(88,-34,0),vec3(98,-78,0),8.,.6),6.);
 a=smin(a,cone(g,vec3(44,-8,0),vec3(66,22,0),8.,.6),5.);
 r=U(r,vec2(a,27.));
 float s=max(ell(p-vec3(0,-22,0),vec3(27,42,19)),-1e3);r=U(r,vec2(s,28.));
 r=U(r,vec2((abs(g.x)+abs(p.y+24.)*.72-13.)*.7+max(abs(p.z)-23.,0.),44.));
 // fusée de cuir torsadée, pommeau
 float tw=1.7*sin(p.y*.42+atan(p.z,p.x));r=U(r,vec2(max(length(p.xz)-13.-tw,abs(p.y-62.)-52.)*.7,70.));
 r=U(r,vec2(max(length(p.xz)-16.5,abs(p.y-14.)-5.),87.));r=U(r,vec2(max(length(p.xz)-16.5,abs(p.y-111.)-5.),87.));
 r=U(r,vec2(ell(p-vec3(0,132,0),vec3(21,20,18)),87.));r=U(r,vec2(cone(p,vec3(0,148,0),vec3(0,168,0),8.,.6),87.));
 r=U(r,vec2(ell(p-vec3(0,132,14),vec3(9,9,8)),104.));
 return r;}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=3.;for(int i=0;i<50;i++){float h=map(p+l*t).x;if(h<.15)return 0.;t+=clamp(h*.8,1.,12.);if(t>110.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=2.+5.*float(i);o+=(h-map(p+n*h).x)/45.*s;s*=.72;}return sat(1.-1.1*o);}
void main(){vec2 q=vec2(vue.x+gl_FragCoord.x/R.x*vue.z,vue.y+(1.-gl_FragCoord.y/R.y)*vue.w);float t=0.;vec2 h;bool ok=false;vec3 rd=vec3(0,0,-1);
 for(int i=0;i<260;i++){h=map(vec3(q,60.)+rd*t);if(h.x<.1){ok=true;break;}t+=h.x*.8;if(t>120.)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);
 if(!ok){ // la lumière qui tient la pointe
  if(casse>.5){float y=q.y+262.-zig(q.x);float f=abs(q.x-6.*sin(q.y*.35)-4.);if(y<2.&&y>-26.&&f<2.6){o0=vec4(0,0,1,.4);o1=vec4(11.,1.,1.,1.);}}
  return;}
 vec3 p=vec3(q,60.)+rd*t;float pt=floor(h.y/20.),m=h.y-20.*pt;vec3 n=norm(p,.7);
 vec3 l=normalize(vec3(-.62,-.5,.6));float key=dot(n,l),sh=key>0.?ombre(p+n*1.,l):0.,A=ao(p,n),li=0.;
 float sp=pow(max(dot(reflect(rd,n),l),0.),9.)*sh;
 if(pt==0.){float w=larg(p.y),x=abs(p.x)/w;bool loin=p.y<-262.+zig(p.x)-6.;
  if(x>.74)m=8.;else if(x<.3&&p.y<-46.&&p.y>-352.){m=1.;key*=.8;
   // veine de lumière qui remonte la gorge et se ramifie
   float v=abs(p.x-5.*sin(p.y*.045)-3.*sin(p.y*.13));if(v<2.1)m=11.;
   for(int i=0;i<5;i++){float yy=-86.-float(i)*44.;float s=mod(float(i),2.)<.5?1.:-1.;float d=abs((p.y-yy)+s*p.x*1.5);if(d<1.7&&p.x*s>0.&&p.x*s<9.)m=11.;}}
  if(abs(x-.3)<.035&&p.y<-46.&&p.y>-352.)li=1.;
  if(casse>.5&&abs(p.y-(-262.+zig(p.x)))<3.2&&!loin)m=11.;
 }
 if(pt==1.&&m==8.){float d=abs(p.x)+abs(p.y+24.)*.72;if(abs(d-17.)<1.)li=1.;}
 if(pt==2.||pt==5.){m=11.;} // les pierres
 if(pt==3.){float k=sin(p.y*.42+atan(p.z,p.x));if(k<-.9)li=1.;}
 o0=vec4(n,-p.z/75.);o1=vec4(m,max(key,0.)*mix(.55,1.,sh),A,1.);o2=vec4(li,sp,.5-.5*n.y,0.);}
