'use strict';
/**
 * Vykreslování ve WebGL2. Pořadí snímku: vyhlazené pole hustoty → obloha a stěny jeskyní → modely →
 * terén → kapalina → záře → závěrečné skládání. Terén se počítá pro každý bod obrazovky, proto je hladký v každém přiblížení.
 */
const GLSL_COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp usampler2D;
uniform vec4 uCam,uF,uL,uPar; uniform float uT; uniform sampler2D uField,uLight,uSurf; uniform usampler2D uMat; uniform sampler2DArray uAlb,uNor;
uniform vec3 uSky0,uSky1,uFar,uFog,uSun,uG0,uG1,uLiq,uCave0,uCave1; uniform vec4 uP,uP2; // uP: den, noc (hvězdy), poloha slunce x a y; uP2: tráva, ostrovy, polární záře, druh kapaliny
float h1(float n){ return fract(sin(n)*43758.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3)*.08; }
vec4 fieldAt(vec2 p){ return texture(uField,(p-uF.xy)*uF.zw); }
vec3 lightAt(vec2 p){ return texture(uLight,(p-uL.xy)*uL.zw).rgb; }
int matAt(vec2 p){ ivec2 q=ivec2(floor(p)); return int(texelFetch(uMat,ivec2(((q.x%${W})+${W})%${W},clamp(q.y,0,${H - 1})),0).r); }
float lum(vec3 c){ return dot(c,vec3(.3,.55,.15)); }
vec3 lit(vec2 p,vec3 n,vec3 alb,float metal,float wet){ vec3 L=lightAt(p); float e=1.2; vec2 g=vec2(lum(lightAt(p+vec2(e,0)))-lum(lightAt(p-vec2(e,0))),lum(lightAt(p-vec2(0,e)))-lum(lightAt(p+vec2(0,e)))); float gln=length(g); vec3 d=normalize(vec3(g/(gln+.12)*1.1,.75)); float nl=max(dot(n,d),0.); vec3 h=normalize(d+vec3(0,0,1)); float sp=pow(max(dot(n,h),0.),mix(18.,60.,wet)); return alb*L*(.42+.85*nl)+L*mix(vec3(.12+wet*.5),alb*2.2,metal)*sp*(.25+metal*.9+wet*.5); }
`;
const SHADERS = {
  field: `uniform sampler2D uW; in vec2 vU; out vec4 o;
vec2 cub(vec2 p){ p-=.5; vec2 i=floor(p), f=p-i, f2=f*f, f3=f2*f; vec2 w0=(1.-3.*f+3.*f2-f3)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3; vec2 s0=w0+w1, s1=w2+w3, a=i-.5+w1/s0, b=i+1.5+w3/s1; vec2 S=1./vec2(${W}.,${H}.); a*=S; b*=S;
 return texture(uW,a).rg*s0.x*s0.y+texture(uW,vec2(b.x,a.y)).rg*s1.x*s0.y+texture(uW,vec2(a.x,b.y)).rg*s0.x*s1.y+texture(uW,b).rg*s1.x*s1.y; }
void main(){ vec2 p=uF.xy+vU/uF.zw; vec2 c=cub(p); vec2 S=1./vec2(${W}.,${H}.); float a=0.; for(int k=0;k<8;k++){ float an=float(k)*.7854; a+=texture(uW,(p+vec2(cos(an),sin(an))*(k%2==0?1.6:3.1))*S).r; } o=vec4(c,a/8.,1.); }`,
  bg: `in vec2 vU; out vec4 o;
// Podzemí v dálce: za jeskyní pokračují další síně. Každá vrstva se posouvá celá, obrys i kresba spolu, čím dál tím pomaleji.
vec3 cavern(vec2 p,float near){ vec2 s=vec2((vU.x*2.-1.)*uCam.z,(1.-vU.y*2.)*uCam.w); vec3 L=lightAt(p); float l=lum(L); vec3 air=uCave1*.10+uFog*.012; vec3 c=air*(.75+.5*fb((s*.05+uPar.xy*.008)));
 for(int k=0;k<3;k++){ float f=float(k), par=.16+.17*f; vec2 q=s*(1.-.12*(2.-f))+uPar.xy*par+f*vec2(137.,61.); vec2 w=q+(vec2(vn(q*.16+3.),vn(q*.16+19.))-.5)*5.; float sc=.062-.008*f; float n=vn(w*vec2(sc,sc*1.7))*.68+vn(w*vec2(sc,sc*1.5)*2.3+9.)*.32, n2=vn((w-vec2(0,1.3))*vec2(sc,sc*1.7))*.68+vn((w-vec2(0,1.3))*vec2(sc,sc*1.5)*2.3+9.)*.32;
  float edge=.505-.02*f, soft=.022-.006*f, m=smoothstep(edge-soft,edge+soft,n), lip=clamp((n-n2)*9.,-.35,1.)*(1.-smoothstep(edge,edge+.13,n)); float grain=.86+.28*fb(q*vec2(.55,.32)); vec3 rock=mix(uCave0,uCave1,.25+.3*f)*(.16+.085*f)*grain*(1.+lip*1.5); c=mix(c,rock,m); }
 vec3 lit_=c*(.30+1.15*L)+c*l*.5; float ao=1.-smoothstep(.05,.75,near)*.80; return lit_*ao; }
