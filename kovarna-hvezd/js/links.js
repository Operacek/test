'use strict';
/**
 * Spojení mezi hráči. Hostitel je střed hvězdy, ostatní jsou spojení jen s ním.
 * Žádná cesta nepotřebuje otevřený port ani veřejnou IP adresu:
 *   RoomLink   stránka na claude.ai, přenáší ji sama stránka (jen přihlášení, kterým je sdílená),
 *   RtcLink    kdekoli jinde: přímé šifrované spojení WebRTC. Prohlížeče se najdou přes
 *              veřejné zprostředkovatele, herní data už jdou přímo mezi hráči,
 *   LocalLink  dvě okna stejného prohlížeče, používají ho testy.
 *
 * Společné rozhraní: open(), send(to, zpráva) spolehlivě a v pořadí (to = null všem), state(data) jen
 * nejnovější stav, drop(id), close(). Zpět volá onJoin(id), onLeave(id), onMessage(id, z), onState(id, s), onEnd(důvod).
 */
class Link {
  constructor(code, isHost) {
    Object.assign(this, { code, isHost, isClosed: false, partial: new Map() });
    this.onJoin = this.onLeave = this.onMessage = this.onState = this.onEnd = () => { };
  }

  /** Rozdělí zprávu na kousky [pokračuje?, text], aby se vešla do limitu cesty. */
  split(message, size) {
    const text = JSON.stringify(message), pieces = [];
    for (let i = 0; i < text.length; i += size) pieces.push([i + size < text.length ? 1 : 0, text.slice(i, i + size)]);
    return pieces;
  }

  join(from, [hasMore, text]) {
    const whole = (this.partial.get(from) || '') + text;
    if (whole.length > 12e6) return this.drop(from);
    if (hasMore) { this.partial.set(from, whole); return; }
    this.partial.delete(from);
    let message;
    try { message = JSON.parse(whole); } catch { return; }
    this.onMessage(from, message);
  }

  end(reason) { if (this.isClosed) return; this.close(); this.onEnd(reason); }
}

// ---------- Stránka na claude.ai ----------
/**
 * Přenos stránky umí jen sdílet „přítomnost": jeden objekt do 4 KiB, který vidí všichni v místnosti.
 * Spolehlivé zprávy se proto číslují a zůstávají v objektu, dokud je druhá strana nepotvrdí.
 */
class RoomLink extends Link {
  static LIMIT = 3700;   // bajtů na celý objekt, s rezervou pod 4 KiB
  static PIECE = 900;
  static SILENCE = 9000; // kdo tak dlouho nepotvrzuje, brzdí ostatní, proto vypadne
  static service = undefined;

  /** Přenos stránky, nebo null, když se tenhle návštěvník připojit nemůže. */
  static async room() {
    if (this.service === undefined) this.service = window.claude?.use ? await Promise.race([window.claude.use('room').catch(() => null), new Promise(resolve => setTimeout(resolve, 20000, null))]) : null; // nepřihlášeným stránka odpovídá až po minutě
    return this.service;
  }

  every = 6; maxMobs = 22; maxTiles = 260; stateBytes = 2100; maxPlayers = 5;
  out = []; base = 0; peers = new Map(); hostId = null; latest = null;

  async open() {
    const lobby = await RoomLink.room();
    if (!lobby) throw new Error('signin');
    this.room = await lobby.join('kovarna-' + this.code);
    if (this.isClosed) return this.room.leave();
    await this.room.presence({ h: this.isHost ? 1 : 0 });
    this.stops = [
      this.room.onPeers(change => this.update(change), () => this.end('lost')),
      this.room.onConnection(isOn => { this.offSince = isOn ? 0 : performance.now(); }, () => { }),
    ];
    this.timer = setInterval(() => this.flush(), 65);
  }

