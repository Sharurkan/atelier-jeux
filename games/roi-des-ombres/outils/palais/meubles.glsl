 // Palais : B = (largeur, hauteur, profondeur), C.y = style 0 nuit, 1 royal, 2 cristal, 3 démon (le trône et les gardes du style royal)
 float sy=C.y,H=B.y,W=B.x;
 // crâne de démon, de face : k sa taille ; les yeux sont des braises
 #define CRANE(P,k) {vec3 w=(P)/(k);vec3 g=vec3(abs(w.x),w.yz);float c=length(w*vec3(.95,1.05,1.1)-vec3(0,.12,0))-.95;c=smin(c,cone(w,vec3(0,-.3,.35),vec3(0,-1.25,.45),.62,.36),.3);c=smin(c,cone(g,vec3(.5,-.2,.4),vec3(.95,.05,.2),.3,.2),.2);vec3 e=vec3(g.x-.45,g.y+.02-(g.x-.45)*.7,g.z-.85);c=max(c,.2-length(e*vec3(.62,1.15,.55)));o=U(o,vec2(c*(k)*.7,1.));o=U(o,vec2((length(e*vec3(.7,1.3,1.)+vec3(0,0,.22))-.2)*(k)*.7,5.));o=U(o,vec2(cone(g,vec3(.26,-1.4,.6),vec3(.28,-2.,.62),.12,.015)*(k),1.));}
 if(C.x==20.){ // mur de la salle ; C.y = 1 : en ruine
  float d=max(q.z,-.35-q.z);float bx=q.x-2.4*(floor(q.x/2.4)+.5);float m=1.;
  d+=.013*joints(q.xy,vec2(.62,.27));
  float ni=ogive(vec2(bx,q.y-.38),.78,2.1);if(abs(q.x)>2.4){d=max(d,-max(ni,-.16-q.z));float ar=max(abs(ni)-.045,abs(q.z)-.06);if(ar<d){d=ar;m=C.y>.5?1.:3.;}}
  float px_=q.x-2.4*round(q.x/2.4);if(abs(q.x)<1.2)px_=abs(q.x)-1.42;vec3 c=vec3(px_,q.y,q.z-.06);float l=length(c.xz);float co=l-.2*(1.-.04*abs(cos(atan(c.x,c.z)*7.)));
  co=min(co,boite(c-vec3(0,.2,0),vec3(.3,.22,.3),.03));co=min(co,max(l-.27,abs(q.y-.5)-.05));if(co<d){d=co;m=1.;}
  float ca=boite(c-vec3(0,4.35,0),vec3(.33,.1,.33),.02);ca=min(ca,max(l-.2-.12*sat((q.y-3.9)*2.6),abs(q.y-4.1)-.18));if(ca<d){d=ca;m=C.y>.5?1.:3.;}
  float mo=min(boite(q-vec3(0,.12,.05),vec3(20.,.13,.12),.02),boite(q-vec3(0,4.62,.05),vec3(20.,.16,.2),.03));if(mo<d){d=mo;m=1.;}float li=boite(q-vec3(0,4.62,.27),vec3(20.,.035,.03),.01);if(li<d){d=li;m=C.y>.5?1.:3.;}
  float fe=ogive(vec2(q.x,q.y-1.75),.92,1.35);d=max(d,-fe);float ca2=max(abs(fe)-.07,abs(q.z)-.12);if(ca2<d){d=ca2;m=C.y>.5?1.:3.;}
  if(C.y>.5){float n1=bru(vec3(q.x*.8+3.,1.,2.),999.),n2=bru(vec3(q.x*4.+9.,q.y*4.,q.z*3.),999.);d=max(d,q.y-3.0-2.6*n1-.6*n2);float tr=bru(vec3(q.x*.9+17.,q.y*1.1,5.),999.)+.22*(n2-.5);d=max(d,(tr-.74)*1.1);d+=.03*smoothstep(.06,0.,vor(vec3(q.x*1.6,q.y*1.6,q.z*1.6+4.),999.).x)*step(.45,n1);}
  return vec2(d*.6,m);}
 if(C.x==21.){ // trône
  vec2 o=vec2(boite(q-vec3(0,.07,0),vec3(W*1.05,.09,.7),.02),1.);o=U(o,vec2(boite(q-vec3(0,.21,-.05),vec3(W*.86,.08,.55),.02),1.));o=U(o,vec2(boite(q-vec3(0,.28,.35),vec3(W*.8,.015,.2),.01),3.));
  o=U(o,vec2(boite(q-vec3(0,.62,.05),vec3(W*.52,.33,.36),.03),1.));o=U(o,vec2(boite(q-vec3(0,1.0,.1),vec3(W*.45,.09,.34),.08),3.));
  float ax=abs(q.x);vec3 s=vec3(ax,q.yz);o=U(o,vec2(boite(s-vec3(W*.56,1.02,.12),vec3(.1,.42,.36),.04),1.));if(sy==3.){CRANE(s-vec3(W*.56,1.56,.44),.15)}else o=U(o,vec2(length(s-vec3(W*.56,1.5,.4))-.13,sy==2.?5.:1.));lu=.7;
  float do_=max(ogive(vec2(q.x,q.y-.3),W*.56,H*.6),abs(q.z+.32)-.1);o=U(o,vec2(do_,1.));float de=max(ogive(vec2(q.x,q.y-.6),W*.4,H*.5),abs(q.z+.22)-.05);de+=.02*step(.8,cos(q.x*22.)*cos(q.y*22.));o=U(o,vec2(de,3.));
  float to=.3+H*.6+W*.56*1.35;if(sy==3.){ // démon : cornes, griffes et crâne
   float h=cone(s,vec3(.16,to-.5,-.2),vec3(.62,to-.3,-.25),.15,.12);h=smin(h,cone(s,vec3(.62,to-.3,-.25),vec3(.86,to+.12,-.25),.12,.075),.06);h=smin(h,cone(s,vec3(.86,to+.12,-.25),vec3(.68,to+.62,-.2),.075,.008),.05);h-=.012*cos((s.x+s.y)*34.);o=U(o,vec2(h,1.));
   for(int i=0;i<4;i++){float f=float(i);vec3 a=vec3(W*.54,.72+.42*f,-.32),b=a+vec3(.34-.05*f,.1+.02*f,0),c=b+vec3(.06,.34-.03*f,.02);float k=smin(cone(s,a,b,.1,.065),cone(s,b,c,.065,.006),.04);o=U(o,vec2(k,1.));}
   float cr=cone(s,vec3(0,to-.12,-.26),vec3(0,to+.34,-.28),.09,.008);o=U(o,vec2(cr,1.));CRANE(q-vec3(0,to-.5,-.02),.27)
   for(int i=0;i<3;i++){float f=float(i);o=U(o,vec2(cone(s,vec3(W*(.3+.3*f),.2,.62-.06*f),vec3(W*(.32+.34*f),.46,.74-.06*f),.05,.006),1.));}
   lu=1.;return vec2(o.x*.55,o.y);}
  for(int i=0;i<4;i++){float f=float(i);vec3 a=vec3(f*W*.2,to-.55-f*f*.17+(i==0?.4:0.),-.32);vec3 b=a+(sy==0.?vec3(.1+.16*f,.62-.06*f,0):sy==1.?vec3(.02*f,.36,0):vec3(.1*f,.75-.12*f,0));float k=cone(s,a,b,.09,sy==1.?.03:.008);o=U(o,vec2(k,sy==2.?5.:1.));if(sy==1.)o=U(o,vec2(length(s-b)-.075,1.));}
  o=U(o,vec2(length((q-vec3(0,to-.42,-.2))*vec3(1,.75,1))-.13,5.));lu=1.;return vec2(o.x*.65,o.y);}
 if(C.x==22.){ // statue de chevalier sur son socle
  vec3 s=vec3(abs(q.x),q.yz);vec2 o=vec2(boite(q-vec3(0,.3,0),vec3(W*.62,.3,.42),.03),1.);o=U(o,vec2(boite(q-vec3(0,.62,0),vec3(W*.7,.05,.48),.02),3.));vec3 t=q-vec3(0,.66,0);vec3 u=vec3(abs(t.x),t.yz);
  float c=cone(u,vec3(.13,.05,0),vec3(.11,.85,0),.13,.13);c=smin(c,cone(t,vec3(0,.85,0),vec3(0,1.45,0),.24,.3),.12);c=smin(c,cone(u,vec3(.36,1.5,0),vec3(.46,1.05,.12),.15,.09),.08);c=smin(c,cone(u,vec3(.46,1.05,.12),vec3(.08,.86,.34),.09,.08),.06);o=U(o,vec2(c,1.));
  float ca=max(boite(t-vec3(0,.75,-.18),vec3(.42-.1*(t.y-.7),.78,.07),.05),-9.);ca+=.03*sin(t.x*17.);o=U(o,vec2(ca,3.));float he=length((t-vec3(0,1.86,0))/vec3(1,1.2,1))-.2;he=max(he,-boite(t-vec3(0,1.86,.2),vec3(.13,.025,.12),.01));o=U(o,vec2(he,1.));o=U(o,vec2(boite(t-vec3(0,1.86,.08),vec3(.12,.03,.05),.01),5.));lu=.9;
  if(sy==3.){float h=smin(cone(u,vec3(.13,1.95,0),vec3(.36,2.02,0),.08,.06),cone(u,vec3(.36,2.02,0),vec3(.4,2.38,.03),.06,.007),.05);h=smin(h,1e2,.01);o=U(o,vec2(h,1.));for(int i=0;i<3;i++){float f=float(i);o=U(o,vec2(cone(u,vec3(.3+.07*f,1.56-.06*f,0),vec3(.42+.12*f,1.9-.13*f,-.02),.065,.006),1.));}CRANE(t-vec3(0,.98,.44),.13)}if(sy==0.)o=U(o,vec2(cone(u,vec3(.14,1.98,0),vec3(.36,2.34,0),.06,.008),1.));if(sy==1.){o=U(o,vec2(cone(t,vec3(0,2.05,0),vec3(0,2.38,-.1),.05,.13),3.));}if(sy==2.)for(int i=0;i<4;i++){float f=float(i);o=U(o,vec2(cone(u,vec3(.2,1.4,-.2),vec3(.75-.1*f,2.15-.32*f,-.28),.07,.012),5.));}
  o=U(o,vec2(boite(t-vec3(0,.52,.4),vec3(.05,.5,.02),.01),sy==2.?5.:1.));o=U(o,vec2(boite(t-vec3(0,1.02,.4),vec3(.2,.035,.04),.02),3.));return vec2(o.x*.65,o.y);}
 if(C.x==23.){ // lustre
  vec2 o=vec2(max(length(q.xz)-.018,abs(q.y-H*.75)-H*.25),1.);lu=1.;for(int k=0;k<2;k++){float R_=k==0?W*.8:W*.45,y0=k==0?.35:.8;if(k==1&&sy==0.)break;vec3 t=q-vec3(0,y0,0);o=U(o,vec2(length(vec2(length(t.xz)-R_,t.y))-.045,1.));
   float n=k==0?8.:5.;float a=atan(t.z,t.x);float ia=(floor(a/6.2832*n)+.5)*6.2832/n;vec3 c=vec3(cos(ia)*R_,0,sin(ia)*R_);if(sy==2.){o=U(o,vec2(cone(t,c+vec3(0,.02,0),c-vec3(0,.34,0),.07,.01),5.));o=U(o,vec2(cone(t,c,c+vec3(0,.2,0),.05,.01),5.));}else{o=U(o,vec2(cone(t,c,c+vec3(0,.17,0),.045,.04),3.));vec3 v=t-c-vec3(0,.26,0);o=U(o,vec2(length(v*vec3(1,.55,1))-.05+v.y*.12,5.));}
   o=U(o,vec2(cone(t,c,vec3(0,H*.5-y0+.1,0),.014,.014),1.));}
  o=U(o,vec2(length((q-vec3(0,.22,0))*vec3(1,.7,1))-.1,5.));return vec2(o.x*.55,o.y);}
 if(C.x==24.){ // tenture
  float y=q.y;float bo=sy==0.?.55*(1.-abs(q.x)/W):sy==1.?.45*abs(q.x)/W:.14*abs(sin(q.x/W*4.71));float lo=sy==1.?.5-bo:bo;float d=boite(vec3(q.x,q.y-H*.5,q.z-.06*sin(q.x*13.+y*.6)),vec3(W,H*.5,.05),.02);d=max(d,(.5-lo)-y+0.);vec2 o=vec2(d,3.);
  float tr=max(d-.012,min(W-.07-abs(q.x),max(y-(.5-lo)-.09,-9.)));tr=max(d-.015,-max(abs(q.x)-W+.08,(.5-lo)+.1-y));o=U(o,vec2(tr,1.));o=U(o,vec2(cone(q,vec3(-W-.14,H,0),vec3(W+.14,H,0),.055,.055),1.));o=U(o,vec2(length(vec3(abs(q.x)-W-.16,q.y-H,q.z))-.1,1.));
  vec2 e=vec2(abs(q.x),y-H*.62);float cr=max(max(e.x-.24,-e.y),e.y-.12-.17*abs(cos(e.x*13.)));o=U(o,vec2(max(cr,abs(q.z-.1)-.09),5.));lu=.65;return vec2(o.x*.55,o.y);}
 if(C.x==25.){ // cheminée
  vec2 o=vec2(boite(q-vec3(0,.85,0),vec3(W,.85,.4),.03),1.);o.x+=.014*joints(q.xy,vec2(.4,.2));float ou=ogive(vec2(q.x,q.y-.12),W*.56,.62);o.x=max(o.x,-max(ou,-.3-q.z));o=U(o,vec2(max(ou,abs(q.z+.28)-.03),4.));o=U(o,vec2(max(abs(ou)-.05,abs(q.z-.4)-.05),3.));o=U(o,vec2(boite(q-vec3(0,1.76,.05),vec3(W*1.12,.08,.5),.02),3.));
  float ho=boite(q-vec3(0,1.8+(H-1.8)*.5,-.1),vec3(W*(.82-.32*sat((q.y-1.8)/(H-1.8))),(H-1.8)*.5,.28),.02);ho+=.014*joints(q.xy,vec2(.4,.2));o=U(o,vec2(ho*.8,1.));vec3 s=vec3(abs(q.x),q.yz);
  if(sy==0.)o=U(o,vec2(cone(s,vec3(W*.9,1.8,.2),vec3(W*1.1,2.35,.2),.1,.01),1.));if(sy==1.)o=U(o,vec2(length(s-vec3(W*.9,1.98,.2))-.15,1.));if(sy==2.)o=U(o,vec2(cone(s,vec3(W*.9,1.8,.2),vec3(W*.98,2.4,.2),.12,.01),5.));lu=.8;
  o=U(o,vec2(length((q-vec3(0,2.3,.2))*vec3(1,1,1.6))-.17,1.));o=U(o,vec2(length((q-vec3(0,2.3,.3)))-.1,5.));
  o=U(o,vec2(min(cone(q,vec3(-.42,.2,0),vec3(.36,.3,.05),.09,.08),cone(q,vec3(.42,.2,.1),vec3(-.3,.34,.1),.08,.08)),4.));o=U(o,vec2((length((q-vec3(0,.2,-.02))/vec3(.44,.13,.16))-1.)*.13,5.));lu=.55; // braises : les flammes sont animées dans le jeu
  return vec2(o.x*.6,o.y);}
 if(C.x==26.){ // grand coussin des bêtes
  vec3 t=q-vec3(0,.42,0);vec3 n4=pow(abs(t)/vec3(W,.4,.7),vec3(3.,2.2,2.));float d=(pow(n4.x+n4.y+n4.z,.42)-1.)*.34;d+=.05*exp(-18.*pow(abs(fract(q.x*1.6)-.5),2.))*smoothstep(.1,.5,t.y+.2);vec2 o=vec2(d,3.);float to=length(vec2(length(t.xz/vec2(W,.62))-1.,(t.y+.1)/.62))-.13;o=U(o,vec2(to*.5,1.));vec3 s=vec3(abs(q.x),q.yz);o=U(o,vec2(length((s-vec3(W*1.02,.22,.12)))-.13,sy==2.?5.:1.));lu=.6;
  if(sy>0.)o=U(o,vec2(length((q-vec3(-W*.45,.6,.05))/vec3(.36,.17,.3))*.17-.17,sy==1.?1.:5.));return vec2(o.x*.7,o.y);}
 if(C.x==27.){ // râtelier d'armes
  vec3 s=vec3(abs(q.x),q.yz);vec2 o=vec2(boite(s-vec3(W*.92,H*.5,0),vec3(.08,H*.5,.1),.02),4.);o=U(o,vec2(min(boite(q-vec3(0,.3,0),vec3(W*.95,.07,.12),.02),boite(q-vec3(0,H*.72,0),vec3(W*.95,.07,.12),.02)),4.));o=U(o,vec2(length(s-vec3(W*.92,H+.06,0))-.12,1.));
  for(int i=0;i<4;i++){if(i==2&&sy==9.)continue;float x=(float(i)-1.5)*W*.46;vec3 t=q-vec3(x,0,.2);t.xy=rot((h1(float(i)+2.)-.5)*.09)*t.xy;float le=H*.98;if(i==1||i==3){float l=boite(t-vec3(0,H*.62,0),vec3(.085*(1.-.35*sat((t.y-H*.5)/H)),H*.4,.02),.01);l=max(l,(abs(t.x)*2.+t.y-H*1.02)*.4);o=U(o,vec2(l,sy==2.?5.:1.));o=U(o,vec2(boite(t-vec3(0,H*.24,0),vec3(.21,.04,.05),.02),3.));o=U(o,vec2(cone(t,vec3(0,.12,0),vec3(0,H*.24,0),.035,.035),4.));}
   else{o=U(o,vec2(cone(t,vec3(0,.12,0),vec3(0,le,0),.032,.032),4.));if(i==0){float a=length(t.xy-vec2(.0,H*.86))-.32;a=max(a,-(length(t.xy-vec2(0,H*.86+.3))-.27));a=max(a,-(length(t.xy-vec2(0,H*.86-.3))-.27));o=U(o,vec2(max(a,abs(t.z)-.025),1.));}else o=U(o,vec2(max(max(abs(t.x)*1.+ (t.y-H*.98)*.32-.02,H*.74-t.y),abs(t.z)-.03),1.));}}
  float bo=length(vec3((q.x),(q.y-H*.45)*.82,(q.z-.3)*1.6))-.36;bo=max(bo,-.1-(q.z-.3));o=U(o,vec2(bo,3.));o=U(o,vec2(length(vec2(length(vec2(q.x,(q.y-H*.45)*.82))-.36,q.z-.32))-.04,1.));o=U(o,vec2(length(q-vec3(0,H*.45,.5))-.1,5.));lu=.7;return vec2(o.x*.55,o.y);}
 if(C.x==28.){ // bibliothèque
  float d=boite(q-vec3(0,H*.5,0),vec3(W,H*.5,.3),.02);float ey=(H-.3)/5.;float y=q.y-.16,r_=floor(y/ey),fy=y-r_*ey;bool in_=abs(q.x)<W-.1&&y>0.&&r_<5.;vec2 o=vec2(d,4.);if(in_&&fy<ey-.06)o.x=max(d,q.z+.06);
  if(in_){float bw=.085;float ib=floor(q.x/bw),fx=(fract(q.x/bw)-.5)*bw;float h=h1(ib*3.1+r_*17.+e);float hb=(.55+.35*h1(ib*7.+r_*5.))*ey;if(h>.12){float b=boite(vec3(fx,fy-hb*.5,q.z-.08),vec3(bw*.46,hb*.5,.14),.012);float m=h>.93?5.:h>.62?3.:h>.36?1.:4.;lu=.55;o=U(o,vec2(b,m));}}
  o=U(o,vec2(boite(q-vec3(0,H+.04,.03),vec3(W*1.08,.08,.38),.02),1.));o=U(o,vec2(boite(q-vec3(0,.06,.03),vec3(W*1.06,.09,.36),.02),1.));vec3 s=vec3(abs(q.x),q.yz);o=U(o,vec2(boite(s-vec3(W*.98,H*.5,.2),vec3(.07,H*.5,.14),.02),1.));
  float fr=max(ogive(vec2(q.x,q.y-H-.05),W*.42,.08),abs(q.z)-.12);o=U(o,vec2(fr,1.));o=U(o,vec2(length(q-vec3(0,H+.3,.14))-.12,5.));if(sy==0.)o=U(o,vec2(cone(s,vec3(W*.95,H+.1,0),vec3(W*1.08,H+.55,0),.08,.01),1.));if(sy==1.)o=U(o,vec2(length(s-vec3(W*.95,H+.22,0))-.13,1.));if(sy==2.)o=U(o,vec2(cone(s,vec3(W*.95,H+.1,0),vec3(W*.95,H+.6,0),.1,.01),5.));return vec2(o.x*.5,o.y);}
 if(C.x==29.){ // table du conseil : globe, bougies, livres
  vec3 s=vec3(abs(q.x),q.yz);vec2 o=vec2(boite(q-vec3(0,H,0),vec3(W,.07,.55),.03),1.);o=U(o,vec2(boite(q-vec3(0,H-.18,.45),vec3(W*.96,.16-.1*abs(sin(q.x*6.)),.03),.01),3.));o=U(o,vec2(smin(cone(s,vec3(W*.8,H-.1,.2),vec3(W*.62,.35,.2),.12,.07),cone(s,vec3(W*.62,.35,.2),vec3(W*.82,.05,.2),.07,.1),.05),1.));o=U(o,vec2(boite(q-vec3(0,.38,0),vec3(W*.62,.045,.08),.02),4.));
  vec3 g=q-vec3(-W*.45,H+.42,0);o=U(o,vec2(length(g)-.24,sy==0.?5.:sy==1.?3.:5.));lu=.45;o=U(o,vec2(length(vec2(length((rot(.4)*g.xy))-.29,g.z))-.022,1.));o=U(o,vec2(cone(g,vec3(0,-.34,0),vec3(0,-.26,0),.13,.05),1.));
  for(int i=0;i<3;i++){float f=float(i);vec3 v=q-vec3(W*.42+f*.17,H+.07,0);float h_=.36-.09*f;o=U(o,vec2(cone(v,vec3(0),vec3(0,h_,0),.05,.045),3.));vec3 k=v-vec3(0,h_+.1,0);float fl=length(k*vec3(1,.5,1))-.055+k.y*.1;if(fl<o.x){o=vec2(fl,5.);lu=1.;}}
  o=U(o,vec2(boite(q-vec3(.02,H+.12,.1),vec3(.2,.05,.15),.01),4.));o=U(o,vec2(boite(q-vec3(.04,H+.21,.1),vec3(.17,.04,.13),.01),3.));return vec2(o.x*.6,o.y);}
 if(C.x==30.){ // fontaine
  float l=length(q.xz*vec2(1,1.35));vec2 o=vec2(max(l-W*(1.+.05*sin(atan(q.x,q.z)*8.)),abs(q.y-.24)-.24),1.);o.x=max(o.x,-max(l-W*.88,.34-q.y));o=U(o,vec2(length(vec2(l-W*.96,q.y-.48))-.06,3.));o=U(o,vec2(max(l-W*.9,abs(q.y-.36)-.03),7.));
  o=U(o,vec2(smin(cone(q,vec3(0,.2,0),vec3(0,H*.55,0),.2,.12),cone(q,vec3(0,H*.5,0),vec3(0,H*.6,0),.1,.3),.1),1.));float l2=length(q.xz);o=U(o,vec2(max(l2-W*.52,abs(q.y-H*.6)-.05),1.));o=U(o,vec2(max(l2-W*.47,abs(q.y-H*.6-.05)-.02),7.));
  float an=atan(q.x,q.z);float ja=abs(fract(an*.955+.5)-.5);float y=sat((H*.6-q.y)/(H*.6-.36));float ra=W*(.5+.2*sqrt(y));float ea=max(abs(l2-ra)-.025,max(ja-.16,abs(q.y-H*.31-.18)-H*.29+.0));if(ea*.5<o.x)o=vec2(ea*.5,5.);lu=.55;
  if(sy==0.){o=U(o,vec2(cone(q,vec3(0,H*.6,0),vec3(0,H,0),.1,.02),1.));vec3 s=vec3(abs(q.x),q.yz);o=U(o,vec2(cone(s,vec3(0,H*.75,0),vec3(.28,H*1.02,0),.06,.01),1.));}if(sy==1.){o=U(o,vec2(cone(q,vec3(0,H*.6,0),vec3(0,H*.85,0),.12,.06),1.));o=U(o,vec2(length(q-vec3(0,H*.95,0))-.16,1.));}if(sy==2.){for(int i=0;i<3;i++){float f=float(i)-1.;o=U(o,vec2(cone(q,vec3(f*.08,H*.6,0),vec3(f*.26,H*1.05-.2*abs(f),0),.12,.01),5.));}}
  o=U(o,vec2(length(q-vec3(0,H*.76,.12))-.075,5.));return vec2(o.x*.55,o.y);}
 if(C.x==31.){ // jambes du héros assis, vues de face ; C.y = tenue 0 à 7
  vec3 s=vec3(abs(q.x),q.yz);float ar=C.y>.5?1.:0.;vec2 o=vec2(smin(cone(s,vec3(.1,1.12,-.2),vec3(.27,1.06,.5),.16,.125),cone(s,vec3(.27,1.04,.5),vec3(.25,.34,.5),.115,.075),.04),4.);
  float ju=boite(q-vec3(0,.86-.1*cos(q.x*5.),.32),vec3(.27,.38,.05+.02*sin(q.x*24.)),.03);ju=max(ju,.38+.3*abs(q.x)+.06*sin(q.x*31.)-q.y);o=U(o,vec2(ju,3.));o=U(o,vec2(smin(cone(s,vec3(.25,.15,.45),vec3(.29,.12,.8),.075,.05),cone(s,vec3(.25,.15,.48),vec3(.25,.42,.5),.078,.1),.04),ar>.5?1.:4.));
  if(ar>.5){for(int i=0;i<3;i++){float f=float(i);vec3 k=s-vec3(.275,1.13-.1*f,.64-.03*f);float w=.145-.025*f;float pl=max(max(abs(k.x)*.9+abs(k.y)*.75-w,abs(k.y)-.085),abs(k.z)-.07+abs(k.x)*.55);o=U(o,vec2(pl*.7,1.));}
   o=U(o,vec2(cone(s,vec3(.34,1.12,.62),vec3(.42+.008*C.y,1.2+.02*C.y,.56),.045,.006),1.));
   float r=length(s.xz-vec2(.255,.5));float pl=max(r-.115-.03*sat((s.y-.5)*2.),max(s.y-.86+1.1*abs(s.x-.255),.4-s.y));pl=max(pl,.5-q.z);o=U(o,vec2(pl*.8,1.));o=U(o,vec2(max(abs(s.x-.255)-.012,max(abs(s.y-.62)-.2,abs(s.z-.63)-.02)),3.));}
  return vec2(o.x*.55,o.y);}
