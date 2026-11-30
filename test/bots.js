// One human host plays a whole game of each mode against 3 bots.
const assert = require('assert');
const { io } = require('socket.io-client');
const { server } = require('../server');
const wait = ms => new Promise(r => setTimeout(r, ms));
const emit = (s, ev, d) => new Promise(r => s.emit(ev, d, r));
async function until(fn, ms = 15000) { const t = Date.now(); while (!fn()) { if (Date.now() - t > ms) throw new Error('timed out'); await wait(50); } }

async function play(url, mode) {
  const s = io(url, { forceNew: true }); let st; s.on('state', x => { st = x; });
  await new Promise(r => s.on('connect', r));
  await emit(s, 'create', { name: 'Akash' });
  s.emit('settings', { topic: 'Food', mode, revealWhen: 'round' }); await wait(30);
  for (let i = 0; i < 3; i++) s.emit('addBot'); await wait(50);
  assert.strictEqual(st.players.filter(p => p.bot).length, 3);
  s.emit('openCourt'); await wait(30); await emit(s, 'start');
  await emit(s, 'submitOpinion', { text: 'Bots cannot taste food.' });
  for (let r = 0; r < 4; r++) {
    if (mode === 'accusations') {
      await until(() => st.phase === 'voting' && st.round.index === r);
      await emit(s, 'vote', { suspectId: st.players.find(p => p.id !== st.you).id });
      await until(() => st.phase === 'decision'); s.emit('advance');
      await until(() => st.phase === 'verdict'); s.emit('advance');
    } else {
      await until(() => st.phase === 'c-deliberate' && st.round.index === r); s.emit('advance');
      await until(() => st.phase === 'c-vote');
      const o = st.players.find(p => p.id !== st.you).id;
      await emit(s, 'cvote', { stance: 'agree', confessor: o, ...(st.round.youAreDA ? {} : { da: o }), lock: true });
      await until(() => st.phase === 'c-results'); s.emit('advance');
    }
  }
  await until(() => st.phase === 'results');
  s.close();
}
(async () => {
  await new Promise(r => server.listen(0, r));
  const url = `http://localhost:${server.address().port}`;
  await play(url, 'accusations'); await play(url, 'confession');
  console.log('✓ solo games against 3 bots finish in both modes');
  server.close(); process.exit(0);
})().catch(e => { console.error('✗', e.message); process.exit(1); });
