vec2 map(vec3 p){
 vec3 q=vec3(p.xy,abs(p.z));float g=1e3,c=1e3;
 float d=ell(p-vec3(0,1.3,0),vec3(.78,.46,.6));d=smin(d,ell(p-vec3(.72,1.22,0),vec3(.42,.36,.42)),.1);d=smin(d,cone(p,vec3(-.5,1.35,0),vec3(-1.0,1.55,0),.22,.25),.08);
 vec3 A=p-vec3(-1.85,1.95,0);A.xy=rot(-.3)*A.xy;float ab=ell(A,vec3(1.2,.92,.95));ab-=.035*sin(A.x*13.)*smoothstep(1.2,.2,abs(A.x));ab=smin(ab,cone(A,vec3(-1.0,0,0),vec3(-1.5,-.12,0),.3,.05),.15);
 float fil=.0;d=smin(d,ab,.06);
 // pattes
 for(int i=0;i<4;i++){float k=float(i);float a=float[4](1.12,.42,-.32,-.92)[i];vec3 u=normalize(vec3(sin(a),0,cos(a)));float f=(i==0?1.:0.)*pose;
  vec3 h=vec3(.42-.28*k,1.25,.42),K=h+u*(1.05+.12*k)+vec3(0,1.15+.1*k+f*.5,0),M=h+u*(1.95+.2*k)+vec3(0,-.05+f*1.45,0),T=h+u*(2.35+.22*k);T.y=.03+f*2.0;if(f>.5)T+=vec3(.45,-.5,0);
  float x=cone(q,h,K,.17,.115);x=smin(x,length(q-K)-.15,.04);x=smin(x,cone(q,K,M,.13,.085),.04);x=smin(x,length(q-M)-.105,.03);x=smin(x,cone(q,M,T,.09,.012),.03);d=smin(d,x,.05);
  vec3 nn=normalize(M-K);for(int j=0;j<3;j++){float s=.25+.25*float(j);vec3 b=mix(K,M,s);g=min(g,cone(q,b,b+normalize(u+vec3(0,.7,0))*.24+nn*.12,.045,.004));vec3 e=mix(h,K,s+.15);g=min(g,cone(q,e,e+vec3(0,.22,0)-u*.1,.04,.004));}
  g=min(g,cone(q,K,K+normalize(K-mix(h,M,.5))*(.28+.25*vr),.09,.004));}
 vec2 r;if(vr<.5){
 // chélicères, palpes
 d=smin(d,cone(q,vec3(.95,1.15,.16),vec3(1.2,.86,.17),.17,.13),.05);d=smin(d,membre(q,vec3(.8,1.05,.36),vec3(1.3,1.15,.5),vec3(1.45,.7+.3*pose,.45),.09,.075,.04),.05);
 vec2 z=bez(q,vec3(1.2,.86,.17),vec3(1.42+.15*pose,.6,.3+.12*pose),vec3(1.12+.2*pose,.32,.12));c=z.x-mix(.095,.006,z.y);
 r=vec2(d*.85,1.);r=U(r,vec2(g,2.));r=U(r,vec2(c*.9,3.));
 float o=ell(q-vec3(1.07,1.32,.13),vec3(.1,.1,.1));o=min(o,length(q-vec3(.98,1.4,.3))-.075);o=min(o,length(q-vec3(.98,1.5,.12))-.055);o=min(o,length(q-vec3(.8,1.5,.28))-.05);r=U(r,vec2(o,4.));
 }else{ // la reine : buste humain sur le corps d'araignée
  float x=cone(p,vec3(.55,1.45,0),vec3(.72,2.0,0),.36,.22);x=smin(x,ell(p-vec3(.78,2.45,0),vec3(.27,.36,.36)),.14);x=smin(x,ell(q-vec3(.92,2.42,.15),vec3(.18,.18,.17)),.06);x=smin(x,cone(q,vec3(.75,2.68,.1),vec3(.74,2.68,.4),.13,.14),.08);x=smin(x,cone(p,vec3(.78,2.7,0),vec3(.86,3.0,0),.12,.11),.06);
  for(int i=0;i<2;i++){float n=i==0?1.:-1.;vec3 S=vec3(.74,2.68,.42*n),K=mix(vec3(.5,2.1,.78*n),i==0?vec3(.65,2.05,1.):vec3(.85,2.75,-1.),pose),H=mix(vec3(1.25,2.0,.85*n),i==0?vec3(1.55,2.35,.9):vec3(1.6,3.2,-.85),pose);x=smin(x,membre(p,S,K,H,.13,.1,.075),.05);vec3 j=normalize(H-K);x=smin(x,griffe(p,H+j*.05,j+vec3(0,.1,0),vec3(-j.y,j.x,0),1.15,g),.04);
   vec3 K2=vec3(.55,1.75,.6*n),H2=mix(vec3(1.15,1.45,.6*n),vec3(1.45,1.75,.6*n),pose);x=smin(x,membre(p,vec3(.74,2.25,.3*n),K2,H2,.1,.08,.06),.05);j=normalize(H2-K2);x=smin(x,griffe(p,H2+j*.05,j,vec3(-j.y,j.x,0),1.,g),.04);}
  vec3 h=p-vec3(.95,3.2,0);h.xz=rot(.4)*h.xz;vec3 w=vec3(h.xy,abs(h.z));float t=ell(h,vec3(.25,.3,.22));t=smin(t,cone(h,vec3(.08,-.1,0),vec3(.17,-.27,0),.15,.05),.06);t=smin(t,cone(h,vec3(.25,.08,0),vec3(.31,-.06,0),.025,.035),.03);
  r=vec2(min(d,1e3)*.85,1.);r=U(r,vec2(smin(x,d,.12)*.85,1.));r=U(r,vec2(t*.9,3.));
  {vec3 e=w-vec3(.205,.02,.1);e.xy=rot(.3)*e.xy;r=U(r,vec2(ell(e,vec3(.05,.028,.06)),4.));r=U(r,vec2(length(w-vec3(.2,.13,.07))-.028,4.));r=U(r,vec2(length(w-vec3(.13,.2,.11))-.024,4.));}
  float s=ell(h-vec3(.22,-.175,0),vec3(.05,.014+.03*pose,.06));r=U(r,vec2(s,5.));
  // chevelure et col
  float y=ell(h-vec3(-.08,.07,0),vec3(.27,.3,.26));y=max(y,-ell(h-vec3(.25,-.05,0),vec3(.3,.34,.21)));for(int i=0;i<5;i++){float k=float(i)-2.;vec2 z=bez(h,vec3(-.12,.05,k*.09),vec3(-.6,-.1,k*.2),vec3(-.65-.1*abs(k),-1.25+.15*abs(k),k*.24));y=smin(y,z.x-(.05+.09*sin(z.y*2.9)),.06);}r=U(r,vec2(y*.9,7.));
  float o=1e3;for(int i=0;i<5;i++){float k=float(i)-2.;vec3 a=vec3(-.02-.03*abs(k),.24-.03*abs(k),k*.09);vec2 z=bez(h,a,a+vec3(.02,.35,k*.12),a+vec3(-.12,.85-.13*abs(k),k*.1));o=min(o,z.x-mix(.055,.004,z.y));}
  o=min(o,max(abs(ell(h-vec3(0,.02,0),vec3(.27,.32,.24)))-.015,abs(h.y-.21+.12*h.x)-.03));
  for(int i=0;i<4;i++){float k=float(i);vec3 a=vec3(.6-.05*k,2.72,.14+.1*k);o=min(o,cone(q,a,a+vec3(-.3,.62-.1*k,.16+.14*k),.06,.004));}
  o=min(o,max(abs(ell(q-vec3(.92,2.42,.15),vec3(.18,.18,.17)))-.025,q.y-2.44));o=min(o,max(abs(cone(p,vec3(.55,1.45,0),vec3(.72,2.0,0),.36,.22))-.03,abs(p.y-1.72-.5*abs(p.z))-.06));o=min(o,max(ell(q-vec3(.72,2.76,.5),vec3(.2,.13,.18)),2.72-q.y));
  r=U(r,vec2(o*.9,2.));r=U(r,vec2(g,2.));
 }
 // marque lumineuse et soies
 {float s=1e3;for(int i=0;i<4;i++){float k=float(i);vec3 b=vec3(.45-.42*k,0,0);vec3 e=vec3(A.xy,abs(A.z));vec3 f=vec3(b.x,.2,.92-.05*k*k);s=min(s,cone(e,f+vec3(.18,.28,-.14),f+vec3(0,-.06,.0),.05,.09));s=min(s,cone(e,f+vec3(.0,-.06,.0),f+vec3(.18,-.34,-.1),.09,.03));}r=U(r,vec2(max(s,ab-.03),11.));}
 float e=1e3;
 for(int i=0;i<7;i++){float k=float(i)/6.;vec3 a=vec3(.85-1.9*k,.68+.24*sin(k*3.14),0);e=min(e,cone(A,a-vec3(0,.1,0),a+vec3(-.22,.24+.3*vr,0),.09+.03*vr,.004));vec3 b=a+vec3(0,-.16,.42);e=min(e,cone(vec3(A.xy,abs(A.z)),b,b+vec3(-.18,.18+.18*vr,.16),.075,.004));}
 if(vr>.5){ // la reine : couronne de cornes, collerette, dard
  vec2 y=bez(A,vec3(-1.3,-.05,0),vec3(-2.0,.05,0),vec3(-1.95,-.75,0));e=min(e,y.x-mix(.16,.006,y.y));
  }
 return U(r,vec2(e*.9,2.));
}
