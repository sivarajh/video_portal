/**
 * Original procedural "footage". Every scene is a GLSL function
 *   vec3 scene(vec2 p, float t)
 * with p.y in [-.5,.5]. Colours come from the four palette uniforms so one scene
 * can be graded many ways: uA shadows, uB ambient, uC key light, uD accent.
 */
const common = /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uRes; uniform float uT, uSeed, uShift; uniform vec3 uA,uB,uC,uD;
#define PI 3.14159265
float h11(float n){return fract(sin(n*127.1+uSeed*3.7)*43758.5453);}
float h21(vec2 p){p=fract(p*vec2(123.34,345.45)+fract(uSeed*.137));p+=dot(p,p+34.345);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+7.1));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float fbm3(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float sat(float x){return clamp(x,0.,1.);}
float seg(vec2 p,vec2 a,vec2 b,float r){vec2 pa=p-a,ba=b-a;float h=sat(dot(pa,ba)/dot(ba,ba));return length(pa-ba*h)-r;}
float smin(float a,float b,float k){float h=sat(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1.-h);}
// Standing figure in a long coat, feet at origin, unit height, weight on one leg. Returns a coverage mask.
float person(vec2 p,float h){vec2 q=p/h;if(abs(q.x)>.4||q.y<-.05||q.y>1.1)return 0.;
 float d=length((q-vec2(.004,.93))*vec2(1.2,.95))-.056;
 d=smin(d,seg(q,vec2(.003,.88),vec2(0.,.81),.024),.025);
 float w=.088+.030*smoothstep(.62,.79,q.y)+.030*smoothstep(.62,.36,q.y);
 w*=sqrt(sat((.845-q.y)/.055));
 float coat=max(abs(q.x-.004)-w,.345-.02*q.x-q.y);
 coat=max(coat,q.y-.838);
 d=smin(d,coat,.018);
 d=smin(d,seg(q,vec2(.100,.775),vec2(.128,.60),.027),.03);d=smin(d,seg(q,vec2(.128,.60),vec2(.112,.455),.021),.02);
 d=smin(d,seg(q,vec2(-.096,.775),vec2(-.122,.60),.027),.03);d=smin(d,seg(q,vec2(-.122,.60),vec2(-.116,.445),.021),.02);
 d=min(d,seg(q,vec2(.048,.36),vec2(.058,.03),.031));d=min(d,seg(q,vec2(-.044,.36),vec2(-.078,.03),.030));
 d=min(d,seg(q,vec2(.058,.014),vec2(.092,.010),.017));d=min(d,seg(q,vec2(-.078,.014),vec2(-.112,.010),.017));
 return smoothstep(.008,-.004,d);}
float stars(vec2 p,float dens){vec2 g=p*70.,i=floor(g),f=fract(g)-.5;vec2 r=h22(i);
 float on=step(1.-dens,r.x);float d=length(f-(r.yx-.5)*.7);return on*smoothstep(.13,.0,d)*(.35+.65*r.y);}
`;

const footer = /* glsl */ `
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;vec2 s=p;p.x-=uShift;
 vec3 c=scene(p,uT);
 c*=1.-.42*dot(s*vec2(.72,1.05),s*vec2(.72,1.05))*1.7;
 c=aces(c*.92);c=pow(c,vec3(.4545));c=mix(c,c*c*(3.-2.*c),.55);
 c+=(h21(gl_FragCoord.xy+fract(uT)*91.)-.5)*.018;
 outColor=vec4(c,1.);}
`;

export const scenes = {
  ridges: /* glsl */ `
float rid(float x,float s){float a=.5,v=0.;for(int i=0;i<6;i++){v+=a*(1.-abs(2.*vn(vec2(x,s))-1.));x=x*2.03+5.;a*=.46;}return v;}
vec3 scene(vec2 p,float t){
 vec2 sun=vec2(.18+.12*sin(uSeed),.13);
 vec3 c=mix(uC*.75,uB*.55,smoothstep(-.1,.5,p.y));
 float cl=fbm(vec2(p.x*2.+t*.03,p.y*7.));c=mix(c,uC*1.05,smoothstep(.45,.8,cl)*.5*smoothstep(.5,.0,p.y));
 float d=length(p-sun);c+=uC*(.9*exp(-d*5.)+2.2*smoothstep(.052,.045,d));
 float edge=0.;
 for(int i=0;i<6;i++){float f=float(i)/5.;
  float x=p.x*(1.1+f*.5)+f*7.3+uSeed*1.7+t*(.008+.03*f);
  float h=.14-.42*f+(.30-.1*f)*(rid(x*1.15,f*9.+uSeed)-.55);
  if(i==5)h=-.27+.07*sin(p.x*2.2+uSeed)+.02*fbm(vec2(p.x*9.,2.));
  float m=smoothstep(h+.0025,h-.0025,p.y);
  vec3 lay=mix(mix(uB,uC,.45)*.62,uA*.32,pow(f,.7));
  float tex=fbm(vec2(x*7.,p.y*14.-h*8.));lay*=.72+.6*tex*(1.-.5*f);
  lay+=uC*.16*(1.-f)*smoothstep(-.05,.0,p.y-h)*tex;
  float mist=smoothstep(h-.02,h-.24,p.y)*(1.-f*.85);lay=mix(lay,mix(uB,uC,.6)*.8,mist*.75);
  c=mix(c,lay,m);}
 float gx=.30;float gh=-.27+.07*sin(gx*2.2+uSeed)+.02*fbm(vec2(gx*9.,2.));
 c=mix(c,uA*.05,person(p-vec2(gx,gh-.004),.17));
 return c;}`,

  skyline: /* glsl */ `
