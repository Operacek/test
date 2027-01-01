'use strict';
/**
 * Vykreslování ve WebGL2: stín slunce, terén, modely, obloha, voda, částice, záře a závěrečné ladění barev.
 * Všechno se počítá vůči kameře, takže obraz neskáče ani desítky kilometrů od středu světa.
 */
const GLSL = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow; precision highp sampler2DArray;
uniform vec3 uSun,uSunC,uZen,uHor,uGnd,uSeaC; uniform vec4 uMist; uniform vec2 uCamXZ; uniform float uBare,uAir,uLava,uT,uFog,uCamY,uSea,uStars,uLamp; float gSky=1.; uniform mat4 uSM; uniform sampler2DShadow uShadow;
float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }
float vn3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.03+7.)*.26+vn(p*4.1+3.)*.14+vn(p*8.3)*.07; }
vec3 air(vec3 d){ float h=max(d.y,0.); vec3 c=mix(uHor,uZen,1.-exp(-h*3.2)); float s=max(dot(d,uSun),0.); return c+uSunC*(pow(s,6.)*.055+pow(s,90.)*.16)*smoothstep(-.12,.1,uSun.y); }
vec3 haze(vec3 c,vec3 rel){ float l=length(rel); vec3 d=rel/l; float low=exp(-max(rel.y+uCamY-20.,0.)/260.); float f=1.-exp(-pow(l*uFog*(.45+.75*low),1.25)); c=mix(c,air(normalize(vec3(d.x,max(d.y,.03),d.z))),f);
 // mlha při zemi: hustota ubývá s výškou, sčítá se podél pohledu
 float a0=exp(-max(uCamY-uMist.y,0.)/uMist.z), a1=exp(-max(rel.y+uCamY-uMist.y,0.)/uMist.z), k=rel.y, m=uMist.x*l*(abs(k)>.5?clamp((a0-a1)*uMist.z/k,0.,1.):a0); m*=.45+1.1*vn((rel.xz+uCamXZ)*.011+uT*.018)*(.6+.8*vn((rel.xz+uCamXZ)*.037-uT*.025)); float sg=pow(max(dot(d,uSun),0.),7.); return mix(c,uHor*.62+uZen*.22+uSunC*(.05+.34*sg*uMist.w),1.-exp(-m)); }
float shade(vec3 rel,float nl){ vec4 q=uSM*vec4(rel,1.); vec3 p=q.xyz*.5+.5; float e=max(abs(q.x),abs(q.y)); if(e>.98||p.z>1.) return 1.; p.z-=.0009+.0016*(1.-nl); float s=0.; const float k=1./2048.; s+=texture(uShadow,p); s+=texture(uShadow,p+vec3(k,k*.5,0.)*1.4); s+=texture(uShadow,p+vec3(-k*.5,k,0.)*1.4); s+=texture(uShadow,p+vec3(-k,-k*.5,0.)*1.4); s+=texture(uShadow,p+vec3(k*.5,-k,0.)*1.4); return mix(s/5.,1.,smoothstep(.8,.98,e)); }
uniform vec4 uBulb[12],uBulbC[12]; uniform float uBulbs; // poloha a dosah, barva
vec3 lit(vec3 rel,vec3 n,vec3 alb,float gloss,float metal){ float nl=dot(n,uSun), day=max(nl,0.), sh=shade(rel+n*(.07+.10*(1.-day)),day)*smoothstep(.02,.4,gSky), open=mix(.035,1.,gSky); vec3 v=normalize(-rel), h=normalize(uSun+v); float nv=max(dot(n,v),.03), nh=max(dot(n,h),0.), hv=max(dot(h,v),0.), r=clamp(1.-gloss,.06,1.), a=r*r, a2=a*a;
 vec3 F0=mix(vec3(.04),alb,metal), F=F0+(1.-F0)*pow(1.-hv,5.); float D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)), k=(r+1.)*(r+1.)/8., G=1./((day*(1.-k)+k)*(nv*(1.-k)+k)*4.);
 vec3 dif=alb*(1.-metal), sky=mix(uGnd,mix(uHor,uZen,.55),n.y*.5+.5), q=reflect(-v,n), FE=F0+(max(vec3(1.-r),F0)-F0)*pow(1.-nv,5.); vec3 c=uSunC*sh*day*(dif+min(F*D*G,vec3(6.))); c+=sky*open*dif; c+=mix(sky,air(normalize(vec3(q.x,abs(q.y)+.02,q.z))),gloss)*FE*open*(.35+.65*gloss);
 float l2=dot(rel,rel); vec3 lamp=vec3(1.,.88,.7)*uLamp/(1.+l2*.035)*1.5*nv; c+=lamp*(dif+F0*pow(nv,30.)*gloss*4.); for(int i=0;i<12;i++){ if(float(i)>=uBulbs) break; vec3 b=uBulb[i].xyz-rel; float q=dot(b,b), R=uBulb[i].w; if(q>R*R) continue; float d=sqrt(q), e=1.-q/(R*R); b/=d; c+=uBulbC[i].rgb*e*e/(.6+q*.22)*(max(dot(n,b)*.8+.2,0.)*dif+F0*pow(max(dot(n,normalize(b+v)),0.),40.)*gloss*3.); } return c; }