float ridge(float x,float s,float k){ return (vn(vec2(x*s,k))*.6+vn(vec2(x*s*2.3,k+5.))*.28+vn(vec2(x*s*6.1,k+9.))*.12); }
void main(){ vec2 p=vec2(uCam.x+(vU.x*2.-1.)*uCam.z,uCam.y-(vU.y*2.-1.)*uCam.w); vec4 F=fieldAt(p); if(F.r>.56){ o=vec4(0,0,0,1); return; }
 float asp=uCam.z/uCam.w, y=vU.y-clamp((104.-uCam.y)*.004,-.35,.5); vec3 day=.8*mix(uSky1,uSky0,smoothstep(.1,.95,y)); vec3 c=day; vec2 s=vec2(vU.x*asp,vU.y);
 vec2 q=s*uPar.w*.022+vec2(uPar.x*.004,0); vec2 id=floor(q); float st=h2(id); vec2 f=fract(q)-.5-(vec2(h2(id+3.),h2(id+7.))-.5)*.7; if(st>.55) c+=vec3(.9,.95,1.1)*uP.y*smoothstep(.11*(st-.4),0.,length(f))*(.6+.4*sin(uT*2.+st*90.))*smoothstep(.05,.5,y+.2);
 c+=uP.y*vec3(.35,.22,.5)*pow(fb(s*2.2+vec2(uPar.x*.002,3.)),3.)*.9;
 vec2 sp=uP.zw*vec2(asp,1.); float sd=length(s-sp); c+=uSun*(smoothstep(.040,.034,sd)*3.+.045/(sd*6.+.1)*uP.x);
 if(uP2.z>.5){ float a=fb(vec2(s.x*1.6+uPar.x*.002+uT*.02,1.)); float b=exp(-pow((y-.55-a*.28)*7.,2.)); c+=b*mix(vec3(.1,.9,.6),vec3(.5,.3,1.),y)*(.35+.5*vn(vec2(s.x*24.+uT*.3,0.)))*(.4+uP.y); }
 if(uP2.w>.0||uP2.x>.0){ float cl=fb(vec2(s.x*1.5+uPar.x*.004+uT*.006,y*4.2)); c=mix(c,mix(uSky1,vec3(1.),.25)*(.2+.62*uP.x),smoothstep(.5,.78,cl)*.5*smoothstep(.2,.6,y)); }
 for(int k=0;k<3;k++){ float fk=float(k), par=.05+.09*fk; float x=(vU.x*2.-1.)*uCam.z*(.55+.16*fk)+uPar.x*par; float hgt=.60-.085*fk+(ridge(x,.022+.012*fk,fk*17.)-.5)*(.62-.1*fk)-(uCam.y-104.)*-.0016*(1.+fk); if(uP2.y>.5) hgt=-1.; if(vU.y<hgt){ float in_=hgt-vU.y; vec3 m=mix(mix(uFog,day,.45)*(.3+.6*uP.x),uFar*(.18+.62*uP.x),.22+.34*fk); m*=.8+.34*fb(vec2(x*.35,vU.y*9.+fk*5.)); m=mix(m,uFog*(.3+.7*uP.x),smoothstep(0.,.42,in_)*.75); c=m+uSun*uP.x*.05*smoothstep(.02,0.,in_); } }
 float sf=texture(uSurf,vec2(p.x/${W}.,.5)).r, cave=uP2.y>.5?0.:smoothstep(-.4,1.6,p.y-sf-.6+(vn(p*.7)-.5)*1.6);
 if(cave>.0) c=mix(c,cavern(p,F.b),cave);
 o=vec4(c,1.); }`,
  ground: `in vec2 vU; out vec4 o;
void main(){ vec2 p=vec2(uCam.x+(vU.x*2.-1.)*uCam.z,uCam.y-(vU.y*2.-1.)*uCam.w); vec4 F=fieldAt(p); float e=.32; vec2 g=vec2(fieldAt(p+vec2(e,0)).r-fieldAt(p-vec2(e,0)).r,fieldAt(p+vec2(0,e)).r-fieldAt(p-vec2(0,e)).r)/(2.*e); float gln=length(g), dist=(F.r-.5)/max(gln,.16), px=uCam.w*2./uPar.w;
 int soil=matAt(p+vec2(0,.45)); vec2 out_=-g/max(gln,.05); float up=smoothstep(.35,.75,-out_.y)*uP2.x*float(soil==1||(soil!=4&&matAt(p+vec2(0,1.))==1))*(uP2.y>.5?1.:1.-smoothstep(1.5,3.,p.y-texture(uSurf,vec2(p.x/${W}.,.5)).r));
 float bl=0.; if(up>.0&&dist<.05&&dist>-.75){ float wind=sin(uT*1.7+p.x*.6)*.12*(-dist+.1); for(int k=0;k<3;k++){ float fx=(p.x+wind*(1.+float(k)*.4))*(5.5+float(k)*1.9)+float(k)*3.3; float c=floor(fx), t=abs(fract(fx)-.5)*2.; float hh=(.22+.42*h1(c*7.7+float(k)))*up; float d=-dist; bl=max(bl,smoothstep(0.,.12,(1.-d/hh)-t)*step(d,hh)); } }
 float a=smoothstep(-px*.8,px*.8,dist); if(a<=0.&&bl<=0.){ discard; }
 vec2 wv=(vec2(vn(p*.9+3.),vn(p*.9+17.))-.5)*1.1+(vec2(vn(p*3.1),vn(p*3.1+5.))-.5)*.35, q=p+wv; vec2 uv=p/8.; int m=matAt(q); if(m==0) m=matAt(p); int raw=matAt(p); if(raw==4||raw==5) { m=raw; } else if(m==4||m==5) m=2;
 vec4 A=texture(uAlb,vec3(uv,float(m))); vec4 N=texture(uNor,vec3(uv,float(m))); float macro=.78+.44*fb(p*.09+4.); vec3 al=A.rgb*A.rgb*macro; vec3 n=vec3((N.xy*2.-1.)*1.25,1.); float edge=1.-smoothstep(0.,.85,dist); n.xy+=vec2(out_.x,-out_.y)*edge*edge*1.5;
 float turf=up*(1.-smoothstep(.05,.42+.3*vn(p*vec2(3.,1.)),dist)); vec3 gr=mix(uG0*uG0,uG1*uG1,vn(p*vec2(7.,3.))*.7+.3*vn(p*vec2(31.,9.))); al=mix(al,gr,turf); n=normalize(mix(n,vec3((vn(p*vec2(26.,5.))-.5)*1.3,.5,.9),turf)); float metal=N.z*(1.-turf);
 if(bl>0.&&a<.5){ al=gr*(1.05+.25*vn(vec2(p.x*9.,0.))); n=normalize(vec3((h1(floor(p.x*6.))-.5)*.9,.4,.8)); metal=0.; }
 vec3 c=lit(p,n,al,metal,0.); vec3 L=lightAt(p-vec2(0,.6)); c+=L*al*edge*max(-out_.y,0.)*.55; c*=.72+.28*smoothstep(0.,.5,dist+.35); if(m>=7&&metal>.4) c+=al*pow(max(sin(uT*1.3+h2(floor(p*2.))*40.),0.),40.)*L*3.;
 float aa=max(a,bl*(1.-a)); if(m==17) c+=al*.55*(.6+.4*sin(uT*2.+p.x)); o=vec4(c*aa,aa); }`,
  liquid: `in vec2 vU; out vec4 o; uniform sampler2D uW;
