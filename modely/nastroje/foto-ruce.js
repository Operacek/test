// Dlaně na držadle zblízka.
while(!window.ready) await slp(100); const C=document.createElement('canvas'),W=320,H=320,g=C.getContext('2d'); C.width=W*6; C.height=H*3; let k=0; const put=x=>{ g.drawImage(x,(k%6)*W,Math.floor(k/6)*H); k++; }; const base={sex:'m',sval:.1,hair:3,beard:1};
for(const t of [.1,.45,.75,1.2,1.6,2.1]) put(APP.shot({...base,weapon:'mec',move:'boj'},t,[.5,.1,1.7,.68],W,H,8));
for(const [w,side,t] of [['dlouhy','Right',.1],['dlouhy','Left',.1],['velky','Left',.1]]) for(const a of [.6,-.9]){ APP.near=p=>p.gripOf(side).at; put(APP.shot({...base,weapon:w,move:'boj'},t,[a,.15,.42,.5],W,H,8)); }
for(const [w,m,side,a] of [['mec','stoj','Right',-.9],['mec','stoj','Right',-2.2],['hul','stoj','Right',.3],['nic','stoj','Left',1.2],['nic','stoj','Left',.2],['mec','boj','Left',.8]]){ APP.near=p=>p.gripOf(side).at; put(APP.shot({...base,weapon:w,move:m},.3,[a,.1,.42,.5],W,H,8)); } await save('ruce.jpg',C);
