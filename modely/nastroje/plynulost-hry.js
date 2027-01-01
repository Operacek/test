// Změří ve hře, jestli tělo mezi dvěma snímky (1/60 s) neposkočí: největší otočení kosti a největší posun pánve. Nic nekreslí.
while(!Game.isReady) await slp(50); window.requestAnimationFrame=()=>0; Main.isSure=true; await Main.fresh(); Clicks.pick(0); await Postavy.load(); UI.close();
const q=Game.player, BIG=/Hips|Spine|Neck|Head$|Arm$|UpLeg|Leg$|Foot$/; let old=null, worst={}, tag='';
const note=(k,v,n)=>{ const a=worst[tag]||(worst[tag]={}); if(!(a[k]?.[0]>v)) a[k]=[+v.toFixed(2),n,+T.toFixed(2)]; }; let T=0;
const step=()=>{ Game.old=null; Game.step(1/60); Gfx.fxN=0; for(const k in Gfx.live) Gfx.live[k].n=0; Postavy.list=[]; Hero.draw(1/60); const b=Postavy.me.names; const now={G:b.G.map(a=>[...a]),h:[...b.Q[0]]}; if(old) { b.names.forEach((n,i)=>{ if(BIG.test(n)){ const d=Math.min(1,Math.abs(old.G[i].reduce((s,v,j)=>s+v*now.G[i][j],0))); note('kost',2*Math.acos(d),n); } }); note('panev',Math.hypot(...now.h.map((v,i)=>v-old.h[i]))*100,'cm'); } old=now; T+=1/60; };
const go=(name,sec,keys,f)=>{ tag=name; T=0; Game.keys={...keys}; f?.(); for(let i=0;i<sec*60;i++) step(); Game.mouse.l=false; };
const rest=()=>{ const k=Game.keys; Game.keys={}; while(Hero.v.dodge<1) Hero.step(Game.world,q,1/60); Game.keys=k; };
for(const [cls,w] of [[0,'mec'],[0,'kladivo'],[1,'velky'],[1,'dlouhy'],[1,'luk'],[2,'hul']]){ if(Hero.v.class!==cls) Hero.begin(cls,'Test'); Hero.look={...LOOK0,weapon:w}; q.x=20; q.z=14; q.y=Game.world.height(20,14); q.yaw=0; old=null; tag=w+' klid'; go(w+' klid',.5,{});
  go(w+' rozbeh',.7,{f:1}); go(w+' obrat',.6,{b:1}); rest(); old=null; go(w+' kotoul',.9,{f:1},()=>Hero.dodge()); rest(); old=null; go(w+' vzad',.9,{},()=>Hero.dodge()); go(w+' utok',2.2,{},()=>{Game.mouse.l=true;}); go(w+' utok stranou',1.6,{r:1},()=>{Game.mouse.l=true;}); go(w+' utok zpet',1.2,{b:1},()=>{Game.mouse.l=true;}); go(w+' skok',1.3,{f:1,jump:1},()=>{ step(); Game.keys.jump=0; }); go(w+' stop',.6,{}); }
for(const k in worst) await say(k.padEnd(22)+' kost '+worst[k].kost.join(' ')+' | panev '+worst[k].panev.join(' '));
await say('chyb '+(Game.errors||0));