vec2 cell(int x,int y){ return texelFetch(uW,ivec2(((x%${W})+${W})%${W},clamp(y,0,${H - 1})),0).rg; }
// Hloubka bodu pod hladinou ve sloupci x (záporná nad ní) a jestli sloupec o vodě něco ví.
vec2 column(int x,float y){ int r=int(floor(y)); vec2 c=cell(x,r), up=cell(x,r-1); if(c.r>=.5) return up.g>.02&&up.r<.5?vec2(y-(float(r)-up.g),1.):vec2(0.); if(c.g>.02) return vec2(up.g>.02&&up.r<.5?y-float(r)+up.g:y-(float(r)+1.-c.g),1.); vec2 dn=cell(x,r+1); return vec2(dn.g>.02&&dn.r<.5?y-(float(r)+2.-dn.g):-1.,1.); }
void main(){ vec2 p=vec2(uCam.x+(vU.x*2.-1.)*uCam.z,uCam.y-(vU.y*2.-1.)*uCam.w); float ground=fieldAt(p).r; if(ground>.56) discard; float px=uCam.w*2./uPar.w;
 float wave=sin(p.x*.9+uT*1.5)*.035+sin(p.x*2.3-uT*2.1)*.02, y=p.y+wave, fx=p.x-.5; int x=int(floor(fx)); vec2 A=column(x,y), B=column(x+1,y); if(A.y+B.y<.5) discard; float d=A.y<.5?B.x:B.y<.5?A.x:mix(A.x,B.x,smoothstep(0.,1.,fract(fx)));
 float a=smoothstep(-px,px,d)*(1.-smoothstep(.50,.54,ground)); if(a<=.0) discard; vec3 L=lightAt(p); float line=1.-smoothstep(.03,.13,d), sheen=1.-smoothstep(0.,1.6,d); vec3 c; float al;
 if(uP2.w>1.5&&uP2.w<2.5){ float n=fb(p*.55+vec2(uT*.08,uT*.03)), k=smoothstep(.42,.66,n); c=mix(vec3(3.,.7,.08),vec3(.35,.04,.01),k)+vec3(2.2,1.2,.3)*line; al=.98; }
 else { float deep=smoothstep(0.,9.,d); vec2 q=p*.55+vec2(uT*.10,-uT*.06); float ca=pow(1.-abs(vn(q+vn(q*1.9)*1.6)*2.-1.),7.)*sheen; vec3 w=uLiq*uLiq; c=w*mix(1.05,.34,deep)*(L*1.05+.015)+L*vec3(.55,.75,.8)*(ca*.35+line*.75); al=mix(.42,.78,deep)+line*.25; }
 o=vec4(c*a*al,a*al); }`,  sprite: `in vec2 vU,vP; in vec4 vC,vD; out vec4 o; uniform sampler2D uTex,uTexN,uIco; uniform float uFlat;
void main(){ vec4 t=vD.w>.5?texture(uIco,vU):texture(uTex,vU); if(t.a<.01) discard; float k=t.a*vC.a; vec3 al=t.rgb/t.a; al*=al; vec3 n=vec3(0,0,1); float em=0.; if(vD.w<.5){ vec4 N=texture(uTexN,vU); n=vec3(N.xy*2.-1.,0.); float r=vD.x, s=sin(r), c=cos(r); n.x*=vD.z<0.?-1.:1.; n.xy=mat2(c,s,-s,c)*n.xy; n.z=sqrt(max(0.05,1.-dot(n.xy,n.xy))); em=N.z*vD.y; }
 al*=vC.rgb; vec3 c=uFlat>.5?al*1.1:lit(vP,n,al*.72,0.,.0); c+=al*em*(1.1+1.6*(1.-clamp(lum(lightAt(vP)),0.,1.))); o=vec4(c*k,k); }`,
  fx: `in vec2 vU; in vec4 vC,vD; out vec4 o; void main(){ vec2 q=vU*2.-1.; float r=length(q), a; if(vD.y<.5){ a=pow(max(0.,1.-r),2.2); } else if(vD.y<1.5){ a=exp(-q.y*q.y*9.)*(1.-smoothstep(.85,1.,abs(q.x))*.6)+.9*exp(-q.y*q.y*90.); } else if(vD.y<2.5){ a=smoothstep(.12,0.,abs(r-.82)); } else { a=smoothstep(1.,.15,r)*(.6+.4*vn(q*3.+vD.x*7.)); } o=vec4(vC.rgb*a*vC.a,a*vC.a*vD.z); }`,
  bloom: `in vec2 vU; out vec4 o; uniform sampler2D uA; uniform vec4 uB; void main(){ vec3 c=vec3(0.); if(uB.z>.5){ for(int y=0;y<2;y++)for(int x=0;x<2;x++) c+=min(texture(uA,vU+(vec2(x,y)-.5)*uB.xy*2.).rgb,vec3(12.)); c/=4.; float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.95,2.,l); } else { float w=0.; for(int k=-5;k<6;k++){ float g=exp(-float(k*k)*.09); c+=texture(uA,vU+uB.xy*float(k)).rgb*g; w+=g; } c/=w; } o=vec4(c,1.); }`,
  post: `in vec2 vU; out vec4 o; uniform sampler2D uA,uB1,uB2; uniform vec4 uE; // zranění, pod hladinou, záblesk, expozice