uniform sampler2DArray uTexC,uTexN; const vec3 MEAN[11]=vec3[11](vec3(.3256,.2396,.1051),vec3(.1533,.1077,.0612),vec3(.0917,.0707,.0446),vec3(.2362,.1462,.0818),vec3(.2309,.1758,.109),vec3(.3865,.386,.3962),vec3(.1278,.104,.0609),vec3(.4071,.3452,.2771),vec3(.2621,.2286,.158),vec3(.0884,.0644,.0451),vec3(0.0609,0.0577,0.0498));
struct Surf{ vec3 c; vec3 d; float r; }; // barva vůči průměru vrstvy, odchylka směru, drsnost
Surf flat_(int l,vec3 p,vec3 dx,vec3 dy,float s){ vec2 u=p.xz*s; vec3 c=textureGrad(uTexC,vec3(u,l),dx.xz*s,dy.xz*s).rgb, f=textureGrad(uTexC,vec3(u.yx*.25+.37,l),dx.zx*s*.25,dy.zx*s*.25).rgb; vec3 n=textureGrad(uTexN,vec3(u,l),dx.xz*s,dy.xz*s).rgb; vec2 t=n.xy*2.-1.; return Surf(mix(c,f,.35)/MEAN[l],vec3(t.x,0.,-t.y),n.b); }
Surf tri_(int l,vec3 p,vec3 n,vec3 dx,vec3 dy,float s){ vec3 w=pow(abs(n),vec3(5.)); w/=w.x+w.y+w.z; Surf o=Surf(vec3(0.),vec3(0.),0.); if(w.x>.02){ vec3 c=textureGrad(uTexC,vec3(p.zy*s,l),dx.zy*s,dy.zy*s).rgb, m=textureGrad(uTexN,vec3(p.zy*s,l),dx.zy*s,dy.zy*s).rgb; o.c+=c*w.x; o.d+=vec3(0.,1.-m.y*2.,m.x*2.-1.)*w.x; o.r+=m.b*w.x; } if(w.y>.02){ vec3 c=textureGrad(uTexC,vec3(p.xz*s,l),dx.xz*s,dy.xz*s).rgb, m=textureGrad(uTexN,vec3(p.xz*s,l),dx.xz*s,dy.xz*s).rgb; o.c+=c*w.y; o.d+=vec3(m.x*2.-1.,0.,1.-m.y*2.)*w.y; o.r+=m.b*w.y; } if(w.z>.02){ vec3 c=textureGrad(uTexC,vec3(p.xy*s,l),dx.xy*s,dy.xy*s).rgb, m=textureGrad(uTexN,vec3(p.xy*s,l),dx.xy*s,dy.xy*s).rgb; o.c+=c*w.z; o.d+=vec3(m.x*2.-1.,1.-m.y*2.,0.)*w.z; o.r+=m.b*w.z; } o.c/=MEAN[l]; return o; }
`;
const PROP_VS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 aM; layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; layout(location=6) in vec4 iC; layout(location=7) in vec4 aJ; layout(location=8) in vec4 aQ;
uniform mat4 uVP; uniform vec3 uOff; uniform float uWalk,uSkin; uniform sampler2D uBones; out vec3 vR,vN,vL,vO; out vec4 vC; out vec3 vM; flat out vec3 vI,vK;
void main(){ vec3 p=aP, nn=aN; float tint=mod(aC.a,2.); if(uSkin>.5){ int f=int(floor(iC.w)); float k=fract(iC.w); vec4 a=vec4(0.), b=vec4(0.), c=vec4(0.); for(int i=0;i<4;i++){ float w=aQ[i]; if(w<.004) continue; int j=int(aJ[i]+.5)*3; a+=w*mix(texelFetch(uBones,ivec2(j,f),0),texelFetch(uBones,ivec2(j,f+1),0),k); b+=w*mix(texelFetch(uBones,ivec2(j+1,f),0),texelFetch(uBones,ivec2(j+1,f+1),0),k); c+=w*mix(texelFetch(uBones,ivec2(j+2,f),0),texelFetch(uBones,ivec2(j+2,f+1),0),k); } vec4 q=vec4(p,1.); p=vec3(dot(a,q),dot(b,q),dot(c,q)); nn=normalize(vec3(dot(a.xyz,nn),dot(b.xyz,nn),dot(c.xyz,nn))); tint=1.; } vL=aP*vec3(iA.w,iB.w,iA.w); vO=aN; vI=vec3(floor(aC.a*.5+.01),sin(iB.x),cos(iB.x)); if(uSkin<.5&&tint>.5&&iC.w>.5&&(abs(uWalk)<.5||uWalk>1.5)) vI.x=iC.w; /* povrch zvolený hráčem */ if(uWalk>.5&&aM.z>0.) p.z+=sin(iC.w+aM.z*6.283)*max(.85-aP.y,0.)*.75; if(aM.z<0.) p.y+=sin(iC.w)*abs(p.x)*.75; p*=vec3(iA.w,iB.w,iA.w); float s=sin(iB.x), c=cos(iB.x); mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c); if(uWalk>.5||uSkin>.5){ float a=iB.y; mat3 X=mat3(1.,0.,0.,0.,cos(a),sin(a),0.,-sin(a),cos(a)); R=R*X; } p=R*p; vec3 w=iA.xyz+p; float g=sin(uT*1.5+w.x*.35+w.z*.21)+.5*sin(uT*3.7+w.x*1.3); p.xz+=aM.y*g*.13*iA.w*vec2(1.,.6); vR=iA.xyz+uOff+p; vN=R*nn; vC=vec4(aC.rgb*mix(vec3(1.),iC.rgb,tint),1.); vK=mix(vec3(1.),iC.rgb,tint); if(uSkin>.5) vC.rgb=aC.rgb; if(aC.a>29.5) vC.rgb=vI.x>14.5?aC.rgb:iC.rgb*.8; vM=vec3(aM.x+iB.z*tint,aM.w,aM.y+(uWalk<-.5?1.:0.)); gl_Position=uVP*vec4(vR,1.); }`;
const FULL = `out vec2 vU; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vU=p; gl_Position=vec4(p*2.-1.,1.,1.); }`;
const PROGRAMS = {
  ground: [`layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 aW; uniform mat4 uVP; uniform vec3 uOff; out vec3 vR,vN,vP; out vec4 vC,vW; out float vDry; void main(){ vR=aP+uOff; vP=aP; vN=aN; vC=aC; vW=aW; vDry=length(aN)>1.5?1.:0.; gl_Position=uVP*vec4(vR,1.); }`,
    `in vec3 vR,vN,vP; in vec4 vC,vW; in float vDry; uniform vec3 uMod,uBase; out vec4 o;
void main(){ vec3 b=vP+uBase, p=vP+uMod, n=normalize(vN), dx=dFdx(vP), dy=dFdy(vP), C=vec3(0.), N=vec3(0.); float R=0., S=0., l=length(vR), far=smoothstep(60.,420.,l); vec4 w=max(vW,0.); if(uBare>.5){ w.y+=w.x; w.x=0.; } float ta=uBare>.5?.94:0.; float snow=max(1.-dot(w,vec4(1.)),0.), dry=smoothstep(.42,.62,vn(b.xz*.11)*.6+vn(b.xz*.7)*.4);
#define ADD(W,CALL,K) if(W>.015){ Surf s=CALL; float q=dot(s.c,vec3(.3,.5,.2)), e=W*(.25+q); e*=e; C+=mix(s.c*K.rgb,s.c*vC.rgb,max(K.a,ta))*e; N+=s.d*e; R+=s.r*e; S+=e; }
 ADD(w.x*(1.-dry),flat_(0,p,dx,dy,.375),vec4(MEAN[0]*.55,.82)) ADD(w.x*dry,flat_(1,p,dx,dy,.375),vec4(MEAN[1],.55))
 if(n.y>.72){ ADD(w.y,flat_(2,p,dx,dy,.375),vec4(MEAN[2],.6)) } else { ADD(w.y,tri_(2,p,n,dx,dy,.375),vec4(MEAN[2],.6)) }
 if(w.z>.015){ float away=smoothstep(45.,190.,l); if(away<.99) ADD(w.z*(1.-away),tri_(3,p,n,dx,dy,.1875),vec4(MEAN[3],.62)) if(away>.01){ vec3 z=p+vec3(vn(b.xz*.013),vn(b.zx*.011),vn(b.xy*.012))*14.; ADD(w.z*away,tri_(3,z,n,dx,dy,.03125),vec4(MEAN[3],.62)) } } ADD(w.w,flat_(4,p,dx,dy,.25),vec4(MEAN[4],.6)) ADD(snow,flat_(5,p,dx,dy,.25),vec4(MEAN[5],.8))
 C/=S; N/=S; R/=S; float big=vn(b.xz*.021)*.5+vn(b.xz*.0067)*.5; C*=.78+.44*big; if(w.z>.3) C*=mix(1.,.72+.5*vn(vec2(b.y*.35+vn(b.xz*.03)*6.,b.x*.01)),w.z*.8); n=normalize(n+N*mix(.95,.25,far));
 float wet=(1.-smoothstep(.15,1.5,vR.y+uCamY-uSea))*(1.-step(.5,vDry)); C*=1.-wet*.5; gSky=vC.a; vec3 f=lit(vR,n,min(C,vec3(.92)),clamp(1.-R,0.,1.)*.75+wet*.55,0.); o=vec4(mix(f,haze(f,vR),smoothstep(0.,.3,vC.a)),vDry>.5?0.:1.); }`],
  prop: [PROP_VS, `in vec3 vR,vN,vL,vO; in vec4 vC; in vec3 vM; flat in vec3 vI,vK; out vec4 o; uniform float uIn; uniform sampler2DArray uTexM; void main(){ gSky=uIn; vec3 n=normalize(vN), alb=vC.rgb; if(!gl_FrontFacing&&vM.z<=0.) n=-n; float gloss=.12+vM.y*.6, metal=vM.y*.8, leaf=0.; int m=int(vI.x+.5); vec3 dx=dFdx(vL), dy=dFdy(vL), q=vec3(0.);
 if((m>=6&&m<=9)||m==12){ vec3 on=normalize(vO); int la=m==12?10:m; float s=m==6?.55:m==7?.33:m==8?.5:m==12?.6:.8; Surf t=tri_(la,vL,on,dx,dy,s); float k=m==7?.7:m==6?.75:.93; alb=m==12?mix(t.c*MEAN[10],t.c*alb,.55):mix(t.c*MEAN[m],mix(vec3(1.),t.c,m>7?.55:1.)*alb,k); if(m==8) alb*=.5; if(m==9) alb*=.8; q=t.d*(m>7?.7:.95); gloss=clamp(1.-t.r,0.,1.)*(m==9?1.:.6); if(m==9) metal=max(metal,.55); }
 else if(m==10){ float f=vn3(vL*vec3(70.,26.,70.)), g=vn3(vL*9.), pat=smoothstep(.52,.6,vn3(vL*3.1+3.)); alb*=(.62+.55*f)*(.85+.3*g)*mix(1.,.62,pat*.7); q=(vec3(f,vn3(vL.zxy*60.),vn3(vL.yzx*60.))-.5)*.7; gloss=.22; }
 else if(m==11){ leaf=1.; alb*=.7+.6*vn3(vL*5.); gloss=.3; } else if(m==15){ vec4 t=texture(uTexM,vec3(vC.xy,floor(vC.z+.5))); if(t.a<.3) discard; alb=t.rgb/max(t.a,.25)*vK; gloss=.3; if(vM.z>0.){ leaf=1.; gloss=.2; } } else if(m==13){ gloss=.82; alb*=.94+.12*vn3(vL*2.3); } else if(m==14){ gloss=.74+.1*vn3(vL*11.); metal=1.; }
 if(dot(q,q)>0.) n=normalize(n+vec3(vI.z*q.x+vI.y*q.z,q.y,-vI.y*q.x+vI.z*q.z));
 vec3 c=lit(vR,n,min(alb,vec3(.95)),gloss,metal); float thin=max(leaf,step(.001,vM.z)*(1.-step(5.5,vI.x))), back=pow(max(dot(normalize(vR),uSun),0.),2.)*.6+.25; c+=alb*alb*vec3(1.35,1.45,.62)*uSunC*thin*back*max(.55-dot(n,uSun)*.5,0.)*shade(vR,.5); c+=(m==15?vK*.25:vC.rgb)*vM.x*2.2; o=vec4(haze(c,vR),1.); }`],
  cast: [PROP_VS, `in vec4 vC; flat in vec3 vI; uniform sampler2DArray uTexM; void main(){ if(vI.x>14.5&&texture(uTexM,vec3(vC.xy,floor(vC.z+.5))).a<.4) discard; }`],
  castGround: [`layout(location=0) in vec3 aP; uniform mat4 uVP; uniform vec3 uOff; void main(){ gl_Position=uVP*vec4(aP+uOff,1.); }`, `void main(){ }`],
  sky: [FULL, `in vec2 vU; out vec4 o; uniform vec3 uF,uR,uU; uniform vec4 uPl,uPl2; uniform vec3 uPlC,uPlC2;
vec3 planet(vec3 c,vec3 d,vec4 P,vec3 col,float ring){ float b=dot(d,P.xyz), k=1.-b*b, r=P.w; if(b<0.) return c; vec3 lo=c; float edge=smoothstep(r*r,r*r*.97,k); if(edge>0.){ float z=sqrt(max(r*r-k,0.)); vec3 n=normalize(d*b-P.xyz-d*z); float band=vn(vec2(dot(n,normalize(vec3(.25,1.,.1)))*9.+vn3(n*3.)*1.6,2.))*.5+vn3(n*7.)*.3; vec3 s=col*(.55+.8*band)*(max(dot(n,uSun),0.)*1.15+.03); c=mix(c,mix(s,lo,.34+.45*exp(-max(d.y,0.)*5.))+lo*.18,edge); }
 if(ring>0.){ vec3 N=normalize(vec3(.32,1.,.22)); float t=dot(P.xyz,N)/dot(d,N); if(t>0.){ float q=length(d*t-P.xyz)/r; float a=smoothstep(1.35,1.42,q)*smoothstep(2.3,2.2,q)*(.35+.65*vn(vec2(q*26.,1.))); bool hid=edge>.5&&t>b; if(!hid) c=mix(c,mix(vec3(1.,.9,.78)*max(uSun.y+.4,.12),lo,.45),a*.62); } } return c; }
void main(){ vec2 s=vU*2.-1.; vec3 d=normalize(uF+uR*s.x+uU*s.y); vec3 c=air(d); float up=max(d.y,0.); if(uStars>0.){ vec3 q=d*190.; vec3 i=floor(q); float h=h3(i); if(h>.992){ vec3 f=fract(q)-.5; c+=vec3(.9,.95,1.)*uStars*smoothstep(.3,.0,length(f))*(.4+(h-.992)*90.)*smoothstep(.0,.25,d.y); } c+=vec3(.25,.16,.4)*uStars*pow(vn3(d*3.+2.)*vn3(d*7.),2.)*.9; }
 if(uPl.w>0.){ c=planet(c,d,uPl,uPlC,1.); c=planet(c,d,uPl2,uPlC2,0.); }
 float sd=dot(d,uSun); c+=uSunC*(smoothstep(.99945,.9997,sd)*9.+pow(max(sd,0.),900.)*1.2)*smoothstep(-.06,.02,d.y);
 if(d.y>.015&&uAir>.5){ vec2 q=d.xz/(d.y+.10)*1.1+uT*.0035; float f=fb(q+fb(q*.6)*1.1), a=smoothstep(.46,.78,f)*smoothstep(.015,.16,d.y); float g=fb(q+uSun.xz*.22+fb(q*.6)*1.1); vec3 cl=mix(uHor*.95+uZen*.25,vec3(1.)*(uSunC*.30+uZen*.25),clamp(.55+(f-g)*2.4,0.,1.)); c=mix(c,cl,a*.82); float ci=vn(vec2(q.x*.7+q.y*.25,q.y*3.2)*1.6+4.)*vn(q*.5+9.); c=mix(c,uSunC*.3+uZen*.3,smoothstep(.30,.62,ci)*.28*smoothstep(.05,.3,d.y)); }
 o=vec4(c,1.); }`],
  water: [`layout(location=0) in vec2 aP; uniform mat4 uVP; uniform float uLevel; out vec3 vR; void main(){ vR=vec3(aP.x,uLevel,aP.y); gl_Position=uVP*vec4(vR,1.); }`,
    `in vec3 vR; out vec4 o; uniform sampler2D uDepth,uScene; uniform vec3 uMod; uniform vec2 uNF; uniform vec2 uSize; float far(float z){ z=z*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); } uniform vec3 uF;
void main(){ vec2 uv=gl_FragCoord.xy/uSize; if(uLava>.5){ float z0=far(texture(uDepth,uv).r), z1=dot(vR,uF); if(z0<z1||texture(uScene,uv).a<.5) discard; vec2 q=(vR.xz+uMod.xz)*.11+vec2(uT*.02,uT*.013); float f=vn(q*2.+vn(q*3.)*1.5)*.6+vn(q*7.+uT*.05)*.4, hot=smoothstep(.42,.62,f); vec3 k=mix(vec3(.035,.012,.01),vec3(3.2,.75,.08),hot)+vec3(.5,.09,.01)*(1.-hot); o=vec4(haze(k,vR),1.); return; } float zs=far(texture(uDepth,uv).r), zw=dot(vR,uF); if(zs<zw||texture(uScene,uv).a<.5) discard; float l=length(vR); vec3 v=-vR/l; vec2 p=vR.xz+uMod.xz; float fade=1./(1.+l*.018); vec2 g=vec2(0.); float e=.12; for(int k=0;k<3;k++){ float f=.22*pow(2.3,float(k)); vec2 q=p*f+vec2(uT*.35,uT*.22)*(k%2==0?1.:-1.3)*(1.+float(k)*.4); float h=vn(q); g+=vec2(vn(q+vec2(e,0.))-h,vn(q+vec2(0.,e))-h)/e*.16; } vec3 n=normalize(vec3(-g.x*fade,1.,-g.y*fade)); bool under=v.y<0.; if(under) n=-n;
 float depth=(zs-zw)*l/zw; vec2 off=n.xz*.035*min(depth,2.)/(1.+l*.05); float z2=far(texture(uDepth,uv+off).r); if(z2<zw) off=vec2(0.); else depth=(z2-zw)*l/zw; vec3 bed=texture(uScene,uv+off).rgb; vec3 deep=uSeaC*(uSunC*.22*max(uSun.y,.03)+uZen*.35+uHor*.15); vec3 body=mix(bed*mix(vec3(1.),uSeaC*2.2+.15,clamp(depth*.25,0.,1.)),deep,1.-exp(-depth*.34));
 float fr=.02+.98*pow(1.-max(dot(n,v),0.),5.); vec3 r=reflect(-v,n); r.y=abs(r.y); vec3 c=mix(body,air(r),under?0.:fr*.9); c+=uSunC*pow(max(dot(n,normalize(uSun+v)),0.),340.)*2.2; float foam=smoothstep(.55,.0,depth)*(.45+.55*vn(p*2.2+uT*.4)); c=mix(c,uSunC*.3+uHor*.5,foam*.75); o=vec4(under?c:haze(c,vR),1.); }`],
  fx: [`layout(location=0) in vec4 iA; layout(location=1) in vec4 iB; layout(location=2) in vec4 iC; uniform mat4 uVP; uniform vec3 uR,uU; out vec2 vU; out vec4 vC; out float vD; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec3 a=iA.xyz, b=iB.xyz, p; vU=q; if(iB.w<.5) p=a+(normalize(uR)*q.x+normalize(uU)*q.y)*iA.w; else { vec3 m=b-a, s=normalize(cross(m,a+b)); p=mix(a,b,q.y*.5+.5)+s*q.x*iA.w; vU.y=0.; } vC=iC; gl_Position=uVP*vec4(p,1.); vD=gl_Position.w; }`,
    `in vec2 vU; in vec4 vC; in float vD; out vec4 o; uniform sampler2D uDepth; uniform vec2 uNF,uSize; float far(float z){ z=z*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); } void main(){ float r=length(vU); if(r>1.) discard; float a=pow(1.-r,2.)*clamp((far(texture(uDepth,gl_FragCoord.xy/uSize).r)-vD)*3.,0.,1.); o=vec4(vC.rgb*a*vC.a,0.); }`],
  glow: [FULL, `in vec2 vU; out vec4 o; uniform sampler2D uA; uniform vec4 uB; void main(){ vec3 c=vec3(0.); if(uB.z>.5){ c=min(texture(uA,vU).rgb,vec3(14.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.3,4.,l); } else { float w=0.; for(int k=-5;k<6;k++){ float g=exp(-float(k*k)*.085); c+=texture(uA,vU+uB.xy*float(k)).rgb*g; w+=g; } c/=w; } o=vec4(c,1.); }`],
  ao: [FULL, `in vec2 vU; out vec4 o; uniform sampler2D uDepth; uniform vec2 uNF,uSize; uniform vec4 uE; float far(float z){ z=z*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); } vec3 P(vec2 u){ float z=far(texture(uDepth,u).r); return vec3((u*2.-1.)*uE.xy*z,z); }
void main(){ vec3 p=P(vU); if(p.z>130.){ o=vec4(1.); return; } vec2 e=1./uSize; vec3 a=P(vU+vec2(e.x,0.))-p, b=p-P(vU-vec2(e.x,0.)), c=P(vU+vec2(0.,e.y))-p, f=p-P(vU-vec2(0.,e.y)); vec3 n=normalize(cross(abs(c.z)<abs(f.z)?c:f,abs(a.z)<abs(b.z)?a:b)); if(n.z>0.) n=-n; float R=1.1+p.z*.02, s=0., an=h2(gl_FragCoord.xy)*6.283; for(int i=0;i<14;i++){ float r=(float(i)+.6)/14., g=an+float(i)*2.4; vec3 v=P(vU+vec2(cos(g),sin(g))*r*R*.5/(p.z*uE.xy))-p; float l=length(v)+.001; s+=max(dot(v,n)/l-.14,0.)*smoothstep(R*1.5,R*.25,l); } o=vec4(mix(1.-clamp(s/14.*2.3,0.,.82),1.,smoothstep(60.,130.,p.z))); }`],
  rays: [FULL, `in vec2 vU; out vec4 o; uniform sampler2D uDepth; uniform vec4 uE; void main(){ vec2 st=(uE.xy-vU)*.022, u=vU+st*h2(gl_FragCoord.xy); float w=1., s=0.; for(int i=0;i<42;i++){ u+=st; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) break; vec2 q=(u-uE.xy)*vec2(uE.w,1.); s+=step(.99998,texture(uDepth,u).r)*w*exp(-dot(q,q)*5.); w*=.968; } o=vec4(uSunC*s/42.*uE.z,1.); }`],
  post: [FULL, `in vec2 vU; out vec4 o; uniform sampler2D uA,uB1,uB2,uAo,uRay; uniform vec4 uE,uG; uniform vec2 uSize; vec3 tone(vec3 c){ c*=uE.w; return pow(clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.),vec3(1./2.2)); } float L(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
void main(){ vec2 px=1./uSize, u=vU; if(uE.y>.5) u+=vec2(sin(u.y*22.+uT*2.),cos(u.x*18.+uT*1.6))*.0022; vec3 m=tone(texture(uA,u).rgb), a=tone(texture(uA,u+px*vec2(-1,-1)).rgb), b=tone(texture(uA,u+px*vec2(1,-1)).rgb), c=tone(texture(uA,u+px*vec2(-1,1)).rgb), d=tone(texture(uA,u+px*vec2(1,1)).rgb); float la=L(a),lb=L(b),lc=L(c),ld=L(d),lm=L(m), mn=min(lm,min(min(la,lb),min(lc,ld))), mx=max(lm,max(max(la,lb),max(lc,ld)));
 vec2 dir=vec2(-((la+lb)-(lc+ld)),(la+lc)-(lb+ld)); float rc=1./(min(abs(dir.x),abs(dir.y))+max((la+lb+lc+ld)*.03,.008)); dir=clamp(dir*rc,-8.,8.)*px; vec3 A=.5*(tone(texture(uA,u+dir*(-1./6.)).rgb)+tone(texture(uA,u+dir/6.).rgb)), B=A*.5+.25*(tone(texture(uA,u-dir*.5).rgb)+tone(texture(uA,u+dir*.5).rgb)); float lB=L(B); vec3 k=(mx-mn<.03)?m:(lB<mn||lB>mx)?A:B;
 if(uG.x>.5){ vec2 q=uG.yz; float ao=0.; for(int i=-1;i<2;i++) for(int j=-1;j<2;j++) ao+=texture(uAo,u+vec2(float(i),float(j))*q*1.3).r; ao/=9.; k*=mix(vec3(ao*.92+.02,ao*.95+.03,ao+.02),vec3(1.),smoothstep(.55,1.,L(k))*.6); }
 vec3 g=texture(uB1,u).rgb*.6+texture(uB2,u).rgb*.85; if(uG.x>.5) g+=texture(uRay,u).rgb; k=1.-(1.-k)*(1.-clamp(pow(g*.8,vec3(.8)),0.,1.)); if(uE.y>.5) k=mix(k,k*(uSeaC*1.9+.12),.7); float l=L(k); float yg=clamp((min(k.r,k.g)-k.b)*1.6,0.,1.); k=mix(vec3(l),k,1.06-.3*yg); k*=mix(vec3(.9,1.,1.07),vec3(1.05,1.,.93),smoothstep(.05,.75,l)); k=mix(k,k*k*(3.-2.*k),.32); k=k*.965+.016; vec2 v=vU-.5; float q=dot(v,v); k*=1.-q*.38; k=mix(k,vec3(.75,.07,.06),clamp(uE.x*q*2.4,0.,.8)); k+=uE.z; o=vec4(k+(h2(gl_FragCoord.xy+fract(uT)*61.)-.5)/255.,1.); }`],
};
const FACE = 32, MAX_PIXELS = 1920 * 1080, FAR = 9000, NEAR = .08;

