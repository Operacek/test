'use strict';
/** Modely předmětů. Pohled je zešikma, model se vejde do koule o poloměru 1. */
const METALS = { cu: '#d8743a', sn: '#d3dce2', bz: '#c08a35', fe: '#a7abb2', st: '#7c93ad', ti: '#b7a3d6', w: '#6d7f74', pt: '#e4ede4', li: '#e2cdb0', hs: '#ffb070' };
const ROCKS = { cu: '#6a5a52', sn: '#676c74', fe: '#75564a', ti: '#6d687c', w: '#3f4a48', pt: '#4a5a66', li: '#8f8478' };
const ITEM_VIEW = { view: [1.15, 1.15], ang: [.62, .5] };
const Items = {};
const item = (key, map, mats, more = {}) => { Items[key] = { ...ITEM_VIEW, map, mats, ...more }; };

// ---------- Suroviny ----------
const oreMap = `float d=rock(p,2.,.78); a(d,0); for(int i=0;i<9;i++){ vec3 n=normalize(h3(float(i)*5.3+.7)-.5+vec3(-.05,.1,.12)); vec3 q=p-n*.68; q.xy*=rot(float(i)); a(rock(q,float(i)*2.+1.,.2+.1*h1(float(i)+4.)),1); }`;
const crushedMap = `for(int i=0;i<15;i++){ float f=float(i), r=sqrt(h1(f+2.))*.68, an=f*2.4; vec3 q=p-vec3(cos(an)*r,-.52+.62*(1.-r/.75)*h1(f+9.)+.1,sin(an)*r); q.xz*=rot(f); a(rock(q,f,.26+.08*h1(f)),i%3==0?0:1); }`;
const pureMap = `vec3 b=p-vec3(0,-.52,0); a(cy(b,.1,.86,.06),2); c(cy(b-vec3(0,.12,0),.1,.76,.05),2); float h=.62-length(p.xz)*.72+fbm(p*7.)*.13; a(max(max((p.y+.45-h)*.55,length(p.xz)-.77),-p.y-.56),1); for(int i=0;i<8;i++){ float f=float(i), r=.1+.5*h1(f+3.), an=f*2.4; a(rock(p-vec3(cos(an)*r,-.4+.62-r*.72,sin(an)*r),f,.12),1); }`;
for (const k in ROCKS) {
  item('ore_' + k, oreMap, [stoneOf(ROCKS[k]), metalOf(METALS[k], .25)], { seed: k.length + ROCKS[k].charCodeAt(2) });
  item('cr_' + k, crushedMap, [stoneOf(ROCKS[k]), metalOf(METALS[k], .4)], { seed: k.charCodeAt(0) });
  item('pu_' + k, pureMap, [stoneOf(ROCKS[k]), metalOf(METALS[k], .3), mat('#39465a', .4, .6)], { seed: k.charCodeAt(0) });
}
item('rubble', `for(int i=0;i<7;i++){ float f=float(i); vec3 q=p-vec3(cos(f*2.4)*.45,-.35+.5*h1(f),sin(f*2.4)*.4); a(rock(q,f,.4),0); }`, [stoneOf('#8d8078')]);
item('sand', `float h=.55-length(p.xz)*.78+fbm(p*5.)*.10; a(max(max((p.y+.42-h)*.55,length(p.xz)-.96),-p.y-.55),0); for(int i=0;i<14;i++){ float f=float(i), k=.25+.6*h1(f+3.), an=f*2.4; a(sp(p-vec3(cos(an)*k,-.42+.62-k*.8,sin(an)*k),.03+.025*h1(f)),1); }`, [mat('#ecd19a', .9, 0, 0, 1, .35), mat('#ffffff', .2)]);
item('clay', `for(int i=0;i<4;i++){ float f=float(i); vec3 q=p-(i<3?vec3(cos(f*2.09+.5)*.46,-.38,sin(f*2.09+.5)*.46):vec3(0,.28,0)); q.xz*=rot(f*.9); s(el(q+fbm(q*3.)*.06,vec3(.46,.35,.42)),.03,i%2); }`, [mat('#b9654a', .55, 0, 0, 0), mat('#a85a44', .5, 0, 0, 0)]);
item('coal', `a(rock(p,5.,.72),0); a(rock(p-vec3(.5,-.35,.3),9.,.38),0); a(rock(p-vec3(-.55,-.4,.25),12.,.33),0);`, [mat('#1d1f26', .32, 0, 0, 1, .55)]);
const clusterMap = `a(rock(p+vec3(0,.72,0),3.,.55),0); for(int i=0;i<7;i++){ float f=float(i); vec3 q=p+vec3(0,.55,0); q.xz*=rot(f*2.4); q.xy*=rot(i==0?0.:.35+.35*h1(f)); a(cry(q-vec3(0,.42+.25*h1(f+3.)*(i==0?2.6:1.),0),i==0?.95:.5+.3*h1(f+1.),i==0?.27:.15+.07*h1(f+5.)),1); }`;
item('quartz', clusterMap, [stoneOf('#6d687c'), mat('#e9f2ff', .08, .1, .12)]);
item('sulfur', clusterMap, [stoneOf('#5c4a3c'), mat('#f2cf3a', .3, 0, .1)], { seed: 3 });
item('exo', clusterMap, [stoneOf('#241f38'), mat('#b06bff', .1, .1, 1.1)], { seed: 7 });
item('biomass', `for(int i=0;i<9;i++){ float f=float(i); vec3 q=p+vec3(0,.6,0); q.xz*=rot(f*.7+.3); q.xy*=rot(.2+.62*h1(f)); q.x-=.1; a(el(q-vec3(0,.72,0),vec3(.2,.72,.05)),i%3); } a(el(p+vec3(0,.62,0),vec3(.4,.24,.4)),3);`, [bioOf('#3fae7a'), bioOf('#7fd06a'), bioOf('#2a8f86'), bioOf('#a5683c')]);
item('spore', `a(sp(p,.62),0); for(int i=0;i<26;i++){ float f=float(i)+.5, y=1.-f/13., r=sqrt(1.-y*y), an=f*2.4; a(cone(p,vec3(cos(an)*r,y,sin(an)*r)*.55,vec3(cos(an)*r,y,sin(an)*r)*.95,.1,.03),1); }`, [bioOf('#b8508a', .3), bioOf('#ffc070', .9)]);