void main(){ vec2 u=vU; if(uE.y>.5) u+=vec2(sin(u.y*24.+uT*2.),cos(u.x*20.+uT*1.6))*.0018; vec3 c=texture(uA,u).rgb+texture(uB1,u).rgb*.55+texture(uB2,u).rgb*.5; if(uE.y>.5) c=c*mix(vec3(1.),uLiq*1.7,.55); c*=uE.w; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); float l=lum(c); c=mix(vec3(l),c,1.12); c=mix(c,c*c*(3.-2.*c),.22); vec2 v=vU-.5; float g=dot(v,v); c*=1.-g*.42; c=mix(c,vec3(.8,.08,.08),clamp(uE.x*g*2.4,0.,.75)); c+=uE.z; o=vec4(c+(h2(gl_FragCoord.xy+fract(uT))-.5)/255.,1.); }`,
  matgen: `in vec2 vU; out vec4 o; uniform vec4 uK; uniform vec3 uC0,uC1,uC2; uniform sampler2DArray uSrc;
float hp(vec2 i,float n){ i=mod(i,n); return fract(sin(dot(i,vec2(127.1,311.7))+uK.y*17.3)*43758.5453); } float pn(vec2 u,float n){ vec2 p=u*n, i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hp(i,n),hp(i+vec2(1,0),n),f.x),mix(hp(i+vec2(0,1),n),hp(i+vec2(1,1),n),f.x),f.y); }
float pf(vec2 u,float n){ return pn(u,n)*.5+pn(u+.13,n*2.)*.26+pn(u+.37,n*4.)*.14+pn(u+.71,n*8.)*.07+pn(u+.2,n*16.)*.05; }
vec3 vor(vec2 u,float n){ vec2 p=u*n, i=floor(p), f=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 c=vec2(x,y); vec2 r=c+vec2(hp(i+c,n),hp(i+c+31.,n))*.85-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=hp(i+c+77.,n); } else if(d<b) b=d; } return vec3(sqrt(a),sqrt(b),id); }
void main(){ vec2 u=vU; if(uK.x>9.){ float e=1./512.; float L=uK.z; float a=texture(uSrc,vec3(u-vec2(e,0),L)).a, b=texture(uSrc,vec3(u+vec2(e,0),L)).a, c=texture(uSrc,vec3(u-vec2(0,e),L)).a, d=texture(uSrc,vec3(u+vec2(0,e),L)).a; vec3 al=texture(uSrc,vec3(u,L)).rgb; vec2 n=vec2(a-b,d-c)*uK.w; n/=sqrt(1.+dot(n,n)); float mt=uK.y>.5?smoothstep(.18,.06,distance(al,uC2)+.0):0.; o=vec4(n*.5+.5,mt,1.); return; }
 vec2 w=u+(vec2(pf(u,4.),pf(u+.5,4.))-.5)*.10; float f=pf(u,5.), h; vec3 c;
 if(uK.x<.5){ vec3 v=vor(w,14.); float s=smoothstep(.34,.12,v.x)*step(.62,v.z); h=f*.6+s*.45; c=mix(uC0,uC1,f*1.1+.1*pn(u,64.)); c=mix(c,mix(uC1,vec3(.75),.2),s*.6); c*=.82+.3*pn(u,90.); }
 else if(uK.x<1.5){ vec3 v=vor(w,5.), z=vor(w+.3,13.); float cr=smoothstep(0.,.09,v.y-v.x), c2=smoothstep(0.,.07,z.y-z.x); h=f*.45+cr*.4+c2*.14+v.z*.12; c=mix(uC0,uC1,f*.8+v.z*.35); c*=.55+.35*cr+.14*c2; c*=.88+.24*pn(u,70.); }
 else if(uK.x<2.5){ vec2 g=u*4.; vec2 q=abs(fract(g)-.5); float b=smoothstep(.49,.46,max(q.x,q.y)); vec2 r=abs(q-.39); float rv=smoothstep(.045,.03,length(r)); h=b*.5+rv*.25+pn(u,60.)*.03; c=mix(uC0,uC1,.4+.35*f)*(.55+.45*b); c=mix(c,uC2,rv*.6+.0); float st=step(fract(g.y*.25),.06); c=mix(c,vec3(.95,.55,.25),st*b*.55); }
 else if(uK.x<3.5){ vec2 g=u*vec2(4.,6.); g.x+=mod(floor(g.y),2.)*.5; vec2 q=abs(fract(g)-.5); float b=smoothstep(.49,.44,max(q.x,q.y)); h=b*.5+f*.25; c=mix(uC0,uC1,f+.3*hp(floor(g),64.))*(.5+.5*b); float gln=smoothstep(.06,.02,abs(q.y-.3))*step(q.x,.3)*step(.8,hp(floor(g)+9.,64.)); c=mix(c,uC2,gln); }
 else { vec3 v=vor(w,5.), z=vor(w*1.,uK.z); float cr=smoothstep(0.,.09,v.y-v.x); h=f*.35+cr*.2; c=mix(uC0,uC1,f*.9)*(.6+.4*cr); float nz=smoothstep(.40,.30,z.x+(f-.5)*.25)*step(.28,z.z); float fac=.55+.9*pn(u,26.)+.4*(z.z-.5); c=mix(c*(1.-.4*smoothstep(.52,.36,z.x)),uC2*fac,nz); h+=nz*(.55-.6*z.x); }
 o=vec4(c,h); }`,
};
const FULL_VS = `#version 300 es
out vec2 vU; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vU=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const QUAD_VS = `#version 300 es
precision highp float; layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in vec4 aC; layout(location=3) in vec4 aD; uniform vec4 uCam; uniform float uT; out vec2 vU,vP; out vec4 vC,vD;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); vec2 l=(q*2.-1.)*aA.zw; float r=aD.x, s=sin(r), c=cos(r); if(aB.x<-1.) { vU=q; } else vU=vec2(mix(aB.x,aB.z,q.x),mix(aB.w,aB.y,q.y)); float sway=aB.x<-1.?0.:abs(aD.z)>1.5?(abs(aD.z)-2.)*sin(uT*1.4+aA.x*.7)*(q.y):0.; vec2 w=vec2(l.x*c-l.y*s+sway,l.x*s+l.y*c); vP=vec2(aA.x+w.x,aA.y-w.y); vC=aC; vD=aD; gl_Position=vec4((vP.x-uCam.x)/uCam.z,-(vP.y-uCam.y)/uCam.w,0.,1.); }`;

