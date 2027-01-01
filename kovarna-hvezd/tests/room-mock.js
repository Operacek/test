if (new URLSearchParams(location.search).get('mistnost')) (() => { // napodobenina přenosu stránky na claude.ai: sdílený objekt do 4 KiB, 30x za vteřinu
  const me = Math.random().toString(36).slice(2, 18); let sent = 0; window.prenos = () => sent;
  const make = name => { const bus = new BroadcastChannel('m-' + name), all = new Map([[me, { peer: me, sameTab: true, isMe: true, kind: 'viewer', presence: {} }]]), subs = new Set(); let dirty = false;
    const tell = (left = []) => { const peers = [...all.values()]; subs.forEach(f => f({ peers, joined: [], left, updated: [] })); };
    const push = () => bus.postMessage({ peer: me, text: JSON.stringify(all.get(me).presence) });
    bus.onmessage = ({ data }) => { if (data.ask) return push(); if (data.bye) { const p = all.get(data.peer); all.delete(data.peer); if (p) tell([p]); return; } all.set(data.peer, { peer: data.peer, sameTab: false, isMe: false, kind: 'viewer', presence: JSON.parse(data.text) }); tell(); };
    bus.postMessage({ ask: 1 }); setInterval(() => { if (dirty) { dirty = false; setTimeout(push, 40); } }, 33); addEventListener('pagehide', () => bus.postMessage({ peer: me, bye: 1 }));
    return { join: async n => make(n), peers: () => [...all.values()], onPeers: f => { subs.add(f); setTimeout(tell, 0); return () => subs.delete(f); }, onConnection: f => { setTimeout(() => f(true), 0); return () => { }; }, leave: async () => bus.postMessage({ peer: me, bye: 1 }),
      presence: async patch => { const next = { ...all.get(me).presence, ...patch }; for (const k in next) if (next[k] === null) delete next[k]; const n = new TextEncoder().encode(JSON.stringify(next)).length; if (n > 4096) throw Object.assign(new Error('moc velké ' + n), { code: 'invalid_argument' }); sent += n; all.set(me, { ...all.get(me), presence: next }); dirty = true; } }; };
  const lobby = make('lobby'); window.claude = { use: async name => (name === 'room' ? lobby : null) };
})();