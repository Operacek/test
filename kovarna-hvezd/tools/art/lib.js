'use strict';
/**
 * Grafická dílna. Každý obrázek hry je 3D model popsaný vzdálenostní funkcí a vyrenderovaný
 * do vysokého rozlišení. Hra pak používá hotové obrázky, tady se jen vyrábějí (tools/bake.ps1).
 */
const GLSL_LIB = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uRes; uniform vec4 uView; uniform vec2 uAng; uniform int uPass; uniform vec4 uMat[12]; uniform vec4 uMat2[12]; uniform float uSeed;
out vec4 o;
float R; int M;
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float h1(float n){ return fract(sin(n*127.1+uSeed*3.7)*43758.5453); }
vec3 h3(float n){ return vec3(h1(n),h1(n+31.7),h1(n+77.3)); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); float n=i.x+i.y*57.+i.z*113.;
  #define H(k) fract(sin(k)*43758.5453)
  return mix(mix(mix(H(n),H(n+1.),f.x),mix(H(n+57.),H(n+58.),f.x),f.y),mix(mix(H(n+113.),H(n+114.),f.x),mix(H(n+170.),H(n+171.),f.x),f.y),f.z); }
float fbm(vec3 p){ return n3(p)*.5+n3(p*2.03)*.25+n3(p*4.1)*.125+n3(p*8.2)*.0625; }
float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float bx(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float cy(vec3 p,float h,float r,float e){ vec2 d=vec2(length(p.xz)-r+e,abs(p.y)-h+e); return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
float cx(vec3 p,float h,float r,float e){ return cy(p.yxz,h,r,e); }
float cz(vec3 p,float h,float r,float e){ return cy(p.xzy,h,r,e); }
float sp(vec3 p,float r){ return length(p)-r; }
float el(vec3 p,vec3 r){ float k=length(p/r); return k*(k-1.)/length(p/(r*r)); }
float to(vec3 p,float a,float r){ return length(vec2(length(p.xz)-a,p.y))-r; }
float tz(vec3 p,float a,float r){ return to(p.xzy,a,r); }
float tx(vec3 p,float a,float r){ return to(p.yxz,a,r); }
float ca(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a, d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r; }
float cone(vec3 p,vec3 a,vec3 b,float ra,float rb){ vec3 q=p-a, d=b-a; float t=clamp(dot(q,d)/dot(d,d),0.,1.); return (length(q-d*t)-mix(ra,rb,t))*.8; }
float hx(vec3 p,float h,float r){ vec3 q=abs(p); return max(q.y-h,max(q.x*.866+q.z*.5,q.z)-r); }
float gear(vec3 p,float r,float h,float n){ float a=atan(p.z,p.x), t=smoothstep(-.35,.35,cos(a*n)); float l=length(p.xz); float d=max(l-r*(.83+.17*t),abs(p.y)-h); return d*.7-.015; }
float rock(vec3 p,float s,float r){ float d=-1e3; for(int i=0;i<16;i++){ float f=float(i)+.5, y=1.-f/8., k=sqrt(1.-y*y); vec3 n=normalize(vec3(cos(f*2.4+s)*k,y,sin(f*2.4+s)*k)+(h3(f*3.1+s)-.5)*.55); d=smax(d,dot(p,n)-r*(.74+.26*h1(f+s*7.)),.05*r); } return d; }
float cry(vec3 p,float h,float r){ float d=hx(p,h,r); return max(d,dot(vec2(max(abs(p.x)*.866+abs(p.z)*.5,abs(p.z)),p.y),normalize(vec2(1.,.62)))-(h*.62*.5+r*.42)); }
void a(float d,int m){ if(d<R){ R=d; M=m; } }
void s(float d,float k,int m){ if(d<R) M=m; R=smin(R,d,k); }
void c(float d,int m){ if(-d>R){ R=-d; M=m; } }
void obj(vec3 p);
float map(vec3 p){ R=1e3; M=0; obj(p); return R; }
vec3 nor(vec3 p,float e){ vec2 k=vec2(1.,-1.); return normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e)); }
vec3 env(vec3 d,float r){ float up=d.y*.5+.5; vec3 e=mix(vec3(.17,.14,.15),vec3(.52,.58,.68),up);
  float w=mix(.05,.55,r); vec3 k=normalize(vec3(-.5,.75,.6)); e+=vec3(2.9,2.65,2.3)*smoothstep(1.-w*1.1-.12,1.-.05,dot(d,k))*mix(1.,.32,r);
  e+=vec3(1.1,.62,.38)*smoothstep(.75-w,1.,dot(d,normalize(vec3(.95,.1,.25))))*mix(.9,.3,r); e+=vec3(.25,.6,.75)*smoothstep(.7-w,1.,dot(d,normalize(vec3(-.9,-.15,-.1))))*.7; return e; }
