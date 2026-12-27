vec2 map(vec3 p){
 vec3 q=vec3(p.xy,abs(p.z));float m=1e3,c=1e3,o=1e3;
 // dessous
 c=cone(p,vec3(-.05,1.75,0),vec3(.05,2.6,0),.32,.4);
 // jambes : la proche avance
 for(int i=0;i<2;i++){float z=i==0?1.:-1.;vec3 e=vec3(p.xy,p.z*z);float a=i==0?1.:-.8;vec3 H=vec3(-.05,1.65,.24),K=vec3(.18+.12*a,.98,.36),F=vec3(-.05+.28*a,.22,.4);
  c=min(c,cone(e,H,K,.24,.17));float x=cone(e,mix(H,K,.12)+vec3(.04,0,.03),mix(H,K,.8)+vec3(.04,0,.02),.26,.19);x=min(x,cone(e,mix(K,F,.18),F,.165,.125));x=smin(x,ell(e-mix(K,F,.4)-vec3(-.03,0,0),vec3(.18,.3,.18)),.06);m=min(m,x);
  m=min(m,ell(e-K-vec3(.05,0,0),vec3(.18,.2,.19)));o=min(o,cone(e,K+vec3(.12,.05,.05),K+vec3(.24,.3,.1),.09,.004));
  float f=cone(e,F+vec3(-.06,-.1,0),F+vec3(.36,-.14,.02),.125,.07);f=max(f,-(e.y-.02));m=min(m,f);o=min(o,abs(cone(e,mix(K,F,.86),F,.15,.15))-.015);}
 // jupe de plates
 for(int i=0;i<5;i++){float a=-1.5+.75*float(i);vec3 u=vec3(cos(a),0,sin(a));vec3 b=vec3(-.03,1.72,0)+u*.33;m=min(m,smax(cone(p,b,b+u*.16-vec3(0,.5,0),.17,.13),dot(p-b,u)-.12,.02));}
 // cuirasse
 float x=ell(p-vec3(.06,2.42,0),vec3(.47,.5,.55));x=smin(x,ell(p-vec3(.0,1.98,0),vec3(.36,.3,.38)),.08);x=smin(x,cone(p,vec3(.35,2.2,0),vec3(.42,2.6,0),.12,.18),.1);m=min(m,x);
 o=min(o,max(abs(p.y-1.82)-.06,length((p-vec3(-.02,0,0)).xz)-.42));
 o=min(o,max(abs(ell(p-vec3(.06,2.42,0),vec3(.47,.5,.55)))-.03,abs(q.z-.2-.5*(p.y-2.2))-.035));
 // gorgerin
 m=min(m,max(cone(p,vec3(.05,2.8,0),vec3(.08,3.02,0),.33,.25),-(p.y-2.72)));
 // épaulières étagées
 for(int i=0;i<3;i++){float k=float(i);vec3 s=q-vec3(.03,2.82-.15*k,.62+.07*k);s.yz=rot(-.55)*s.yz;float y=ell(s,vec3(.36-.03*k,.23,.33));y=max(y,-s.y-.05);m=min(m,y);if(i==0){o=min(o,max(abs(ell(s,vec3(.37,.24,.34)))-.02,abs(s.y+.02)-.04));}}
 o=min(o,cone(q,vec3(-.02,2.95,.72),vec3(-.12,3.38+.25*vr,1.02+.12*vr),.11,.004));if(vr>.5)o=min(o,cone(q,vec3(.0,2.8,.92),vec3(-.08,2.98,1.42),.1,.004));
 // bras
 vec3 HA=mix(vr>.5?vec3(.55,1.95,.95):vec3(.45,1.95,1.05),vec3(.75,2.25,1.1),pose),KA=mix(vec3(-.05,2.05,.95),vec3(-.15,2.15,1.2),pose),D=mix(vr>.5?vec3(.95,-.5,.25):vec3(-.12,1.,.3),vec3(1.,.12,-.1),pose);
 vec3 HB=vr>.5?mix(vec3(.75,1.85,-.95),vec3(.75,3.25,-.95),pose):vec3(.75,1.95,-.62),KB=vr>.5?mix(vec3(.05,1.95,-1.05),vec3(.15,2.75,-1.2),pose):vec3(.1,1.95,-.92);if(vr>.5){D=mix(vec3(.42,1.,-.1),vec3(.8,.7,-.1),pose);HA=mix(vec3(.45,1.55,1.05),vec3(.7,1.8,1.05),pose);KA=vec3(-.15,2.0,1.05);}
 for(int i=0;i<2;i++){vec3 K=i==0?KA:KB,H=i==0?HA:HB,S=vec3(.03,2.7,i==0?.66:-.66),dd=(i==0)==(vr<.5)?D:vec3(.6,-.4,0);
  c=min(c,cone(p,S,K,.17,.14));m=min(m,cone(p,mix(S,K,.35),mix(S,K,.85),.185,.16));m=min(m,cone(p,mix(K,H,.2),mix(K,H,.8),.18,.15));m=min(m,length(p-K)-.18);o=min(o,cone(p,K,K+normalize(K-mix(S,H,.5))*.36,.1,.004));m=min(m,poing(p,H,dd,.95));o=min(o,abs(cone(p,mix(K,H,.62),mix(K,H,.8),.17,.18))-.018);}
 // heaume
 vec3 h=p-vec3(.14,3.3,0);h.xz=rot(.35)*h.xz;h.xy=rot(.06)*h.xy;vec3 w=vec3(h.xy,abs(h.z));
 float t=ell(h,vec3(.34,.4,.3));t=smin(t,cone(h,vec3(.12,-.1,0),vec3(.3,-.26,0),.24,.1),.08);t=smin(t,cone(h,vec3(-.02,-.18,0),vec3(-.02,-.34,0),.27,.28),.05);t=smin(t,cone(h,vec3(.33,.22,0),vec3(.37,-.2,0),.05,.05),.05);
 t=max(t,-boite(w-vec3(.36,.045+.1*w.z,.14),vec3(.2,.035,.12),.015));for(int i=0;i<3;i++)t=max(t,-boite(w-vec3(.36,-.17-.06*float(i),.1),vec3(.12,.012,.05),.005));m=min(m,t);
 vec2 r=vec2(m*.85,9.);r=U(r,vec2(ell(h,vec3(.27,.33,.24)),12.));r=U(r,vec2(ell(w-vec3(.29,.05,.125),vec3(.075,.045,.085)),4.));r=U(r,vec2(c,10.));
 o=min(o,max(abs(t)-.02,abs(w.y-.16)-.03));r=U(r,vec2(max(max(abs(t)-.012,.1+.5*w.z-w.x),w.y-.14),10.));
 // panache ou cornes
 if(vr<.5){float y=1e3;for(int i=0;i<4;i++){float k=float(i);vec2 b=bez(p,vec3(.1-.08*k,3.68-.02*k,0),vec3(-.15-.1*k,4.15-.12*k,0),vec3(-.75-.05*k,3.75-.25*k,.05*k));y=smin(y,b.x-(.07+.09*sin(b.y*2.8))*(1.-.75*b.y),.06);}r=U(r,vec2(y*.9,7.));}
 else{vec2 b=bez(w,vec3(-.02,.2,.26),vec3(-.05,.42,.72),vec3(.22,.95,.6));o=min(o,b.x-mix(.105,.006,b.y));for(int i=0;i<3;i++){float k=float(i);o=min(o,cone(h,vec3(.24-.17*k,.33+.02*k,0),vec3(.2-.24*k,.72-.08*k,0),.07,.004));}
  float y=1e3;for(int i=0;i<3;i++){float k=float(i)-1.;vec2 s=bez(p,vec3(-.15,3.45,k*.1),vec3(-.7,3.6,k*.2),vec3(-1.25,2.95+.15*k,k*.35));y=smin(y,s.x-(.04+.09*sin(s.y*2.9)),.05);}r=U(r,vec2(y*.9,7.));}
 if(vr>.5){float k=sat((1.75-p.y)/1.35);float a=atan(p.z,p.x);float y=abs(length(p.xz-vec2(-.05-.12*k,0))-mix(.4,.82,k)-.05*k*sin(a*9.))-.03;y=max(y,p.y-1.75);y=max(y,.38+.2*abs(sin(a*4.))-p.y);y=max(y,.36-abs(a-.35)+.25*(1.-k));r=U(r,vec2(y*.55,7.));
  for(int i=0;i<3;i++){float j=float(i);o=min(o,cone(q,vec3(-.1,2.95-.14*j,.75+.12*j),vec3(-.35-.05*j,3.6-.42*j,1.25+.28*j),.12,.004));}}
 // cape
 {float k=sat((2.85-p.y)/2.6);float fx=-.42-.85*k*k-.18*k+(.05+.1*k)*sin(p.z*7.+p.y*1.3)+.35*p.z*p.z*(1.-k);float l=mix(.62,1.15,k);float y=(abs(p.x-fx)-.03);y=max(y,abs(p.z)-l);y=max(y,p.y-2.85);y=max(y,.28+.28*abs(sin(p.z*4.+.7))+.12*sin(p.z*13.)-p.y);r=U(r,vec2(y*.55,7.));}
 // arme
 vec3 s=loc(p,vr>.5?HB:HA,D);
 if(vr<.5){ // hallebarde courte + écu
  o=min(o,cone(s,vec3(0,-1.1,0),vec3(0,1.25,0),.045,.045));float y=lame(s-vec3(0,1.2,0),0.,.85,.13);vec3 b=s-vec3(.2,1.12,0);y=min(y,max(max(length(b.xy)-.38,-(length(b.xy-vec2(-.34,.05))-.3)),abs(b.z)-.03));y=min(y,cone(s,vec3(-.05,1.1,0),vec3(-.42,1.0,0),.07,.004));r=U(r,vec2(y*.8,9.));
  vec3 e=p-HB-vec3(.22,.05,-.12);e.xz=rot(.45)*e.xz;float f=length(e-vec3(-1.25,0,0))-1.35;f=max(abs(f)-.04,max(abs(e.z)-.5+.55*pow(max(0.,-e.y),1.6),max(e.y-.62,-e.y-.85)));r=U(r,vec2(f*.8,9.));float u=max(abs(length(e-vec3(-1.25,0,0))-1.39)-.03,min(abs(e.z)-.05,abs(e.y-.1)-.05));u=max(u,max(abs(e.z)-.47+.55*pow(max(0.,-e.y),1.6),max(e.y-.58,-e.y-.8)));o=min(o,u*.8);
 }else{ // espadon de braise
  float y=lame(s,.32,2.75,.25);r=U(r,vec2(y,9.));r=U(r,vec2(max(max(lame(s,.32,2.75,.25)-.014,abs(s.x)-.05),s.y-2.3),11.));o=min(o,cone(s,vec3(0,-.55,0),vec3(0,.3,0),.05,.055));o=min(o,length(s-vec3(0,-.62,0))-.1);
  vec3 b=vec3(abs(s.x),s.yz);o=min(o,cone(b,vec3(0,.3,0),vec3(.5,.42,0),.08,.03));o=min(o,cone(b,vec3(.24,.36,0),vec3(.32,.75,0),.055,.004));}
 return U(r,vec2(o*.9,2.));
}
