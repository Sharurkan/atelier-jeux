vec2 map(vec3 p){
 vec3 q=vec3(p.xy,abs(p.z));float g=1e3,c=1e3,me=1e3;vec2 r=vec2(1e3,1.);
 float d=cone(p,vec3(-.12,.95,0),vec3(.2,1.55,0),.38,.45);
 d=smin(d,ell(p-vec3(.1,1.08,0),vec3(.47,.4,.45)),.12);d=smin(d,ell(q-vec3(.1,1.7,.44),vec3(.25,.23,.25)),.1);
 d=smin(d,membre(q,vec3(-.1,.88,.3),vec3(.28,.52,.52),vec3(-.06,.16,.52),.26,.18,.11),.08);
 d=smin(d,cone(q,vec3(-.12,.1,.52),vec3(.32,.08,.6),.13,.1),.07);
 for(int i=0;i<3;i++){float k=float(i)-1.;vec3 a=vec3(.32,.08,.6+k*.1);d=smin(d,length(q-a)-.075,.03);g=min(g,cone(q,a,a+vec3(.2,-.04,k*.04),.045,.004));}
 // bras : la main du fond tient l'arme, elle ne cache jamais le visage
 vec3 H=mix(vec3(.85,1.15,-.85),vec3(.75,2.15,-1.),pose),K=mix(vec3(-.02,1.1,-1.),vec3(.1,1.95,-1.15),pose),D=mix(vec3(.45,.95,-.1),vec3(.75,.75,-.1),pose);
 d=smin(d,membre(p,vec3(.08,1.72,-.5),K,H,.19,.14,.12),.08);d=smin(d,poing(p,H,D,.95),.05);
 vec3 KG=vec3(-.18,1.15,.98),G=mix(vec3(.5,.8,.98),vec3(.85,1.12,.9),pose);d=smin(d,membre(p,vec3(.08,1.72,.5),KG,G,.19,.14,.11),.08);d=smin(d,griffe(p,G,vec3(1.,-.25,-.1),vec3(.2,1.,0),1.15,g),.05);
 // tête
 vec3 h=p-vec3(.62,2.18,0);h.xz=rot(.3)*h.xz;h.xy=rot(.12-.1*pose)*h.xy;vec3 w=vec3(h.xy,abs(h.z));float o=.05+.13*pose;
 float t=ell(h-vec3(-.02,.08,0),vec3(.5,.4,.46));t=smin(t,ell(w-vec3(.12,-.12,.27),vec3(.28,.24,.2)),.1);
 t=smin(t,cone(h,vec3(.1,-.3,0),vec3(.45,-.4-o*.8,0),.24,.13),.12);
 t=smax(t,-ell(h-vec3(.42,-.22-o*.4,0),vec3(.42,.06+o,.4)),.03);
 t=smin(t,cone(w,vec3(.5,.1,.06),vec3(.22,.3,.42),.07,.09),.05);
 vec2 z=bez(h,vec3(.4,.08,0),vec3(.8,.18,0),vec3(.9,-.14,0));t=smin(t,z.x-mix(.14,.07,z.y),.05);t=smin(t,length(w-vec3(.6,-.02,.1))-.08,.05);
 {vec3 a=vec3(.12,.24,.4),b=vec3(-.08,-.1,.42),e=vec3(-.82,.5,.95);float x=tri(w,a,b,e)-.04;x=min(x,tri(w,a,mix(a,e,.55)+vec3(-.02,.2,.02),e)-.03);x=smin(x,cone(w,a,e,.075,.02),.03);t=smin(t,x,.06);}
 d=smin(d,t,.09);r=vec2(d*.85,1.);
 r=U(r,vec2(ell(h-vec3(.2,-.22-o*.4,0),vec3(.3,.09+o*.9,.3)),5.));
 r=U(r,vec2(ell(w-vec3(.42,.12,.2),vec3(.1,.075,.1)),4.));
 for(int i=0;i<5;i++){float a=float(i)*.36;vec3 b=vec3(.16+.36*cos(a),-.17,.33*sin(a));float l=(i==1)?.2:.1+.03*float(i&1);c=min(c,cone(w,b,b-vec3(-.02,l,0),.042,.004));vec3 e=vec3(.13+.35*cos(a+.15),-.29-o*1.35,.31*sin(a+.15));c=min(c,cone(w,e,e+vec3(.02,(i==1?.2:.1),.01),.042,.004));}
 r=U(r,vec2(g,2.));r=U(r,vec2(c,3.));
 // vêtements
 float cu=max(abs(p.y-.86-.05*p.x)-.085,cone(p,vec3(-.12,.8,0),vec3(.0,1.1,0),.5,.52));
 {float x=ell(p-vec3(-.02,.55,0),vec3(.44,.5,.42));x=max(abs(x)-.03,p.y-.85);x=max(x,.42+.16*abs(sin(p.z*9.+p.x*7.))-p.y);cu=min(cu,x*.7);}
 cu=min(cu,max(abs(dot(p-vec3(.1,1.4,0),normalize(vec3(.1,.7,.65))))-.07,cone(p,vec3(-.12,.95,0),vec3(.2,1.55,0),.42,.49)));
 for(int i=0;i<3;i++){float k=float(i);cu=min(cu,abs(length(p-mix(K,H,.35+.17*k))-.15)-.02);}
 r=U(r,vec2(cu*.8,10.));
 me=length(q-vec3(.46,.88,0))-.12;me=max(me,-(length(q-vec3(.6,.88,0))-.08));
 vec3 s=loc(p,H,D);
 if(vr<.5){ // massue à clous
  float x=cone(s,vec3(0,-.3,0),vec3(0,.5,0),.05,.09);x=smin(x,cone(s,vec3(0,.5,0),vec3(0,1.15,0),.13,.24),.1);r=U(r,vec2(x,10.));
  for(int i=0;i<8;i++){float a=float(i)*2.4;vec3 b=vec3(cos(a),0.,sin(a))*.18+vec3(0,.6+.075*float(i),0);me=min(me,cone(s,b,b+vec3(cos(a),.25,sin(a))*.22,.055,.004));}
  me=min(me,ell(p-vec3(.03,1.86,.52),vec3(.32,.2,.3)));me=min(me,cone(p,vec3(.0,1.98,.58),vec3(-.16,2.3,.86),.08,.004));
 }else{ // pilleur : capuche et lames courbes
  vec3 b=s;b.x+=.22*b.y*b.y;me=min(me,lame(b,.15,1.05,.15));me=min(me,boite(s-vec3(0,.14,0),vec3(.2,.035,.07),.02));
  float x=ell(h-vec3(-.1,.12,0),vec3(.6,.52,.53));x=smin(x,cone(h,vec3(-.3,.35,0),vec3(-1.0,.45,0),.28,.02),.15);x=smin(x,cone(p,vec3(.05,1.85,0),vec3(.1,1.6,0),.42,.62),.12);x=max(abs(x)-.03,-ell(h-vec3(.52,-.02,0),vec3(.56,.46,.44)));x=max(x,-(p.y-1.5+.1*sin(p.z*11.+p.x*8.)));r=U(r,vec2(x*.7,7.));
  r=U(r,vec2(cone(p,vec3(-.35,1.95,-.45),vec3(-.65,.9,.35),.14,.12),10.));for(int i=0;i<3;i++){float k=float(i)-1.;me=min(me,cone(p,vec3(-.35+k*.06,2.0,-.45+k*.07),vec3(-.28+k*.12,2.42,-.62+k*.1),.022,.018));}
 }
 return U(r,vec2(me,9.));
}