vec3 city(vec2 p,float t){
 vec3 c=mix(mix(uB,uC,.35)*.65,uA*.5,smoothstep(-.12,.42,p.y));
 c+=uC*.35*exp(-length((p-vec2(.2,-.08))*vec2(.8,1.7))*4.);
 c+=stars(p+3.,.05)*smoothstep(.1,.5,p.y)*.6;
 for(int i=0;i<4;i++){float f=float(i)/3.;float w=mix(15.,6.5,f);
  float x=p.x*w+uSeed*3.+f*19.+t*.05*(1.+f*2.);float id=floor(x);float r=h11(id+f*77.);float r2=h11(id*3.1+f*31.);
  float g=exp(-pow((p.x-.12)*1.6,2.));float h=-.16+(.10+.46*r*r)*mix(.5,1.,g)*(1.-.28*f);
  float fx=fract(x);float inset=.05+.12*r2;
  float body=step(inset,fx)*step(fx,1.-inset*.6);
  float top=h+.035*step(.72,r2)*step(abs(fx-.5),.2)+.09*step(.88,r2)*step(abs(fx-.5),.016);
  float m=body*smoothstep(top+.001,top-.001,p.y);
  vec3 b=mix(mix(uB,uC,.2)*.33,uA*.18,f);
  b*=1.+.7*smoothstep(.0,.3,fx-.5);
  vec2 wn=vec2(fx*mix(9.,15.,f),p.y*mix(95.,58.,f));vec2 wi=floor(wn),wf=fract(wn);
  float on=step(.60+.2*r,h21(wi+id*13.+f*5.));float win=step(.22,wf.x)*step(wf.x,.82)*step(.28,wf.y)*step(wf.y,.74);
  vec3 wc=mix(uC,uD,step(.72,h21(vec2(id,wi.y))));
  b+=wc*on*win*(.35+.9*h21(wi+3.))*mix(.55,1.05,f);
  b=mix(b,mix(uB,uC,.35)*.55,(1.-f)*.45*smoothstep(.25,-.16,p.y));
  c=mix(c,b,m);}
 return c;}
vec3 scene(vec2 p,float t){float hz=-.16;
 if(p.y>hz)return city(p,t);
 float d=hz-p.y;float n=fbm3(vec2(p.x*6.,p.y*70./(1.+d*4.)+t*.8))-.45;
 vec2 q=vec2(p.x+n*d*.35,hz+d*1.15+n*d*.5);vec3 a=vec3(0);
 for(int i=0;i<5;i++)a+=city(q+vec2(0.,(float(i)-2.)*.018*(1.+d*6.)),t);
 a/=5.;return a*mix(.75,.28,sat(d*3.))+uA*.02;}`,

  ocean: /* glsl */ `
vec3 sky(vec2 p,float t){vec2 s=vec2(.15,.035);float d=length((p-s)*vec2(1.,1.15));
 vec3 c=mix(uC*.95,uB*.6,smoothstep(0.,.3,p.y));c=mix(c,uA*.7,smoothstep(.22,.62,p.y));
 float cl=fbm(vec2(p.x*1.6+t*.02+uSeed,p.y*8.));float lit=exp(-d*3.);
 c=mix(c,mix(uB*.45,uC*1.5,lit),smoothstep(.42,.72,cl)*.8*smoothstep(-.02,.1,p.y));
 c+=uC*(1.1*exp(-d*7.)+3.*smoothstep(.062,.056,d));return c;}
vec3 water(vec2 p,float t,float hz){float d=hz-p.y;float z=.16/(d+.004);vec2 w=vec2(p.x*z*3.2,z*3.2+t*.35);
 float n=0.,a=.6;vec2 q=w;for(int i=0;i<5;i++){n+=a*(1.-abs(2.*vn(q*vec2(.8,1.6)+t*.25)-1.));q=q*1.9+2.3;a*=.52;}
 float sl=(n-.75);vec2 r=vec2(p.x+sl*.12*(1.+d),d*1.1+abs(sl)*.32);
 vec3 c=sky(r,t)*mix(.8,.32,sat(d*2.4));c=mix(c,uA*.35,sat(d*1.5)*.6);
 float col=exp(-pow((p.x-.15)*(5.5-d*6.),2.));
 c+=uC*2.6*col*smoothstep(.98,1.35,n+.12*exp(-d*9.))*exp(-d*1.3);return c;}
vec3 scene(vec2 p,float t){float hz=-.03;vec3 c=p.y>hz?sky(vec2(p.x,p.y-hz),t):water(p,t,hz);
 float bx=-.34+t*.004;vec2 b=p-vec2(bx,hz-.012);float hull=max(abs(b.x+b.y*.4)-.038,abs(b.y)-.006);
 float sail=max(max(-b.x-.002,b.x*1.9+b.y-.095),.008-b.y);float s2=max(max(b.x+.004,-b.x*2.8+b.y-.08),.008-b.y);
 c=mix(c,uA*.08,smoothstep(.002,-.001,min(hull,min(sail,s2))));return c;}`,

  datacenter: /* glsl */ `
vec3 rack(vec2 u,float t){vec2 g=vec2(u.x*1.1,u.y*1.);float rk=floor(g.x);float fx=fract(g.x);
 vec3 c=uA*.10+uB*.05;float frame=smoothstep(.035,.02,min(fx,1.-fx));
 vec2 s=vec2(fx*16.,u.y*17.);vec2 i=floor(s),f=fract(s);
 c+=uB*.10*step(.12,f.y)*step(.05,fx)*step(fx,.95);
 float r=h21(i+rk*17.);float bl=step(.5,fract(r*7.+t*(.3+r*1.4)));
 float dotm=smoothstep(.30,.12,length((f-.5)*vec2(1.,1.)));
 c+=mix(uD,uC,step(.55,h21(i*1.7+rk)))*dotm*step(.72,r)*(.35+1.6*bl);
 c+=uD*1.7*smoothstep(.016,.004,abs(fx-.985))*(.6+.4*h11(rk));
 return mix(c,uA*.03,frame*.5);}
