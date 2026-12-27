// écailles : cellules, x = bord (0 au bord), y = identité
vec2 vor(vec3 x){vec3 n=floor(x),f=fract(x);float a=9.,b=9.;float id=0.;for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 g=vec3(i,j,k);vec3 h=hash3(n+g);vec3 r=g+.5+.38*(h-.5)*2.-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h.x;}else if(d<b)b=d;}return vec2(sqrt(b)-sqrt(a),id);}
vec3 norm(vec3 p,float e){vec2 h=vec2(1,-1)*.5773;return normalize(h.xyy*map(p+h.xyy*e).x+h.yyx*map(p+h.yyx*e).x+h.yxy*map(p+h.yxy*e).x+h.xxx*map(p+h.xxx*e).x);}
float ombre(vec3 p,vec3 l){float t=.04,r=1.;for(int i=0;i<40;i++){float h=map(p+l*t).x;r=min(r,9.*h/t);t+=clamp(h,.03,.35);if(r<.02||t>8.)break;}return sat(r);}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<6;i++){float h=.02+.13*float(i);o+=(h-map(p+n*h).x)*s;s*=.75;}return sat(1.-1.15*o);}
void main(){
 vec2 fc=gl_FragCoord.xy,uv=(2.*fc-R)/R.y;
 vec3 f=normalize(vise-cam),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f),rd=normalize(uv.x*r+uv.y*u+zoom*f);
 float t=length(cam-vise)-6.,tm=t+13.;vec2 h;bool ok=false;
 for(int i=0;i<300;i++){h=map(cam+rd*t);if(h.x<.0006*t){ok=true;break;}t+=h.x*.62;if(t>tm)break;}
 o0=vec4(0,0,0,99.);o1=vec4(0);o2=vec4(0);if(!ok)return;
 vec3 p=cam+rd*t;float m=h.y;vec3 n=norm(p,.004);float ec=1.,id=0.,par=0.;
 if(m==1.){
  if(tex==1.){vec3 s=vec3(p.x*5.+p.y*4.,p.y*3.-p.x*2.,p.z*5.)*ech;float e=.03;float a=bru(s*vec3(3.,1.,3.));vec3 g=vec3(bru((s+vec3(e*3.,0,0))*vec3(3,1,3)),bru((s+vec3(0,e*3.,0))*vec3(3,1,3)),bru((s+vec3(0,0,e*3.))*vec3(3,1,3)))-a;g-=n*dot(g,n);n=normalize(n-g*1.5);id=a;}
  else if(tex<3.){float k=ech*(tex==2.?1.:1.4);vec2 v=vor(p*k);ec=smoothstep(0.,.3,v.x);id=v.y;float e=.012;vec3 g=vec3(vor((p+vec3(e,0,0))*k).x,vor((p+vec3(0,e,0))*k).x,vor((p+vec3(0,0,e))*k).x)-v.x;g-=n*dot(g,n);n=normalize(n-g/e*(tex==2.?.012:.03)*smoothstep(.45,0.,v.x));if(tex==2.)ec=mix(1.,ec,.35);}
  else if(tex==3.){vec2 v=vor(p*ech);ec=smoothstep(0.,.16,v.x);id=v.y;n=normalize(n+(hash3(vec3(v.y*91.,v.y*37.,v.y*13.))-.5)*.75);}
 }
 if(m==11.){vec2 v=vor(p*7.);id=v.y;n=normalize(n+(hash3(vec3(v.y*91.,v.y*37.,v.y*13.))-.5)*.5);}
 if(m==7.&&dot(n,rd)>0.)n=-n;
 vec3 l=normalize(soleil);float key=dot(n,l),sh=key>0.?ombre(p+n*.012,l):0.,A=ao(p,n),fr=pow(1.-sat(-dot(n,rd)),3.);
 float rim=sat(dot(n,normalize(vec3(-.6,.5,-.75))))*pow(1.-sat(-dot(n,rd)),1.5),sp=pow(sat(dot(reflect(rd,n),l)),m==9.?14.:28.)*sh*(m==1.&&tex==1.?.0:1.);
 if(m==9.)par=.5+.5*reflect(rd,n).y;else if(m==1.||m==11.)par=id;else par=bru(p*3.);
 o0=vec4(n,t);o1=vec4(m,key*sh,A,ec);o2=vec4(rim,sp,par,fr);
}