// ---------- Kapsle s kapalinou a plynem ----------
const capsuleMap = `p.xy*=rot(-.35); a(cy(p,.5,.42,.1),0); a(cy(p-vec3(0,.62,0),.14,.47,.06),1); a(cy(p+vec3(0,.62,0),.14,.47,.06),1); a(cy(p-vec3(0,.84,0),.1,.2,.04),2); a(to(p-vec3(0,.44,0),.46,.035),2); a(to(p+vec3(0,.44,0),.46,.035),2); for(int i=0;i<4;i++){ vec3 q=p; q.xz*=rot(float(i)*1.571+.4); a(ca(q,vec3(.45,-.5,0),vec3(.45,.5,0),.04),2); }`;
for (const [k, c, g] of [['water', '#3aa0e8', .35], ['methane', '#e87bb0', .5], ['oxygen', '#bfe9ff', .45], ['acid', '#a8e63c', .7], ['helium', '#ffd86a', 1], ['fuel', '#ff6a2c', .8], ['plasma', '#c86bff', 2]]) item(k, capsuleMap, [mat(c, .06, .05, g), metalOf('#4a5568', .35), metalOf('#c9ced6', .2)]);

// ---------- Polotovary ----------
const barMap = `for(int i=0;i<3;i++){ vec3 q=p-(i==0?vec3(-.02,-.42,.34):i==1?vec3(-.02,-.42,-.38):vec3(0,.12,0)); q.xz*=rot(i==2?.12:-.04); float k=1.-(q.y+.24)*.42; vec3 b=vec3(q.x/k,q.y,q.z/k); a(bx(b,vec3(.84,.24,.33),.06)*.8,0); c(bx(b-vec3(0,.25,0),vec3(.56,.05,.16),.04)*.8,1); }`;
for (const k in METALS) item('in_' + k, barMap, [k === 'hs' ? mat('#ffb070', .16, 1, .35, 2) : metalOf(METALS[k], .22), k === 'hs' ? mat('#7ff0e0', .3, 0, 1.4) : metalOf(METALS[k], .42)]);
const plateMap = `for(int i=0;i<2;i++){ vec3 q=p-vec3(i==0?.14:-.12,i==0?-.3:.06,i==0?-.12:.14); q.xz*=rot(i==0?-.15:.12); a(bx(q,vec3(.8,.075,.8),.05),0); for(int j=0;j<4;j++){ vec3 w=q; w.xz*=rot(float(j)*1.5708); a(cy(w-vec3(.63,.09,.63),.045,.08,.02),1); } a(bx(q-vec3(0,.08,0),vec3(.42,.02,.42),.02),1); }`;
for (const k of ['cu', 'bz', 'fe', 'st', 'ti', 'w', 'hs']) item('pl_' + k, plateMap, [k === 'hs' ? mat('#ffb070', .16, 1, .25, 2) : metalOf(METALS[k], .26), metalOf(METALS[k], .14)]);
const gearMap = `p.yz*=rot(-.5); a(gear(p,.92,.17,11.),0); c(cy(p-vec3(0,.2,0),.12,.62,.03),0); c(cy(p+vec3(0,.2,0),.12,.62,.03),0); a(cy(p,.24,.3,.04),1); c(cy(p,.5,.14,.0),0); for(int i=0;i<5;i++){ vec3 q=p; q.xz*=rot(float(i)*1.2566); a(bx(q-vec3(.45,0,0),vec3(.22,.1,.08),.03),1); }`;
for (const k of ['bz', 'fe', 'st', 'ti']) item('ge_' + k, gearMap, [metalOf(METALS[k], .25), metalOf(METALS[k], .4)]);
item('wire', `p.xy*=rot(.35); for(int i=0;i<9;i++) a(to(p-vec3(0,-.4+float(i)*.1,0),.52,.062),0); a(cy(p-vec3(0,.52,0),.05,.78,.03),1); a(cy(p+vec3(0,.52,0),.05,.78,.03),1); a(cy(p,.6,.36,.02),1); c(cy(p,.9,.2,0.),1); a(ca(p,vec3(.5,.35,.2),vec3(.95,.62,.4),.05),0);`, [metalOf('#e8833f', .2), mat('#33404f', .45, .3)]);
item('cable', `for(int i=0;i<4;i++){ vec3 q=p-vec3(0,-.36+float(i)*.2,0); q.xy*=rot(.06*sin(float(i)*2.)); a(to(q,.62,.115),i==3?1:0); } a(ca(p,vec3(.55,.25,.3),vec3(.95,.55,.55),.115),1); a(ca(p,vec3(.95,.55,.55),vec3(1.04,.62,.6),.06),2); for(int i=0;i<3;i++){ vec3 q=p; q.xz*=rot(float(i)*2.09+.6); a(bx(q-vec3(.62,0,0),vec3(.17,.5,.06),.03),3); }`, [mat('#2c3340', .5), mat('#ff7a4d', .45), metalOf('#e8833f', .2), mat('#d9d3c4', .5)]);
item('pipe', `for(int i=0;i<3;i++){ vec3 q=p-(i==0?vec3(0,-.4,.32):i==1?vec3(0,-.4,-.32):vec3(0,.14,0)); a(cx(q,.88,.3,.03),0); c(cx(q,1.,.21,0.),1); a(cx(q-vec3(.72,0,0),.1,.345,.03),1); a(cx(q+vec3(.72,0,0),.1,.345,.03),1); }`, [metalOf('#8fa3b8', .22), metalOf('#5d6f84', .35)]);
item('glass', `for(int i=0;i<3;i++){ vec3 q=p-vec3(float(i)*.2-.2,0,.28-float(i)*.28); q.xz*=rot(.12); a(bx(q,vec3(.68,.82,.035),.03),i); }`, [glassOf('#8fd8e8'), glassOf('#74c4dc'), glassOf('#5cb0d0')]);
item('wafer', `p.yz*=rot(-.55); a(cy(p,.05,.92,.02),0); vec2 g=abs(fract(p.xz*4.)-.5); a(max(max(g.x,g.y)/4.-.105,max(abs(p.y-.05)-.02,length(p.xz)-.82)),1); a(cy(p+vec3(0,.1,0),.05,.96,.03),2);`, [mat('#5a6fb0', .12, .7), mat('#9fb4ff', .1, .9, .08), mat('#d8dce6', .4)]);
item('plastic', `for(int i=0;i<4;i++){ vec3 q=p-vec3(sin(float(i)*2.)*.06,-.42+float(i)*.26,cos(float(i)*3.)*.05); q.xz*=rot(sin(float(i)*5.)*.12); a(bx(q,vec3(.78,.1,.6),.08),i%2); }`, [mat('#f4efe4', .3), mat('#ff9a6a', .3)]);
item('resin', `a(el(p+vec3(0,.12,0),vec3(.72,.6,.68)),0); s(sp(p-vec3(-.1,.42,0),.32),.3,0); s(sp(p-vec3(.52,-.4,.3),.24),.18,0); a(sp(p-vec3(.1,-.1,.1),.2),1);`, [mat('#f2a03a', .06, .05, .3), bioOf('#7a4a20')]);
item('ceramic', `for(int i=0;i<4;i++){ float f=float(i); vec3 q=p-vec3(mod(f,2.)*.8-.4,f<2.?-.3:.3,f<2.?.15:-.15); a(hx(q.xzy,.16,.42)-.03,i==1?1:0); }`, [mat('#efe6d6', .4), mat('#c9684a', .45)]);

