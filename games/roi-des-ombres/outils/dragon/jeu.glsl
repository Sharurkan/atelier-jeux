#version 300 es
precision highp float;out vec4 o;uniform sampler2D G0,G1,G2;uniform vec2 R;uniform vec2 foyer;
#define sat(x) clamp(x,0.,1.)
float px;
vec4 T0(vec2 p){return texelFetch(G0,ivec2(clamp(p,vec2(0),R-1.)),0);}vec4 T1(vec2 p){return texelFetch(G1,ivec2(clamp(p,vec2(0),R-1.)),0);}vec4 T2(vec2 p){return texelFetch(G2,ivec2(clamp(p,vec2(0),R-1.)),0);}
float h1(float n){return fract(sin(n*127.1)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*no(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
// contours : x silhouette et recouvrements, y plis et changements de matière
vec2 trait(vec2 p,float e){vec4 c=T0(p);float m=T1(p).x;float a=0.,b=0.;for(int i=0;i<12;i++){float t=float(i)*.5236;vec2 q=p+vec2(cos(t),sin(t))*e;vec4 d=T0(q);float mm=T1(q).x;float dz=abs(d.w-c.w);a=max(a,step(.22+.012*c.w,dz));if(mm!=m)b=1.;b=max(b,step(dot(d.xyz,c.xyz),.35));}return vec2(a,b);}

vec3 fond(vec2 p){vec2 u=(p-.5*R)/R.y;vec3 c=mix(vec3(.03,.015,.1),vec3(.24,.1,.45),smoothstep(-.55,.35,u.y+.25*u.x));vec2 l=u-vec2(.1,.24);float d=length(l);
 vec3 lune=mix(vec3(1.,.9,1.),vec3(.72,.5,1.),smoothstep(0.,.33,d));lune-=.13*smoothstep(.45,.6,fbm(l*9.+3.));c+=vec3(.4,.22,.75)*exp(-d*3.2)*.8;c=mix(c,lune,smoothstep(.334,.33,d));
 float n=fbm(u*vec2(2.2,4.2)+vec2(1.7,.3));float n2=fbm(u*vec2(3.,6.)+vec2(5.,n*1.4));float k=smoothstep(.45,.5,n2+.42*smoothstep(.28,-.5,u.y)-.09);
 vec3 nu=mix(vec3(.07,.035,.17),vec3(.3,.15,.52),smoothstep(.5,.62,n2+u.y*.35));c=mix(c,nu,k*.93);float k2=smoothstep(.52,.56,fbm(u*vec2(2.6,5.)+9.)+.7*smoothstep(-.1,-.62,u.y));c=mix(c,vec3(.065,.022,.14),k2);return c;}

float aura(vec2 p){vec2 u=p/R.y;float s=0.;float w1=fbm(u*vec2(5.,2.6)-vec2(0,2.)),w2=fbm(u*vec2(15.,6.)+w1*3.);for(int i=1;i<64;i++){float f=float(i);vec2 q=p+vec2((w1-.5)*f*4.2+(w2-.5)*f*3.6,-f*3.6)*px;if(T1(q).x>0.){s=1.-f/64.;break;}}float g=0.;for(int i=0;i<40;i++){float t=float(i)*2.4;vec2 q=p+vec2(cos(t),sin(t))*sqrt(float(i)/40.)*60.*px;if(T1(q).x>0.)g+=.025;}
 float d=fbm(vec2(u.x*22.+w2*3.,u.y*7.-w1*4.));return clamp(s*1.35-d*(1.25-s*.55),0.,1.)*.85+g*.22*step(.001,s+g);}
vec3 cel(float v,vec3 a,vec3 b,vec3 c,vec3 d){vec3 r=mix(a,b,smoothstep(.14,.17,v));r=mix(r,c,smoothstep(.47,.5,v));return mix(r,d,smoothstep(.83,.86,v));}
vec3 rendu(vec2 p){
 vec4 a=T0(p),b=T1(p),c=T2(p);float m=b.x;if(m==0.)return vec3(0);
 float y=p.y/R.y;float v=max(b.y,0.)*mix(.55,1.,b.z)+.1*b.z-.06;vec3 k;
 if(m==1.){v+=(c.z-.5)*.14;k=cel(v,vec3(.022,.012,.055),vec3(.07,.042,.155),vec3(.155,.1,.31),vec3(.42,.32,.74));k*=mix(.55,1.,smoothstep(.05,.24,b.w));k+=vec3(.5,.45,.95)*step(.4,c.y)*.6;}
 else if(m==2.){v+=.1;k=cel(v,vec3(.16,.09,.2),vec3(.42,.3,.44),vec3(.75,.62,.72),vec3(1.,.93,.95));k=mix(k*vec3(.45,.4,.6),k*1.25+vec3(.06,.04,.08),smoothstep(.45,2.3,c.z));}
 else if(m==3.)k=cel(v+.25,vec3(.42,.3,.52),vec3(.72,.6,.75),vec3(1.,.95,.92),vec3(1));
 else if(m==4.){k=mix(vec3(1.,.95,1.),vec3(.72,.25,1.),smoothstep(.12,.36,c.z));if(c.z<.045)k=vec3(.1,.0,.2);}
 else if(m==5.)k=cel(v,vec3(.32,.06,.7),vec3(.5,.16,.95),vec3(.7,.4,1.),vec3(.9,.75,1.))+vec3(.1,.04,.15);
 else if(m==6.)k=cel(v,vec3(.2,.04,.42),vec3(.4,.1,.7),vec3(.6,.3,.9),vec3(.85,.7,1.));
 else if(m==7.){float tr=.5+.5*fbm(p/R.y*9.);k=cel(v*.9+.1,vec3(.05,.01,.12),vec3(.12,.025,.24),vec3(.22,.05,.4),vec3(.42,.15,.68))+vec3(.2,.04,.42)*tr*.42;}
 else k=cel(v,vec3(.06,.03,.12),vec3(.16,.095,.27),vec3(.32,.21,.47),vec3(.6,.46,.78));
 if(m!=4.&&m!=5.&&m!=6.){k=mix(k,vec3(.52,.24,1.),smoothstep(.13,.17,c.x)*.9);k=mix(k,vec3(.93,.84,1.),smoothstep(.36,.4,c.x));}
 vec2 E=trait(p,1.7*px);float ex=trait(p,2.7*px).x;if(m!=4.)k=mix(k,vec3(.03,.008,.06),max(ex,E.y)*(c.x>.3?.25:.95));
 k*=mix(.72,1.,smoothstep(.0,.35,y));return k;}
void main(){px=R.y/1300.;vec2 p=gl_FragCoord.xy;vec3 k=rendu(p);
 vec3 l=vec3(0);for(int i=0;i<72;i++){float f=float(i)+h2(p)*.8;float t=f*2.39996;float r=sqrt(f/72.)*75.*px;vec2 q=p+vec2(cos(t),sin(t))*r;float mm=T1(q).x,w=exp(-r*r/(1500.*px*px));if(mm==4.)l+=vec3(.75,.35,1.)*w*1.1;if(mm==5.||mm==6.)l+=vec3(.55,.2,1.)*w*.42;l+=vec3(.5,.3,1.)*step(.4,T2(q).x)*w*.035;}k+=l*.075;for(int i=0;i<60;i++){vec2 q=p+vec2(float(i)*2.6,-float(i)*.9+8.*sin(float(i)*.09))*px;if(T1(q).x==4.)k+=vec3(.6,.35,1.)*.045*(1.-float(i)/60.);}
 float al=step(.5,T1(p).x);for(int i=0;i<12;i++){float t=float(i)*.5236;if(T1(p+vec2(cos(t),sin(t))*2.6*px).x>0.)al=1.;}if(T1(p).x==0.)k=vec3(.025,.008,.05);k=pow(k,vec3(.88));o=vec4(clamp(k,0.,1.)*al,al);}
