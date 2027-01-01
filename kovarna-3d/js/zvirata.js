'use strict';
/**
 * Jezdecká zvířata: načtení modelů z Blenderu (modely/blender/mounty), kostra a vykreslení.
 * Pohyby koně jsou v kun.js, sovy v sova.js, pravidla a ovládání v mounty.js. Používá stejné světlo jako hrdinové.
 */
const Zvirata = (() => {
  const { Kresli, Q, v3 } = Hrdina, T = { '<i2': Int16Array, i1: Int8Array, u1: Uint8Array, '<u2': Uint16Array, '<u4': Uint32Array }, hotove = {}, cekaji = {}; let gl;
  const VS = Kresli.SKIN + `layout(location=0) in vec4 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aT; layout(location=3) in vec4 aC; layout(location=4) in vec2 aU; layout(location=5) in vec4 aJ; layout(location=6) in vec4 aW; uniform mat4 uM; uniform float uMer,uCas; uniform vec3 uVitr; out vec3 vP,vN,vT,vO; out vec4 vC; out vec2 vU; flat out int vMat;
void main(){ vec4 r,d; bend(aW,aJ,r,d); vec3 p0=aP.xyz*uMer/32767.; int m=int(aP.w+.5); vec3 p=qr(r,p0)+dt(r,d); vT=qr(r,aT); vec3 n=qr(r,aN);
 if(m==3){ float k=aU.y*aU.y, f=aC.x*6.28; vec3 w=uVitr*k*.20; w+=vec3(sin(uCas*3.1+f+aU.y*3.),.35*sin(uCas*4.3+f*2.),cos(uCas*2.7+f+aU.y*2.))*k*(.006+length(uVitr)*.020); float l=length(w); if(l>.16) w*=.16/l; p+=w; vT=normalize(vT+w*3.); }
 if(m==7&&aC.y>1.5/255.){ p+=n*sin(uCas*9.+aC.z*40.+aU.y*3.)*aU.y*aU.y*min(length(uVitr)*.004,.02); }
 vP=(uModel*vec4(p,1.)).xyz; vN=mat3(uModel)*n; vT=mat3(uModel)*vT; vO=p0; vC=aC; vU=aU; vMat=m; gl_Position=uM*vec4(vP,1.); }`;
  const FS = `\n#define ZVI(c,a) { if(uMiz>.01&&h3(floor(vO*140.)+7.)*.7+h3(floor(gl_FragCoord.xyz)+.5)*.3<uMiz) discard; if((a)<h3(floor(gl_FragCoord.xyz)+.5)) discard; FIN(c,1.); }
in vec3 vN,vT,vO; in vec4 vC; in vec2 vU; flat in int vMat; uniform vec3 uSrst[5]; uniform vec3 uKuze2,uLatka,uLem,uZar; uniform float uCas,uPuls,uJas,uMiz;
float lic(vec3 p,vec3 t,float f){ float s=0.; for(int i=0;i<4;i++) s+=vn((p+t*(float(i)-1.5)*.0042)*f); return s*.25; }
vec3 svetlo(vec3 alb,vec3 n,vec3 g,vec3 v,float r,float me,float ao){ vec3 hh=normalize(L+v); float sh=shadow(vP,g,3.)*smoothstep(-.1,.12,dot(g,L)), nl=max(dot(n,L),0.), nv=max(dot(n,v),.04), nh=max(dot(n,hh),0.), a2=r*r*r*r, D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)), k=(r+1.)*(r+1.)/8., G=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k)); vec3 F0=mix(vec3(.04),alb,me), F=F0+(1.-F0)*pow(1.-max(dot(hh,v),0.),5.); vec3 c=sun*sh*nl*(alb*(1.-me)+min(D*G,8.)*F)+env(n,1.)*alb*(1.-me*.85)*ao; c+=env(reflect(-v,n),max(r,.2))*(F0+(max(vec3(1.-r),F0)-F0)*pow(1.-nv,5.))*ao*ao*mix(.55,1.,me); return c; }
void main(){ vec3 v=normalize(uEye-vP), g=normalize(vN), n=g, t=normalize(vT); float l=distance(uEye,vP), ao=vC.w, near=smoothstep(7.,1.2,l), dal=smoothstep(4.,13.,l); if(dot(g,v)<0.&&vMat!=0) { g=-g; n=g; }
 if(vMat==0){ // srst: barva podle plemene, jemné chlupy po směru růstu a lesk napříč chlupem
  float big=vn(vO*3.1)*.6+vn(vO*7.)*.4, mot=vn(vO*vec3(13.,11.,13.)); vec3 alb=uSrst[0]*(.78+.44*big); alb=mix(alb,uSrst[2],vC.z*.8); alb=mix(alb,uSrst[1],clamp(vC.x*1.15-.08*mot,0.,1.)); alb=mix(alb,vec3(.62,.58,.53),smoothstep(.35,.65,vC.y+(vn(vO*160.)-.5)*.35));
  vec3 q=vO, tt=normalize(vT); float f=lic(q,normalize(vec3(0.,-.6,-.8)),620.); float f2=vn(q*190.); vec3 dx=dFdx(vP), dy=dFdy(vP); float fx=dFdx(f), fy=dFdy(f); vec3 bump=(cross(dy,g)*fx+cross(g,dx)*fy)/max(abs(dot(dx,cross(dy,g))),1e-9); n=normalize(g-bump*.00085*near*sign(dot(dx,cross(dy,g)))); alb*=mix(1.,.72+.56*f,near)*(.93+.14*f2); alb*=mix(vec3(1.),vec3(.62,.55,.52),(1.-ao)*.7);
  float nv=max(dot(n,v),.03), nl=dot(n,L), sh=shadow(vP,g,4.); vec3 hh=normalize(L+v); float th=dot(tt,hh), an=pow(sqrt(max(1.-th*th,0.)),46.)*max(dot(g,hh),0.), wr=clamp((nl+.14)/1.14,0.,1.); vec3 c=alb*(sun*sh*wr+env(n,1.)*ao); c+=sun*sh*max(nl,0.)*(alb*.9+.025)*an*uJas*1.15*ao; c+=env(reflect(-v,n),.62)*(.022+.16*pow(1.-nv,4.))*ao*ao*uJas; c+=alb*env(n,1.)*pow(1.-nv,3.)*.55*ao; ZVI(c,1.); return; }
 if(vMat==3){ // žíně: pramen se skládá z jemných vlasů
  float s=vC.x*57., a=vU.x, str=vn(vec3(a*13.+s,vU.y*1.7,s*.37)), fin=vn(vec3(a*44.+s*3.,vU.y*2.6,s)), edge=smoothstep(0.,.16,a)*smoothstep(1.,.84,a); float al=edge*smoothstep(mix(-.1,.56,vU.y*vU.y),mix(.06,.74,vU.y*vU.y),str*.65+fin*.35+.10); vec3 pig=mix(uSrst[3],uSrst[4],smoothstep(.45,.9,vC.y)*.55)*(.60+.75*fin)*mix(1.,.45,vC.z); float tl=dot(t,L), th=dot(t,normalize(L+v)), sh=mix(.25,1.,shadow(vP,v,9.)); float dif=sqrt(max(1.-tl*tl,0.))*(.55+.45*clamp(dot(g,L)+.4,0.,1.)), s1=pow(sqrt(max(1.-(th+.06)*(th+.06),0.)),120.), s2=pow(sqrt(max(1.-(th-.1)*(th-.1),0.)),26.); vec3 c=sun*sh*ao*(pig*dif*.85+vec3(.05)*s1*(.3+fin)*uJas+pig*s2*.8)+env(normalize(g+vec3(0.,.4,0.)),1.)*pig*ao*.95; ZVI(c,mix(al,smoothstep(.15,.5,al),dal)); return; }
 if(vMat==2){ float r=length((vU-.5)*vec2(1.,1.)); vec3 q=vO*900.; float pu=smoothstep(.0,.02,max(abs(vU.x-.5)*2.6,abs(vU.y-.5))-.19); vec3 duh=uSrst[4]; float vl=vn(vec3((vU-.5)*mat2(.8,.6,-.6,.8)*34.,1.)), pap=atan(vU.y-.5,vU.x-.5), nit=vn(vec3(pap*9.,r*6.,3.))*.6+vn(vec3(pap*26.,r*9.,8.))*.4; vec3 alb=vC.x>.5?mix(vec3(.004),duh*(.10+.62*nit)*mix(1.25,.5,smoothstep(.24,.40,r)),smoothstep(.195,.215,r)*smoothstep(.445,.40,r)):mix(vec3(.004,.003,.003),vec3(.07,.030,.012)*(.6+.8*vn(vec3(vU*26.,1.))),pu*smoothstep(.46,.36,r)); vec3 c=svetlo(alb,g,g,v,.1,0.,1.); vec3 hh=normalize(L+v); c+=sun*pow(max(dot(g,hh),0.),900.)*3.; c+=env(reflect(-v,g),.03)*(.05+.6*pow(1.-max(dot(g,v),0.),4.)); if(vC.x>.5) c+=duh*(.30+uPuls*1.2)*(.35+nit)*smoothstep(.20,.24,r)*smoothstep(.43,.26,r); ZVI(c,1.); return; }
 if(vMat==7){ // pero: brk, šikmé větvičky, tmavý hřbet a perleťové břicho, konce svítí
  float a=abs(vU.x-.5)*2., y=vU.y, b=a*.55-y*1.6, sd=vC.z*71.; float barb=sin(b*190.)*.5+.5, vet=vn(vec3(b*34.,a*2.,sd)), sl=smoothstep(.72,1.,a+(vet-.5)*.30), brk=smoothstep(.075,.03,a*(1.+y)); vec3 alb=mix(uSrst[0],uSrst[1],vC.x); float pru=smoothstep(.42,.58,sin(y*17.+sd+a*1.6)*.5+.5); alb*=mix(1.,.62+.55*pru,.55*(1.-vC.x*.6)); alb=mix(alb,uSrst[2],smoothstep(.62,.95,y)*.60*(1.-vC.x)); alb*=(.74+.40*vet)*mix(1.,.84+.3*barb,near); alb=mix(alb,uSrst[3],brk*mix(.35,.18,vC.x)); alb*=mix(1.,mix(.45,.80,vC.x),smoothstep(.45,0.,y));
  vec3 nn=normalize(g+t*(barb-.5)*.12*near); float nv=max(dot(nn,v),.05); vec3 ir=.5+.5*cos(6.283*(vec3(0.,.33,.62)+nv*1.1+vC.z*.4)); vec3 c=svetlo(alb,nn,g,v,.50,0.,ao); c+=sun*shadow(vP,g,3.)*ir*uSrst[2]*pow(1.-nv,2.)*.10; c+=alb*env(-g,1.)*.35*ao; float e=vC.y; vec3 z=mix(uZar,uSrst[4],step(.86,vC.z)*.8); float vlna=.55+.45*sin(uCas*1.9-y*4.2-vO.z*2.2-abs(vO.x)*1.4); float lem=smoothstep(.62,.95,y)*smoothstep(.30,.85,a)*.75+brk*.60*smoothstep(.10,.6,y)+smoothstep(.55,.8,y)*.06; float hv=step(.9905,h3(floor(vO*95.)+3.))*smoothstep(.3,.0,vC.x); c+=z*e*(lem*(.55+.9*vlna)*(1.+uPuls*2.2)); c+=vec3(.75,.9,1.)*hv*(.6+.6*sin(uCas*2.3+h3(floor(vO*95.))*40.))*.9*(1.-dal*.75); ZVI(c,mix(max(1.-sl*smoothstep(.0,.12,y)-step(.985,y)*.5,0.),step(a,.90),dal)); return; }
 if(vMat==9){ vec3 z=mix(uZar,uSrst[4],vC.x); float vl=.7+.3*sin(uCas*2.4-vU.y*5.+vC.z*20.); float al=mix(1.,smoothstep(1.,.25,abs(vU.x-.5)*2.)*(1.-vU.y*.8),vC.y); SVIT(z*(.55+uPuls)*vl*(.6+.5*pow(1.-max(dot(g,v),0.),2.))); if(al<h3(floor(gl_FragCoord.xyz)+.5)) discard; return; }
 vec3 alb; float r=.5, me=0.; if(vMat==1){ alb=mix(vec3(.060,.045,.035),vec3(.30,.24,.18),vC.y)*(.7+.5*vn(vec3(vO.y*260.,vU.x*3.,1.))); alb*=.8+.4*vn(vec3(vU.x*70.,vO.y*6.,3.)); r=.42; }
 else if(vMat==4){ float q=vn(vO*330.)*.6+vn(vO*700.)*.4; alb=uKuze2*(.72+.5*vn(vO*24.))*(.82+.3*q); r=mix(.62,.40,vn(vO*17.)); n=normalize(g+(vec3(vn(vO*420.),vn(vO*420.+9.),vn(vO*420.+21.))-.5)*.28*near); float st=smoothstep(.055,.04,abs(vU.x-.10))+smoothstep(.055,.04,abs(vU.x-.90)); if(vC.x<-1.) alb*=1.-st*.3; }
 else if(vMat==5){ vec3 q=vO*720.; float w=.5+.5*sin(q.z)*sin(q.y+q.x); alb=mix(uLatka,uLem,vC.x)*(.74+.38*w)*(.85+.3*vn(vO*40.)); float vz=vC.x>.5?0.:smoothstep(.06,.03,abs(fract(vO.z*9.+abs(vO.y)*9.)-.5))+smoothstep(.06,.03,abs(fract(vO.z*9.-abs(vO.y)*9.)-.5)); alb=mix(alb,uLem*.7,min(vz,1.)*.30); r=.9; }
 else if(vMat==6){ alb=vec3(.86,.62,.30)*(.8+.3*vn(vO*90.)); me=1.; r=.28+.2*vn(vO*60.); if(vC.x>.5){ alb=vec3(.80,.84,.90); } }
 else if(vMat==8){ alb=mix(vec3(.050,.045,.055),uSrst[3]*.8,vC.x)*(.75+.4*vn(vO*vec3(60.,140.,60.))); r=.30; }
 vec3 c=svetlo(alb,n,g,v,r,me,ao); if(vMat==5) c+=alb*pow(1.-max(dot(g,v),0.),3.)*.6*env(g,1.); if(vC.y>.02&&(vMat==6||vMat==8||vMat==4)) c+=uZar*vC.y*(.8+uPuls*2.)*(.7+.3*sin(uCas*2.1+vO.y*9.)); ZVI(c,1.); }`;
  /** Plemena a zbarvení. srst: základ, černé konce, břicho a tlama, žíně, světlejší žíně. */
  const VZHLEDY = {
    kun: [
      { k: 'hnedak', name: 'Hnědák', srst: [[.098, .036, .0135], [.014, .011, .010], [.165, .078, .036], [.014, .011, .010], [.055, .032, .020]], kuze: [.115, .048, .020], latka: [.040, .062, .105], lem: [.62, .43, .16], jas: 1 },
      { k: 'ryzak', name: 'Ryzák', srst: [[.195, .064, .020], [.095, .034, .014], [.30, .14, .062], [.34, .165, .066], [.55, .34, .17]], kuze: [.075, .032, .016], latka: [.045, .085, .050], lem: [.60, .50, .32], jas: 1 },
      { k: 'vranik', name: 'Vraník', srst: [[.022, .019, .020], [.012, .011, .012], [.040, .034, .033], [.011, .010, .011], [.040, .036, .040]], kuze: [.050, .030, .022], latka: [.16, .022, .024], lem: [.58, .42, .18], jas: 1.6 },
      { k: 'belous', name: 'Bělouš', srst: [[.46, .45, .44], [.11, .105, .11], [.60, .58, .55], [.50, .48, .45], [.28, .27, .28]], kuze: [.12, .060, .030], latka: [.055, .050, .115], lem: [.66, .56, .36], jas: .7 },
      { k: 'palomino', name: 'Izabela', srst: [[.44, .25, .095], [.30, .17, .075], [.60, .42, .22], [.66, .55, .38], [.80, .72, .58]], kuze: [.090, .038, .018], latka: [.100, .034, .045], lem: [.64, .47, .20], jas: 1.1 },
    ],
    sova: [
      // srst: hřbet, břicho, lem pera, brk a zobák, druhá barva světla
      { k: 'jitrenka', name: 'Jitřenka', srst: [[.012, .018, .052], [.60, .57, .53], [.045, .085, .205], [.42, .33, .20], [1, .52, .10]], kuze: [.060, .040, .050], latka: [.045, .035, .110], lem: [.66, .50, .22], zar: [.12, .62, .95], jas: 1 },
      { k: 'popelka', name: 'Žhavka', srst: [[.032, .015, .012], [.60, .46, .32], [.17, .060, .026], [.34, .20, .10], [1, .62, .14]], kuze: [.075, .034, .020], latka: [.120, .030, .024], lem: [.66, .50, .22], zar: [1, .30, .06], jas: 1 },
      { k: 'mesicnice', name: 'Měsíčnice', srst: [[.34, .36, .43], [.74, .74, .76], [.52, .56, .72], [.24, .24, .30], [.62, .50, 1]], kuze: [.050, .045, .060], latka: [.070, .060, .120], lem: [.60, .62, .70], zar: [.50, .42, 1], jas: 1 },
    ],
  };
  const vzhled = (druh, k) => VZHLEDY[druh].find(q => q.k === k) || VZHLEDY[druh][0];
  const nacti = druh => cekaji[druh] ||= (async () => {
    const r = await fetch((Zvirata.cesta || 'art/mounty/') + druh + '.gz'); if (!r.ok) throw new Error('Chybí model ' + druh); const buf = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = {}; for (const k in h.a) { const [at, t, c] = h.a[k]; o[k] = new T[t](buf, 4 + n + at, c); }
    if (!Kresli.P.zvire) { Kresli.pridej('zvire', VS, FS); Kresli.pridej('dZvire', VS, null); } const B = Kresli.buffer, v = Kresli.array([[0, 4, gl.SHORT, false, 8, 0, B(o.p)], [1, 3, gl.BYTE, true, 4, 0, B(o.n)], [2, 3, gl.BYTE, true, 4, 0, B(o.t)], [3, 4, gl.UNSIGNED_BYTE, true, 4, 0, B(o.c)], [4, 2, gl.UNSIGNED_SHORT, true, 4, 0, B(o.u)], [5, 4, gl.UNSIGNED_BYTE, false, 4, 0, B(o.j)], [6, 4, gl.UNSIGNED_BYTE, true, 4, 0, B(o.w)]], o.i);
    return hotove[druh] = { druh, h, v, n: o.i.length, typ: o.i.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, names: h.kosti.map(k => k[0]), up: h.kosti.map(k => k[1]), J: h.kosti.map(k => k[2]), at: Object.fromEntries(h.kosti.map((k, i) => [k[0], i])) };
  })();

  /** Kostra jednoho zvířete. R = místní natočení kostí, G a P = natočení a polohy v prostoru zvířete. */
  class Kostra {
    constructor(m) { this.m = m; this.n = m.J.length; this.R = m.J.map(() => [0, 0, 0, 1]); this.G = m.J.map(() => [0, 0, 0, 1]); this.P = m.J.map(j => [...j]); this.root = [0, 0, 0]; this.data = new Float32Array(112 * 4); this.len = m.J.map((j, i) => m.up[i] < 0 ? 0 : v3.len(v3.sub(j, m.J[m.up[i]]))); }
    i(n) { const q = this.m.at[n]; if (q === undefined) throw new Error('kost ' + n); return q; }
    nula() { for (const r of this.R) { r[0] = r[1] = r[2] = 0; r[3] = 1; } }
    set(n, q) { this.R[this.i(n)] = q; }
    /** Přepočítá kosti od dané (včetně) ven. Kosti jsou seřazené tak, že rodič je vždycky dřív. */
    place(od = 0) { const { up, J } = this.m; for (let i = od; i < this.n; i++) { const u = up[i]; if (u < 0) { this.G[i] = this.R[i]; this.P[i] = v3.add(J[i], this.root); } else { this.G[i] = Q.norm(Q.mul(this.G[u], this.R[i])); let d = v3.sub(J[i], J[u]); if (this.O?.[i]) d = v3.add(d, this.O[i]); this.P[i] = v3.add(this.P[u], Q.rot(this.G[u], d)); } } }
    /** Nastaví kosti natočení v prostoru zvířete a dopočítá místní. */
    svet(i, g) { const u = this.m.up[i]; this.R[i] = u < 0 ? g : Q.norm(Q.mul(Q.inv(this.G[u]), g)); this.G[i] = g; }
    bod(i, p) { return v3.add(this.P[i], Q.rot(this.G[i], v3.sub(p, this.m.J[i]))); }
    uloz() { const o = this.data, { J } = this.m; for (let b = 0; b < this.n; b++) { const q = this.G[b], t = v3.sub(this.P[b], Q.rot(q, J[b])), e = b * 8; o[e] = q[0]; o[e + 1] = q[1]; o[e + 2] = q[2]; o[e + 3] = q[3]; o[e + 4] = .5 * (t[0] * q[3] + t[1] * q[2] - t[2] * q[1]); o[e + 5] = .5 * (-t[0] * q[2] + t[1] * q[3] + t[2] * q[0]); o[e + 6] = .5 * (t[0] * q[1] - t[1] * q[0] + t[2] * q[3]); o[e + 7] = -.5 * (t[0] * q[0] + t[1] * q[1] + t[2] * q[2]); } }
    /** Matice kosti: převádí místa z klidové polohy. */
    matice(i) { const q = this.G[i], x = Q.rot(q, [1, 0, 0]), y = Q.rot(q, [0, 1, 0]), z = Q.rot(q, [0, 0, 1]), t = v3.sub(this.P[i], Q.rot(q, this.m.J[i])); return Kresli.M4.frame(t, x, y, z); }
  }
  const stin = (q, SM) => { Kresli.use(Kresli.P.dZvire, { uM: SM, uModel: q.M, uB: q.k.data, uMer: q.k.m.h.mer, uCas: q.t % 1000, uVitr: q.vitr }); gl.bindVertexArray(q.k.m.v); gl.drawElements(gl.TRIANGLES, q.k.m.n, q.k.m.typ, 0); gl.bindVertexArray(null); };
  const kresli = (q, VP, env) => { const s = q.vz; Kresli.use(Kresli.P.zvire, { ...env, uM: VP, uModel: q.M, uEye: q.eye || [0, 0, 0], uClay: 0, uB: q.k.data, uMer: q.k.m.h.mer, uCas: q.t % 1000, uVitr: q.vitr, uSrst: new Float32Array(s.srst.flat()), uKuze2: s.kuze, uLatka: s.latka, uLem: s.lem, uZar: s.zar || [0, 0, 0], uPuls: q.puls || 0, uMiz: q.miz || 0, uJas: s.jas }); gl.bindVertexArray(q.k.m.v); gl.drawElements(gl.TRIANGLES, q.k.m.n, q.k.m.typ, 0); gl.bindVertexArray(null); };
  return { init: g => { gl = g; }, nacti, hotove, Kostra, stin, kresli, VZHLEDY, vzhled, Q, v3, Kresli };
})();