  update({ peers, left }) {
    if (this.isClosed || !this.me()) return; // dokud stránka nesdělí vlastní označení, nejde poznat, co je pro nás
    for (const peer of left) this.forget(peer.peer);
    for (const peer of peers) {
      if (peer.sameTab || peer.kind !== 'viewer' || this.banned?.has(peer.peer)) continue;
      const data = peer.presence;
      if (data.h === undefined || (this.isHost ? data.h === 1 : data.h !== 1)) continue; // hosté se mezi sebou neposlouchají
      if (!this.isHost && this.hostId && this.hostId !== peer.peer) continue;
      let known = this.peers.get(peer.peer);
      if (!known) {
        known = { next: data.o ? data.o[0] : 0, acked: this.base, heard: performance.now() };
        this.peers.set(peer.peer, known);
        this.hostId ||= this.isHost ? null : peer.peer;
        this.onJoin(peer.peer);
      }
      if (known.data === data) continue;
      known.data = data;
      this.read(peer.peer, known, data);
      if (this.isClosed) return;
    }
  }

  read(id, known, data) {
    const ack = data.a && data.a[this.me()];
    if (Number.isInteger(ack) && ack > known.acked) { known.acked = ack; known.heard = performance.now(); }
    if (data.o) {
      const [first, frames] = data.o;
      if (first > known.next && data.a?.[this.me()] === undefined) known.next = first; // druhá strana o nás ještě neví, starší zprávy nám nepatří
      if (first > known.next) return this.isHost ? this.drop(id) : this.end('lost');
      for (let i = known.next - first; i < frames.length; i++) {
        known.next++;
        const [to, ...piece] = frames[i];
        if (!to || to === this.me()) this.join(id, piece);
        if (this.isClosed) return;
      }
      this.isDirty = true;
    }
    if (data.s !== undefined && data.s !== known.state) { known.state = data.s; try { this.onState(id, JSON.parse(data.s)); } catch (error) { console.warn(error); } }
  }

  me() { return this.myId ||= this.room.peers().find(p => p.sameTab)?.peer; }

  send(to, message) {
    if (!this.peers.size) return;
    for (const piece of this.split(message, RoomLink.PIECE)) this.out.push([to || '', ...piece]);
    this.isDirty = true;
  }
  state(data) { this.latest = JSON.stringify(data); this.isDirty = true; }
  backlog() { return this.out.length; }

  flush() {
    if (this.isClosed) return;
    const now = performance.now();
    if (this.offSince && now - this.offSince > 12000) return this.end('lost');
    let least = this.base + this.out.length;
    for (const [id, known] of [...this.peers]) {
      if (known.acked >= this.base + this.out.length) known.heard = now;
      else if (now - known.heard > RoomLink.SILENCE) { if (this.isHost) { this.drop(id); continue; } return this.end('lost'); }
      least = Math.min(least, known.acked);
    }
    if (least > this.base) { this.out.splice(0, least - this.base); this.base = least; this.isDirty = true; }
    if (!this.isDirty) return;
    this.isDirty = false;
    const acks = {}, frames = [], size = value => new TextEncoder().encode(JSON.stringify(value)).length;
    for (const [id, known] of this.peers) acks[id] = known.next;
    let room = RoomLink.LIMIT - size(acks) - (this.latest ? size(this.latest) : 0);
    for (const frame of this.out) { room -= size(frame) + 1; if (room < 0 && frames.length) break; frames.push(frame); if (room < 0) break; }
    const patch = { o: [this.base, frames], a: acks };
    if (this.latest) patch.s = room < 0 ? '0' : this.latest; // velký kousek dostane přednost před stavem
    this.room.presence(patch).catch(error => { console.warn('Přenos', error.code); this.isDirty = true; });
  }

  forget(id) {
    if (!this.peers.delete(id)) return;
    this.partial.delete(id);
    this.onLeave(id);
    if (!this.isHost) this.end('lost');
  }
  drop(id) { (this.banned ||= new Set()).add(id); this.forget(id); }

  close() {
    if (this.isClosed) return;
    this.isClosed = true;
    clearInterval(this.timer);
    this.stops?.forEach(stop => stop());
    this.room?.leave().catch(() => { });
  }
}