vec3 scene(vec2 p,float t){p.y+=.03;vec3 rd=normalize(vec3(p,.72));vec3 ro=vec3(.0,-.05,t*.35+uSeed*11.);
 vec2 b=vec2(1.,.72);vec2 tt=(b*sign(rd.xy)-ro.xy)/rd.xy;float d=min(tt.x,tt.y);vec3 h=ro+rd*d;vec3 c;
 if(tt.x<tt.y){c=rack(h.zy,t);}
 else if(rd.y>0.){float l=smoothstep(.17,.13,abs(h.x))*step(.18,fract(h.z*.55));c=uA*.12+uC*2.6*l+uC*.12*exp(-abs(h.x)*3.);
  c+=uD*.8*smoothstep(.02,.0,abs(abs(h.x)-.86));}
 else{vec3 r=vec3(rd.x,-rd.y,rd.z);vec2 t2=(b*sign(r.xy)-h.xy)/r.xy;vec3 h2=h+r*min(t2.x,t2.y);
  vec3 rf=t2.x<t2.y?rack(h2.zy,t):uA*.1+uC*2.6*smoothstep(.2,.1,abs(h2.x))*step(.18,fract(h2.z*.55));
  vec2 gr=abs(fract(h.xz*vec2(1.5,1.5))-.5);c=uA*.08+rf*.42;c*=1.-.5*smoothstep(.485,.497,max(gr.x,gr.y));}
 float fog=1.-exp(-d*.13);c=mix(c,mix(uB,uC,.55)*.9,fog);
 c+=mix(uC,uD,.4)*.30*exp(-length(p)*7.);
 float ph=.235;c=mix(c,uA*.04,person(p-vec2(.035,-.158),ph));
 float rm=person(vec2(p.x-.035,-(p.y+.158)),ph);c=mix(c,uA*.05,rm*.5);return c;}`,

  neural: /* glsl */ `
vec2 gp(vec2 i,float t,float s){vec2 r=h22(i+s);return i+.5+.38*sin(r*6.28+t*(.35+r.yx*.5));}
float net(vec2 u,float t,float s,out float nd,float blur){vec2 i=floor(u);float l=0.;nd=0.;vec2 pt[9];int k=0;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){pt[k]=gp(i+vec2(x,y),t,s);k++;}
 for(int a=0;a<9;a++){float len=length(pt[4]-pt[a]);if(a!=4){float d=seg(u,pt[4],pt[a],0.);
   l+=smoothstep(.022+blur,.0,d)*smoothstep(1.55,.5,len)*.65;
   float pr=fract(t*.35+h11(float(a)+dot(i,vec2(3.,7.))));vec2 q=mix(pt[4],pt[a],pr);nd+=.0011/(dot(u-q,u-q)+.0009+blur*.03)*smoothstep(1.5,.6,len)*.5;}
  float d2=dot(u-pt[a],u-pt[a]);float big=.4+1.6*pow(h21(floor(pt[a])+s),3.);nd+=big*.0045/(d2+.0022+blur*.05);}
 vec2 e[4];e[0]=pt[1];e[1]=pt[3];e[2]=pt[5];e[3]=pt[7];
 l+=smoothstep(.022+blur,0.,seg(u,e[0],e[1],0.))*smoothstep(1.55,.5,length(e[0]-e[1]))*.6;
 l+=smoothstep(.022+blur,0.,seg(u,e[0],e[2],0.))*smoothstep(1.55,.5,length(e[0]-e[2]))*.6;
 l+=smoothstep(.022+blur,0.,seg(u,e[3],e[1],0.))*smoothstep(1.55,.5,length(e[3]-e[1]))*.6;
 l+=smoothstep(.022+blur,0.,seg(u,e[3],e[2],0.))*smoothstep(1.55,.5,length(e[3]-e[2]))*.6;return l;}
vec3 scene(vec2 p,float t){float d=length(p*vec2(.8,1.));
 vec3 c=mix(uB*.42,uA*.22,smoothstep(0.,.75,d));c+=uD*.20*fbm(p*3.+t*.05+uSeed)*exp(-d*1.5);
 float a=.18*sin(t*.05+uSeed);p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
 for(int i=0;i<4;i++){float f=float(i)/3.;float z=mix(9.,2.6,f);float foc=abs(f-.55);float nd;
  vec2 u=p*z+vec2(uSeed*4.+t*.06*(1.+f),f*13.);float l=net(u,t,f*31.,nd,foc*foc*.22);
  float w=mix(.35,1.,f)*(1.-foc*.75);vec3 col=mix(uD,uC,sat(.35+.8*fbm3(u*.4)));
  c+=col*l*w*.55+mix(col,vec3(1.),.35)*nd*w*.9;}
 c+=uC*.32*exp(-d*5.);return c;}`,

  tower: /* glsl */ `
vec3 facade(vec2 u,float s,float t){vec2 g=u*vec2(3.2,2.0);vec2 i=floor(g),f=fract(g);
 float fr=1.-step(.07,f.x)*step(f.x,.93)*step(.10,f.y)*step(f.y,.94);
 float cl=fbm(vec2(u.x*.35+s*3.,u.y*.16-t*.05)+h21(i+s)*.07);
 vec3 gl=mix(uB*.32,uC*.95,smoothstep(.32,.78,cl));gl*=.72+.4*h21(i+s*7.);
 float lit=step(.90,h21(i*1.3+s*3.));gl=mix(gl,uD*1.5,lit*.75);
 return mix(gl,uA*.14,fr);}
