#version 300 es
precision highp float;out vec4 o;uniform sampler2D G0,G1,G2;uniform vec2 R;uniform vec3 C1,C2,C7,C8,C9,C10,Cg,Ce,Cr;uniform float feu;
#define sat(x) clamp(x,0.,1.)
float px;
vec4 T0(vec2 p){return texelFetch(G0,ivec2(clamp(p,vec2(0),R-1.)),0);}vec4 T1(vec2 p){return texelFetch(G1,ivec2(clamp(p,vec2(0),R-1.)),0);}vec4 T2(vec2 p){return texelFetch(G2,ivec2(clamp(p,vec2(0),R-1.)),0);}
float h1(float n){return fract(sin(n*127.1)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*no(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
// contours : x silhouette et recouvrements, y plis et changements de matière
vec2 trait(vec2 p,float e){vec4 c=T0(p);float m=T1(p).x;float a=0.,b=0.;for(int i=0;i<12;i++){float t=float(i)*.5236;vec2 q=p+vec2(cos(t),sin(t))*e;vec4 d=T0(q);float mm=T1(q).x;float dz=abs(d.w-c.w);a=max(a,step(.13+.005*c.w,dz));if(mm!=m)b=1.;b=max(b,step(dot(d.xyz,c.xyz),.35));}return vec2(a,b);}

vec3 cel(float v,vec3 a,vec3 b,vec3 c,vec3 d){vec3 r=mix(a,b,smoothstep(.14,.17,v));r=mix(r,c,smoothstep(.47,.5,v));return mix(r,d,smoothstep(.83,.86,v));}
// quatre tons à partir d'une couleur, ombres tirées vers le violet
vec3 tons(float v,vec3 c){return cel(v,c*c*.12+vec3(.014,.007,.034),c*.36+vec3(.018,.006,.045),c*.74,mix(c,vec3(1.,.97,1.),.24)*1.04);}
vec3 rendu(vec2 p){
 vec4 a=T0(p),b=T1(p),c=T2(p);float m=b.x;if(m==0.)return vec3(0);
 float v=max(b.y,0.)*mix(.55,1.,b.z)+.1*b.z-.04;vec3 k;
 if(m==1.){v+=(c.z-.5)*.2;k=tons(v,C1);k*=mix(.5,1.,smoothstep(.05,.24,b.w));k+=mix(C1,vec3(1),.5)*step(.6,c.y)*.22;if(feu>0.){float f=smoothstep(.35,.0,b.w)*smoothstep(.5,.72,fbm(p/R.y*6.+3.)+.2*feu);k=mix(k,mix(Cg,vec3(1.,1.,.92),smoothstep(.6,1.,f)*.7),sat(f*1.6)*feu);}}
 else if(m==2.)k=tons(v+.1,C2)+step(.4,c.y)*.2;
 else if(m==3.)k=cel(v+.25,vec3(.4,.33,.46),vec3(.72,.64,.72),vec3(1.,.95,.9),vec3(1));
 else if(m==4.)k=mix(vec3(1.,.99,.97),Ce,smoothstep(.03,.4,c.w)*.75+.25);
 else if(m==5.)k=mix(Cg*.28,Cg,smoothstep(-.1,.7,v))+.08;
 else if(m==7.)k=tons(v+(c.z-.5)*.04,C7);
 else if(m==8.)k=tons(v,C8);
 else if(m==9.){float q=v*.72+c.z*.3-.06;k=tons(q,C9);k+=mix(C9,vec3(1),.75)*step(.5,c.y)*.65;k*=mix(.82,1.,step(.36,no(p/R.y*vec2(16.,60.))));}
 else if(m==10.)k=tons(v+(c.z-.5)*.14,C10);
 else if(m==11.)k=mix(Cg*.45,mix(Cg,vec3(1),.72),smoothstep(.0,.95,v+c.z*.4))+step(.4,c.y)*.3;
 else if(m==13.){float f=c.w*1.5+(fbm(p/R.y*vec2(26.,14.))-.5)*.7+.06;k=mix(vec3(1.,.97,.7),Cg,smoothstep(.04,.2,f));k=mix(k,Cg*vec3(1.,.42,.25),smoothstep(.32,.42,f));k=mix(k,Cg*vec3(.62,.14,.12),smoothstep(.72,.82,f));}
 else k=vec3(.012,.006,.03);
 if(m!=4.&&m!=5.&&m!=12.&&m!=13.){k=mix(k,Cr,smoothstep(.12,.16,c.x)*.8);k=mix(k,mix(Cr,vec3(1),.72),smoothstep(.34,.38,c.x));}
 vec2 E=trait(p,1.5*px);float ex=trait(p,2.5*px).x;if(m!=4.&&m!=13.)k=mix(k,vec3(.025,.008,.05),max(ex,E.y)*(c.x>.3?.3:.95));
 return k*mix(.74,1.,smoothstep(.05,.4,p.y/R.y));}
void main(){px=R.y/1300.;vec2 p=gl_FragCoord.xy;vec3 k=rendu(p);
 vec3 l=vec3(0);for(int i=0;i<72;i++){float f=float(i)+h2(p)*.8;float t=f*2.39996,r=sqrt(f/72.)*62.*px;vec2 q=p+vec2(cos(t),sin(t))*r;float mm=T1(q).x,w=exp(-r*r/(1100.*px*px));if(mm==4.)l+=Ce*w*1.3;if(mm==5.||mm==11.)l+=Cg*w*.34;if(mm==13.)l+=Cg*w*.22;}k+=l*.075;
 float al=step(.5,T1(p).x);for(int i=0;i<12;i++){float t=float(i)*.5236;if(T1(p+vec2(cos(t),sin(t))*2.4*px).x>0.)al=1.;}if(T1(p).x==0.)k=vec3(.025,.008,.05);k=pow(k,vec3(.88));o=vec4(clamp(k,0.,1.)*al,al);}
