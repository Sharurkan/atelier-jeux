vec2 map(vec3 p){
 vec3 q=vec3(p.xy,abs(p.z));float g=1e3,c=1e3,b=1e3,f=vr>1.5?.82:vr>.5?1.22:1.;vec2 r;bool ar=vr>.5&&vr<1.5;float feuD=1e3;
 // torse musclé
 float d=cone(p,vec3(-.1,1.75,0),vec3(.02,2.25,0),.33*f,.36*f);d=smin(d,ell(p-vec3(.06,2.55,0),vec3(.43,.45,.6)*f),.15);
 d=smin(d,ell(q-vec3(.3,2.58,.24),vec3(.22,.24,.27)*f),.05);d=smin(d,ell(q-vec3(-.02,2.86,.5),vec3(.26,.2,.3)*f),.08);
 for(int i=0;i<3;i++)d=smin(d,ell(q-vec3(.23-.02*float(i),2.22-.19*float(i),.1),vec3(.11,.095,.11)),.03);
 d=smin(d,ell(q-vec3(.02,2.9,.68*f+.04),vec3(.27,.26,.26)*f),.06);
 // jambes de bête
 if(!ar)for(int i=0;i<2;i++){float z=i==0?1.:-1.;vec3 e=vec3(p.xy,p.z*z);float a=i==0?.2:-.22;vec3 K=vec3(.32+a,1.15,.46),J=vec3(-.28+a,.55,.48),F=vec3(-.02+a,.13,.5);
  d=smin(d,membre(e,vec3(-.08,1.68,.25),K,J,.32*f,.2*f,.1),.08);d=smin(d,cone(e,J,F,.1,.11),.05);d=smin(d,cone(e,J,J+vec3(-.22,.12,0),.09,.004),.04);
  for(int j=0;j<3;j++){float k=float(j)-1.;vec3 s=F+vec3(.2,-.03,k*.13);d=smin(d,cone(e,F,s,.1,.08),.04);g=min(g,cone(e,s,s+vec3(.24,-.07,k*.06),.06,.004));}}
 if(ar){ // colonne de lave
  float k=sat((1.9-p.y)/1.8);vec3 e=p;e.x+=.35*sin(k*3.);float a=atan(e.z,e.x);float y=length(e.xz)-mix(.42,1.05,k*k)-.07*sin(a*3.+p.y*4.5)-.04*sin(a*7.-p.y*6.);y=max(y,p.y-1.95);y=max(y,.02-p.y);d=smin(d,y*.65,.12);
  for(int i=0;i<16;i++){float b=float(i)*.785,j=float(i&1);vec3 u=vec3(cos(b),0,sin(b));vec3 s=u*(.92-.22*j)+vec3(-.08,.02+.35*j,0);vec2 z=bez(p,s,s+u*(.34-.1*j)+vec3(.08*sin(b*3.),.4,0),s+u*.08+vec3(-.3,.95+.35*sin(b*3.+j),0));feuD=smin(feuD,z.x-(.004+.16*sin(3.14*min(1.,z.y*.8+.2)))*(1.+.25*sin(z.y*9.+b)),.08);}
 }
 // queue
 if(!ar){vec3 A=vec3(-.3,1.65,0),B=vec3(-1.3,.6,.2),C=vec3(-1.75,1.55,.5);vec2 t=bez(p,A,B,C);d=smin(d,t.x-mix(.17,.03,t.y),.1);g=min(g,cone(p,C-vec3(0,.05,0),C+vec3(-.18,.5,.08),.12,.004));g=min(g,cone(p,C,C+vec3(-.3,.08,.02),.08,.004));}
 // bras
 vec3 HA=mix(ar?vec3(.45,2.15,1.45):vec3(.62,1.75,1.0),ar?vec3(.95,2.55,1.3):vec3(.95,2.0,1.05),pose),KA=mix(ar?vec3(-.2,2.35,1.4):vec3(-.12,2.05,1.1),ar?vec3(-.15,2.5,1.6):vec3(-.1,2.2,1.2),pose),D=mix(vec3(.4,1.,-.1),vec3(.75,.75,-.1),pose);
 vec3 HB=mix(ar?vec3(.8,2.9,-1.4):vec3(.85,1.75,-.85),ar?vec3(.8,3.9,-1.3):vec3(.95,3.45,-1.05),pose),KB=mix(ar?vec3(.1,2.35,-1.5):vec3(.1,1.95,-1.12),ar?vec3(.1,3.2,-1.6):vec3(.15,2.9,-1.3),pose);
 for(int i=0;i<2;i++){vec3 K=i==0?KA:KB,H=i==0?HA:HB,S=vec3(.0,2.85,(i==0?.7:-.7)*mix(1.,f,.8));d=smin(d,membre(p,S,K,H,.23*f,.165*f,.125*f),.07);d=smin(d,ell(p-mix(S,K,.45)-vec3(.05,0,0),vec3(.2,.22,.2)*f),.06);d=smin(d,ell(p-mix(K,H,.3),vec3(.2,.2,.19)*f),.06);
  g=min(g,cone(p,K,K+normalize(K-mix(S,H,.5))*(vr>1.5?.75:.36),.1,.004));
  vec3 dir=normalize(H-K);if(i==1&&ar)d=smin(d,poing(p,H,D,1.05),.05);else d=smin(d,griffe(p,H+dir*.06,dir,vec3(-dir.y,dir.x,0),vr>1.5?1.6:1.4,g),.05);
  if(ar){float s=abs(cone(p,mix(K,H,.35),mix(K,H,.8),.19,.17))-.03;s=max(s,-dot(p-mix(K,H,.35),dir));s=max(s,dot(p-mix(K,H,.8),dir));b=min(b,s);}}
 if(ar)for(int i=0;i<2;i++){float n=i==0?1.:-1.;vec3 S=vec3(.05,2.4,n*.62),K=mix(vec3(.1,1.75,n*1.25),vec3(.05,1.95,n*1.4),pose),H=mix(vec3(.85,1.45,n*1.1),vec3(1.15,1.95,n*1.05),pose);d=smin(d,membre(p,S,K,H,.22,.17,.13),.08);vec3 j=normalize(H-K);d=smin(d,griffe(p,H+j*.06,j,vec3(-j.y,j.x,0),1.5,g),.05);g=min(g,cone(p,K,K+vec3(-.32,-.12,n*.12),.1,.004));}
 // tête
 d=smin(d,cone(p,vec3(.1,2.85,0),vec3(.28,3.15,0),.24,.2),.08);
 vec3 h=(p-vec3(ar?.46:.4,ar?3.42:3.32,0));h.xz=rot(.35)*h.xz;if(ar)h/=1.15;h.xy=rot(.12)*h.xy;vec3 w=vec3(h.xy,abs(h.z));float o=.06+.15*pose;
 float x=ell(h-vec3(-.02,.06,0),vec3(.33,.34,.28));x=smin(x,cone(h,vec3(.1,-.06,0),vec3(.34,-.12,0),.22,.15),.08);x=smin(x,cone(w,vec3(.38,.04,.05),vec3(.1,.2,.28),.055,.075),.04);x=smin(x,cone(w,vec3(.3,-.08,.13),vec3(-.05,-.08,.29),.05,.07),.04);
 x=smax(x,-ell(h-vec3(.34,-.23-o*.3,0),vec3(.24,.04+o*.7,.19)),.02);x=smin(x,cone(h,vec3(.02,-.2,0),vec3(.32,-.34-o,0),.17,.09),.04);x=smin(x,cone(w,vec3(.22,-.3-o*.8,.08),vec3(.42,-.52-o,.1),.06,.004),.03);
 {float e=tri(w,vec3(-.02,.1,.26),vec3(-.06,-.08,.26),vec3(-.42,.2,.62))-.03;x=smin(x,e,.04);}
 d=smin(d,x*(ar?1.15:1.),.05);r=vec2(d*.85,1.);r=U(r,vec2(ell(h-vec3(.24,-.23-o*.3,0),vec3(.2,.08+o*.7,.17)),5.));
 {vec3 e=w-vec3(.31,.06,.13);e.xy=rot(.35)*e.xy;r=U(r,vec2(ell(e,vec3(.075,.04,.075)),4.));if(vr>1.5){r=U(r,vec2(length(w-vec3(.27,.19,.1))-.035,4.));r=U(r,vec2(length(w-vec3(.2,.0,.24))-.035,4.));}}
 for(int i=0;i<4;i++){float a=float(i)*.42+.12;vec3 s=vec3(.2+.23*cos(a),-.17,.19*sin(a));c=min(c,cone(w,s,s-vec3(0,i==1?.19:.09,0),.034,.004));vec3 t=vec3(.17+.21*cos(a),-.27-o*1.2,.17*sin(a));c=min(c,cone(w,t,t+vec3(0,i==1?.15:.08,0),.03,.004));}
 r=U(r,vec2(c,3.));
 // cornes
 float n=1e3;
 if(vr<.5){vec2 s=bez(w,vec3(-.02,.28,.16),vec3(-.1,.62,.42),vec3(.2,.95,.42));n=s.x-mix(.105,.006,s.y)*(1.+.08*sin(s.y*40.));for(int i=0;i<4;i++){float k=float(i);vec3 a=vec3(-.35-.05*k,2.95-.28*k,0);n=min(n,cone(p,a,a+vec3(-.32,.25-.05*k,0),.11,.004));}
  for(int i=0;i<3;i++){float k=float(i);vec3 a=vec3(-.05,3.02-.02*k,.6+.15*k);n=min(n,cone(q,a,a+vec3(-.12,.38-.06*k,.12+.05*k),.085,.004));}}
 else if(vr<1.5){vec2 s=bez(w,vec3(-.05,.24,.2),vec3(-.55,.75,.75),vec3(-.5,-.05,.85));n=s.x-mix(.17,.1,s.y)*(1.+.08*sin(s.y*46.));vec2 t=bez(w,vec3(-.5,-.05,.85),vec3(-.42,-.6,.92),vec3(.32,-.32,.88));n=smin(n,t.x-mix(.1,.006,t.y)*(1.+.08*sin(t.y*36.)),.03);
  for(int i=0;i<11;i++){float k=(float(i)-5.)*.62;vec3 a=vec3(-.12-.06*abs(k),.24-.07*abs(k),k*.085);vec2 z=bez(h,a,a+vec3(-.12,.5,k*.07),a+vec3(-.75+.05*k,.95-.14*abs(k)+.22*sin(k*5.),k*.1));feuD=smin(feuD,z.x-mix(.13,.004,z.y)*(1.+.3*sin(z.y*9.+k*4.)),.07);}
  for(int i=0;i<3;i++){float k=float(i)-1.;n=min(n,cone(h,vec3(.05,.33,k*.13),vec3(-.02,.85-.2*abs(k),k*.32),.075,.004));}}
 else{vec2 s=bez(w,vec3(-.1,.22,.15),vec3(-.6,.5,.3),vec3(-1.25,.42,.32));n=s.x-mix(.12,.006,s.y);s=bez(w,vec3(-.18,.08,.22),vec3(-.6,.1,.45),vec3(-1.0,-.15,.5));n=min(n,s.x-mix(.09,.006,s.y));for(int i=0;i<6;i++){float k=float(i);vec3 a=vec3(-.3-.04*k,3.0-.24*k,0);n=min(n,cone(p,a,a+vec3(-.5+.04*k,.32-.05*k,0),.1,.004));}}
 r=U(r,vec2(min(n*.85,g),2.));
 if(ar)r=U(r,vec2(feuD*.7,13.));
 // pagne et ceinture
 if(!ar){float y=abs(cone(p,vec3(-.08,1.6,0),vec3(-.08,1.78,0),.38*f,.37*f))-.045;y=max(y,abs(p.y-1.72)-.09);b=min(b,y);float s=abs(p.x-.3+.08*sin(p.y*6.)-.12*(1.7-p.y))-.025;s=max(s,abs(p.z)-.24+.04*sin(p.y*9.));s=max(s,max(p.y-1.75,.72+.14*abs(sin(p.z*14.))-p.y));r=U(r,vec2(s*.7,7.));s=abs(p.x+.42-.1*sin(p.y*5.)+.2*(1.7-p.y))-.025;s=max(s,abs(p.z)-.3);s=max(s,max(p.y-1.75,.6+.16*abs(sin(p.z*11.))-p.y));r=U(r,vec2(s*.7,7.));}
 if(ar){for(int i=0;i<2;i++){vec3 s=q-vec3(.0,3.05-.15*float(i),.74+.08*float(i));s.yz=rot(-.5)*s.yz;b=min(b,max(ell(s,vec3(.38,.25,.36)),-s.y-.03));}b=min(b,cone(q,vec3(-.02,3.2,.82),vec3(-.15,3.75,1.2),.12,.004));b=min(b,cone(q,vec3(.0,3.05,1.0),vec3(-.1,3.3,1.62),.1,.004));}
 r=U(r,vec2(b*.85,ar?9.:10.));
 // ailes
 if(vr<1.5){float s=ar?1.25:.95;vec3 A=vec3(-.3,2.75,.25),K=vec3(-.75*s-.1,3.35*s-.25,.85*s),T=vec3(-.55*s,4.1*s-.4,1.5*s);if(ar)T=vec3(-.85,4.35,1.75);vec3 F[4];F[0]=T;F[1]=K+vec3(-1.35,.25,1.05)*s;F[2]=K+vec3(-1.35,-.95,.7)*s;F[3]=K+vec3(-.65,-1.6,.2)*s;
  float y=cone(q,A,K,.12,.09),m=1e3;for(int i=0;i<4;i++){vec2 t=bez(q,K,(K+F[i])*.5+vec3(-.05,.22,.1),F[i]);y=smin(y,t.x-mix(.07,.012,t.y),.03);}
  for(int i=0;i<3;i++){vec3 G=F[i],H=F[i+1],M=(G+H)*.5;float ra=length(G-H)*.62;vec3 S=M+normalize(M-K)*ra*.72;m=min(m,smax(tri(q,K,G,H)-.014,ra*.98-length(q-S),.03));}m=min(m,tri(q,K,F[3],A)-.014);
  r=U(r,vec2(y*.85,1.));r=U(r,vec2(m*.8,8.));r=U(r,vec2(cone(q,K,K+vec3(.12,.4,.05),.07,.004),2.));}
 if(ar){vec3 s=loc(p,HB,D);float y=lame(s,.3,2.5,.24);vec3 e=vec3(abs(s.x),s.yz);for(int i=0;i<4;i++){float k=float(i);y=min(y,cone(e,vec3(.12,.7+.38*k,0),vec3(.36,.95+.38*k,0),.07,.004));}r=U(r,vec2(y,9.));r=U(r,vec2(max(max(lame(s,.3,2.5,.24)-.014,abs(s.x)-.07),s.y-2.2),11.));r=U(r,vec2(min(cone(s,vec3(0,-.5,0),vec3(0,.3,0),.055,.06),min(length(s-vec3(0,-.58,0))-.11,cone(e,vec3(0,.28,0),vec3(.42,.12,0),.09,.02))),2.));}
 if(vr>1.5){float s=1e3;for(int i=0;i<3;i++){float k=float(i);s=min(s,ell(q-vec3(.43-.05*k,2.62-.2*k,.0),vec3(.06,.05,.13-.03*k)));}r=U(r,vec2(s,11.));}
 return r;
}