vec3 scene(vec2 p,float t){float a=.42+.25*sin(uSeed*2.)+t*.012;p=mat2(cos(a),-sin(a),sin(a),cos(a))*(p-vec2(.03,.02));
 vec3 rd=normalize(vec3(p,.62));vec2 b=vec2(1.,1.25);vec2 tt=b/abs(rd.xy);float d=min(tt.x,tt.y);vec3 h=rd*d;
 vec2 dir=p/.62;float lim=5.5+4.*step(tt.y,tt.x)+3.*step(0.,p.x)*step(tt.x,tt.y);
 vec2 q=p;vec3 sk=mix(uC*1.15,uB*.85,smoothstep(.0,.35,length(q)));sk=mix(sk,vec3(1.)*uC*1.35,smoothstep(.45,.75,fbm(q*5.+t*.03+uSeed))*.55);
 if(h.z>lim)return sk;
 float s=tt.x<tt.y?(p.x>0.?1.:2.):(p.y>0.?3.:4.);vec2 u=tt.x<tt.y?vec2(h.y,h.z):vec2(h.x,h.z);
 vec3 c=facade(u+s*5.3,s,t);float sh=s==1.?1.05:s==2.?.42:s==3.?.75:.28;c*=sh;
 float e=tt.x<tt.y?abs(abs(h.y)-b.y):abs(abs(h.x)-b.x);c*=.35+.65*smoothstep(0.,.35,e);
 c=mix(c,sk*.85,sat(h.z/13.-.08));c+=uC*.5*smoothstep(.12,.0,lim-h.z);return c;}`,

  dunes: /* glsl */ `
float hgt(vec2 p){float w=p.x*.42+.7*vn(p*.28+uSeed)*2.+p.y*.12;float s=abs(fract(w)-.5)*2.;s=1.-pow(s,1.25);
 return s*.62+.55*vn(p*.21+4.)+.05*fbm3(p*1.7);}
vec3 scene(vec2 p,float t){vec3 ro=vec3(t*.10+uSeed*5.,1.62,uSeed*3.+t*.12);vec3 rd=normalize(vec3(p.x,p.y-.13,.95));
 vec3 L=normalize(vec3(.75,.24,.55));float d=.3;bool hit=false;
 for(int i=0;i<200;i++){vec3 q=ro+rd*d;float h=q.y-hgt(q.xz);if(h<.0025*d){hit=true;break;}d+=h*.45;if(d>32.)break;}
 // Rays that skim a crest run out of steps right next to it: that is sand, not sky.
 if(d<32.)hit=true;
 float sd=max(dot(rd,L),0.);vec3 sky=mix(uC*.95,uB*.62,smoothstep(-.02,.42,p.y));
 sky=mix(sky,uC*1.2,.35*smoothstep(.45,.75,fbm(vec2(p.x*1.5+uSeed,p.y*9.)))*smoothstep(.5,.1,p.y));
 sky+=uC*(.65*pow(sd,10.)+2.4*smoothstep(.9988,.9992,sd));vec3 c=sky;
 if(hit){vec3 q=ro+rd*d;vec2 e=vec2(.012,0.);vec3 n=normalize(vec3(hgt(q.xz-e.xy)-hgt(q.xz+e.xy),2.*e.x,hgt(q.xz-e.yx)-hgt(q.xz+e.yx)));
  float rp=sin((q.x*1.3+q.z*.5+.6*vn(q.xz*2.))*46.)*.10*exp(-d*.22);n=normalize(n+vec3(rp,0.,rp*.4));
  float df=max(dot(n,L),0.);float sh=1.;float s=.06;for(int i=0;i<16;i++){vec3 r=q+L*s;float hh=r.y-hgt(r.xz);sh=min(sh,sat(9.*hh/s));s+=.12;}
  c=mix(uB,uC,.45)*uC*(1.75*df*sh)+uB*uA*.9*(.4+.6*n.y)+uB*.07;
  c=mix(c,mix(uC,uB,.35)*.8,1.-exp(-d*d*.0032));}
 return c;}`,

  silk: /* glsl */ `
float fold(vec2 p,float t){vec2 q=p;q+=.38*vec2(sin(q.y*2.1+t*.22+uSeed),cos(q.x*1.7-t*.17));q+=.21*vec2(sin(q.y*4.3-t*.2),cos(q.x*3.9+t*.15+uSeed*2.));
 float v=sin(q.x*4.2+q.y*2.6+.9*fbm3(q*1.3+uSeed));return .5+.5*v+.10*sin(q.x*13.+q.y*6.+3.*v);}
vec3 scene(vec2 p,float t){p*=1.35;vec2 e=vec2(.004,0.);float h=fold(p,t);
 vec3 n=normalize(vec3((fold(p-e.xy,t)-fold(p+e.xy,t))*.32/e.x*.5,(fold(p-e.yx,t)-fold(p+e.yx,t))*.32/e.x*.5,1.));
 vec3 L=normalize(vec3(.55,.6,.55)),L2=normalize(vec3(-.8,-.2,.4));vec3 H=normalize(L+vec3(0,0,1));
 float df=max(dot(n,L),0.),sp=pow(max(dot(n,H),0.),34.),d2=max(dot(n,L2),0.);
 float fr=pow(1.-n.z,2.);
 vec3 c=mix(uA*.25,uB*.75,df*h)+uC*.55*pow(df,3.)*h+uD*.55*d2*fr*1.8+uC*.85*sp+uD*.15*fr;
 return c*(.35+.8*h);}`,

  aurora: /* glsl */ `