// ---------- Elektronika ----------
const boardMap = (n, extra) => `p.yz*=rot(-.12); a(bx(p,vec3(.86,.06,.86),.04),0); vec2 g=p.xz; float t=min(abs(fract(g.x*3.+.5)-.5),abs(fract((g.x+g.y)*2.+.5)-.5)*.8); a(max(t/3.-.012,max(abs(p.y-.065)-.012,max(abs(p.x),abs(p.z))-.78)),1);
 a(bx(p-vec3(-.12,.16,.08),vec3(.34,.1,.34),.03),2); a(bx(p-vec3(-.12,.27,.08),vec3(.2,.02,.2),.01),3); for(int i=0;i<${n};i++){ float f=float(i); a(cy(p-vec3(.58,.17,-.6+f*.3),.12,.09,.02),4); } for(int i=0;i<7;i++){ a(bx(p-vec3(-.54+float(i)*.14,.08,.86),vec3(.04,.03,.08),.01),1); } ${extra}`;
item('chip1', boardMap(3, ''), [mat('#2f7d5b', .35), metalOf('#ffcf70', .2), mat('#23262e', .4), mat('#7ff0c0', .4, 0, .7), metalOf('#d8743a', .3)]);
item('chip2', boardMap(4, `a(bx(p-vec3(-.12,.14,-.55),vec3(.32,.08,.14),.02),2); a(bx(p-vec3(-.6,.12,-.1),vec3(.1,.06,.3),.02),4);`), [mat('#25589a', .35), metalOf('#ffcf70', .2), mat('#1d212b', .35), mat('#6fd0ff', .4, 0, 1), metalOf('#d3dce2', .25)]);
item('chip3', boardMap(5, `a(bx(p-vec3(-.12,.14,-.55),vec3(.4,.08,.16),.02),2); a(bx(p-vec3(-.12,.23,-.55),vec3(.32,.015,.07),.01),3); a(to(p-vec3(-.12,.28,.08),.26,.04),1);`), [mat('#6a2f8f', .3), metalOf('#ffd890', .15), mat('#17141f', .3), mat('#ff8fe0', .4, 0, 1.5), metalOf('#e4ede4', .15)]);
item('chip4', boardMap(5, `a(cy(p-vec3(-.12,.36,.08),.1,.3,.04),4); a(sp(p-vec3(-.12,.62,.08),.24),3); a(to(p-vec3(-.12,.62,.08),.36,.03),1);`), [mat('#1a2136', .25, .4), metalOf('#ffb070', .12), mat('#2a3350', .3, .5), mat('#8ff5ff', .2, 0, 2.4), metalOf('#ffb070', .2)]);
item('motor', `p.xz*=rot(-.3); a(cx(p,.52,.56,.06),0); for(int i=0;i<12;i++){ vec3 q=p; q.yz*=rot(float(i)*.5236); a(bx(q-vec3(0,.57,0),vec3(.4,.07,.04),.02),0); } a(cx(p-vec3(.6,0,0),.1,.5,.04),1); a(cx(p+vec3(.6,0,0),.12,.52,.04),1); a(cx(p-vec3(.86,0,0),.24,.12,.02),2); a(bx(p-vec3(0,.62,0),vec3(.22,.12,.2),.04),3); a(bx(p+vec3(0,.62,0),vec3(.5,.08,.42),.03),1);`, [mat('#e0703c', .4, .2), metalOf('#5b6778', .3), metalOf('#dfe4ea', .12), mat('#262c38', .4)]);
item('coil', `p.xy*=rot(.3); for(int i=0;i<10;i++) a(to(p-vec3(0,-.5+float(i)*.11,0),.5,.066),0); a(cy(p,.78,.3,.05),1); a(cy(p-vec3(0,.7,0),.08,.7,.04),2); a(cy(p+vec3(0,.7,0),.08,.7,.04),2); a(sp(p-vec3(0,.9,0),.13),3);`, [metalOf('#ff9a50', .15), metalOf('#69788c', .3), mat('#2c3545', .35, .5), mat('#6fd0ff', .3, 0, 2)]);
item('lens', `p.yz*=rot(-.6); p.xy*=rot(.2); a(max(sp(p-vec3(0,.9,0),1.12),sp(p+vec3(0,.9,0),1.12)),0); a(to(p,.72,.11),1); for(int i=0;i<6;i++){ vec3 q=p; q.xz*=rot(float(i)*1.047); a(cy(q-vec3(.74,.1,0),.05,.06,.02),2); }`, [glassOf('#7fd8ff'), metalOf('#c08a35', .25), metalOf('#eef2f6', .15)]);
item('cell', `a(bx(p+vec3(0,.05,0),vec3(.46,.68,.46),.12),0); a(cy(p-vec3(0,.7,0),.08,.3,.03),1); a(cy(p-vec3(0,.82,0),.07,.15,.03),1); a(bx(p-vec3(0,-.05,.44),vec3(.28,.42,.05),.03),2); for(int i=0;i<3;i++) a(bx(p-vec3(0,-.32+float(i)*.27,.48),vec3(.2,.09,.04),.02),3); a(bx(p-vec3(.44,-.05,0),vec3(.05,.42,.28),.03),2);`, [mat('#38506e', .35, .5), metalOf('#d8dde4', .2), mat('#161c28', .4), mat('#7ff0a0', .4, 0, 1.6)]);
item('emitter', `p.xz*=rot(-.5); a(cx(p+vec3(.25,0,0),.5,.44,.08),0); a(cone(p,vec3(.2,0,0),vec3(.72,0,0),.4,.24),1); a(cx(p-vec3(.8,0,0),.09,.27,.03),2); a(sp(p-vec3(.86,0,0),.19),3); for(int i=0;i<4;i++) a(tx(p-vec3(-.55+float(i)*.18,0,0),.46,.035),2); a(bx(p-vec3(-.25,-.52,0),vec3(.24,.18,.12),.05),0);`, [mat('#e8e2d4', .35), metalOf('#4d5a6e', .3), metalOf('#c08a35', .2), mat('#ff5a6a', .3, 0, 2.6)]);
item('shield', `p.yz*=rot(-.25); float d=el(p,vec3(.86,.95,.4)); a(max(d,-(p.z+.02)),0); vec2 g=p.xy*3.2; g.x+=mod(floor(g.y),2.)*.5; vec2 k=abs(fract(g)-.5); if(d<.02&&max(k.x,k.y)>.45) a(d+.02,1); a(max(abs(d)-.05,abs(p.z)-.06),1);`, [mat('#2d2a30', .75, 0, 0, 1, .3), metalOf('#d07040', .3)]);
item('frame', `for(int i=0;i<2;i++) for(int j=0;j<2;j++){ vec2 k=vec2(float(i)*2.-1.,float(j)*2.-1.)*.62; a(bx(p-vec3(k.x,0,k.y),vec3(.11,.74,.11),.03),0); a(bx(p-vec3(0,k.x,k.y),vec3(.74,.11,.11),.03),0); a(bx(p-vec3(k.x,k.y,0),vec3(.11,.11,.74),.03),0); } vec3 q=abs(p); a(bx(q-vec3(.62,.62,.62),vec3(.17),.05),1); a(sp(p,.24),2);`, [metalOf('#8296ad', .28), metalOf('#ff8a50', .3), mat('#6fe0d0', .3, 0, 1)]);