/** Dávka kusů jednoho modelu: poloha a velikost, [otočení, sklon, záře, výška], [odstín, fáze]. */
class Herd {
  constructor(gl, model) { this.gl = gl; this.model = model; this.data = new Float32Array(12 * 64); this.n = 0; this.buffer = gl.createBuffer(); this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, model.vb); [[3, 0], [3, 12], [4, 24], [4, 40]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 56, at); }); gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(4 + i, 1); } if (model.skin) { gl.bindBuffer(gl.ARRAY_BUFFER, model.skin); gl.enableVertexAttribArray(7); gl.vertexAttribPointer(7, 4, gl.UNSIGNED_BYTE, false, 8, 0); gl.enableVertexAttribArray(8); gl.vertexAttribPointer(8, 4, gl.UNSIGNED_BYTE, true, 8, 4); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, model.ib); gl.bindVertexArray(null); }
  add(x, y, z, s, yaw = 0, pitch = 0, glow = 0, h = s, tint = W, ph = 0) { if ((this.n + 1) * 12 > this.data.length) { const d = new Float32Array(this.data.length * 2); d.set(this.data); this.data = d; } const d = this.data; let o = this.n++ * 12; d[o++] = x; d[o++] = y; d[o++] = z; d[o++] = s; d[o++] = yaw; d[o++] = pitch; d[o++] = glow; d[o++] = h; d[o++] = tint[0]; d[o++] = tint[1]; d[o++] = tint[2]; d[o] = ph; }
  upload() { const { gl } = this; if (this.n) { gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer); gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, this.n * 12), gl.DYNAMIC_DRAW); } this.count = this.n; this.n = 0; }
  draw() { if (!this.count) return; const { gl } = this, { model } = this; Gfx.set('uSkin', model.skin ? 1 : 0); if (model.skin) { gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, model.bones); } gl.bindVertexArray(this.vao); gl.drawElementsInstanced(gl.TRIANGLES, this.model.n, gl.UNSIGNED_INT, 0, this.count); }
}