float tri(float x){return abs(fract(x)-.5)*2.;}
vec3 sky(vec2 p,float t){vec3 c=mix(uB*.32,uA*.18,smoothstep(0.,.5,p.y));c+=stars(p,.10)*.9;
 for(int i=0;i<3;i++){float f=float(i);float x=p.x*(1.3+.4*f)+f*2.7+uSeed;
  float base=.08+.07*f+.10*sin(x*2.2+t*.10+f)+.05*sin(x*5.1-t*.15);
  float r=fbm3(vec2(x*7.+t*.12,t*.05+f));float ray=.35+.95*vn(vec2(x*34.+f*9.,t*.22))*r*1.6;
  float y=p.y-base;float a=smoothstep(-.012,.03,y)*exp(-max(y,0.)*(5.2-1.2*f));
  c+=mix(uC,uD,sat(y*3.4+.1*f))*a*ray*(1.05-.22*f);}
 return c;}
float pines(float x,float s){float h=-1.;for(int k=0;k<3;k++){float w=mix(9.,20.,float(k)/2.);float g=x*w+s*7.+float(k)*3.3;float id=floor(g);float r=h11(id+float(k)*50.+s);
 float f=abs(fract(g)-.5-.18*(r-.5))*2.;float H=(.055+.14*r*r)*mix(1.,.62,float(k)/2.);float y=H*(1.-f*1.35);h=max(h,y+.006*tri(y*62.)*step(.0,y));}
 return h;}
vec3 scene(vec2 p,float t){float hz=-.17;float r=p.y>hz?1.:0.;float d=hz-p.y;vec2 q=p;
 if(r<.5){float n=fbm3(vec2(p.x*5.,p.y*46.+t*.4))-.45;q=vec2(p.x+n*.05*(d*5.),hz+d*1.05+n*d*.25);}
 vec3 c=sky(q-vec2(0.,hz),t);
 float m=.06*fbm(vec2(p.x*2.2+uSeed,1.))*2.4+.01;c=mix(c,uB*.10+uA*.08,smoothstep(.002,-.002,q.y-hz-m));
 float tr=pines(p.x+.0*t,uSeed)*mix(.35,1.05,smoothstep(.05,.75,abs(p.x-.12)));c=mix(c,uA*.028,smoothstep(.0025,-.0015,q.y-hz-tr));
 if(r<.5)c=c*mix(.72,.35,sat(d*3.))+uC*.02;
 c+=uC*.10*exp(-abs(p.y-hz)*60.);
 vec2 k=p-vec2(.16,-.335);k.y-=.0;float dock=max(abs(k.x-.0)-.10-(-k.y)*.32,max(k.y,-.2-k.y));c=mix(c,uA*.045,smoothstep(.002,-.001,dock));
 c=mix(c,uA*.02,person(k+vec2(0.,.004),.165));return c;}`,

  orbit: /* glsl */ `
vec3 scene(vec2 p,float t){vec3 c=uA*.03+vec3(stars(p+t*.0006,.09)+.6*stars(p*1.7+9.,.05));
 c+=uB*.10*pow(fbm(p*1.8+uSeed),2.);
 vec2 o=vec2(.12,-.86);float R=.98;vec2 q=p-o;float d=length(q);vec2 dir=q/d;vec2 sd=normalize(vec2(.62,.78));
 float lit=pow(sat(dot(dir,sd)),6.);
 float at=d-R;c+=mix(uC,uD,.35)*exp(-max(at,0.)*26.)*step(0.,at)*(.22+1.9*lit);
 if(at<0.){float z=sqrt(R*R-d*d);vec3 n=vec3(q,z)/R;float an=t*.014+uSeed;vec3 m=vec3(n.x*cos(an)+n.z*sin(an),n.y,-n.x*sin(an)+n.z*cos(an));
  vec2 u=vec2(atan(m.x,m.z)*2.4,asin(clamp(m.y,-1.,1.))*3.);float land=smoothstep(.49,.55,fbm(u*1.7+uSeed));
  vec3 g=mix(uA*.10+uB*.04,uB*.13+uA*.05,land);
  float den=smoothstep(.45,.75,fbm3(u*4.+7.));vec2 cu=u*46.;float ci=pow(h21(floor(cu)),7.)*smoothstep(.5,.05,length(fract(cu)-.5));
  float rd=smoothstep(.035,.0,abs(fbm3(u*6.)-.5));g+=uC*land*(2.8*ci*(.3+den*1.6)+.5*rd*den+.20*den*den);
  float cd=smoothstep(.5,.8,fbm(u*2.6+vec2(t*.01,3.)));g=mix(g,uB*.30,cd*.55);
  float rim=1.-n.z;g+=mix(uD,uC,.5)*(pow(rim,5.)*(.35+2.3*lit)+pow(rim,2.)*lit*.35);c=g;}
 vec2 s=o+sd*R;float ds=length(p-s);c+=uC*(.055/(ds+.02)*.42+1.8*smoothstep(.022,.006,ds));
 c+=uC*.35*exp(-abs(p.y-s.y)*70.)*exp(-abs(p.x-s.x)*4.2);return c;}`,

  highway: /* glsl */ `
