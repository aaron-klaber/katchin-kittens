/* Katchin' Kittens - playing together over the internet. Every message is a complete, small picture of the sender's
   side, so a lost one never matters. Three carriers with the same three calls (open, send, close):
     room  - inside a Claude artifact (the page's own live room)
     peer  - anywhere else: a direct browser-to-browser link (WebRTC, introduced by the free PeerJS service)
     local - two tabs of one browser, for testing (?net=local) */
(function () {
  const KK = window.KK, N = KK.Net = { state: 'off', role: null, code: '', rtt: 60, onmsg: null, onstate: null };
  const PEER = 'https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js', PRE = 'katchin-kittens-v1-';
  let link = null, seq = 0, seen = 0, lastRx = 0, theirs = 0, theirsAt = 0, sess = 0, theirSess = 0, watch;
  const now = () => performance.now(), set = (s, why) => { if (N.state === s && !why) return; N.state = s; if (N.onstate) N.onstate(s, why); };
  N.newCode = () => Array.from({ length: 4 }, () => 'BCDFGHJKLMNPRSTVWXYZ'[Math.floor(Math.random() * 20)]).join('');
  N.kind = () => /[?&]net=local/.test(location.search) ? 'local' : window.claude && window.claude.use ? 'room' : 'peer';

  function got(m) {
    if (!m || typeof m !== 'object' || m.ro === N.role || typeof m.q !== 'number') return;
    if (m.ss !== theirSess) { theirSess = m.ss; seen = 0; } if (m.q <= seen) return; seen = m.q; lastRx = now(); theirs = m.g; theirsAt = lastRx;
    if (m.e) { const r = lastRx - m.e - (m.d || 0); if (r >= 0 && r < 2500) N.rtt += (r - N.rtt) * .12; }
    set('on'); if (N.onmsg) N.onmsg(m);
  }
  N.send = (o) => { if (!link || N.state === 'off') return; o.ro = N.role; o.ss = sess; o.q = ++seq; o.g = Math.round(now()); if (theirs) { o.e = theirs; o.d = Math.round(now() - theirsAt); } link.send(o); };
  N.close = () => { clearInterval(watch); if (link) { try { link.close(); } catch (e) {} } link = null; N.role = null; set('off'); };
  N.open = async (role, code) => {
    N.close(); N.role = role; N.code = code; seq = seen = theirs = theirSess = 0; sess = Math.floor(Math.random() * 1e9) + 1; N.rtt = 60; set('opening');
    const my = sess, k = N.kind(); let l;
    try { l = await CARRY[k](role, code); } catch (e) { if (my === sess) { N.role = null; set('off', e && e.kk || 'Could not get online. Check the internet and try again.'); } return false; }
    if (my !== sess) { l.close(); return false; } link = l; if (N.state === 'opening') set('waiting'); lastRx = now();
    watch = setInterval(() => { if (N.state === 'on' && now() - lastRx > 5000) set('lost'); }, 500); return true;
  };
  const oops = (s) => Object.assign(new Error(s), { kk: s });
  const CARRY = {
    async local(role, code) { const b = new BroadcastChannel(PRE + code), lag = +(/lag=(\d+)/.exec(location.search) || [0, 0])[1]; b.onmessage = (e) => setTimeout(() => got(e.data), lag); return { send: (o) => b.postMessage(JSON.parse(JSON.stringify(o))), close: () => b.close() }; },
    async room(role, code) {
      const room = await Promise.race([window.claude.use('room'), new Promise(r => setTimeout(() => r(null), 12000))]); if (!room) throw oops('Online play needs both players signed in to Claude, with this page shared with them.');
      const r = await room.join(PRE + code.toLowerCase()); r.onPeers(ch => { for (const p of ch.peers) if (!p.sameTab && p.presence && p.presence.m) got(p.presence.m); }, () => set('lost'));
      return { send: (o) => { r.presence({ m: o }).catch(() => {}); }, close: () => { r.leave().catch(() => {}); } };
    },
    async peer(role, code) {
      if (!window.Peer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = PEER; s.integrity = 'sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu'; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => no(oops('Could not reach the online service. Check the internet and try again.')); document.head.append(s); });
      const id = PRE + code.toLowerCase(); let conn = null, peer;
      const use = (c) => { conn = c; c.on('data', got); c.on('close', () => { if (conn === c && N.state === 'on') set('lost'); }); };
      await new Promise((ok, no) => {
        const tm = setTimeout(() => no(oops(role === 'h' ? 'The online service did not answer. Try again.' : 'No game found with that code. Check the letters!')), 15000), done = () => { clearTimeout(tm); ok(); };
        peer = role === 'h' ? new window.Peer(id) : new window.Peer();
        peer.on('error', (e) => { clearTimeout(tm); no(oops(e.type === 'unavailable-id' ? 'That code is taken. Try again.' : e.type === 'peer-unavailable' ? 'No game found with that code. Check the letters!' : 'Could not connect. Try again.')); });
        peer.on('disconnected', () => { if (!peer.destroyed) try { peer.reconnect(); } catch (e) {} });
        peer.on('open', () => { if (role === 'h') { peer.on('connection', (c) => { if (conn && conn.open && now() - lastRx < 4000 && N.state === 'on') { c.on('open', () => c.close()); return; } use(c); }); done(); } else { const c = peer.connect(id, { reliable: false, serialization: 'json' }); c.on('open', () => { use(c); done(); }); } });
      }).catch((e) => { if (peer) peer.destroy(); throw e; });
      return { send: (o) => { if (conn && conn.open && (!conn.dataChannel || conn.dataChannel.bufferedAmount < 20000)) conn.send(o); }, close: () => peer.destroy() };
    }
  };
})();
