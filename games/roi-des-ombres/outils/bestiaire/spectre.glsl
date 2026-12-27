vec2 map(vec3 p){
 vec3 q=vec3(p.xy,abs(p.z));float g=1e3,b=1e3;
 // robe : cône plissé, penché vers l'arrière, bas en lambeaux
 float hy=sat((2.45-p.y)/2.1);vec3 e=p;e.x+=.75*hy*hy-.12;float an=atan(e.z,e.x),ra=length(e.xz);
 float R0=mix(.42,.95,pow(hy,.8))+(.035+.09*hy)*sin(an*8.+p.y*1.5)+.03*sin(an*17.);
 float rb=abs(ra-R0)-.035;float bas=.42+.32*abs(sin(an*3.5+1.))+.22*abs(sin(an*8.+.6))-.25*cos(an);rb=max(rb,bas-p.y);rb=max(rb,p.y-2.45);
 vec2 r=vec2(rb*.5,7.);r=U(r,vec2(max(ra-R0+.12,max(bas+.12-p.y,p.y-2.4))*.5,12.));
 // pèlerine
 {float k=sat((2.62-p.y)/.75);float R1=mix(.3,.86,sqrt(k))+.05*sin(an*7.)*k;vec3 s=p-vec3(.08,0,0);float x=abs(length(s.xz*vec2(1.15,.92))-R1)-.035;float a2=atan(s.z,s.x);x=max(x,1.86+.12*abs(sin(a2*5.))-p.y);x=max(x,p.y-2.62);r=U(r,vec2(x*.5,7.));}
 // capuche
 vec3 h=p-vec3(.3,2.85,0);h.xz=rot(.5)*h.xz;h.xy=rot(.15)*h.xy;vec3 w=vec3(h.xy,abs(h.z));
 float c=ell(h,vec3(.5,.55,.47));c=smin(c,cone(h,vec3(-.1,.35,0),vec3(-.62,.62,0),.24,.02),.15);c=smin(c,cone(h,vec3(-.05,-.35,0),vec3(-.15,-.6,0),.4,.42),.1);
 float tr=ell(h-vec3(.42,-.06,0),vec3(.42,.42,.31));c=max(abs(c)-.04,-tr);r=U(r,vec2(c*.75,7.));r=U(r,vec2(ell(h-vec3(-.05,-.02,0),vec3(.42,.46,.4)),12.));
 if(vr<.5){ // masque hurlant
  float m=ell(h-vec3(.2,.02,0),vec3(.24,.32,.28));m=smin(m,cone(w,vec3(.3,-.12,.1),vec3(.12,-.12,.2),.08,.07),.05);m=smin(m,cone(w,vec3(.38,.1,.05),vec3(.26,.2,.23),.045,.06),.04);
  m=smax(m,-ell(vec3(w.x-.42,w.y-.03-.35*(w.z-.12),w.z-.125),vec3(.16,.055,.085)),.02);m=smax(m,-cone(w,vec3(.46,-.06,.0),vec3(.46,-.13,.025),.02,.028),.01);m=min(m,smin(cone(h,vec3(.24,-.34-.12*pose,0),vec3(.1,-.3-.1*pose,0),.12,.13),1e3,.01));
  r=U(r,vec2(m,8.));r=U(r,vec2(ell(h-vec3(.2,-.24-.05*pose,0),vec3(.17,.09+.06*pose,.13)),5.));r=U(r,vec2(ell(vec3(w.x-.32,w.y-.03-.35*(w.z-.12),w.z-.125),vec3(.05,.035,.065)),4.));
  float dt=1e3;for(int i=0;i<4;i++){float a=float(i)*.36+.1;vec3 b=vec3(.18+.2*cos(a),-.17,.16*sin(a));dt=min(dt,cone(w,b,b-vec3(0,.1+.05*float(i&1),0),.028,.004));b.y=-.27-.12*pose;dt=min(dt,cone(w,b,b+vec3(0,.09,0),.026,.004));}r=U(r,vec2(dt,3.));
  float s=1e3;for(int i=0;i<4;i++){float k=float(i);vec3 a=vec3(.18-.16*k,.42+.02*k,.08+.12*k);s=min(s,cone(w,a,a+vec3(.03-.14*k,.62-.1*k,.06+.08*k),.075,.004));}
  for(int i=0;i<4;i++){float k=float(i);vec3 a=vec3(-.05-.12*k,2.3-.08*k,.55+.07*k);s=min(s,cone(q,a,a+vec3(-.22,.5-.08*k,.2),.085,.004));}
  r=U(r,vec2(s,11.));
 }else r=U(r,vec2(ell(w-vec3(.36,.02,.13),vec3(.07,.05,.085)),4.));
 // manches et mains d'os
 for(int s=0;s<2;s++){float z=s==0?1.:-1.;vec3 f=vec3(p.xy,p.z*z);float n=pose;
  vec3 E=mix(vec3(.2,1.55,1.05),vec3(.35,1.75,1.1),n),H=s==0?mix(vec3(.95,1.5,.95),vec3(1.4,1.75,.85),n):mix(vec3(1.0,1.65,.8),vec3(1.4,3.1,.8),n);
  if(s==1&&vr>.5)H=mix(vec3(1.05,1.9,.8),vec3(1.4,2.45,.7),n);
  vec3 dir=normalize(H-E);float x=cone(f,vec3(.1,2.25,.45),E,.24,.22);x=smin(x,cone(f,E,H-dir*.12,.22,.33),.1);x=max(x,-cone(f,E+dir*.35,H+dir*.05,.12,.31));
  float t=dot(f-E,dir);x=max(x,t-length(H-E)+.05+.09*sin(atan(f.z-H.z,f.y-H.y)*5.));r=U(r,vec2(x*.7,7.));
  // pan de manche
  {vec3 a=mix(E,H,.35)-vec3(0,.2,0),o=H-dir*.15-vec3(0,.28,0),y=mix(E,H,.55)-vec3(.15,1.0,0);r=U(r,vec2(tri(f,a,o,y)-.03,7.));}
  b=min(b,cone(f,E,H,.06,.06));
  if(s==1&&vr>.5){b=min(b,poing(f,H,vec3(.1,1,0),.7));}
  else b=min(b,griffe(f,H+dir*.08,dir+vec3(0,-.1,0),vec3(-dir.y,dir.x,0),1.35,g));}
 r=U(r,vec2(b,2.));r=U(r,vec2(g,3.));
 if(vr>.5){ // lanterne au bout d'un bâton, anneaux
  vec3 H=mix(vec3(1.05,1.9,-.8),vec3(1.4,2.45,-.7),pose);float m=cone(p,H-vec3(.12,1.6,0),H+vec3(.08,1.05,0),.04,.05);
  vec2 y=bez(p,H+vec3(.08,1.05,0),H+vec3(.15,1.5,0),H+vec3(.62,1.2,0));m=min(m,y.x-.04);vec3 L=p-H-vec3(.62,.72,0);m=min(m,cone(L,vec3(0,.48,0),vec3(0,.28,0),.015,.02));
  m=min(m,cone(L,vec3(0,.36,0),vec3(0,.24,0),.03,.22));m=min(m,cone(L,vec3(0,-.26,0),vec3(0,-.34,0),.2,.08));for(int i=0;i<6;i++){float a=float(i)*1.047;m=min(m,cone(L,vec3(cos(a)*.19,.24,sin(a)*.19),vec3(cos(a)*.17,-.26,sin(a)*.17),.022,.022));}
  r=U(r,vec2(m,9.));r=U(r,vec2(ell(L-vec3(0,-.02,0),vec3(.12,.17,.12)),11.));
  for(int i=0;i<5;i++){float a=float(i)*.62-1.24;float s=length(p-vec3(.55+.12*cos(a*1.5),1.98-.12*cos(a),.38*a))-.05;r=U(r,vec2(s,9.));}}
 return r;
}
