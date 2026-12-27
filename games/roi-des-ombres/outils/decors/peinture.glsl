#version 300 es
precision highp float;out vec4 o;uniform sampler2D G0,G1,G2;uniform vec2 R;uniform vec3 C3,C4,Cs,Cb,Cl,Ck,Cn;uniform float per,mar,larg,bas,brume,bh,incl,trv;
#define sat(x) clamp(x,0.,1.)
vec2 en(vec2 p){return clamp(p,vec2(0),R-1.);}
vec4 T0(vec2 p){return texelFetch(G0,ivec2(en(p)),0);}vec4 T1(vec2 p){return texelFetch(G1,ivec2(en(p)),0);}vec4 T2(vec2 p){return texelFetch(G2,ivec2(en(p)),0);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noP(vec2 p,float N){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=vec2(floor(mod(i.x+.5,N)),i.y),b=vec2(floor(mod(i.x+1.5,N)),i.y);return mix(mix(h2(a),h2(b),f.x),mix(h2(a+vec2(0,1)),h2(b+vec2(0,1)),f.x),f.y);}
float fbm(vec2 p,float N){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noP(p,N);p*=2.;N*=2.;a*=.5;}return s;}
vec3 cel(float v,vec3 a,vec3 b,vec3 c,vec3 d){vec3 r=mix(a,b,smoothstep(.1,.2,v));r=mix(r,c,smoothstep(.42,.54,v));return mix(r,d,smoothstep(.78,.9,v));}
void main(){float px=per/1620.;vec2 p=gl_FragCoord.xy;vec4 a=T0(p),b=T1(p),c=T2(p);float al=step(.5,b.x);
 vec2 q=vec2(p.x-mar,p.y)/per;float gr=fbm(q*vec2(24.,24.),24.);float br=noP(q*vec2(90.,260.),90.);
 float v=max(b.y,0.)*mix(.5,1.,b.z)+.16*b.z+.05+(c.y-.5)*(incl>0.?.1:.2)+(gr-.5)*.16;
 float m=b.x;vec3 Cs=m==3.?C3:m==4.?C4:Cs;vec3 om=Cs*Cs*.35+Cb*.05+vec3(.012,.004,.03);vec3 k=cel(v,om,Cs*.55+Cb*.05,Cs,mix(Cs,Ck,.42)*1.15);
 k*=mix(.6,1.,b.w);k*=mix(.9,1.06,br);
 if(m==5.)k=mix(Cl*.32,mix(Cl,vec3(1),.7),smoothstep(0.,.95,v*.8+c.w*.45));
 if(m==7.){float s=fbm(q*vec2(14.,120.),14.);k=mix(Cn*.55,mix(Cn,Ck,.6),smoothstep(.42,.6,s))+step(.66,s)*Ck*.25;}
 // lumière de la lave, qui monte d'en bas
 float up=sat(-a.y*.7+.35)*exp(-max(c.z,0.)*.9);if(incl==0.)k+=Cl*up*.3*b.z;
 k=mix(k,Ck,smoothstep(.16,.3,c.x)*.55*(incl>0.?.4:1.));
 // trait fin, teinté
 float e=0.;for(int i=0;i<12;i++){float t=float(i)*.5236;vec4 d=T0(p+vec2(cos(t),sin(t))*1.5*px);e=max(e,step(incl>0.?.16:.22,abs(d.w-a.w)));e=max(e,step(dot(d.xyz,a.xyz),.2)*.6);}k=mix(k,Cs*Cs*.12+vec3(.02,.004,.03),e*trv);
 // lave : coeur clair, bord rouge
 float ch=c.w;if(m!=5.)k=mix(k,mix(Cl*vec3(.75,.25,.2),mix(Cl,vec3(1.,.95,.7),smoothstep(.75,1.,ch)*.8),smoothstep(.1,.6,ch)),sat(ch*2.));
 vec3 l=vec3(0);for(int i=0;i<80;i++){float f=float(i)+h2(p)*.8,t=f*2.39996,r=sqrt(f/80.)*70.*px;l+=Cl*T2(p+vec2(cos(t),sin(t))*r).w*exp(-r*r/(1500.*px*px));}k+=l*.05;
 // brume : plus dense en bas et au loin
 float y=p.y/per*larg+bas;float fo=brume+(1.-brume)*sat(1.-(y-bas)/bh)*.75;if(incl>0.)fo=brume*smoothstep(.5,1.62,y);fo*=mix(.82,1.12,fbm(q*vec2(9.,22.),9.));k=mix(k,Cn,sat(fo));
 o=vec4(clamp(k,0.,1.)*al,al);}
