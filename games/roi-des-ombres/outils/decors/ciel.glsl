#version 300 es
precision highp float;out vec4 o;uniform vec2 R;uniform vec3 C0,C1,Ca,Cc,Co;uniform vec3 astre;
#define sat(x) clamp(x,0.,1.)
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*no(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float nu(vec2 p){vec2 q=p*vec2(1.,2.3);vec2 w=vec2(fbm(q+3.1),fbm(q+7.7));return fbm(q+w*1.5);}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)*540./R.x;float y=p.y/470.;
 vec3 k=mix(C0,mix(C0,C1,.55),smoothstep(0.,.42,y));k=mix(k,C1,smoothstep(.34,.8,y));
 vec2 st=floor(p/3.);float s=step(.988,h2(st))*step(length(fract(p/3.)-.5),.28*h2(st+9.)+.08);k+=s*(1.-smoothstep(.15,.5,y))*vec3(1.,.9,.8)*h2(st+3.);
 vec2 d=p-astre.xy;float r=length(d),A=astre.z;k+=Ca*(exp(-max(r-A,0.)/34.)*.5+exp(-max(r-A,0.)/120.)*.22);
 float di=smoothstep(A+.7,A-.7,r);float cr=fbm(d/A*2.6+4.);vec3 lu=mix(C1.r>C1.b?Ca*vec3(.93,.8,.74):mix(Ca,C1,.38),mix(Ca,vec3(1),.5),smoothstep(.3,.62,cr));lu*=mix(1.,.82,smoothstep(.3,1.,length(d/A-vec2(-.35,-.3))*.6));k=mix(k,lu,di);
 // nuages peints, éclairés par l'astre
 for(int i=0;i<3;i++){float f=float(i);vec2 q=p/vec2(150.-f*30.)+vec2(f*7.3,f*3.1)+(C1.r>C1.b?0.:1.)*floor(vec2(C0.g*97.,C1.g*61.));float n=nu(q),n2=nu(q-normalize(d)*.09);float h=f==0.?.2:f==1.?.42:.62;float ba=smoothstep(.2,.02,abs(y-h));float a=smoothstep(.53,.6,n+ba*.12-.06);float li=sat((n-n2)*7.+.45);vec3 c=mix(Co,Cc,smoothstep(.3,.42,li));c=mix(c,mix(Cc,Ca,.65),smoothstep(.68,.78,li)*exp(-r/260.));k=mix(k,c,a*(.8-.12*f)*smoothstep(0.,.1,y));}
 k=mix(k,C1*1.08,smoothstep(.62,.95,y)*.55);k+=(h2(gl_FragCoord.xy)-.5)*.012;o=vec4(clamp(k,0.,1.),1);}