/** Dávka obdélníků: poloha a velikost, výřez archu, barva, [otočení, záře/druh, překlopení a vlání, arch]. */
class Batch {
  constructor(gl) {
    this.gl = gl; this.data = new Float32Array(16 * 512); this.n = 0;
    this.vao = gl.createVertexArray(); this.buffer = gl.createBuffer();
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);
  }
  add(x, y, hx, hy, u0, v0, u1, v1, r, g, b, a, d0, d1, d2, d3) {
    if ((this.n + 1) * 16 > this.data.length) { const next = new Float32Array(this.data.length * 2); next.set(this.data); this.data = next; }
    const d = this.data; let o = this.n++ * 16;
    d[o++] = x; d[o++] = y; d[o++] = hx; d[o++] = hy; d[o++] = u0; d[o++] = v0; d[o++] = u1; d[o++] = v1; d[o++] = r; d[o++] = g; d[o++] = b; d[o++] = a; d[o++] = d0; d[o++] = d1; d[o++] = d2; d[o] = d3;
  }
  draw() {
    const { gl } = this;
    if (this.n) { gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer); gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, this.n * 16), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); }
    this.n = 0;
  }
}

const cam = { x: 0, y: 90, ux: 0, hw: 30, hh: 17, zoom: 17, shake: 0 };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const Gfx = {
  scale: 1, quality: 1, time: 0, fences: [], lights: [], hurt: 0, flash: 0,

  async init(canvas, say) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'default' }); // karta, na které běží celý prohlížeč: obraz se nemusí kopírovat mezi dvěma ovladači
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.isLost = true; Main.graphicsLost(); });
    if (!gl) throw new Error('Prohlížeč nepodporuje WebGL2.');
    this.hdr = gl.getExtension('EXT_color_buffer_float') ? gl.RGBA16F : gl.RGBA8;
    gl.getExtension('OES_texture_float_linear');
    const ext = gl.getExtension('KHR_parallel_shader_compile'), P = this.programs = {};
    for (const key in SHADERS) { // všechny se překládají souběžně, čeká se až na konci
      const p = P[key] = { p: gl.createProgram(), u: {}, s: [] };
      for (const [type, src] of [[gl.VERTEX_SHADER, key === 'sprite' || key === 'fx' ? QUAD_VS : FULL_VS], [gl.FRAGMENT_SHADER, GLSL_COMMON + SHADERS[key]]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p.p, s); p.s.push(s); }
      gl.linkProgram(p.p);
    }
    say('Připravuju grafiku');
    while (ext && Object.values(P).some(p => !gl.getProgramParameter(p.p, ext.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 25));
    for (const key in P) {
      const p = P[key];
      if (!gl.getProgramParameter(p.p, gl.LINK_STATUS)) throw new Error(`Shader ${key}: ${p.s.map(s => gl.getShaderInfoLog(s)).join(' ')} ${gl.getProgramInfoLog(p.p)}`.slice(0, 900));
      const n = gl.getProgramParameter(p.p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(p.p, i); p.u[name] = gl.getUniformLocation(p.p, name); }
    }
    say('Načítám modely');
    const load = src => new Promise((ok, no) => { const image = new Image(); image.onload = () => ok(image); image.onerror = () => no(new Error('Chybí obrázek ' + src)); image.src = window.ART_DATA?.[src] || src; });
    const [sheet, normals, icons] = await Promise.all(['art/sprites.webp', 'art/sprites_n.webp', 'art/items.webp'].map(load));
    const small = document.createElement('canvas'), cell = 112; // ikony ve světě jsou malé, stačí zmenšený arch
    small.width = ICONS.cols * cell; small.height = ICONS.rows * cell;
    const c = small.getContext('2d'); c.imageSmoothingQuality = 'high';
    c.drawImage(icons, 0, 0, small.width, small.height);
    this.icons = icons;
    this.texSprites = this.imageTexture(sheet); this.texNormals = this.imageTexture(normals, false); this.texIcons = this.imageTexture(small);
    this.vao = gl.createVertexArray();
    this.back = new Batch(gl); this.front = new Batch(gl); this.glow = new Batch(gl); this.over = new Batch(gl);
    this.worldData = new Uint8Array(W * H * 2);
    this.texWorld = this.texture(gl.RG8, W, H, gl.RG, gl.UNSIGNED_BYTE, gl.LINEAR, gl.REPEAT);
    this.texMat = this.texture(gl.R8UI, W, H, gl.RED_INTEGER, gl.UNSIGNED_BYTE, gl.NEAREST, gl.REPEAT);
    this.texSurf = this.texture(gl.R16F, W, 1, gl.RED, gl.FLOAT, gl.LINEAR, gl.REPEAT);
    this.texLight = this.texture(gl.RGBA16F, 4, 4, gl.RGBA, gl.FLOAT, gl.LINEAR, gl.CLAMP_TO_EDGE);
    this.albedo = this.arrayTexture(); this.normal = this.arrayTexture();
    this.fbo = gl.createFramebuffer();
  },

  texture(format, w, h, layout, type, filter, edge, data = null) {
    const { gl } = this, t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, layout, type, data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, edge], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  },
  imageTexture(image, premultiply = true) {
    const { gl } = this, t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  },
  arrayTexture() {
    const { gl } = this, t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, 512, 512, TERRAIN.length);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    return t;
  },
  bind(unit, texture, kind) { const { gl } = this; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind || gl.TEXTURE_2D, texture); },
  use(key, values = {}) {
    const { gl } = this, p = this.program = this.programs[key];
    gl.useProgram(p.p);
    for (const k in values) this.set(k, values[k]);
    return p;
  },
  set(name, v) { const { gl } = this, at = this.program.u[name]; if (at === undefined) return; if (typeof v === 'number') gl.uniform1f(at, v); else gl[`uniform${v.length}f`](at, ...v); },
  sampler(name, unit) { const at = this.program.u[name]; if (at !== undefined) this.gl.uniform1i(at, unit); },
  full() { const { gl } = this; gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); },

  /** Připraví grafiku na planetu: vygeneruje povrchy hornin ve vysokém rozlišení a nahraje terén. */
  setWorld(world) {
    const { gl } = this, p = world.planet, METAL = { coal: '#23262e', cu: '#ff9a5a', sn: '#e6eef4', fe: '#c0a090', quartz: '#f4f8ff', sulfur: '#ffe04a', ti: '#c8a8f0', li: '#ffe0b8', w: '#8fb0a0', pt: '#f4fff4', exo: '#c070ff' };
    this.world = world;
    const looks = TERRAIN.map((t, i) => {
      if (!t) return [0, ...p.soil, '#ffffff'];
      if (t.key === 'soil') return [0, ...p.soil, '#ffffff'];
      if (t.key === 'rock') return [1, ...p.rock, '#ffffff'];
      if (t.key === 'deep') return [1, ...p.deep, '#ffffff'];
      if (t.key === 'base') return [2, '#4a5668', '#66758a', '#c0ccd8'];
      if (t.key === 'wall') return [3, '#a89c88', '#cfc4b0', '#6fe8d8'];
      if (t.key === 'bed') return [1, '#1c1a24', '#2c2836', '#ffffff'];
      return [4, ...p.rock, METAL[t.key], ['quartz', 'exo', 'sulfur'].includes(t.key) ? 6 : 8];
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, 512, 512);
    gl.disable(gl.BLEND);
    this.use('matgen'); this.sampler('uSrc', 7); // povrchy: barva s výškou, pak sklon
    for (const pass of [0, 1]) {
      const target = pass ? this.normal : this.albedo;
      this.bind(7, pass ? this.albedo : null, gl.TEXTURE_2D_ARRAY);
      looks.forEach(([kind, a, b, c, size = 12], i) => {
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, target, 0, i);
        this.set('uK', pass ? [10, kind === 4 && TERRAIN[i].key !== 'coal' ? 1 : 0, i, 7] : [kind, i, size, 0]);
        this.set('uC0', rgb(a)); this.set('uC1', rgb(b)); this.set('uC2', rgb(c));
        this.full();
      });
      this.bind(6, target, gl.TEXTURE_2D_ARRAY); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    }
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
    this.bind(0, this.texSurf); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, 1, gl.RED, gl.FLOAT, Float32Array.from(world.surf));
    world.dirty = [0, H - 1];
    this.upload();
  },

  upload() {
    const { gl, world } = this, d = world.dirty;
    if (!d) return;
    world.dirty = null;
    const from = d[0] * W, to = (d[1] + 1) * W, rows = d[1] - d[0] + 1, { den, liq } = world, out = this.worldData;
    for (let i = from; i < to; i++) { out[i * 2] = den[i]; out[i * 2 + 1] = liq[i]; }
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.bind(0, this.texWorld); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, d[0], W, rows, gl.RG, gl.UNSIGNED_BYTE, out, from * 2);
    this.bind(0, this.texMat); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, d[0], W, rows, gl.RED_INTEGER, gl.UNSIGNED_BYTE, world.mat, from);
  },

  resize() {
    const { gl } = this, dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (innerWidth * innerHeight))) * this.scale * this.quality, w = Math.max(320, Math.round(innerWidth * dpr)), h = Math.max(200, Math.round(innerHeight * dpr));
    cam.hh = cam.zoom; cam.hw = cam.zoom * innerWidth / innerHeight;
    if (this.w === w && this.h === h) return;
    this.w = w; this.h = h;
    this.canvas.width = w; this.canvas.height = h;
    for (const t of this.targets || []) gl.deleteTexture(t);
    const make = (tw, th) => this.texture(this.hdr, tw, th, gl.RGBA, this.hdr === gl.RGBA8 ? gl.UNSIGNED_BYTE : gl.HALF_FLOAT, gl.LINEAR, gl.CLAMP_TO_EDGE);
    const q = [Math.ceil(w / 4), Math.ceil(h / 4)], s = [Math.ceil(w / 14), Math.ceil(h / 14)];
    this.q = q; this.s = s;
    this.targets = [this.scene = make(w, h), this.b1 = make(...q), this.b2 = make(...q), this.b3 = make(...s), this.b4 = make(...s)];
  },
  /** Smí se kreslit další snímek? Když grafika nestihla předchozí, počká se, fronta se nikdy nehromadí. */
  isFree() {
    if (this.isLost) return false;
    const { gl, fences } = this;
    while (fences.length && gl.clientWaitSync(fences[0], 0, 0) !== gl.TIMEOUT_EXPIRED) gl.deleteSync(fences.shift());
    const now = performance.now(), isOk = fences.length < 2 || now - this.drawnAt > 400; // kdyby prohlížeč konec práce neohlásil, kreslí se dál
    if (isOk) { this.drawnAt = now; if (fences.length > 3) gl.deleteSync(fences.shift()); }
    return isOk;
  },
  target(texture, w, h) { const { gl } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, texture ? this.fbo : null); if (texture) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0); gl.viewport(0, 0, w, h); },

  // ---------- Kreslení modelů ----------
  /** Přidá model. o: s měřítko, f překlopení, r otočení, a průhlednost, c barva, em záře, sway vlání, to dávka */
  sprite(key, x, y, o = {}) {
    const m = ART[key], s = o.s || 1, rx = cam.x + dx(cam.x, x);
    if (!m || Math.abs(rx - cam.x) > cam.hw + m[4] * s + 2 || Math.abs(y - cam.y) > cam.hh + m[5] * s + 2) return;
    const [ax, ay, aw, ah, vx, vy, ox, oy] = m, f = o.f || 1, c = o.c || WHITE, r = o.r || 0, cx = (ox * f) * s, cy = oy * s, u0 = ax / SHEET.w, u1 = (ax + aw) / SHEET.w;
    (o.to || this.back).add(rx + cx, y - cy, vx * s * (o.sx || 1), vy * s * (o.sy || 1), f > 0 ? u0 : u1, ay / SHEET.h, f > 0 ? u1 : u0, (ay + ah) / SHEET.h, c[0], c[1], c[2], o.a ?? 1, r, o.em ?? 1, f * (o.sway ? 2 + o.sway : 1), 0);
  },
  icon(key, x, y, size, o = {}) {
    const i = ICON_AT[key], rx = cam.x + dx(cam.x, x);
    if (i === undefined || Math.abs(rx - cam.x) > cam.hw + 1 || Math.abs(y - cam.y) > cam.hh + 1) return;
    const cx = i % ICONS.cols, cy = Math.floor(i / ICONS.cols), c = o.c || WHITE;
    (o.to || this.back).add(rx, y, size, size, cx / ICONS.cols, cy / ICONS.rows, (cx + 1) / ICONS.cols, (cy + 1) / ICONS.rows, c[0], c[1], c[2], o.a ?? 1, o.r || 0, 0, 1, 1);
  },
  /** Světelný efekt: kind 0 záře, 1 paprsek, 2 kruh, 3 kouř; solid 0 přisvětluje, 1 zakrývá. */
  fx(x, y, hx, hy, c, a = 1, kind = 0, r = 0, solid = 0) { const rx = cam.x + dx(cam.x, x); if (Math.abs(rx - cam.x) > cam.hw + hx + 2 || Math.abs(y - cam.y) > cam.hh + Math.max(hx, hy) + 2) return; this.glow.add(rx, y, hx, hy, -9, 0, 0, 0, c[0], c[1], c[2], a, r, kind, solid, 0); },
  beam(ax, ay, bx, by, width, c, a = 1) { const w = dx(ax, bx), d = Math.hypot(w, by - ay); this.fx(ax + w / 2, (ay + by) / 2, d / 2, width, c, a, 1, Math.atan2(-(by - ay), w)); },
  light(x, y, c, k = 1) { this.lights.push([x, y, c, k]); },

  // ---------- Světlo ----------
  computeLight(sun) {
    const { gl, world } = this, w = Math.ceil(cam.hw * 2) + 26, h = Math.ceil(cam.hh * 2) + 22, x0 = Math.floor(cam.x - w / 2), y0 = Math.floor(cam.y - h / 2);
    if (this.lw !== w || this.lh !== h) { this.lw = w; this.lh = h; this.lit = new Float32Array(w * h * 4); this.soft = new Float32Array(w * h * 4); this.fade = new Float32Array(w * h); this.isLightNew = true; }
    const { lit, fade, soft } = this, { den, liq, surf, planet } = world, isLava = planet.liquid?.type === 'lava', isRift = planet.islands;
    this.lx = x0; this.ly = y0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const y = y0 + j, X = wrap(x0 + i), n = j * w + i, o = n * 4, k = y * W + X;
      let r = 0, g = 0, b = 0, f = .925;
      if (y < 0) { r = sun[0]; g = sun[1]; b = sun[2]; }
      else if (y >= H) f = .5;
      else {
        const d = den[k];
        f = d >= SOLID ? .74 : liq[k] > 100 ? .88 : .925;
        if (d < 200 && (isRift ? y < 260 : y < surf[X] + 1.5)) { const s = 1 - d / 260; r = sun[0] * s; g = sun[1] * s; b = sun[2] * s; }
        if (isLava && liq[k] > 60) { r = Math.max(r, 1.5); g = Math.max(g, .5); b = Math.max(b, .12); }
      }
      lit[o] = r; lit[o + 1] = g; lit[o + 2] = b; lit[o + 3] = 1; fade[n] = f;
    }
    for (const [x, y, c, s] of this.lights) { const i = Math.floor(dx(cam.x, x) + cam.x) - x0, j = Math.floor(y) - y0; if (i < 1 || j < 1 || i >= w - 1 || j >= h - 1) continue; const o = (j * w + i) * 4; for (let k = 0; k < 3; k++) lit[o + k] = Math.max(lit[o + k], c[k] * s); }
    this.lights.length = 0;
    const flow = (o, q, d) => { let v = lit[q] * d; if (v > lit[o]) lit[o] = v; v = lit[q + 1] * d; if (v > lit[o + 1]) lit[o + 1] = v; v = lit[q + 2] * d; if (v > lit[o + 2]) lit[o + 2] = v; };
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 1; j < h; j++) for (let i = 1; i < w - 1; i++) { const n = j * w + i, o = n * 4, d = fade[n], e = d * (d > .8 ? .967 : .885); flow(o, o - 4, d); flow(o, o - w * 4, d); flow(o, o - w * 4 - 4, e); flow(o, o - w * 4 + 4, e); }
      for (let j = h - 2; j >= 0; j--) for (let i = w - 2; i > 0; i--) { const n = j * w + i, o = n * 4, d = fade[n], e = d * (d > .8 ? .967 : .885); flow(o, o + 4, d); flow(o, o + w * 4, d); flow(o, o + w * 4 + 4, e); flow(o, o + w * 4 - 4, e); }
    }
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const o = (j * w + i) * 4, u = o - w * 4, d = o + w * 4; for (let k = 0; k < 3; k++) soft[o + k] = lit[o + k] * .28 + (lit[o + k - 4] + lit[o + k + 4] + lit[u + k] + lit[d + k]) * .12 + (lit[u + k - 4] + lit[u + k + 4] + lit[d + k - 4] + lit[d + k + 4]) * .06; soft[o + 3] = 1; }
    this.bind(2, this.texLight);
    if (this.isLightNew) { this.isLightNew = false; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, soft); } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.FLOAT, soft);
  },
  brightness(x, y) { if (!this.soft) return 1; const i = Math.floor(dx(cam.x, x) + cam.x) - this.lx, j = Math.floor(y) - this.ly; if (i < 0 || j < 0 || i >= this.lw || j >= this.lh) return 0; const o = (j * this.lw + i) * 4; return Math.max(this.soft[o], this.soft[o + 1], this.soft[o + 2]); },

  // ---------- Snímek ----------
  render(time, underwater) {
    const { gl, world } = this, p = world.planet, day = daylight(p, time), t = dayTime(p, time);
    this.upload();
    const L = p.light, glow = .1 + .05 * (p.aurora ? 2 : 1), sun = L.map((v, i) => v * (day * 1.02) + [glow * .75, glow * .9, glow * 1.35][i] * (p.rift ? 2.4 : 1));
    this.computeLight(sun);
    // vyhlazené pole hustoty pro výřez obrazovky
    const cells = [Math.ceil(cam.hw * 2) + 6, Math.ceil(cam.hh * 2) + 6], fx0 = Math.floor(cam.x - cells[0] / 2), fy0 = Math.floor(cam.y - cells[1] / 2), fs = cells.map(c => c * 8);
    if (this.fs?.[0] !== fs[0] || this.fs[1] !== fs[1]) { gl.deleteTexture(this.texField); this.texField = this.texture(this.hdr, ...fs, gl.RGBA, this.hdr === gl.RGBA8 ? gl.UNSIGNED_BYTE : gl.HALF_FLOAT, gl.LINEAR, gl.CLAMP_TO_EDGE); this.fs = fs; }
    const shared = {
      uCam: [cam.x, cam.y, cam.hw, cam.hh], uF: [fx0, fy0, 1 / cells[0], 1 / cells[1]], uL: [this.lx, this.ly, 1 / this.lw, 1 / this.lh], uPar: [cam.ux, cam.y, 0, this.h], uT: time % 4000,
      uSky0: mixRgb(p.night[0], p.sky[0], day), uSky1: mixRgb(p.night[1], p.sky[1], day), uFar: mixRgb(p.far, p.far, 0), uFog: mixRgb(p.fog, p.fog, 0), uSun: L, uG0: rgb(p.grass?.[0] || '#000000'), uG1: rgb(p.grass?.[1] || '#000000'), uLiq: rgb(p.liquid?.color || '#4080a0'),
      uCave0: mixRgb(p.deep[1], p.far, .35), uCave1: mixRgb(p.deep[1], p.fog, .6),
      uP: [day, p.air ? (1 - day) : 1, lerp(1.15, -.15, clamp((t - .2) / .64, 0, 1)), .25 + Math.sin(clamp((t - .2) / .64, 0, 1) * Math.PI) * .62 + (p.rift ? 9 : 0)], uP2: [p.grass ? 1 : 0, p.islands ? 1 : 0, p.aurora ? 1 : 0, { water: 1, lava: 2, methane: 3 }[p.liquid?.type] || 0],
    };
    const begin = key => { this.use(key, shared); ['uW', 'uField', 'uLight', 'uMat', 'uSurf', 'uAlb', 'uNor', 'uTex', 'uTexN', 'uIco'].forEach((n, i) => this.sampler(n, i)); };
    this.bind(0, this.texWorld); this.bind(2, this.texLight); this.bind(3, this.texMat); this.bind(4, this.texSurf); this.bind(5, this.albedo, gl.TEXTURE_2D_ARRAY); this.bind(6, this.normal, gl.TEXTURE_2D_ARRAY); this.bind(7, this.texSprites); this.bind(8, this.texNormals); this.bind(9, this.texIcons);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    this.target(this.texField, ...fs); begin('field'); this.full();
    this.bind(1, this.texField);
    this.target(this.scene, this.w, this.h); begin('bg'); this.full();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    begin('sprite'); this.back.draw();
    begin('ground'); this.full();
    begin('sprite'); this.front.draw();
    if (p.liquid) { begin('liquid'); this.full(); }
    begin('fx'); this.glow.draw();
    begin('sprite'); this.set('uFlat', 1); this.over.draw(); this.set('uFlat', 0);
    // záře jasných míst ve dvou velikostech
    gl.disable(gl.BLEND);
    const blur = (from, to, size, step) => { this.target(to, ...size); this.bind(1, from); this.set('uB', step); this.full(); };
    this.use('bloom'); this.sampler('uA', 1);
    blur(this.scene, this.b1, this.q, [1 / this.q[0], 1 / this.q[1], 1, 0]); blur(this.b1, this.b2, this.q, [1.3 / this.q[0], 0, 0, 0]); blur(this.b2, this.b1, this.q, [0, 1.3 / this.q[1], 0, 0]);
    blur(this.b1, this.b3, this.s, [1.2 / this.s[0], 0, 0, 0]); blur(this.b3, this.b4, this.s, [0, 1.2 / this.s[1], 0, 0]);
    this.target(null, this.w, this.h); this.use('post', { uT: time % 100, uLiq: shared.uLiq, uE: [this.hurt, underwater ? 1 : 0, this.flash, 1.12] });
    this.bind(1, this.scene); this.bind(2, this.b1); this.bind(3, this.b4); this.sampler('uA', 1); this.sampler('uB1', 2); this.sampler('uB2', 3); this.full();
    this.fences.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); gl.flush();
  },
};
const MAX_PIXELS = 2560 * 1440; // víc bodů už není vidět, jen to zatěžuje kartu
const WHITE = [1, 1, 1], ICON_AT = Object.fromEntries(ICONS.keys.map((k, i) => [k, i]));
const mixRgb = (a, b, t) => { const x = rgb(a), y = rgb(b); return x.map((v, i) => { const m = lerp(v, y[i], t); return m * m; }); };
