const assert=require('assert');const {io}=require('socket.io-client');const {server}=require('../server');
const emit=(s,e,d)=>new Promise(r=>s.emit(e,d,r));const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{await new Promise(r=>server.listen(0,r));const url=`http://localhost:${server.address().port}`;
const h=io(url,{forceNew:true});let st;h.on('state',x=>st=x);await new Promise(r=>h.on('connect',r));
const {code}=await emit(h,'create',{name:'Host'});h.emit('settings',{topic:'Food'});await wait(30);h.emit('openCourt');await wait(30);
for(let i=0;i<9;i++){const s=io(url,{forceNew:true});await new Promise(r=>s.on('connect',r));const r=await emit(s,'join',{code,name:'P'+i});assert.ok(!r.error,r.error);}
const s=io(url,{forceNew:true});await new Promise(r=>s.on('connect',r));const r=await emit(s,'join',{code,name:'Eleven'});
await wait(50);assert.strictEqual(st.players.length,10);assert.strictEqual(st.maxPlayers,10);assert.ok(r.error);
console.log('✓ 10 jurors fit, the 11th is turned away:',r.error);process.exit(0)})().catch(e=>{console.error('✗',e.message);process.exit(1)});