float ggx(float nh,float a){ float d=nh*nh*(a*a-1.)+1.; return a*a/(3.14159*d*d); }
void main(){
  vec2 uv=(gl_FragCoord.xy/uRes*2.-1.); vec3 ro=vec3(uv.x*uView.x+uView.z,uv.y*uView.y+uView.w,0.);
  float cp=cos(uAng.y), spp=sin(uAng.y), cyw=cos(uAng.x), sy=sin(uAng.x);
  vec3 f=vec3(-sy*cp,-spp,-cyw*cp), r=vec3(cyw,0.,-sy), u=cross(r,f); vec3 P=r*ro.x+u*ro.y-f*uView.x*4.;
  float t=uView.x*1.5, e=uView.x*.0006; bool hit=false; for(int i=0;i<220;i++){ float d=map(P+f*t); if(d<e){ hit=true; break; } t+=d*.72; if(t>uView.x*7.) break; }
  if(!hit){ o=vec4(0.); return; }
  vec3 p=P+f*t, n=nor(p,uView.x*.0025); map(p); int m=M; vec4 A=uMat[m], B=uMat2[m]; // A: barva a drsnost, B: kov, záře, vzor, síla vzoru
  float q=1./uView.x; vec3 alb=A.rgb; float ro_=A.a, k=B.z;
  float f1=fbm(p*q*5.+3.), f2=fbm(p*q*22.+9.);
  if(k<.5){ alb*=.9+.2*f1; ro_=clamp(ro_+(f2-.45)*.25,.06,1.); }                                    // hladký povrch s jemným opotřebením
  else if(k<1.5){ alb*=.62+.75*f1; vec3 g=vec3(fbm(p*q*30.+vec3(.1,0,0)),fbm(p*q*30.+vec3(0,.1,5)),fbm(p*q*30.+vec3(3,0,.1)))-.45; n=normalize(n+g*B.w); ro_=clamp(ro_+(f2-.4)*.3,.1,1.); } // kámen
  else if(k<2.5){ float l=fbm(vec3(p.x*q*2.,p.y*q*70.,p.z*q*2.)); alb*=.86+.3*l; ro_=clamp(ro_+(l-.45)*.35,.06,1.); }   // broušený kov
  else { float v=fbm(p*q*9.+f1*3.); alb=mix(alb,alb*vec3(1.35,1.12,.8),smoothstep(.35,.6,v)); alb*=.8+.4*f2; n=normalize(n+(vec3(n3(p*q*40.),n3(p*q*40.+7.),n3(p*q*40.+19.))-.5)*B.w); } // živé
  float cv=clamp(map(p+n*uView.x*.02)/(uView.x*.02),0.,1.5), wear=smoothstep(1.02,1.22,cv); if(B.x>.5&&B.y<.1){ alb=mix(alb,alb*1.5+.04,wear*.7); ro_=mix(ro_,ro_*.6,wear); }
  float ao=0., w=1.; for(int i=1;i<7;i++){ float d=float(i)*uView.x*.035; ao+=w*clamp((d-map(p+n*d))/d,0.,1.); w*=.72; } ao=clamp(1.-ao*.42,0.08,1.);
  if(uPass==1){ vec3 vn=vec3(dot(n,r),dot(n,u),dot(n,-f)); float em=clamp(B.y*.5,0.,1.); o=vec4(vn.xy*.5+.5,em,1.); return; }
  vec3 V=-f, L=normalize(vec3(-.5,.75,.6)), Hv=normalize(L+V); float sh=1., tt=uView.x*.03; for(int i=0;i<40;i++){ float d=map(p+n*uView.x*.01+L*tt); sh=min(sh,9.*d/tt); tt+=clamp(d,uView.x*.012,uView.x*.2); if(sh<.01||tt>uView.x*3.) break; } sh=clamp(sh,0.,1.);
  float nl=max(dot(n,L),0.), nv=max(dot(n,V),.02), nh=max(dot(n,Hv),0.); vec3 F0=mix(vec3(.045),alb,B.x), F=F0+(1.-F0)*pow(1.-nv,5.)*(1.-ro_*.7);
  vec3 dif=alb*(1.-B.x), C=dif*(nl*sh*vec3(2.1,1.95,1.75)+env(n,1.)*ao*1.15); C+=F*env(reflect(-V,n),ro_)*mix(ao,1.,.25)*1.25; C+=F*min(ggx(nh,max(ro_*ro_,.02))*.25,9.)*nl*sh*2.;
  C+=dif*pow(clamp(1.-nv,0.,1.),3.)*vec3(.35,.5,.6)*ao; C=mix(C,C*.35,clamp(B.y*.5,0.,.8)); C+=alb*(B.y<1.?B.y*.8:.65+B.y*.16);
  if(k>2.5) C+=alb*alb*vec3(1.1,.8,.5)*.25*(1.-nl)*ao;
  C*=1.05; C=(C*(2.51*C+.03))/(C*(2.43*C+.59)+.14); o=vec4(pow(clamp(C,0.,1.),vec3(1./2.2)),1.);
}
`;

const hex = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
/** Materiál: barva, drsnost, kov, záře, vzor (0 hladký, 1 kámen, 2 broušený kov, 3 živý), síla vzoru. */
const mat = (color, rough = .5, metal = 0, glow = 0, kind = 0, bump = .5) => ({ a: [...hex(color), rough], b: [metal, glow, kind, bump] });
const metalOf = (color, rough = .28) => mat(color, rough, 1, 0, 2);
const lightOf = (color, power = 2) => mat(color, .4, 0, power);
const stoneOf = (color, bump = .9) => mat(color, .85, 0, 0, 1, bump);
const bioOf = (color, glow = 0) => mat(color, .5, 0, glow, 3, .35);
const glassOf = color => mat(color, .05, .15, .22);

const Bake = {
  /** Dřívější arch. Hotové modely se z něj převezmou, renderují se jen nové. S ?vse=1 se udělá všechno znovu. */
  async old(file, name) { if (new URLSearchParams(location.search).has('vse')) return null; const r = await fetch('/' + file); return r.ok ? new Function(await r.text() + `;return ${name};`)() : null; },
  image: src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = '/' + src; }),
  start() {
    this.canvas = document.createElement('canvas');
    this.gl = this.canvas.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false });
    const { gl } = this;
    this.vao = gl.createVertexArray();
  },
  /** Založí překlad programu, ale nečeká na něj. */
  begin(body) {
    const { gl } = this, p = gl.createProgram();
    p.shaders = [[gl.VERTEX_SHADER, `#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`], [gl.FRAGMENT_SHADER, GLSL_LIB + `void obj(vec3 p){ ${body} }`]].map(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; });
    gl.linkProgram(p);
    return p;
  },
  /** Přeloží modely souběžně na více jádrech. Stejný tvar s jinými barvami se překládá jednou. */
  async prepare(defs) {
    const { gl } = this, ext = gl.getExtension('KHR_parallel_shader_compile'), shared = this.shared ||= new Map(), waiting = [];
    for (const def of defs) { if (!shared.has(def.map)) { shared.set(def.map, this.begin(def.map)); waiting.push(def); } def.program = shared.get(def.map); }
    while (ext && waiting.some(def => !gl.getProgramParameter(def.program, ext.COMPLETION_STATUS_KHR))) await new Promise(resolve => setTimeout(resolve, 30));
    for (const def of waiting) if (!gl.getProgramParameter(def.program, gl.LINK_STATUS)) throw new Error((def.name || '') + ' ' + def.program.shaders.map(x => gl.getShaderInfoLog(x)).join(' ').slice(0, 400) + gl.getProgramInfoLog(def.program));
  },  /** @returns plátno s obrázkem; `pass` 1 = směr povrchu a záře */
  render(def, w, h, pass = 0, over = 3) {
    const { gl, canvas } = this, W = w * over, H = h * over;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const p = def.program, at = n => gl.getUniformLocation(p, n);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(p);
    gl.bindVertexArray(this.vao);
    const A = new Float32Array(48), B = new Float32Array(48);
    def.mats.forEach((m, i) => { A.set(m.a, i * 4); B.set(m.b, i * 4); });
    gl.uniform4fv(at('uMat'), A); gl.uniform4fv(at('uMat2'), B);
    const [vx, vy, ox = 0, oy = 0] = def.view;
    gl.uniform2f(at('uRes'), W, H); gl.uniform4f(at('uView'), vx, vy, ox, oy); gl.uniform2f(at('uAng'), ...(def.ang || [0, .14])); gl.uniform1i(at('uPass'), pass); gl.uniform1f(at('uSeed'), def.seed || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    let from = canvas, size = [W, H];
    while (size[0] > w) { // zmenšování po polovinách drží hrany čisté
      const next = [Math.max(w, size[0] / 2), Math.max(h, size[1] / 2)].map(Math.round), step = document.createElement('canvas');
      [step.width, step.height] = next;
      const c = step.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(from, 0, 0, ...next);
      from = step; size = next;
    }
    return from;
  },
};