// ---------- Přímé spojení WebRTC ----------
/**
 * Seznámení dvou prohlížečů. Než se spojí napřímo, vymění si pár zpráv přes veřejné zprostředkovatele MQTT,
 * přes oba najednou, takže výpadek jednoho nevadí. Zprávy obsahují síťové adresy hráčů, proto jsou
 * zašifrované klíčem z kódu serveru: přečte je jen ten, kdo kód zná. Herní data tudy nechodí.
 */
class Rendezvous {
  static BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];

  constructor(code, id, onSignal) { Object.assign(this, { code, id, onSignal, sockets: new Set(), seen: new Set() }); }

  async open() {
    if (!window.crypto?.subtle) throw new Error('signal');
    const text = new TextEncoder(), base = await crypto.subtle.importKey('raw', text.encode(this.code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: text.encode('kovarna-hvezd'), iterations: 200000 }, base, 384));
    this.key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    this.topic = 'kovarna-hvezd/' + [...bits.slice(32)].map(b => b.toString(16).padStart(2, '0')).join('') + '/';
    await Promise.any(Rendezvous.BROKERS.map(url => this.connect(url))).catch(() => { throw new Error('signal'); });
  }

  static text(value) { const bytes = new TextEncoder().encode(value); return [bytes.length >> 8, bytes.length & 255, ...bytes]; }
  static packet(head, body) {
    const size = [];
    let rest = body.length;
    do { const part = rest % 128; rest = Math.floor(rest / 128); size.push(rest ? part | 128 : part); } while (rest);
    return new Uint8Array([head, ...size, ...body]);
  }

  connect(url) {
    return new Promise((resolve, reject) => {
      const socket = new WebSocket(url, 'mqtt'), timer = setTimeout(() => socket.close(), 10000);
      let buffer = new Uint8Array(0);
      socket.binaryType = 'arraybuffer';
      const beat = setInterval(() => { if (socket.readyState === 1) socket.send(new Uint8Array([0xC0, 0])); }, 25000);
      socket.onopen = () => socket.send(Rendezvous.packet(0x10, [...Rendezvous.text('MQTT'), 4, 2, 0, 60, ...Rendezvous.text('hs' + Math.random().toString(36).slice(2, 14))]));
      socket.onmessage = event => {
        const joined = new Uint8Array(buffer.length + event.data.byteLength);
        joined.set(buffer);
        joined.set(new Uint8Array(event.data), buffer.length);
        buffer = joined;
        for (;;) {
          let at = 1, size = 0, shift = 0, isWhole = false;
          while (at < buffer.length && at < 5) { const b = buffer[at++]; size += (b & 127) << shift; shift += 7; if (!(b & 128)) { isWhole = true; break; } }
          if (!isWhole || buffer.length < at + size) return;
          const kind = buffer[0] >> 4, body = buffer.slice(at, at + size);
          buffer = buffer.slice(at + size);
          if (kind === 2) socket.send(Rendezvous.packet(0x82, [0, 1, ...Rendezvous.text(this.topic + this.id), 0]));
          if (kind === 9) { clearTimeout(timer); this.sockets.add(socket); resolve(); }
          if (kind === 3) this.receive(body.slice(2 + (body[0] << 8 | body[1])));
        }
      };
      socket.onclose = () => {
        clearInterval(beat);
        clearTimeout(timer);
        this.sockets.delete(socket);
        reject(new Error('signal'));
        if (!this.isClosed) setTimeout(() => { if (!this.isClosed) this.connect(url).catch(() => { }); }, 5000); // hra běží dál i bez zprostředkovatele
      };
    });
  }

  async receive(bytes) {
    try {
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, this.key, bytes.slice(12)), message = JSON.parse(new TextDecoder().decode(plain));
      if (this.isClosed || this.seen.has(message.n)) return; // stejná zpráva přišla i druhou cestou
      this.seen.add(message.n);
      if (this.seen.size > 2000) this.seen.clear();
      this.onSignal(message);
    } catch { } // cizí nebo poškozená zpráva
  }

  async tell(type, dst, payload) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), message = { n: Math.random().toString(36).slice(2), type, src: this.id, payload };
    const secret = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, new TextEncoder().encode(JSON.stringify(message))));
    const packet = Rendezvous.packet(0x30, [...Rendezvous.text(this.topic + dst), ...iv, ...secret]);
    for (const socket of this.sockets) if (socket.readyState === 1) socket.send(packet);
  }

  close() { this.isClosed = true; for (const socket of this.sockets) socket.close(); }
}