vec3 scene(vec2 p,float t){float hz=.05;vec3 c=mix(mix(uB,uC,.30)*.62,uA*.35,smoothstep(hz-.02,.48,p.y));
 c+=uC*.30*exp(-length((p-vec2(-.05,hz))*vec2(.9,2.6))*4.5);
 for(int i=0;i<3;i++){float f=float(i)/2.;float w=mix(20.,10.,f);float x=p.x*w+uSeed*5.+f*9.;float id=floor(x);float r=h11(id+f*40.);
  float h=hz-.01+(.03+.17*r*r)*mix(.8,1.35,f)*smoothstep(.02,.5,abs(p.x+.05)+.12);float m=smoothstep(h+.001,h-.001,p.y)*step(hz-.012,p.y);
  vec2 wn=vec2(fract(x)*7.,p.y*110.);float on=step(.66,h21(floor(wn)+id*7.))*step(.25,fract(wn.x))*step(.35,fract(wn.y));
  c=mix(c,mix(uB*.30,uA*.14,f)+mix(uC,uD,step(.8,r))*on*.65,m);}
 float d=hz-p.y;if(d>0.){float z=.11/(d+.002);float cv=-.05+.035*z*z*.10*sin(uSeed+1.)-.05*z*.12;float x=(p.x-cv)*z*8.;
  vec3 g=uA*.09+uB*.045;float wet=fbm3(vec2(x*.7,z*3.+t*3.));
  float road=smoothstep(4.6,4.4,abs(x));vec3 a=uA*.07+mix(uB,uC,.4)*.10*wet;
  float ln=smoothstep(.07,.0,abs(abs(x)-4.1))*.35+smoothstep(.06,0.,abs(abs(x)-2.05))*step(.5,fract(z*1.1+t*1.6))*.35;a+=ln*uC;
  g=mix(g,a,road);
  for(int i=0;i<16;i++){float k=float(i);float r=h11(k*3.3);float side=i<8?1.:-1.;float lx=side*(.7+3.0*r)+.0;float wv=.12*sin(z*.6+k+t*.2);
   float w=.035+.02*z*.06;float s=exp(-pow((x-lx-wv)/w,2.)*.5);float pul=.35+.65*smoothstep(.25,.75,vn(vec2(z*.55*side+t*(1.6+r)*side,k*3.)));
   vec3 col=side>0.?uD*1.35:uC*1.35;float lift=1.;g+=col*s*pul*lift*1.15;g+=col*exp(-abs(x-lx)*1.5)*.10*pul;}
  g=mix(g,mix(uB,uC,.45)*.55,exp(-d*17.));c=g;}
 for(int i=0;i<9;i++){float k=fract(float(i)/9.-t*.10);float z=mix(11.,.55,k);float y=hz+.42/z;float cv=-.05;
  for(int s=-1;s<=1;s+=2){vec2 l=vec2(cv+float(s)*.80/z,y);float dd=length(p-l);c+=uC*(.0011/z/(dd*dd+.00012/z))*smoothstep(0.,.08,k)*.8;
   vec2 q=p-l;float pole=step(abs(q.x),.0035/z)*step(q.y,0.)*step(hz-.55/z,p.y);c=mix(c,uA*.06,pole*.8);}}
 return c;}`,

  bokeh: /* glsl */ `
vec3 bk(vec2 p,float t){vec3 c=mix(uB*.34,uA*.18,smoothstep(-.35,.45,p.y));
 for(int i=0;i<5;i++){float f=float(i)/4.;float z=mix(9.,3.4,f);vec2 u=p*z+vec2(uSeed*3.+f*17.+t*.03*(1.+f),f*5.);vec2 id=floor(u);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=id+vec2(x,y);vec2 r=h22(g+f*50.);float on=step(.52+.18*f,r.x)*smoothstep(.42,-.15,g.y/z-.0);
   vec2 o=g+.5+(r-.5)*.8;float R=.20+.26*r.y;float d=length(u-o);float e=.02+.05*f;
   float disc=smoothstep(R+e,R-e,d)*(.55+.45*smoothstep(R*.5,R,d));
   float w=h21(g+9.);vec3 col=w<.45?uC:(w<.78?uD:mix(uB,vec3(1.),.35));c+=col*disc*on*mix(.55,.27,f)*(.75+.25*sin(t*(.4+w)+w*20.));}}
 return c;}
vec3 scene(vec2 p,float t){vec2 off=vec2(0);float rim=0.;
 for(int i=0;i<3;i++){float z=mix(26.,8.,float(i)/2.);vec2 u=p*z+float(i)*7.+vec2(0.,i==2?t*.12:0.);vec2 id=floor(u),f=fract(u)-.5;vec2 r=h22(id+float(i)*20.);
  vec2 q=(f-(r-.5)*.5)*vec2(1.12,.95);float R=.10+.24*r.y;float on=step(.60,r.x);float d=length(q);float m=smoothstep(R,R-.05,d)*on;
  off+=-q*m*2.6/z*4.;rim+=on*smoothstep(R*.55,R,d)*m*.55*smoothstep(-.3,.4,q.y/R);rim-=on*m*.20*smoothstep(.2,-.9,q.y/R);}
 float dm=sat(length(off)*40.);vec3 c=mix(bk(p,t),bk(p+off*1.4,t)*1.25,dm);c+=mix(uB,uC,.5)*rim*.35;return max(c,0.);}`,

  vault: /* glsl */ `
vec3 scene(vec2 p,float t){float r=length(p),a=atan(p.y,p.x);vec3 c=uA*.10;
 float br=fbm3(vec2(r*90.,3.))*.5+.5;float idx=0.;
 float ed[7];ed[0]=.095;ed[1]=.16;ed[2]=.225;ed[3]=.30;ed[4]=.385;ed[5]=.50;ed[6]=1.2;
 float lo=.0;for(int i=0;i<7;i++){float hi=ed[i];if(r>=lo&&r<hi){float f=float(i);float dirn=mod(f,2.)<.5?1.:-1.;float an=a+dirn*t*(.10+.03*f)*(1.-step(5.5,f))+h11(f)*6.28;
   float hl=pow(.5+.5*cos(2.*(a-.9-f*.33)),7.)+.45*pow(.5+.5*cos(2.*(a+.5+f*.5)),16.);
   vec3 m=mix(uB*.14,uB*.42,br)+uA*.05;m+=mix(uC,vec3(1.),.15)*hl*(.40+.4*br);
   float x=(r-lo)/(hi-lo);m*=.45+.75*smoothstep(0.,.10,x)*smoothstep(1.,.92,x);m+=uC*.55*smoothstep(.05,.0,abs(x-.93))*hl;
   float n=8.+f*4.;float s=fract(an/6.2831853*n);if(i==1||i==3||i==5){float bolt=length(vec2((s-.5)*6.2831853*r/n,r-(lo+hi)*.5));float R=(hi-lo)*.20;
     m=mix(m,uA*.05,smoothstep(R*1.25,R*1.15,bolt));m=mix(m,(uB*.35+uC*.8*sat(.5+.5*dot(normalize(p),vec2(.6,.8)))),smoothstep(R,R*.9,bolt));}
   if(i==2||i==4){float sl=step(.5,s)*step(.35,x)*step(x,.65);m=mix(m,uD*(1.2+.6*sin(t*1.5+floor(an/6.28*n))),sl*step(.3,h11(floor(an/6.2831853*n)+f*9.)));}
   c=m;c*=1.-.65*smoothstep(.012,.0,r-lo);}
  lo=hi;}
 float core=smoothstep(.095,.07,r);c=mix(c,uD*.6+uC*1.3*smoothstep(.09,.0,r),core);
 vec2 k=p;float key=min(length(k-vec2(0.,.015))-.017,max(abs(k.x)-.007-.12*max(-k.y,0.)*.6,max(k.y-.01,-.04-k.y)));c=mix(c,uA*.04,smoothstep(.002,-.001,key));
 c+=uD*.32*exp(-r*6.5);c*=.55+.75*smoothstep(-.9,.6,p.x*.6+p.y);return c;}`,

  circuit: /* glsl */ `