// ---------- Výzkumné vzorky ----------
const flaskMap = `float r=mix(.72,.2,smoothstep(-.62,.38,p.y)); float d=max(length(p.xz)-r,abs(p.y+.02)-.66); a(d*.7-.03,0); a(cy(p-vec3(0,.72,0),.16,.2,.03),1); a(to(p-vec3(0,.86,0),.21,.05),2); a(to(p-vec3(0,-.64,0),.68,.05),2); for(int i=0;i<5;i++){ float f=float(i); a(sp(p-vec3(cos(f*2.4)*.34,-.42+.16*f,sin(f*2.4)*.34+.28),.05+.02*h1(f)),3); }`;
[['sci1', '#ff6a50'], ['sci2', '#5fd07a'], ['sci3', '#4aa8ff'], ['sci4', '#ffc23c'], ['sci5', '#c070ff']].forEach(([k, c]) => item(k, flaskMap, [mat(c, .05, .05, .55), glassOf('#d8eef4'), metalOf('#c9ced6', .2), mat('#ffffff', .2, 0, 1.2)]));

// ---------- Výstroj a zásoby ----------
item('medkit', `a(bx(p,vec3(.82,.6,.46),.14),0); a(bx(p-vec3(0,0,.46),vec3(.34,.11,.04),.02),1); a(bx(p-vec3(0,0,.46),vec3(.11,.34,.04),.02),1); a(bx(p-vec3(0,.02,0),vec3(.85,.035,.49),.02),2); a(max(tz(p-vec3(0,.62,0),.24,.06),-(p.y-.6)),2);`, [mat('#f2ece0', .35), mat('#ff5a50', .4, 0, .4), mat('#46546a', .4, .4)]);
item('stim', `p.xy*=rot(-.7); a(cy(p,.5,.24,.04),0); a(cy(p+vec3(0,.58,0),.1,.28,.03),1); a(cy(p-vec3(0,.56,0),.08,.27,.03),1); a(cy(p-vec3(0,.78,0),.18,.05,.01),2); a(cy(p+vec3(0,.78,0),.14,.1,.03),2); a(cy(p+vec3(0,.94,0),.04,.22,.02),1);`, [mat('#ffb03c', .08, 0, .9), mat('#2f3b4e', .4, .5), metalOf('#e6eaf0', .1)]);
const drillItem = `p.xz*=rot(-.45); p.xy*=rot(.25); a(bx(p+vec3(.32,0,0),vec3(.4,.27,.24),.1),0); a(bx(p-vec3(-.45,-.42,0),vec3(.12,.27,.12),.05),1); a(cx(p-vec3(.2,0,0),.14,.3,.04),1); for(int i=0;i<3;i++) a(cone(p,vec3(.32,cos(float(i)*2.09)*.17,sin(float(i)*2.09)*.17),vec3(.92,cos(float(i)*2.09)*.06,sin(float(i)*2.09)*.06),.09,.04),2); a(sp(p-vec3(.93,0,0),.1),3); a(bx(p-vec3(-.32,.3,0),vec3(.24,.05,.1),.03),3);`;
item('drill1', drillItem, [mat('#ff8a4d', .4), mat('#2f3b4e', .4, .5), metalOf('#d8dde4', .2), mat('#ffd070', .3, 0, 2)]);
item('drill2', drillItem, [mat('#4a9ad8', .35), mat('#26303f', .4, .5), metalOf('#b7a3d6', .15), mat('#6fe8ff', .3, 0, 2.6)]);
item('drill3', drillItem, [mat('#f0e6d6', .3), mat('#5a2a70', .35, .5), metalOf('#ffb070', .12), mat('#d88aff', .3, 0, 3)]);
const gunItem = `p.xz*=rot(-.45); p.xy*=rot(.2); a(bx(p+vec3(.18,-.06,0),vec3(.52,.2,.17),.08),0); a(cx(p-vec3(.55,.08,0),.38,.11,.03),1); a(cx(p-vec3(.9,.08,0),.07,.15,.02),1); a(bx(p-vec3(-.38,-.36,0),vec3(.12,.28,.11),.05),2); for(int i=0;i<3;i++) a(tx(p-vec3(.38+float(i)*.16,.08,0),.14,.035),3); a(bx(p-vec3(-.1,.3,0),vec3(.2,.05,.06),.02),1);`;
item('gun1', gunItem, [mat('#e8e2d4', .35), metalOf('#5b6778', .25), mat('#2f3440', .5), mat('#ff6a50', .3, 0, 2)]);
item('gun2', gunItem, [mat('#3a4763', .3, .4), metalOf('#c08a35', .2), mat('#20242e', .5), mat('#8ff5ff', .3, 0, 3)]);
const jetItem = `for(int i=0;i<2;i++){ float k=i==0?-.4:.4; a(cy(p-vec3(k,.08,0),.52,.28,.12),0); a(cone(p,vec3(k,-.42,0),vec3(k,-.74,0),.17,.29),1); a(cy(p-vec3(k,-.76,0),.03,.22,.01),3); } a(bx(p-vec3(0,.06,.06),vec3(.26,.42,.2),.08),2); a(cy((p-vec3(0,.18,.28)).xzy,.04,.13,.02),3);`;
item('jet2', jetItem, [mat('#ff8a4d', .35), metalOf('#4d5a6e', .25), mat('#e8e2d4', .35), mat('#6fe8ff', .3, 0, 2.4)]);
item('jet3', jetItem, [mat('#6a4aa0', .3, .3), metalOf('#ffb070', .2), mat('#26303f', .35), mat('#d88aff', .3, 0, 3)]);
const suitItem = `a(el(p-vec3(0,.2,0),vec3(.62,.62,.6)),0); a(max(el(p-vec3(0,.22,.1),vec3(.54,.44,.56)),-(p.z-.1)),1); a(to(p+vec3(0,.36,0),.46,.1),2); a(el(p+vec3(0,.72,0),vec3(.8,.34,.5)),0); a(cx(p-vec3(.62,.2,0),.08,.17,.03),2); a(cx(p+vec3(.62,-.2,0),.08,.17,.03),2); a(cy(p-vec3(.5,.7,0),.2,.02,.01),2); a(sp(p-vec3(.5,.92,0),.06),3);`;
item('suit2', suitItem, [mat('#f0e8da', .35), mat('#1b3a56', .05, .6, .1), mat('#ff7a4d', .4), mat('#7ff0c0', .3, 0, 2)]);
item('suit3', suitItem, [mat('#c9684a', .4), mat('#ffb03c', .05, .7, .25), mat('#3a2a2a', .5), mat('#ffd070', .3, 0, 2)]);
item('suit4', suitItem, [mat('#3a4a78', .3, .4), mat('#b06bff', .05, .5, .5), metalOf('#ffb070', .2), mat('#8ff5ff', .3, 0, 2.6)]);