class RtcLink extends Link {
  static ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];

  every = 4; maxMobs = 80; maxTiles = 3000; stateBytes = 14000; maxPlayers = 8;
  peers = new Map();

  async open() {
    if (!window.RTCPeerConnection) throw new Error('nortc');
    this.id = this.isHost ? 'host' : 'h' + Math.random().toString(36).slice(2, 12);
    this.rendezvous = new Rendezvous(this.code, this.id, message => this.signal(message).catch(error => console.warn('Spojení', error)));
    await this.rendezvous.open();
    if (this.isClosed) return this.rendezvous.close();
    if (!this.isHost) await this.connect('host');
  }
  tell(type, dst, payload) { this.rendezvous.tell(type, dst, payload); }
  peer(id) {
    const pc = new RTCPeerConnection({ iceServers: RtcLink.ICE }), peer = { pc, waiting: [], channels: {} };
    this.peers.set(id, peer);
    pc.onicecandidate = event => { if (event.candidate) this.tell('CANDIDATE', id, { candidate: event.candidate.toJSON() }); };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.forget(id, peer);
    };
    pc.ondatachannel = event => this.channel(id, peer, event.channel);
    return peer;
  }

  channel(id, peer, channel) {
    peer.channels[channel.label] = channel;
    channel.onopen = () => {
      if (peer.channels.r?.readyState !== 'open' || peer.channels.s?.readyState !== 'open' || peer.isOpen) return;
      peer.isOpen = true;
      this.onJoin(id);
      peer.ready?.();
    };
    channel.onmessage = event => {
      let data;
      try { data = JSON.parse(event.data); } catch { return; }
      if (channel.label === 'r') this.join(id, data);
      else this.onState(id, data);
    };
    channel.onclose = () => this.forget(id, peer);
  }

  async connect(id) {
    const peer = this.peer(id);
    this.channel(id, peer, peer.pc.createDataChannel('r'));
    this.channel(id, peer, peer.pc.createDataChannel('s', { ordered: false, maxRetransmits: 0 }));
    await peer.pc.setLocalDescription(await peer.pc.createOffer());
    const offer = () => this.tell('OFFER', id, { sdp: peer.pc.localDescription.toJSON() });
    offer();
    const again = setInterval(() => { if (peer.isReady || this.isClosed) clearInterval(again); else offer(); }, 2500); // první nabídka se může cestou ztratit
    await new Promise((resolve, reject) => {
      peer.ready = resolve;
      setTimeout(() => { if (!peer.isReady) reject(new Error('nohost')); }, 15000); // hostitel se vůbec neozval
      setTimeout(() => reject(new Error('timeout')), 28000);
    });
    this.rendezvous.close(); // host už zprostředkovatele nepotřebuje
  }

  async signal({ type, src, payload }) {
    if (!src || !payload) return;
    if (type === 'OFFER' && this.isHost) {
      const known = this.peers.get(src), answer = pc => this.tell('ANSWER', src, { sdp: pc.localDescription.toJSON() });
      if (known) { if (known.isReady) answer(known.pc); return; } // opakovaná nabídka: ztratila se naše odpověď
      if (this.peers.size > 24) return;
      const peer = this.peer(src);
      setTimeout(() => { if (!peer.isOpen) this.forget(src, peer); }, 30000);
      await peer.pc.setRemoteDescription(payload.sdp);
      await peer.pc.setLocalDescription(await peer.pc.createAnswer());
      answer(peer.pc);
      await this.candidates(peer);
    } else if (type === 'ANSWER' && this.peers.get(src)?.pc.signalingState === 'have-local-offer') {
      const peer = this.peers.get(src);
      await peer.pc.setRemoteDescription(payload.sdp);
      await this.candidates(peer);
    } else if (type === 'CANDIDATE' && this.peers.has(src)) {
      const peer = this.peers.get(src);
      if (peer.isReady) await peer.pc.addIceCandidate(payload.candidate); else peer.waiting.push(payload.candidate);
    }
  }
  async candidates(peer) { peer.isReady = true; for (const c of peer.waiting.splice(0)) await peer.pc.addIceCandidate(c); }

  targets(to) { return (to ? [this.peers.get(to)] : [...this.peers.values()]).filter(peer => peer?.isOpen); }
  send(to, message) {
    const targets = this.targets(to);
    if (!targets.length) return;
    const pieces = this.split(message, 15000).map(piece => JSON.stringify(piece));
    for (const peer of targets) if (peer.channels.r.readyState === 'open') for (const piece of pieces) peer.channels.r.send(piece);
  }
  state(data) {
    const text = JSON.stringify(data);
    for (const { channels: { s } } of this.targets(null)) if (s.readyState === 'open' && s.bufferedAmount < 60000) s.send(text);
  }
  backlog() { return Math.max(0, ...this.targets(null).map(peer => peer.channels.r.bufferedAmount)) / 15000; }

  forget(id, peer = this.peers.get(id)) {
    if (!peer || this.peers.get(id) !== peer) return;
    this.peers.delete(id);
    this.partial.delete(id);
    peer.pc.close();
    if (!peer.isOpen) return;
    this.onLeave(id);
    if (!this.isHost) this.end('lost');
  }
  drop(id) { this.forget(id); }

  close() {
    if (this.isClosed) return;
    this.isClosed = true;
    this.rendezvous?.close();
    for (const peer of this.peers.values()) peer.pc.close();
  }
}