float trace(vec2 u,out float pad,out float pulse,float t){vec2 i=floor(u),f=fract(u)-.5;float r=h21(i);pad=0.;pulse=0.;float d;
 if(r<.42){d=abs(f.y);pulse=smoothstep(.14,0.,abs(fract((u.x)*.12-t*.32+h11(i.y)*5.)-.5));}
 else if(r<.62){d=abs(f.x);pulse=smoothstep(.14,0.,abs(fract((u.y)*.12-t*.27+h11(i.x)*5.)-.5));}
 else if(r<.80){d=abs(abs(f.x+f.y)-.5)*.7071;pulse=.25;}
 else{d=abs(length(f)-.2);pad=smoothstep(.12,.07,length(f));d=min(d,max(abs(f.y),.2-f.x));}
 return d;}
vec3 scene(vec2 p,float t){vec3 rd=normalize(vec3(p.x,p.y-.42,.95));vec3 ro=vec3(uSeed*7.+t*.10,1.45,t*.13);float d=-ro.y/rd.y;vec3 bg=uB*.28*exp(-abs(p.y-.42)*4.);
 if(rd.y>-.02)return bg;vec3 h=ro+rd*d;float foc=abs(d-2.9);float bl=.02+foc*foc*.010;vec2 u=h.xz*5.2;
 float ca=.62;vec2 rot=mat2(cos(ca),-sin(ca),sin(ca),cos(ca))*u;
 float pd,pl;float dt=trace(rot,pd,pl,t);float w=.075;float m=smoothstep(w+bl*1.4,w-bl*1.4,dt)/(1.+bl*2.);
 vec3 c=uA*.10+uB*.05*(.5+vn(rot*9.));c+=mix(uB,uC,.3)*.36*m;c+=uD*2.4*m*pl;c+=uD*.30*pl*exp(-dt*5.);c+=uC*1.1*pd;
 vec2 cc=vec2(uSeed*7.+t*.10+.34,t*.13+2.75);vec2 q=mat2(cos(ca),-sin(ca),sin(ca),cos(ca))*(h.xz-cc);
 float b=max(abs(q.x),abs(q.y))-.52;float leg=step(b,.09)*step(0.,b)*step(.45,fract((abs(q.x)>abs(q.y)?q.y:q.x)*15.));
 c=mix(c,mix(uC,vec3(1.),.25)*.75,leg);c+=uD*.55*exp(-max(b,0.)*6.);
 float die=smoothstep(.006,-.006,b);vec3 top=uA*.10+uB*.10+uB*.25*pow(sat(.5+.5*q.y+.4*q.x),3.);
 vec2 g=fract(q*13.);float gr=step(.93,max(g.x,g.y));top+=uD*.30*gr;float inr=max(abs(q.x),abs(q.y))-.24;top=mix(top,uD*.5+uC*.9*vn(floor(q*46.)+floor(t*3.)),smoothstep(.006,-.006,inr));
 top+=uC*1.6*smoothstep(.014,.0,abs(inr));c=mix(c,top,die);
 vec2 pg=floor(h.xz*2.3);vec2 r2=h22(pg);float dd=length(fract(h.xz*2.3)-.5);c+=uC*step(.86,r2.x)*smoothstep(.12+bl*2.,.0,dd)*1.2;
 return mix(c,bg,1.-exp(-max(d-2.6,0.)*.32));}`,

  forest: /* glsl */ `
