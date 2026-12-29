#version 300 es
precision highp float;out vec4 o;uniform sampler2D G0,G1,G2;uniform vec2 R;uniform float zoom;
#define sat(x) clamp(x,0.,1.)
float px;
vec4 T0(vec2 p){return texelFetch(G0,ivec2(clamp(p,vec2(0),R-1.)),0);}vec4 T1(vec2 p){return texelFetch(G1,ivec2(clamp(p,vec2(0),R-1.)),0);}vec4 T2(vec2 p){return texelFetch(G2,ivec2(clamp(p,vec2(0),R-1.)),0);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
bool memeM(float a,float b){return a==b||(a==5.&&b==6.)||(a==6.&&b==5.);}
// x silhouette et recouvrement, y changement de matière et pli
vec2 trait(vec2 p,float e){vec4 c=T0(p);float m=T1(p).x;vec2 a=vec2(0);for(int i=0;i<16;i++){float t=float(i)*.3927;vec2 q=p+vec2(cos(t),sin(t))*e;vec4 d=T0(q);float mm=T1(q).x;if(abs(d.w-c.w)>.16)a.x=1.;if(!memeM(m,mm))a.y=1.;if(mm==m&&dot(d.xyz,c.xyz)<(m==1.?.74:.45))a.y=1.;}return a;}
vec3 H(int x){return vec3(x>>16&255,x>>8&255,x&255)/255.;}
vec3 ton(float v,vec3 om,vec3 ba,vec3 cl){vec3 k=mix(om,ba,smoothstep(.10,.125,v));return mix(k,cl,smoothstep(.9,.92,v));}
void main(){px=R.y/2600.*zoom/8.3;vec2 p=gl_FragCoord.xy;vec4 a=T0(p),b=T1(p),c=T2(p);float m=b.x;vec3 k=vec3(.02,.01,.06);float al=0.;
 float v=max(b.y,0.)-.32*(1.-b.z);float y=.5+(p.y/R.y-.5)*8.3/zoom;
 if(m>0.){al=1.;
  if(m==1.){k=ton(v,H(0x14152c),H(0x333e6c),H(0x4c5a92));k=mix(k,H(0x0c0c1e),smoothstep(.34,.3,b.z)*.8);}
  else if(m==2.)k=ton(v+.05,H(0xa3988f),H(0xe9e0d2),H(0xfaf5ea));
  else if(m==12.)k=H(0x07060f);
  else if(m==3.)k=ton(v+.3,H(0xb9a8cf),H(0xfff8ee),vec3(1));
  else if(m==4.){vec2 e=c.xy;k=mix(H(0xff2df6),H(0xc414d6),smoothstep(-.2,.8,e.y));if(abs(e.x-.05)<.16*(1.-abs(e.y)*1.1))k=H(0x5a0470);if(length((e-vec2(-.35,.42))*vec2(1.3,1.))<.17)k=H(0xffe6ff);}
  else if(m==5.)k=ton(v,H(0x1c0716),H(0x2a0a20),H(0x3c1030));
  else if(m==6.)k=ton(v+.1,H(0x8a2f55),H(0xb04a70),H(0xd47a98));
  else if(m==7.){float w=sat(c.y);k=mix(H(0x6a3fb4),H(0x8a52cc),smoothstep(.2,.6,w));k=mix(k,H(0xb260d6),smoothstep(.6,.95,c.y)*(.55+.45*no(p/px/170.)));float pli=smoothstep(.30,.27,c.x+.05*sin(c.y*9.));k=mix(k,k*vec3(.66,.63,.70),pli);k=mix(k,k*vec3(.66,.63,.72),smoothstep(.10,.08,b.y));float br=step(length(vec2((c.x-.7+.5*(c.y-.84))*2.6,(c.y-.84)*1.1)),.06);k=mix(k,H(0xe6e0f4),br);}
  else if(m==8.){k=ton(v,H(0x79609f),H(0xc8acf0),H(0xdcc8fa));}
  else {k=ton(v,H(0x4b2391),H(0x8440d6),H(0xa866ec));}
  if((m==8.||m==2.))k=mix(k,k*vec3(.36,.30,.46),smoothstep(.055,.035,b.w));if(m==1.)k=mix(k,H(0x14152c),smoothstep(.085,.05,b.w)*.9);
  // lisière de lumière : fine, magenta côté fond
  vec2 L=normalize(vec2(-.75,.66));vec4 q=T1(p+L*9.*px);vec4 q0=T0(p+L*9.*px);bool bord=q.x==0.||q0.w-a.w>.5;if(bord&&(m==1.||m==8.||m==13.)&&c.w<.5)k=mix(k,m==1.?H(0x8f86d8):H(0xe8d2ff),.5);
  if(c.w>.5){if(m==1.)k=mix(k,H(0x14152c),c.w>.8?.75:.3);else k=mix(k,H(0x3a3a66),m==7.?.34:.3)*.92;}
  k*=mix(vec3(.9,.9,.95),vec3(1.),smoothstep(.04,.4,y));
 }
 // traits : pleins dans l'ombre, déliés dans la lumière
 float e=mix(4.8,2.6,smoothstep(.0,.4,v))*px;vec2 E=trait(p,e);vec2 E2=trait(p,e*.62);vec3 en=m==7.?H(0x1c0c48):H(0x0a0720);
 if(m>0.&&m!=4.){float s=max(E.x,E2.y);k=mix(k,en,s);}
 if(m==0.){for(int i=0;i<16;i++){float t=float(i)*.3927;if(T1(p+vec2(cos(t),sin(t))*3.6*px).x>0.){al=1.;k=H(0x0a0720);}}}
 // lueur de l'oeil
 float g=0.;for(int i=0;i<90;i++){float f=float(i)+h2(p)*.7,t=f*2.39996,r=sqrt(f/90.)*95.*px;vec2 q=p+vec2(cos(t),sin(t))*r;if(T1(q).x==4.)g+=exp(-r*r/(2600.*px*px));}
 if(m!=4.)k+=H(0xd030ff)*g*.03;
 o=vec4(sat(k)*al,al);}