// ---------- Dvě okna stejného prohlížeče ----------
class LocalLink extends Link {
  every = 4; maxMobs = 80; maxTiles = 3000; stateBytes = 14000; maxPlayers = 8;
  id = Math.random().toString(36).slice(2, 10); peers = new Set();

  async open() {
    this.bus = new BroadcastChannel('kovarna-' + this.code);
    this.bus.onmessage = ({ data: { from, to, kind, text } }) => {
      if (this.isClosed || (to && to !== this.id)) return;
      if (kind === 'hello' && this.isHost) { this.peers.add(from); this.post(from, 'hi'); this.onJoin(from); }
      else if (kind === 'hi' && !this.isHost && !this.peers.size) { this.peers.add(from); this.found(); this.onJoin(from); }
      else if (!this.peers.has(from)) return;
      else if (kind === 'bye') this.forget(from);
      else if (kind === 'r') this.join(from, [0, text]);
      else if (kind === 's') this.onState(from, JSON.parse(text));
    };
    if (this.isHost) return;
    await new Promise((resolve, reject) => { this.found = resolve; this.post(null, 'hello'); setTimeout(() => reject(new Error('nohost')), 5000); });
  }
  post(to, kind, text) { this.bus.postMessage({ from: this.id, to, kind, text }); }
  send(to, message) { this.post(to, 'r', JSON.stringify(message)); }
  state(data) { this.post(null, 's', JSON.stringify(data)); }
  backlog() { return 0; }
  forget(id) { if (!this.peers.delete(id)) return; this.onLeave(id); if (!this.isHost) this.end('lost'); }
  drop(id) { this.post(id, 'bye'); this.forget(id); }
  close() { if (this.isClosed) return; this.isClosed = true; this.post(null, 'bye'); this.bus.close(); }
}