vec3 scene(vec2 p,float t){vec2 s=vec2(.13,.17);float ds=length((p-s)*vec2(1.,.85));vec3 c=mix(uC*1.25,uB*.55,smoothstep(0.,.75,ds));
 float an=atan(p.y-s.y-.35,p.x-s.x-.12);float rays=smoothstep(.35,.85,vn(vec2(an*15.,uSeed+t*.05)))*.6+.4*vn(vec2(an*42.,t*.09));
 for(int i=0;i<6;i++){float f=float(i)/5.;float w=mix(17.,2.6,pow(f,.8));float x=p.x*w+uSeed*7.+f*23.+t*.03*(1.+3.*f);
  x+=.10*sin(p.y*(3.+f*3.)+floor(x)*2.);float id=floor(x);float r=h11(id+f*60.);float fx=abs(fract(x)-.5-.25*(r-.5));float wd=.09+.11*r;wd*=1.+.35*smoothstep(-.1,-.45,p.y);
  float on=step(.24,r);if(i==5)on*=step(.26,abs(p.x-.10));float m=on*smoothstep(wd+.02,wd-.02,fx);
  vec3 b=mix(mix(uB,uC,.45)*.62,uA*.10,pow(f,.6));b*=.7+.6*fbm3(vec2(x*9.,p.y*(6.+8.*f)));
  float gy=-.13-.30*f*f+.03*fbm3(vec2(p.x*4.+f*9.,f));float gm=smoothstep(gy+.02,gy-.02,p.y+.03*vn(vec2(p.x*60./w*3.,f*9.)));
  vec3 g=mix(mix(uB,uC,.5)*.55,uA*.12+uB*.05,pow(f,.7));g*=.6+.8*fbm(vec2(p.x*w*2.,p.y*30.));
  float lf=smoothstep(.50,.70,fbm(vec2(p.x*(4.+f*3.)+f*7.,p.y*6.+f*3.))+(p.y-.33+.1*f)*1.1);
  c=mix(c,b,m);c=mix(c,b*.8,lf*(.35+.5*f));c=mix(c,g,gm);
  c+=uC*rays*.13*(1.-f)*smoothstep(1.1,.1,ds);
  if(i==3){float gp=-.235;c=mix(c,uA*.05,person(p-vec2(.10,gp),.185));}}
 c+=uC*.42*exp(-ds*4.2)*(.5+rays);return c;}`,

  stage: /* glsl */ `
vec3 scene(vec2 p,float t){float fl=-.235;vec3 c=uA*.08+uB*.10*exp(-abs(p.y-.05)*2.);
 vec2 sc=p-vec2(.0,.075);float scr=max(abs(sc.x)-.50,abs(sc.y)-.20);vec3 im=mix(uB*.55,uD*.75,smoothstep(-.3,.45,sc.x+sc.y+.25*fbm3(sc*4.+t*.08+uSeed)));
 float wv=0.;for(int i=0;i<5;i++){float k=float(i);wv+=smoothstep(.007,.0,abs(sc.y-.09*sin(sc.x*(4.+k)+t*.4+k*1.3+uSeed)*(1.-k*.12)));}im+=uC*wv*.32;
 im+=uC*.35*exp(-length(sc-vec2(.12,0.))*5.);
 c=mix(c,im,smoothstep(.003,-.003,scr));c+=uD*.16*exp(-max(scr,0.)*7.);
 float hz=fbm(p*3.+vec2(t*.07,uSeed));
 for(int i=0;i<6;i++){float k=float(i);vec2 o=vec2(-.75+.30*k,.56);float ta=.12+(k-2.5)*.055+.10*sin(t*.3+k*1.7);vec2 dr=normalize(vec2(ta,fl)-o);vec2 q=p-o;float l=dot(q,dr);float w=abs(q.x*dr.y-q.y*dr.x);
  float b=smoothstep(.022+l*.105,.0,w)*step(0.,l)*exp(-l*1.35);c+=mix(uC,uD,mod(k,2.)*.7)*b*(.28+.65*hz)*.85;c+=uC*.0016/(dot(q,q)+.0007);}
 if(p.y<fl){float d=fl-p.y;vec3 f=uA*.07;f+=mix(uC,uD,.3)*.55*exp(-pow((p.x-.12)*3.2,2.)-d*7.);f+=im*0.;f+=uD*.18*exp(-d*9.);c=f*(.85+.3*vn(vec2(p.x*6.,p.y*90.)));}
 c+=uC*.22*exp(-length((p-vec2(.12,fl+.12))*vec2(1.6,1.))*6.);
 c=mix(c,uA*.04,person(p-vec2(.12,fl-.012),.265));c=mix(c,uA*.045,person(vec2(p.x-.12,-(p.y-fl+.012)),.2)*.45);
 for(int r=0;r<3;r++){float f=float(r)/2.;float w=mix(15.,8.,f);float x=p.x*w+uSeed*3.+f*.5;float id=floor(x);float q=h11(id+f*20.);vec2 u=vec2((fract(x)-.5-.16*(q-.5))/w,p.y-(-.345-.075*f+.022*(q-.5)+.004*sin(t*.8+q*9.)));
  float hs=.30/w;float hd=length(u*vec2(1.12,.9))-hs*.62;float sh=length((u+vec2(0.,hs*1.95))*vec2(.72,1.))-hs*1.02;float m=smoothstep(.003,-.002,min(hd,sh));
  float rim=smoothstep(-.010,.0,min(hd,sh))*m*smoothstep(-hs,hs,u.y);c=mix(c,uA*.035+mix(uC,uD,.5)*rim*.40*(1.-f*.5),m);}
 return c;}`,
};

export const fragment = (name) => common + scenes[name] + footer;

export const palettes = {
  ember:  { A: '#1a0f18', B: '#6b3246', C: '#ffb070', D: '#ff4d3a' },
  dawn:   { A: '#182033', B: '#5f7396', C: '#ffc9a0', D: '#ff8f6b' },
  cobalt: { A: '#0a1430', B: '#28539c', C: '#a9d4ff', D: '#3b8bff' },
  teal:   { A: '#071d24', B: '#1f6670', C: '#bff2e4', D: '#25d0c0' },
  gold:   { A: '#1c130a', B: '#7a5630', C: '#ffd58a', D: '#ff9a2e' },
  violet: { A: '#140d2b', B: '#523a8c', C: '#e8c2ff', D: '#b04dff' },
  moss:   { A: '#0c1a12', B: '#3f6b4c', C: '#f3f0b8', D: '#7bd66a' },
  steel:  { A: '#10161c', B: '#4d6172', C: '#e6eef4', D: '#7fb4d8' },
  rose:   { A: '#210c1c', B: '#8a3560', C: '#ffc4c9', D: '#ff4f8b' },
  arctic: { A: '#0a1a26', B: '#3a7a96', C: '#e2f8ff', D: '#5fd3ff' },
};
export const sceneNames = Object.keys(scenes);
