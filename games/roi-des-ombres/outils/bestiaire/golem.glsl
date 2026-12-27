float roc(vec3 p,vec3 b,float r){float d=boite(p,b,r);d=max(d,dot(abs(p),normalize(vec3(1,1,1)))-dot(b,vec3(.577))*.8);return d;}
vec2 map(vec3 p){
 vec3 q=vec3(p.xy,abs(p.z));float d,g=1e3,c=1e3;
 vec3 t=p-vec3(.08,2.15,0);t.xy=rot(.12)*t.xy;d=roc(t,vec3(.68,.7,.98),.12);
 d=smin(d,roc(p-vec3(-.02,1.35,0),vec3(.48,.42,.55),.1),.05);
 {vec3 s=q-vec3(-.02,2.72,.98);s.yz=rot(-.35)*s.yz;d=smin(d,roc(s,vec3(.56,.5,.52),.1),.03);}
 d=smin(d,roc(p-vec3(-.38,2.75,0),vec3(.45,.4,.62),.1),.05);
 // jambes
 {vec3 s=q-vec3(.02,.92,.45);d=smin(d,roc(s,vec3(.34,.42,.33),.08),.03);s=q-vec3(.05,.4,.52);d=smin(d,roc(s,vec3(.36,.36,.36),.08),.02);s=q-vec3(.2,.13,.55);d=smin(d,roc(s,vec3(.52,.17,.4),.06),.02);}
 // bras
 for(int i=0;i<2;i++){float z=i==0?1.:-1.;vec3 e=vec3(p.xy,p.z*z);float n=i==0?pose:pose*.25;
  vec3 S=vec3(.05,2.4,1.25),E=mix(vec3(-.05,1.65,1.5),vec3(.25,2.75,1.75),n),H=mix(vec3(.45,.98,1.45),vec3(.85,3.5,1.45),n);if(i==1){E=mix(vec3(.1,1.6,1.45),vec3(.2,1.75,1.5),n);H=mix(vec3(.75,1.1,1.3),vec3(1.1,1.4,1.3),n);}if(vr>.5){if(i==1){E=mix(vec3(.1,1.6,1.45),vec3(.25,2.6,1.7),pose);H=mix(vec3(.75,1.1,1.3),vec3(1.1,3.3,1.3),pose);}else{E=vec3(-.05,1.65,1.5);H=mix(vec3(.45,.98,1.45),vec3(.8,1.15,1.4),pose);}}
  d=smin(d,cone(e,S,E,.3,.26),.04);d=smin(d,cone(e,E,mix(E,H,.55),.34,.42),.04);vec3 s=loc(e,H,H-E);d=smin(d,roc(s,vec3(.44,.42,.42),.1),.03);
  for(int j=0;j<4;j++){vec3 f=s-vec3(.3,.3,-.3+.2*float(j));d=min(d,roc(f,vec3(.2,.17,.105),.04));}
  if(vr>.5)for(int j=0;j<3;j++){float k=float(j)-1.;vec3 a=mix(E,H,.35)+vec3(-.25,.1,.12*k);c=min(c,cone(e,a,a+vec3(-.45,.35,.2*k+.12),.13,.004));}
 }
 // tête
 vec3 h=p-vec3(.72,2.74,0);h.xz=rot(.45)*h.xz;h/=1.2;vec3 w=vec3(h.xy,abs(h.z));float x=roc(h,vec3(.34,.34,.32),.07);x=min(x,roc(w-vec3(.24,.18,.13),vec3(.16,.09,.19),.03));x=smax(x,-boite(w-vec3(.36,.04,.15),vec3(.12,.06,.1),.02),.01);
 float o=.05+.12*pose;x=max(x,-boite(h-vec3(.36,-.17,0),vec3(.12,.02+o*.5,.24),.01));x=min(x,roc(h-vec3(.1,-.3-o,0),vec3(.33,.12,.29),.04));d=min(d,x*1.2);
 d-=.05*(bru(p*3.3)-.5)+.025*(bru(p*8.)-.5);vec2 r=vec2(d*.72,1.);
 r=U(r,vec2(boite(w-vec3(.27,.04,.15),vec3(.05,.045,.09),.02),4.));r=U(r,vec2(boite(h-vec3(.2,-.2,0),vec3(.1,.1+o,.22),.02),5.));
 // coeur
 {vec3 s=t-vec3(.62,.0,0);r=U(r,vec2((dot(abs(s),vec3(.577))-.14),11.));}
 if(vr>.5){ // colosse : crêtes de glace
  for(int i=0;i<6;i++){float k=float(i),a=k*1.9;vec3 b=vec3(-.1+.2*sin(a),2.95,1.0+.22*cos(a));c=min(c,cone(q,b,b+vec3(-.25+.28*sin(a),.95-.12*k,.35*cos(a)+.15),.19,.01));}
  for(int i=0;i<5;i++){float k=float(i)/4.;vec3 a=mix(vec3(-.35,3.0,0),vec3(-.6,1.7,0),k);c=min(c,cone(p,a,a+vec3(-.55-.2*k,.95-.9*k,0),.2,.01));}
  for(int i=0;i<3;i++){float k=float(i)-1.;vec3 a=h-vec3(-.02,.28,.0);c=min(c,cone(a,vec3(0,0,k*.18),vec3(-.12,.55-.18*abs(k),k*.36),.1,.006));}
  for(int i=0;i<5;i++){float k=float(i)-2.;vec3 a=h-vec3(.3-.03*k*k,-.36-o,k*.11);c=min(c,cone(a,vec3(0),vec3(.08,-.55+.1*abs(k),k*.03),.085,.004));}
  vec3 H=mix(vec3(.75,1.1,-1.3),vec3(1.1,3.3,-1.3),pose),D=mix(vec3(.12,1.,-.1),vec3(.6,.8,-.1),pose);vec3 s=loc(p,H,D);g=min(g,cone(s,vec3(0,-.6,0),vec3(0,1.25,0),.1,.09));vec3 e=s-vec3(0,1.35,0);float ma=max(boite(e,vec3(.66,.38,.38),.03),dot(abs(e),vec3(.577))-.62);c=min(c,ma);c=min(c,cone(vec3(abs(e.x),e.yz),vec3(.5,0,0),vec3(1.05,.0,0),.3,.02));
  for(int i=0;i<3;i++){float k=float(i);vec3 a=vec3(.15+.1*k,.5,.8-.1*k);c=min(c,cone(q,a,a+vec3(-.1+.1*k,.42,.25),.1,.005));}
 }else{ // scorie : cheminées et éclats
  for(int i=0;i<4;i++){float k=float(i);vec3 a=vec3(-.35-.12*k,3.02-.12*k,.25+.28*k);g=min(g,max(cone(q,a,a+vec3(-.18,.42-.05*k,.08),.2,.12),-cone(q,a+vec3(-.12,.25,.05),a+vec3(-.2,.65,.09),.05,.12)));c=min(c,length(q-a-vec3(-.13,.28-.05*k,.06))-.1);}
 }
 r=U(r,vec2(g,10.));return U(r,vec2(c*.9,11.));
}
