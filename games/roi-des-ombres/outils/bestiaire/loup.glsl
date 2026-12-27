vec2 map(vec3 p){
 vec3 q=vec3(p.xy,abs(p.z));float g=1e3,c=1e3,me=1e3;p.x-=.0;
 float d=ell(p-vec3(.75,1.62,0),vec3(.78,.72,.56));d=smin(d,cone(p,vec3(.4,1.62,0),vec3(-1.1,1.55,0),.5,.4),.25);d=smin(d,ell(q-vec3(-1.15,1.42,.24),vec3(.46,.52,.28)),.18);d=smin(d,ell(q-vec3(.72,1.45,.3),vec3(.36,.5,.24)),.15);
 // pattes
 for(int s=0;s<2;s++){float z=s==0?1.:-1.;float f=(s==0?1.:.0)*pose;vec3 e=vec3(p.xy,p.z*z);if(e.z<-.2)continue;
  float dx=s==0?.12:-.2;vec3 E=mix(vec3(.55+dx,.88,.42),vec3(1.2,1.1,.5),f),P=mix(vec3(.9+dx,.42,.42),vec3(1.75,1.0,.5),f),T=mix(vec3(.93+dx,.12,.42),vec3(2.05,.85,.5),f);
  d=smin(d,membre(e,vec3(.78,1.35,.36),E,P,.32,.2,.125),.1);d=smin(d,cone(e,P,T,.125,.125),.05);
  vec3 B=vec3(-1.45+dx,.52,.42),C=vec3(-1.25+dx,.12,.42);d=smin(d,membre(e,vec3(-1.12,1.3,.32),vec3(-.78+dx,.88,.45),B,.42,.24,.12),.1);d=smin(d,cone(e,B,C,.12,.125),.05);
  for(int j=0;j<2;j++){vec3 o=j==0?T:C;for(int i=0;i<3;i++){float k=float(i)-1.;vec3 a=o+vec3(.12,-.02,k*.085);d=smin(d,length(e-a)-.075,.03);g=min(g,cone(e,a+vec3(.04,0,0),a+vec3(.2,-.08,k*.02),.034,.004));}}
  d=smin(d,cone(e,E+vec3(-.05,.05,0),E+vec3(-.38,-.02,.02),.13,.004),.06);d=smin(d,cone(e,B+vec3(-.02,.05,0),B+vec3(-.25,.12,0),.09,.004),.05);}
 // queue
 vec2 t=bez(p,vec3(-1.45,1.6,0),vec3(-2.3,2.25,.05),vec3(-3.0,1.55,.15));d=smin(d,t.x-(.1+.2*sin(t.y*2.9)*(1.-.4*t.y)),.12);
 for(int i=0;i<5;i++){float k=.3+.16*float(i);vec3 a=bp(vec3(-1.45,1.6,0),vec3(-2.3,2.25,.05),vec3(-3.0,1.55,.15),k);d=smin(d,cone(p,a+vec3(0,(i&1)==0?-.08:.08,0),a+vec3(-.42,(i&1)==0?-.28:.1,.03),.13,.004),.05);}
 // crinière
 for(int i=0;i<8;i++){float k=float(i)/7.;vec3 a=mix(vec3(1.5,2.3,0),vec3(-.6,1.98,0),k);d=smin(d,cone(p,a-vec3(0,.12,0),a+vec3(-.5,.38-.18*k,0),.24,.004),.08);
  vec3 b=mix(vec3(1.45,2.05,.32),vec3(.1,1.75,.42),k);d=smin(d,cone(q,b,b+vec3(-.5,-.2+.16*float(i&1),.2),.23,.004),.06);
  vec3 e=mix(vec3(1.6,1.75,.2),vec3(.7,1.15,.26),k);d=smin(d,cone(q,e,e+vec3(-.2,-.5,.08),.22,.004),.06);}
 // cou et tête
 d=smin(d,cone(p,vec3(.85,1.78,0),vec3(1.6,2.13,0),.66,.42),.2);
 vec3 h=p-vec3(1.85,2.22-.05*pose,0);h.xz=rot(.22)*h.xz;h.xy=rot(.02)*h.xy;h/=1.22;vec3 w=vec3(h.xy,abs(h.z));float o=.18+.4*pose;
 float x=ell(h,vec3(.42,.34,.35));x=smin(x,cone(h,vec3(.2,-.02,0),vec3(.82,-.14,0),.25,.13),.1);x=smin(x,ell(w-vec3(.0,-.16,.25),vec3(.26,.2,.14)),.08);
 x=smin(x,cone(w,vec3(.52,.1,.09),vec3(.08,.3,.27),.055,.08),.05);
 {float e=cone(w,vec3(-.06,.22,.2),vec3(-.26,.68,.34),.17,.015);e=smax(e,-cone(w,vec3(.06,.26,.27),vec3(-.2,.6,.4),.1,.01),.02);x=smin(x,e,.04);}
 for(int i=0;i<3;i++){float k=float(i);x=smin(x,cone(w,vec3(-.05,-.1-.09*k,.3),vec3(-.5,-.2-.16*k,.46),.11,.004),.04);}
 x=smax(x,-ell(h-vec3(.62,-.27,0),vec3(.5,.1,.2)),.03);
 vec3 j=h-vec3(.02,-.2,0);j.xy=rot(-o)*j.xy;vec3 jw=vec3(j.xy,abs(j.z));
 float y=cone(j,vec3(0,-.02,0),vec3(.72,-.02,0),.17,.09);y=smax(y,-ell(j-vec3(.5,.1,0),vec3(.45,.11,.12)),.02);x=smin(x,y,.03);
 d=smin(d,x*1.22,.08);vec2 r=vec2(d*.82,1.);
 r=U(r,vec2(ell(h-vec3(.42,-.2,0),vec3(.42,.12,.15)),5.));r=U(r,vec2(ell(j-vec3(.42,.02,0),vec3(.42,.055,.09)),5.));
 r=U(r,vec2(length(h-vec3(.88,-.05,0))-.07,12.));
 {vec3 e=w-vec3(.4,.09,.2);e.xy=rot(.3)*e.xy;r=U(r,vec2(ell(e,vec3(.12,.05,.08)),4.));}
 for(int i=0;i<6;i++){float k=float(i)/5.;vec3 a=mix(vec3(.86,-.18,.06),vec3(.3,-.2,.19),k);float l=i==1?.26:i==4?.17:.1;c=min(c,cone(w,a,a+vec3(-.02,-l,0),.024+.1*l,.004));vec3 b=mix(vec3(.7,.04,.05),vec3(.24,.05,.13),k);c=min(c,cone(jw,b,b+vec3(-.01,l*.85,.01),.022+.1*l,.004));}
 r=U(r,vec2(g,2.));r=U(r,vec2(c*1.1,3.));
 if(vr<.5){ // plaques et piques de fer
  for(int i=0;i<5;i++){float k=float(i)/4.;vec3 a=mix(vec3(.72,2.18,0),vec3(-1.25,1.88,0),k);vec3 e=p-a;e.xy=rot(.35)*e.xy;float s=max(ell(e+vec3(0,.2,0),vec3(.36,.3,.5)),-e.y-.1);me=min(me,s);me=min(me,cone(p,a+vec3(0,.05,0),a+vec3(-.3,.62-.2*k,0),.12,.004));me=min(me,cone(q,a+vec3(.0,-.08,.3),a+vec3(-.24,.26-.1*k,.62),.085,.004));}
  me=min(me,max(ell(w*1.12-vec3(.28,.2,0),vec3(.42,.19,.3)),-(w.y-.12)));
 }else{ // cristaux de givre
  float s=1e3;for(int i=0;i<6;i++){float k=float(i)/5.;vec3 a=mix(vec3(.85,2.15,0),vec3(-1.2,1.85,0),k);s=min(s,cone(p,a,a+vec3(-.34,.75-.35*k,.12*sin(k*20.)),.13,.004));s=min(s,cone(q,a+vec3(.05,-.1,.25),a+vec3(-.2,.3,.6),.08,.004));}r=U(r,vec2(s,11.));}
 return U(r,vec2(me*.9,9.));
}