// ---------- Nálezy ----------
item('relic', `p.xz*=rot(G0); a(bx(p,vec3(.5,.5,.5),.05),0); vec3 q=abs(p); a(max(max(max(q.x,q.y),q.z)-.53,-(max(min(q.x,q.y),max(min(q.y,q.z),min(q.x,q.z)))-.4)),1); a(to(p,.85,.045),2); q=p; q.xy*=rot(1.1); a(to(q,.95,.03),2);`.replace('G0', '.3'), [mat('#26233a', .3, .5), mat('#6fe8d8', .3, 0, 2.2), metalOf('#ffb070', .15)]);
item('datacore', `a(cry(p,.72,.42),0); a(to(p,.58,.07),1); a(to(p-vec3(0,.4,0),.42,.04),1); a(to(p+vec3(0,.4,0),.42,.04),1); for(int i=0;i<3;i++){ vec3 q=p; q.xz*=rot(float(i)*2.09); a(bx(q-vec3(.62,0,0),vec3(.07,.34,.09),.03),2); }`, [mat('#7ff5e6', .1, .1, 1.3), metalOf('#d8dde4', .2), mat('#26233a', .3, .5)]);
item('guardcore', `a(sp(p,.48),0); for(int i=0;i<3;i++){ vec3 q=p; q.xy*=rot(float(i)*1.047); q.yz*=rot(.5); a(to(q,.78,.06),1); } for(int i=0;i<12;i++){ float f=float(i)+.5, y=1.-f/6., r=sqrt(1.-y*y); vec3 n=vec3(cos(f*2.4)*r,y,sin(f*2.4)*r); a(cone(p,n*.4,n*.66,.12,.05),2); }`, [mat('#ff4a6a', .2, 0, 2.2), metalOf('#ffb070', .15), mat('#2a2438', .3, .6)]);
item('starframe', `for(int i=0;i<3;i++){ vec3 q=p; q.xz*=rot(float(i)*2.094); a(max(bx(q-vec3(.6,0,0),vec3(.1,.8,.18),.05),-sp(p,.56)),0); a(bx(q-vec3(.72,0,0),vec3(.05,.5,.08),.02),2); } a(max(to(p-vec3(0,.6,0),.55,.1),-1.),1); a(to(p+vec3(0,.6,0),.55,.1),1);`, [metalOf('#e8edf4', .2), metalOf('#ffb070', .15), mat('#7ff5e6', .3, 0, 2)]);
item('starlens', `a(max(sp(p-vec3(0,0,.7),1.05),sp(p+vec3(0,0,.7),1.05)),0); a(tz(p,.8,.1),1); a(tz(p,.96,.05),2); for(int i=0;i<8;i++){ vec3 q=p; q.xy*=rot(float(i)*.7854); a(bx(q-vec3(.88,0,0),vec3(.12,.06,.12),.03),1); }`, [mat('#ffd0ff', .04, .1, .8), metalOf('#ffb070', .15), mat('#8ff5ff', .3, 0, 2)]);
item('starcore', `a(sp(p,.5+.03*sin(p.x*20.)*sin(p.y*20.)*sin(p.z*20.)),0); for(int i=0;i<4;i++){ vec3 q=p; q.xz*=rot(float(i)*.785); q.xy*=rot(.5); a(tz(q,.82,.045),1); } a(cy(p-vec3(0,.86,0),.08,.24,.03),2); a(cy(p+vec3(0,.86,0),.08,.24,.03),2);`, [mat('#fff0b0', .3, 0, 3.2), metalOf('#ffb070', .12), metalOf('#5b6778', .25)]);
