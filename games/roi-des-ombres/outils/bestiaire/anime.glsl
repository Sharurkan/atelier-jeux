#version 300 es
precision highp float;out vec4 o;uniform sampler2D G0,G1,G2;uniform vec2 R;uniform vec3 C1,C2,C7,C8,C9,C10,Cg,Ce,Cr;uniform float feu,pantin;
#define sat(x) clamp(x,0.,1.)
float px;
vec4 T0(vec2 p){return texelFetch(G0,ivec2(clamp(p,vec2(0),R-1.)),0);}vec4 T1(vec2 p){return texelFetch(G1,ivec2(clamp(p,vec2(0),R-1.)),0);}vec4 T2(vec2 p){return texelFetch(G2,ivec2(clamp(p,vec2(0),R-1.)),0);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
// x silhouette et recouvrement, y changement de matière et pli
vec2 trait(vec2 p,float e){vec4 c=T0(p);float m=T1(p).x;vec2 a=vec2(0);for(int i=0;i<16;i++){float t=float(i)*.3927;vec2 q=p+vec2(cos(t),sin(t))*e;vec4 d=T0(q);float mm=T1(q).x;if(abs(d.w-c.w)>.13)a.x=1.;if(m!=mm)a.y=1.;if(mm==m&&dot(d.xyz,c.xyz)<(m==1.||m==7.?.7:.45))a.y=1.;}return a;}
vec3 H(int x){return vec3(x>>16&255,x>>8&255,x&255)/255.;}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
// aplats : une ombre tirée vers l'indigo, la couleur, une lumière plus vive
vec3 ton(float v,vec3 c){vec3 om=mix(c*c*.75,vec3(.10,.07,.26)*(.4+lum(c)),.5);vec3 cl=mix(c,vec3(1.,.98,1.),.3);vec3 k=mix(om,c,smoothstep(.10,.13,v));return mix(k,cl,smoothstep(.88,.9,v));}
void main(){px=R.y/2200.;vec2 p=gl_FragCoord.xy;vec4 a=T0(p),b=T1(p),c=T2(p);float m=b.x;vec3 k=vec3(0);float al=0.,y=p.y/R.y;
 float v=max(b.y,0.)-.3*(1.-b.z);
 if(m>0.){al=1.;
  if(m==1.){k=ton(v,C1);k=mix(k,k*.45,smoothstep(.3,.26,b.z)*(pantin>0.?.0:.7));if(feu>0.)k=mix(k,mix(Cg,vec3(1.,.96,.75),.55*smoothstep(.12,.0,b.w)),smoothstep(.3,.2,b.w)*feu);}
  else if(m==2.)k=ton(v+.05,C2);
  else if(m==3.)k=mix(H(0xb9a8cf),H(0xfff8ee),smoothstep(-.2,-.17,v));
  else if(m==4.&&pantin>0.&&c.w>1.5){float d=length(c.yz-vec2(.1,-.05));k=mix(mix(Ce,vec3(1.,.55,.5),.55),Ce,smoothstep(.1,.45,d));k=mix(k,Ce*vec3(.62,.3,.4),smoothstep(.55,1.,d));} // braise, sans pupille
  else if(m==4.&&pantin>0.){vec2 e=c.yz;k=mix(mix(Ce,vec3(1),.25),Ce*.7,smoothstep(-.6,.9,-e.y));if(abs(e.x)<.2*(1.-abs(e.y)*.9))k=Ce*.12;if(length((e-vec2(-.35,-.4))*vec2(1.2,1.))<.2)k=vec3(1);}
  else if(m==4.)k=mix(Ce,vec3(1),.65*smoothstep(.55,.5,c.w*3.));
  else if(m==5.)k=mix(Cg*.25+.02,Cg*.6+.05,smoothstep(.1,.13,v));
  else if(m==14.)k=mix(Cg*.40,vec3(.07,.03,.13),.28); // fond de la gueule
  else if(m==7.)k=ton(v,C7);else if(m==8.)k=ton(v,C8);
  else if(m==9.){k=ton(v*.8+.05,C9);k=mix(k,mix(C9,vec3(1),.72),smoothstep(.62,.64,c.y));k=mix(k,mix(C9,vec3(1),.35),smoothstep(.8,.82,c.z)*.7);}
  else if(m==10.)k=ton(v,C10);
  else if(m==11.)k=mix(mix(Cg*.6,vec3(.1,.1,.4),.15),mix(Cg,vec3(1),.6),smoothstep(.3,.33,v+c.z*.35))*mix(.8,1.,step(.12,v));
  else if(m==13.)k=mix(vec3(1.,.97,.7),mix(Cg,Cg*vec3(1.,.4,.25),smoothstep(.4,.45,c.w)),smoothstep(.1,.16,c.w));
  else k=vec3(.03,.015,.07);
  if(pantin>0.&&c.x>.5&&m!=4.)k=mix(k,k*k*.3+vec3(.02,.01,.06),.85);
  // lisière de lumière, côté fond
  vec2 L=normalize(vec2(pantin>0.?.75:.75,.66));vec4 q=T1(p+L*9.*px),q0=T0(p+L*9.*px);if((q.x==0.||q0.w-a.w>.5)&&m!=4.&&m!=5.&&m!=12.&&m!=13.&&m!=14.)k=mix(k,mix(Cr,vec3(1),.25),.6);
  k*=mix(vec3(.9,.9,.95),vec3(1.),smoothstep(.04,.4,y));
 }
 float e=mix(4.4,2.4,smoothstep(.0,.4,v))*px;vec2 E=trait(p,e),E2=trait(p,e*.62);vec3 en=H(0x0a0720);
 if(m>0.&&m!=4.&&m!=13.)k=mix(k,en,max(E.x,E2.y));
 if(m==0.)for(int i=0;i<16;i++){float t=float(i)*.3927;if(T1(p+vec2(cos(t),sin(t))*3.4*px).x>0.){al=1.;k=en;}}
 vec3 g=vec3(0);for(int i=0;i<90;i++){float f=float(i)+h2(p)*.7,t=f*2.39996,r=sqrt(f/90.)*80.*px;float mm=T1(p+vec2(cos(t),sin(t))*r).x,w=exp(-r*r/(1800.*px*px));if(mm==4.)g+=Ce*w;if(mm==11.||mm==13.)g+=Cg*w*.18;}
 if(m!=4.)k+=g*.03;
 o=vec4(sat(k)*al,al);}