const Gfx = {
  quality: 1, lines: 1080, rich: 1, hurt: 0, flash: 0, fences: [], chunks: new Map(), queue: [], fxData: new Float32Array(12 * 900), fxN: 0,
  async init(canvas, say) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'default' });
    if (!gl) throw new Error('Prohlížeč nepodporuje WebGL2.');
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.isLost = true; Main.graphicsLost(); });
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('Grafika neumí potřebný formát obrazu.'); gl.getExtension('OES_texture_float_linear');
    say('Překládám grafiku');
    const ext = gl.getExtension('KHR_parallel_shader_compile'); this.programs = {};
    for (const key in PROGRAMS) { const p = { p: gl.createProgram(), u: {}, s: [] }; PROGRAMS[key].forEach((src, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, GLSL + src); gl.compileShader(s); gl.attachShader(p.p, s); p.s.push(s); }); gl.linkProgram(p.p); this.programs[key] = p; }
    while (ext && Object.values(this.programs).some(p => !gl.getProgramParameter(p.p, ext.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 25));
    for (const key in this.programs) { const p = this.programs[key]; if (!gl.getProgramParameter(p.p, gl.LINK_STATUS)) throw new Error(`Shader ${key}: ${p.s.map(s => gl.getShaderInfoLog(s)).join(' ')}`.slice(0, 900)); const n = gl.getProgramParameter(p.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(p.p, i); p.u[name] = gl.getUniformLocation(p.p, name); } }
    say('Skládám modely');
    this.models = {}; this.herds = {};
    for (const key in MODELS) { const m = typeof MODELS[key] === 'function' ? MODELS[key]() : MODELS[key], vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.i), gl.STATIC_DRAW); this.models[key] = { vb, ib, n: m.i.length }; if (m.skin) { const q = this.models[key]; q.skin = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q.skin); gl.bufferData(gl.ARRAY_BUFFER, m.skin, gl.STATIC_DRAW); q.bones = m.bones.tex ||= this.boneTex(m.bones); } this.herds[key] = new Herd(gl, this.models[key]); }
    this.grass = new Herd(gl, this.models.grass); this.grassFar = new Herd(gl, this.models.grass2); this.flowers = new Herd(gl, this.models.flower); this.live = {}; for (const key in MODELS) this.live[key] = new Herd(gl, this.models[key]);
    // společná síť čtverce terénu s lemem, který schová spáry mezi stupni
    const idx = [], w = FACE + 1, half = FACE / 2, edge = []; for (let i = 0; i <= FACE; i++) edge.push(i, FACE * w + i, i * w, i * w + FACE);
    this.parts = []; for (let qz = 0; qz < 2; qz++) for (let qx = 0; qx < 2; qx++) { // každá čtvrtina má svůj kus lemu
      const from = idx.length; for (let j = qz * half; j < (qz + 1) * half; j++) for (let i = qx * half; i < (qx + 1) * half; i++) { const a = j * w + i; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
      for (const s of [qz ? 1 : 0, qx ? 3 : 2]) { const h = s < 2 ? qx : qz; for (let i = h * half; i < (h + 1) * half; i++) { const a = edge[i * 4 + s], b = edge[(i + 1) * 4 + s], c = w * w + i * 4 + s, d = w * w + (i + 1) * 4 + s; idx.push(a, b, c, b, d, c, a, c, b, b, c, d); } }
      this.parts.push([from, idx.length - from]);
    }
    this.edge = edge; this.groundIB = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.groundIB); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); this.groundN = idx.length;
    const ring = []; const rs = [0, 20, 60, 180, 600, 2000, 8500]; for (let j = 0; j < rs.length - 1; j++) for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, b = (k + 1) / 24 * TAU, q = (r, t) => [Math.cos(t) * r, Math.sin(t) * r]; ring.push(...q(rs[j], a), ...q(rs[j + 1], a), ...q(rs[j + 1], b), ...q(rs[j], a), ...q(rs[j + 1], b), ...q(rs[j], b)); }
    this.seaVao = gl.createVertexArray(); gl.bindVertexArray(this.seaVao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(ring), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); this.seaN = ring.length / 2;
    this.fxVao = gl.createVertexArray(); gl.bindVertexArray(this.fxVao); this.fxBuffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.fxBuffer); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); }
    this.empty = gl.createVertexArray(); gl.bindVertexArray(null);
    this.shadowTex = this.texture(gl.DEPTH_COMPONENT24, 2048, 2048, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.shadowFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadowTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    say('Načítám povrchy'); const af = gl.getExtension('EXT_texture_filter_anisotropic'), load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Chybí obrázek ' + src)); i.src = src; });
    this.texC = this.layers(gl.SRGB8_ALPHA8, 11); this.texN = this.layers(gl.RGBA8, 11);
    await Promise.all(Array.from({ length: 11 }, async (_, i) => { const [c, n] = await Promise.all([load(`tex/${i}c.webp`), load(`tex/${i}n.webp`)]); for (const [t, img] of [[this.texC, c], [this.texN, n]]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 1024, 1024, 1, gl.RGBA, gl.UNSIGNED_BYTE, img); } }));
    this.texM = this.layers(gl.SRGB8_ALPHA8, MOD_LAYERS, 512); await Promise.all(Array.from({ length: MOD_LAYERS }, async (_, i) => { const img = await load(`mod/${i}.webp`); Baked.keep(i, img); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texM); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 512, 512, 1, gl.RGBA, gl.UNSIGNED_BYTE, img); }));
    for (const t of [this.texC, this.texN, this.texM]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); if (af) gl.texParameterf(gl.TEXTURE_2D_ARRAY, af.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    this.sceneFbo = gl.createFramebuffer(); this.fbo = gl.createFramebuffer();
  },
  boneTex({ data, w, h }) { const { gl } = this, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); return t; },
  layers(format, n, size = 1024) { const { gl } = this, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(size) + 1, format, size, size, n); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v); return t; },
  texture(format, w, h, layout, type, filter) { const { gl } = this, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, layout, type, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; },
  /** Nehromadí práci: další snímek až když grafika stihla předchozí. */
  isFree() { if (this.isLost) return false; const { gl, fences } = this; while (fences.length && gl.clientWaitSync(fences[0], 0, 0) !== gl.TIMEOUT_EXPIRED) gl.deleteSync(fences.shift()); const now = performance.now(), ok = fences.length < 2 || now - this.drawnAt > 400; if (ok) { this.drawnAt = now; if (fences.length > 3) gl.deleteSync(fences.shift()); } return ok; },
  resize() {
    const { gl } = this, k = this.lines / Math.max(innerHeight, innerWidth * 9 / 16) * this.quality, w = Math.max(320, Math.round(innerWidth * k)), h = Math.max(180, Math.round(innerHeight * k));
    if (w === this.w && h === this.h) return;
    this.w = this.canvas.width = w; this.h = this.canvas.height = h;
    for (const t of this.targets || []) gl.deleteTexture(t);
    const hdr = (a, b) => this.texture(gl.RGBA16F, a, b, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR), q = this.q = [Math.ceil(w / 4), Math.ceil(h / 4)], s = this.s = [Math.ceil(w / 14), Math.ceil(h / 14)], half = this.half = [Math.ceil(w / 2), Math.ceil(h / 2)];
    this.depth = this.texture(gl.DEPTH_COMPONENT24, w, h, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
    this.targets = [this.scene = hdr(w, h), this.copy = hdr(w, h), this.b1 = hdr(...q), this.b2 = hdr(...q), this.b3 = hdr(...s), this.b4 = hdr(...s), this.ao = hdr(...half), this.ray = hdr(...q), this.ray2 = hdr(...q), this.depth];
  },
  use(key) { const p = this.program = this.programs[key], { gl } = this; gl.useProgram(p.p); const s = this.shared; for (const k in s) this.set(k, s[k]); return p; },
  set(k, v) { const at = this.program.u[k]; if (at === undefined) return; const { gl } = this; if (typeof v === 'number') gl.uniform1f(at, v); else if (k.endsWith('[0]')) gl.uniform4fv(at, v); else if (v.length === 16) gl.uniformMatrix4fv(at, false, v); else gl[`uniform${v.length}fv`](at, v); },
  tex(name, unit, t) { const { gl } = this, at = this.program.u[name]; if (at === undefined) return; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(at, unit); },
  target(t, w, h) { const { gl } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, t ? this.fbo : null); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h); },
  full() { const { gl } = this; gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); },

  // ---------- Terén po čtvercích ----------
  /** Výpočet sítě v JavaScriptu, záloha za jádro v Rustu. */
  meshJs(world, x0, z0, size) {
    const st = size / FACE, n = FACE + 3, H = new Float32Array(n * n); let lo = 1e9, hi = -1e9;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const h = H[j * n + i] = world.height(x0 + (i - 1) * st, z0 + (j - 1) * st); if (h < lo) lo = h; if (h > hi) hi = h; }
    const w = FACE + 1, data = new Float32Array((w * w + this.edge.length) * 14); let o = 0;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const k = (j + 1) * n + i + 1, h = H[k], nr = V.norm([H[k - 1] - H[k + 1], 2 * st, H[k - n] - H[k + n]]), c = world.ground(x0 + i * st, z0 + j * st, h, nr[1]); data[o++] = i * st; data[o++] = h; data[o++] = j * st; data[o++] = nr[0]; data[o++] = nr[1]; data[o++] = nr[2]; data[o++] = c[0]; data[o++] = c[1]; data[o++] = c[2]; data[o++] = 1; for (let q = 4; q < 8; q++) data[o++] = c[q]; }
    for (const e of this.edge) { const q = e * 14; for (let k = 0; k < 14; k++) data[o + k] = data[q + k]; data[o + 1] -= size * .06 + 1; o += 14; }
    return { data, lo, hi };
  },
  build(world, x0, z0, size) {
    const { gl } = this, { data, lo, hi } = Rust.use(world) ? Rust.chunk(world, x0, z0, size) : this.meshJs(world, x0, z0, size);
    const vao = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); [[3, 0], [3, 12], [4, 24], [4, 40]].forEach(([c, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, 56, at); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.groundIB); gl.bindVertexArray(null);
    return { vao, vb, x0, z0, size, lo, hi, used: this.tick };
  },
  /** Síť rozkopaného čtverce. @returns false, dokud není hotová celá */
  dug(world, t) {
    const { gl } = this; let isReady = true;
    for (const b of t.blocks.values()) {
      if (b.isDirty && (b.ready === undefined || performance.now() < this.dugUntil || this.dugFirst-- > 0) && performance.now() < this.dugUntil + 14) {
        const data = world.meshOf(t, b.y); b.isDirty = false; b.ready = 1; b.n = data ? data.length / 14 : 0; (this.dugAll ||= new Set()).add(b);
        if (data) { if (!b.vao) { b.vao = gl.createVertexArray(); b.vb = gl.createBuffer(); gl.bindVertexArray(b.vao); gl.bindBuffer(gl.ARRAY_BUFFER, b.vb); [[3, 0], [3, 12], [4, 24], [4, 40]].forEach(([c, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, 56, at); }); gl.bindVertexArray(null); } gl.bindBuffer(gl.ARRAY_BUFFER, b.vb); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); }
      }
      if (!b.ready) isReady = false;
    }
    return isReady;
  },
  /** Nakreslí čtverec terénu i s rozkopanými částmi. */
  drawGround(world, c, rel, setMod) {
    const { gl } = this, quarter = c.size === FACE && world.tiles.size ? [0, 1, 2, 3].map(q => { const t = world.tiles.get(world.key2(c.x0 / TILE + (q & 1), c.z0 / TILE + (q >> 1))); return t && this.dug(world, t) ? t : null; }) : null;
    this.set('uOff', rel); setMod?.(c.x0, 0, c.z0); gl.bindVertexArray(c.vao);
    if (!quarter?.some(Boolean)) return gl.drawElements(gl.TRIANGLES, this.groundN, gl.UNSIGNED_SHORT, 0);
    quarter.forEach((t, q) => { if (!t) gl.drawElements(gl.TRIANGLES, this.parts[q][1], gl.UNSIGNED_SHORT, this.parts[q][0] * 2); });
    for (const t of quarter) if (t) for (const b of t.blocks.values()) if (b.n) { this.set('uOff', [t.tx * TILE - this.eye[0], b.y * TILE - this.eye[1], t.tz * TILE - this.eye[2]]); setMod?.(t.tx * TILE, b.y * TILE, t.tz * TILE); gl.bindVertexArray(b.vao); gl.drawArrays(gl.TRIANGLES, 0, b.n); }
  },
  free(c) { this.gl.deleteVertexArray(c.vao); this.gl.deleteBuffer(c.vb); },
  clearWorld() { for (const c of this.chunks.values()) this.free(c); this.chunks.clear(); this.floraAt = this.grassAt = null; for (const b of this.dugAll || []) { if (b.vao) { this.gl.deleteVertexArray(b.vao); this.gl.deleteBuffer(b.vb); } b.vao = b.vb = null; b.n = 0; b.ready = undefined; b.isDirty = true; } this.dugAll = new Set(); /* blok si po návratu postaví síť znovu */ },
  /** Vybere čtverce podle vzdálenosti: blízko metrové, na obzoru stovky metrů. Chybějící se dopočítají po kouskách. */
  select(world, cam, budget) {
    for (const [x, z, r] of world.dirty) for (const [k, c] of this.chunks) if (c.size <= 128 && x + r > c.x0 - c.size / 16 && x - r < c.x0 + c.size * 1.07 && z + r > c.z0 - c.size / 16 && z - r < c.z0 + c.size * 1.07) { c.isOld = true; }
    for (const [x, z, r] of world.dirty) for (let j = Math.floor((z - r) / 6); j <= (z + r) / 6; j++) for (let i = Math.floor((x - r) / 6); i <= (x + r) / 6; i++) this.tufts?.delete(i * 65536 + j);
    world.dirty.length = 0;
    this.tick = (this.tick || 0) + 1; const draw = [], want = [], top = 2048, get = (x, z, s) => { const c = this.chunks.get(x + ',' + z + ',' + s); if (c) { c.used = this.tick; if (c.isOld) want.push([0, x, z, s]); } return c; };
    const visit = (x, z, s) => {
      const d = Math.hypot(Math.max(Math.abs(cam[0] - x - s / 2) - s / 2, 0), Math.max(Math.abs(cam[2] - z - s / 2) - s / 2, 0)), c = get(x, z, s); if (!c) { want.push([d / s + (s === top ? -9 : 0), x, z, s]); return false; }
      if (s > FACE && (d < s * 1.15 || (d < 170 && world.dugIn.has(x + ',' + z + ',' + s)))) { const h = s / 2, kids = [[x, z], [x + h, z], [x, z + h], [x + h, z + h]]; let ready = true; for (const [a, b] of kids) if (!get(a, b, h)) { ready = false; want.push([d / h + .1, a, b, h]); } if (ready) { for (const [a, b] of kids) visit(a, b, h); return true; } }
      draw.push(c); return true;
    };
    const X = Math.floor(cam[0] / top), Z = Math.floor(cam[2] / top); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j < 13) visit((X + i) * top, (Z + j) * top, top);
    want.sort((a, b) => a[0] - b[0]); const t = performance.now(); let n = 0;
    for (const [, x, z, s] of want) { const k = x + ',' + z + ',' + s, old = this.chunks.get(k); const c = this.build(world, x, z, s); if (old) { this.free(old); const at = draw.indexOf(old); if (at >= 0) draw[at] = c; } this.chunks.set(k, c); n++; if (performance.now() - t > budget) break; }
    this.missing = want.length - n; this.added = n;
    if (this.chunks.size > 420) for (const [k, c] of [...this.chunks].sort((a, b) => a[1].used - b[1].used).slice(0, 80)) if (c.used < this.tick - 2) { this.free(c); this.chunks.delete(k); }
    return draw;
  },

  /** Dopočítá celé okolí, než se hra ukáže. */
  async ready(world, eye, say) { for (let i = 0; i < 200; i++) { this.select(world, eye, 30); if (!this.missing && !this.added) break; if (i % 3 === 0) { say?.(`Tvaruju krajinu, ${this.chunks.size} dílů`); await new Promise(r => setTimeout(r, 0)); } } },

  // ---------- Rostliny kolem hráče ----------
  flora(world, cam) {
    const X = Math.floor(cam[0] / CELL), Z = Math.floor(cam[2] / CELL), key = X + ',' + Z + ',' + world.gone.size + world.key + (world.turn || 0);
    if (this.floraAt !== key) {
      this.floraAt = key; this.anchor = [X * CELL, 0, Z * CELL]; const R = 8;
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const q = i * i + j * j; if (q > R * R) continue; for (const o of world.cell(X + i, Z + j).list) { if (world.isGone(o) || (q > 16 && (o.model === 'bush' || (o.model === 'rock' && o.s < 1)))) continue; this.herds[q > 5 && MODELS[o.model + 2] ? o.model + 2 : o.model].add(o.x - this.anchor[0], o.y + world.edit(o.x, o.z) - .06 * o.s, o.z - this.anchor[2], o.s, o.yaw, 0, o.glow || 0, o.h, world.tintOf(o)); } }
      for (const k in this.herds) this.herds[k].upload();
    }
    const G = 6, gx = Math.floor(cam[0] / G), gz = Math.floor(cam[2] / G), gk = gx + ',' + gz + ',' + (world.turn || 0) + world.key;
    if (this.grassAt === gk) return;
    this.grassAt = gk; this.grassFrom = [gx * G, 0, gz * G]; const R = this.rich ? 11 : 7, s = world.stationNear(cam[0], cam[2]), cache = this.tufts ||= new Map(); if (this.tuftsOf !== world) { cache.clear(); this.tuftsOf = world; }
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      if (i * i + j * j > R * R) continue; const a = gx + i, b = gz + j, k = a * 65536 + b; let list = cache.get(k);
      if (!list) { list = []; const r = randomOf(hashOf(a, b, 991)); for (let q = 0; q < 96; q++) { const x = (a + r()) * G, z = (b + r()) * G, y = world.height(x, z), rot = r() * TAU, size = .7 + r() * .75; if (world.p.bare || y < world.p.sea + 1 || Math.hypot(x - s.x, z - s.z) < 15 || world.p.covers?.(x, z, .35) || (world.p.isIsland && !Home.data.set.grass) || (world.isDug(x, z, 1) && (Math.abs(world.den(x, y - .15, z) - .15) > .05 || world.den(x + .6, y - .4, z) < .1 || world.den(x - .6, y - .4, z) < .1 || world.den(x, y - .4, z + .6) < .1 || world.den(x, y - .4, z - .6) < .1))) continue; const c = world.ground(x, z, y, world.normal(x, z, 1)[1]); if (c[3] < .35 + r() * .4) continue; const isWild = world.b.at(x / 45 + 9, z / 45) > .12 && r() < .13; list.push([x, y, z, size * (.6 + c[3] * .75), rot, isWild ? [[.9, .82, .55], [.62, .5, .86], [.95, .93, .9], [.9, .42, .3]][Math.floor(r() * 4)] : [c[0] * 1.02, c[1] * 1.02, c[2] * 1.02], isWild]); } cache.set(k, list); if (cache.size > 1600) cache.delete(cache.keys().next().value); }
      const near = i * i + j * j < 15, step = i * i + j * j > 50 ? 2 : 1; for (let q = 0; q < list.length; q += step) { const [x, y, z, size, rot, c, isWild] = list[q]; (isWild ? this.flowers : near ? this.grass : this.grassFar).add(x - this.grassFrom[0], y - .03, z - this.grassFrom[2], size * step ** .4, rot, 0, 0, size, c); }
    }
    for (const h of [this.grass, this.grassFar, this.flowers]) h.upload();
  },

  // ---------- Částice a paprsky, poloha ve světě ----------
  spark(p, size, c, a = 1) { this.fx(p, p, size, c, a, 0); }, beam(p, q, size, c, a = 1) { this.fx(p, q, size, c, a, 1); },
  fx(p, q, size, c, a, kind) { if (this.fxN >= 900) return; const d = this.fxData, e = this.eye; let o = this.fxN++ * 12; d[o++] = p[0] - e[0]; d[o++] = p[1] - e[1]; d[o++] = p[2] - e[2]; d[o++] = size; d[o++] = q[0] - e[0]; d[o++] = q[1] - e[1]; d[o++] = q[2] - e[2]; d[o++] = kind; d[o++] = c[0]; d[o++] = c[1]; d[o++] = c[2]; d[o] = a; },

  // ---------- Snímek ----------
  /** @param v {eye, yaw, pitch, fov, time, tool: {…}} */
  render(world, v) {
    const { gl } = this, p = world.p, eye = this.eye, cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), F = [-sy * cp, Math.sin(v.pitch), -cy * cp], t = v.clock ?? (v.time / p.day) % 1, a = (t - .25) * TAU, sunD = V.norm([Math.cos(a) * .85, Math.sin(a), .42]), up = sunD[1], day = smooth(-.08, .22, up), dusk = Math.exp(-((up - .05) ** 2) / .018), isNight = up < -.03, L = isNight ? V.norm([-sunD[0], Math.max(.35, -sunD[1]), sunD[2]]) : sunD;
    const storm = (v.storm || 0) * (p.weather === 'ash' ? .6 : 1), grey = c => storm ? mix3(c, [1, 1, 1].map(() => (c[0] + c[1] + c[2]) / 3 * .62), storm * .8) : c, zen = grey(mix3([.006, .011, .03], linear(p.sky[0]), day)), hor = grey( mix3(mix3([.016, .026, .055], linear(p.sky[1]), day), [1.05, .42, .2], p.air === 0 ? 0 : dusk * .55)), sunC = isNight ? [.10, .14, .24] : mix3(p.sun, [3.2, 1.25, .5], p.air === 0 ? 0 : dusk * .8).map(q => q * smooth(-.03, .12, up) * (1 - storm * .78));
    const view = M4.look([0, 0, 0], F), proj = M4.perspective(v.fov, this.w / this.h, NEAR, FAR), VP = M4.mul(proj, view), R = 72, step = R * 2 / 2048, sv = M4.look([0, 0, 0], [-L[0], -L[1], -L[2]]);
    // stín se posouvá po celých bodech, aby se při chůzi nechvěl
    const sx = sv[0] * eye[0] + sv[4] * eye[1] + sv[8] * eye[2], syy = sv[1] * eye[0] + sv[5] * eye[1] + sv[9] * eye[2]; sv[12] = sx - Math.round(sx / step) * step; sv[13] = syy - Math.round(syy / step) * step; const f0 = [F[0] * R * .55, 0, F[2] * R * .55]; sv[12] -= Math.round((sv[0] * f0[0] + sv[8] * f0[2]) / step) * step; sv[13] -= Math.round((sv[1] * f0[0] + sv[5] * 0 + sv[9] * f0[2]) / step) * step;
    const SM = M4.mul(M4.ortho(R, -260, 260), sv), mod = [((eye[0] % 1024) + 1024) % 1024, 0, ((eye[2] % 1024) + 1024) % 1024];
    this.shared = { uSun: L, uSunC: sunC, uZen: zen, uHor: hor, uGnd: mix3([.01, .012, .02], this.look(world), .15 + day * .5).map(q => q * .55), uSeaC: linear(p.water), uT: v.time % 5000, uFog: p.fog * (1 + storm * 4), uCamY: eye[1], uSea: p.sea, uSM: SM, uStars: p.air === 0 ? 1 : 1 - smooth(-.12, .12, up), uMist: this.mist(world, eye, p, dusk, day, storm), uCamXZ: [((eye[0] % 4096) + 4096) % 4096, ((eye[2] % 4096) + 4096) % 4096], uBare: p.bare || 0, uAir: p.air ?? 1, uLava: p.lava || 0, uLamp: this.lamp = lerp(this.lamp || 0, Math.max(1 - (v.sky ?? 1), (1 - day) * .55) * (1 + (Home.data.up.lamp || 0) * .4), .12), uIn: 1, ...this.bulbs(v.bulbs || [], eye, 1 - day * .8) };
    this.dugUntil = performance.now() + (v.budget > 50 ? 500 : 5); this.dugFirst = 2; const chunks = this.select(world, eye, v.budget ?? 5); this.flora(world, eye); for (const k in this.live) this.live[k].upload();
    const rel = c => [c.x0 - eye[0], -eye[1], c.z0 - eye[2]], fa = this.anchor.map((q, i) => q - eye[i]), ga = this.grassFrom.map((q, i) => q - eye[i]), tint = world.look;
    // stín
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    this.use('castGround'); this.set('uVP', SM); for (const c of chunks) if (c.size <= 128) { const o = rel(c); if (Math.hypot(o[0] + c.size / 2, o[2] + c.size / 2) < R * 2 + c.size) this.drawGround(world, c, o); }
    this.use('cast'); this.set('uVP', SM); { const q = this.program.u; gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texM); gl.uniform1i(q.uTexM, 8); gl.uniform1i(q.uBones, 9); } this.set('uOff', fa); for (const k in this.herds) this.herds[k].draw(); this.set('uOff', eye.map(q => -q)); this.set('uWalk', 0); const walkers = k => k.startsWith('c_');
    for (const k in this.live) { this.set('uWalk', walkers(k) ? 1 : 0); this.live[k].draw(); } gl.disable(gl.POLYGON_OFFSET_FILL);
    // scéna
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.scene, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0); gl.viewport(0, 0, this.w, this.h); gl.clear(gl.DEPTH_BUFFER_BIT);
    const begin = key => { this.use(key); this.set('uVP', VP); if (this.program.u.uBones) gl.uniform1i(this.program.u.uBones, 9); this.tex('uShadow', 5, this.shadowTex); for (const [n, unit, t] of [['uTexC', 6, this.texC], ['uTexN', 7, this.texN], ['uTexM', 8, this.texM]]) { const at = this.program.u[n]; if (at !== undefined) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.uniform1i(at, unit); } } }, side = [VP[0], VP[4], VP[8], VP[3], VP[7], VP[11]];
    const isSeen = (x, y, z, r) => { const w = VP[3] * x + VP[7] * y + VP[11] * z; if (w < -r) return false; return Math.abs(VP[0] * x + VP[4] * y + VP[8] * z) < w + r * 2.2 && Math.abs(VP[1] * x + VP[5] * y + VP[9] * z) < w + r * 2.2; };
    begin('prop'); if (v.tool) { gl.depthRange(0, .02); this.set('uIn', v.sky ?? 1); this.hand(v, F, cy, sy); this.set('uIn', 1); gl.depthRange(0, 1); }
    this.set('uOff', eye.map(q => -q)); for (const k in this.live) { this.set('uWalk', walkers(k) ? 1 : 0); this.live[k].draw(); } this.set('uWalk', 0); this.set('uOff', fa); for (const k in this.herds) this.herds[k].draw(); this.set('uOff', ga); this.set('uWalk', -1); for (const h of [this.grass, this.grassFar, this.flowers]) h.draw(); this.set('uWalk', 0);
    begin('ground'); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); this.drawn = 0;
    for (const c of chunks.sort((q, w) => q.size - w.size)) { const o = rel(c), h = (c.lo + c.hi) / 2, isOpen = c.size === FACE && world.dugIn.has(c.x0 + ',' + c.z0 + ',32'); if (!isOpen && !isSeen(o[0] + c.size / 2, h - eye[1], o[2] + c.size / 2, c.size * .71 + (c.hi - c.lo) / 2)) continue; this.drawGround(world, c, o, (x, y, z) => { this.set('uMod', [((x % 1024) + 1024) % 1024, y, ((z % 1024) + 1024) % 1024]); this.set('uBase', [x, y, z]); }); this.drawn++; }
    gl.disable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL); this.use('sky'); const k = Math.tan(v.fov / 2), right = [cy, 0, -sy], upv = V.cross(right, F); this.set('uF', F); this.set('uR', right.map(q => q * k * this.w / this.h)); this.set('uU', upv.map(q => q * k)); this.set('uPl', [...V.norm([-.55, .34, -.78]), p.moons ? .24 : 0]); this.set('uPlC', [.95, .52, .36]); this.set('uPl2', [...V.norm([.7, .55, -.35]), .055]); this.set('uPlC2', [.72, .78, .9]); this.full(); gl.depthFunc(gl.LESS);
    // voda a částice čtou hotový obraz i hloubku, proto se kreslí zvlášť
    const size = [this.w, this.h]; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.sceneFbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.copy, 0); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST); this.target(this.copy, ...size);
    const isDry = eye[1] < p.sea && world.height(eye[0], eye[2]) > p.sea + .3; if (!isDry) { this.use('water'); this.set('uVP', VP); this.set('uLevel', p.sea - eye[1]); this.set('uMod', mod); this.set('uNF', [NEAR, FAR]); this.set('uSize', size); this.set('uF', F); this.tex('uDepth', 0, this.depth); this.tex('uScene', 1, this.scene); gl.bindVertexArray(this.seaVao); gl.drawArrays(gl.TRIANGLES, 0, this.seaN); }
    if (this.fxN) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); this.use('fx'); this.set('uVP', VP); this.set('uR', right); this.set('uU', upv); this.set('uNF', [NEAR, FAR]); this.set('uSize', size); this.tex('uDepth', 0, this.depth); gl.bindVertexArray(this.fxVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.fxBuffer); gl.bufferData(gl.ARRAY_BUFFER, this.fxData.subarray(0, this.fxN * 12), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.fxN); gl.disable(gl.BLEND); this.fxN = 0; }
    const blur = (from, to, s, b) => { this.target(to, ...s); this.tex('uA', 1, from); this.set('uB', b); this.full(); }; this.use('glow');
    blur(this.copy, this.b1, this.q, [0, 0, 1, 0]); blur(this.b1, this.b2, this.q, [1.3 / this.q[0], 0, 0, 0]); blur(this.b2, this.b1, this.q, [0, 1.3 / this.q[1], 0, 0]); blur(this.b1, this.b3, this.s, [1.2 / this.s[0], 0, 0, 0]); blur(this.b3, this.b4, this.s, [0, 1.2 / this.s[1], 0, 0]);
    if (this.rich) { const tx = Math.tan(v.fov / 2); this.target(this.ao, ...this.half); this.use('ao'); this.tex('uDepth', 0, this.depth); this.set('uNF', [NEAR, FAR]); this.set('uSize', this.half); this.set('uE', [tx * this.w / this.h, tx, 0, 0]); this.full();
      const sw = VP[3] * L[0] + VP[7] * L[1] + VP[11] * L[2], on = sw > .02 && p.air !== 0 && !isNight, sx = on ? (VP[0] * L[0] + VP[4] * L[1] + VP[8] * L[2]) / sw * .5 + .5 : .5, sy = on ? (VP[1] * L[0] + VP[5] * L[1] + VP[9] * L[2]) / sw * .5 + .5 : .5, far = Math.hypot(sx - .5, sy - .5); this.target(this.ray, ...this.q); this.use('rays'); this.tex('uDepth', 0, this.depth); this.set('uE', [sx, sy, on ? (.5 + .9 * dusk) * smooth(1.5, .5, far) * (1 - storm * .8) * smooth(0, .25, sw) : 0, this.w / this.h]); this.full(); this.use('glow'); blur(this.ray, this.ray2, this.q, [1.1 / this.q[0], 0, 0, 0]); blur(this.ray2, this.ray, this.q, [0, 1.1 / this.q[1], 0, 0]); }
    this.target(null, ...size); this.use('post'); this.set('uG', [this.rich ? 1 : 0, 1 / this.half[0], 1 / this.half[1], 0]); this.tex('uAo', 0, this.ao); this.tex('uRay', 4, this.ray); this.set('uE', [this.hurt, eye[1] < p.sea && !isDry ? 1 : 0, this.flash, .8]); this.set('uSize', size); this.tex('uA', 1, this.copy); this.tex('uB1', 2, this.b1); this.tex('uB2', 3, this.b4); this.full();
    this.fences.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); gl.flush();
  },
  /** Mlha při zemi. Drží se v údolí kolem kamery, ráno a večer houstne. */
  mist(world, eye, p, dusk, day, storm) { if (p.air === 0) return [p.isDungeon ? .012 : 0, p.isDungeon ? 6 : 0, 7, 0]; if ((this.mistWait = (this.mistWait || 0) - 1) < 0 || this.mistOf !== world) { this.mistWait = 40; let s = 0; const h = []; for (let i = 0; i < 10; i++) { const a = i * .63, r = 30 + i * 22; h.push(Math.max(p.sea, world.height(eye[0] + Math.cos(a * 3) * r, eye[2] + Math.sin(a * 3) * r))); } h.sort((a, b) => a - b); for (let i = 0; i < 4; i++) s += h[i] / 4; this.mistTo = s; if (this.mistOf !== world) this.mistY = s; this.mistOf = world; } this.mistY = lerp(this.mistY, this.mistTo, .02); return [(p.mist ?? .0042) * (1 + dusk * 1.6 + (1 - day) * .8 + storm), this.mistY, p.isLone ? 9 : 15, .4 + dusk]; },
  look(world) { const c = world.look; return mix3(c.grass[0], c.soil, .5); },
  /** Nejbližších dvanáct světel: [x, y, z, dosah, r, g, b] ve světě. */
  bulbs(list, eye, power = 1) { const near = list.map(b => [Math.hypot(b[0] - eye[0], b[1] - eye[1], b[2] - eye[2]) - b[3], b]).filter(q => q[0] < 90).sort((a, b) => a[0] - b[0]).slice(0, 12).map(q => q[1]), at = new Float32Array(48), color = new Float32Array(48); near.forEach((b, i) => { at.set([b[0] - eye[0], b[1] - eye[1], b[2] - eye[2], b[3]], i * 4); color.set([b[4] * power, b[5] * power, b[6] * power, 0], i * 4); }); return { 'uBulb[0]': at, 'uBulbC[0]': color, uBulbs: near.length }; },
  /** Nástroj v ruce. */
  hand(v, F, cy, sy) { const h = this.live.tool, o = v.tool, r = [cy, 0, -sy], u = V.cross(r, F), at = [0, 1, 2].map(i => r[i] * (.25 + o.x) + u[i] * (-.19 + o.y) + F[i] * (.52 + o.z)); const k = Skins.worn('tool'); this.set('uWalk', 2); this.set('uOff', [0, 0, 0]); h.add(...at, .66, v.yaw + .05, v.pitch + .04, 0, .66, k?.t || W, k?.m || 0); h.upload(); h.draw(); h.count = 0; this.set('uWalk', 0); this.muzzle = [0, 1, 2].map(i => this.eye[i] + at[i] + F[i] * .33); },
};