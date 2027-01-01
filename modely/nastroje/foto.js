// Vyfotí zadané okamžiky do jednoho obrázku. Příklad pro -Pre:
// window.STILL=1;window.NAME='foto';window.FN=4;window.FOTO=[[{sex:'m',weapon:'mec',move:'boj'},0.5,[.75,.05,3.3,.5]]];
// Každá položka je [vzhled a pohyb, čas, [úhel, sklon, vzdálenost, výška]].
while(!window.ready) await slp(100); while(!APP.all) await slp(100); const L=window.FOTO, W=window.FW||600, H=window.FH||760, N=window.FN||3, C=document.createElement('canvas'); C.width=W*N; C.height=H*Math.ceil(L.length/N); const g=C.getContext('2d'); for(let i=0;i<L.length;i++){ const [o,t,v]=L[i], x=APP.shot(o,t,v,W,H,window.FS||14); g.drawImage(x,(i%N)*W,Math.floor(i/N)*H); } await save(window.NAME+'.jpg',C);
