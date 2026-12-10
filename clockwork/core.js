
var W=540,H=960;
var cvs=document.getElementById('c'), ctx=cvs.getContext('2d');
var DPR=1;
function fit(){
  DPR=Math.min(window.devicePixelRatio||1,2);
  var s=Math.min(window.innerWidth/W,window.innerHeight/H);
  cvs.width=Math.round(W*DPR); cvs.height=Math.round(H*DPR);
  cvs.style.width=Math.round(W*s)+'px'; cvs.style.height=Math.round(H*s)+'px';
  ctx.setTransform(DPR,0,0,DPR,0,0);
}
window.addEventListener('resize',fit);
window.addEventListener('orientationchange',function(){setTimeout(fit,150)});
fit();

/* ---------- palette ---------- */
var INK='#2e1a12', INK2='#4a2f22', CREAM='#ffefd2', RED='#d2452f', TEAL='#2f8f83',
    GOLD='#f2b544', GHOST='#8fd3ff', BRASS='#c98a3c', PAPER='#fff3de';

/* ---------- save / incremental model ---------- */
var SAVE_KEY='clockwork.save.v3';
var save={brass:0,total:0,gears:0,rewinds:0,cycle:0,
  up:{loop:0,slot:0,greed:0,idle:0,boot:0,djump:0,dash:0},t:Date.now()};
function clampSave(s){
  if(!s||typeof s!=='object') return;
  ['brass','total','gears','rewinds','cycle'].forEach(function(k){
    if(typeof s[k]==='number'&&isFinite(s[k])&&s[k]>=0) save[k]=Math.floor(s[k]);
  });
  if(s.up&&typeof s.up==='object'){
    Object.keys(save.up).forEach(function(k){
      var v=s.up[k];
      if(typeof v==='number'&&isFinite(v)&&v>=0) save.up[k]=Math.min(99,Math.floor(v));
    });
  }
  if(typeof s.t==='number') save.t=s.t;
}
function loadSave(){ try{ clampSave(JSON.parse(localStorage.getItem(SAVE_KEY))); }catch(e){} }
function storeSave(){ try{ save.t=Date.now(); localStorage.setItem(SAVE_KEY,JSON.stringify(save)); }catch(e){} }

function greed(){ return (1+0.2*save.up.greed)*(1+0.25*save.gears); }
function idleRate(){ return 0.08*save.up.idle+0.01*save.gears; }
function loopLen(){ return 10+save.up.loop+rb.loop; }
function slots(){ return 2+save.up.slot+rb.slot; }
function speedCap(){ return 340*(1+0.06*save.up.boot); }
function brassStr(n){
  n=Math.floor(n);
  if(n<1000) return String(n);
  if(n<1e6) return (n/1000).toFixed(n<1e4?2:1)+'k';
  if(n<1e9) return (n/1e6).toFixed(2)+'M';
  return (n/1e9).toFixed(2)+'B';
}
function addBrass(n){
  var v=n*greed();
  save.brass+=v; save.total+=v; save.cycle+=v; brassFlash=0.5;
  if(!brassRunShown) brassRunShown=0;
  brassRun+=v;
}
var awayGain=0, awaySecs=0, brassFlash=0, brassRun=0, brassRunShown=0;
function calcAway(){
  var dt=(Date.now()-(save.t||Date.now()))/1000;
  awaySecs=Math.max(0,Math.min(dt,8*3600));
  awayGain=Math.floor(idleRate()*awaySecs);
}

/* ---------- run state ---------- */
var INK_=INK;
var GRAV=2400, MOVE=340, JUMP=900, DJUMP=800, DASH_SPEED=1050, DASH_TIME=0.16, DASH_COOL=0.55;

var ROOMS=[
 {name:'First Shift', tag:'the workshop street', spawn:{x:50,y:820},
  platforms:[{x:0,y:920,w:540,h:40}],
  plates:[{x:90,y:906,w:88,h:14}],
  door:{x:352,y:700,w:26,h:220}, goal:{x:430,y:830,w:70,h:90},
  coins:[{x:150,y:860},{x:230,y:860},{x:300,y:800},{x:170,y:760},{x:110,y:700},{x:250,y:660}],
  hint:'Stand on the plate. Let the clock run out. Then walk through.'},
 {name:'Two Hands', tag:'inside the tower', spawn:{x:40,y:820},
  platforms:[{x:0,y:920,w:540,h:40},{x:150,y:790,w:120,h:18}],
  plates:[{x:40,y:906,w:80,h:14},{x:300,y:906,w:80,h:14}],
  door:{x:392,y:700,w:26,h:220}, goal:{x:462,y:830,w:64,h:90},
  coins:[{x:180,y:740},{x:240,y:740},{x:220,y:660},{x:300,y:620},{x:120,y:640},{x:380,y:660},{x:60,y:700},{x:150,y:560}],
  hint:'Two plates. One body is not enough.'},
 {name:'Up High', tag:'above the clouds', spawn:{x:30,y:820},
  platforms:[{x:0,y:920,w:540,h:40},{x:340,y:760,w:180,h:18},{x:150,y:640,w:150,h:18},{x:10,y:520,w:150,h:18}],
  plates:[{x:40,y:506,w:96,h:14}],
  door:{x:392,y:700,w:26,h:220}, goal:{x:462,y:830,w:64,h:90},
  coins:[{x:380,y:720},{x:450,y:720},{x:200,y:600},{x:280,y:600},{x:60,y:480},{x:120,y:410},{x:300,y:470}],
  hint:'Climb high. Leave a ghost on that plate.'}
];

var state='title', roomIndex=0, roomData=ROOMS[0], prevState='title';
var frames=[], clones=[], loopT=10, lifeT=0, coins=[], hintT=0, flash=0, runCoins=0;
var rb={loop:0,slot:0,djump:false,dash:false};
var player={x:0,y:0,w:30,h:56,vx:0,vy:0,onGround:false,jumps:0,facing:1,dashT:0,dashCool:0};

function startLife(fresh){
  player.x=roomData.spawn.x; player.y=roomData.spawn.y-player.h;
  player.vx=0; player.vy=0; player.onGround=false; player.jumps=0;
  player.dashT=0; player.dashCool=0; player.facing=1;
  loopT=loopLen(); lifeT=0; frames=[{t:0,x:player.x,y:player.y,f:1}];
  if(fresh) clones=[];
  for(var i=0;i<clones.length;i++){clones[i].pt=0;clones[i].idx=0;}
  flash=0.25;
}
function resetRoom(idx){
  roomIndex=idx; roomData=ROOMS[idx];
  coins=roomData.coins.map(function(c){return {x:c.x,y:c.y,taken:false,bob:Math.random()*6};});
  startLife(true); hintT=4.5;
}
function endLife(){
  if(frames.length>4){
    clones.push({frames:frames.slice(),pt:0,idx:0});
    while(clones.length>slots()) clones.shift();
  }
  startLife(false);
}
function newRun(){
  runCoins=0; brassRun=0; rb={loop:0,slot:0,djump:false,dash:false};
  state='play'; resetRoom(0);
}

/* ---------- input ---------- */
var keys={left:false,right:false}, jumpQueued=false, dashQueued=false, uiButtons=[], pointMap={};
function toVirtual(e){
  var r=cvs.getBoundingClientRect(), s=W/r.width;
  return {x:(e.clientX-r.left)*s, y:(e.clientY-r.top)*s};
}
function inRect(p,b){return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h;}
function pressButton(b){
  if(!b||b.dead) return;
  var id=b.id;
  if(id==='left') keys.left=true;
  else if(id==='right') keys.right=true;
  else if(id==='jump') jumpQueued=true;
  else if(id==='dash') dashQueued=true;
  else if(id==='reset'){ if(state==='play') endLife(); }
  else if(id==='play'||id==='again') newRun();
  else if(id==='workshop'){ prevState=state; state='workshop'; }
  else if(id==='back'){ state=(prevState==='win'?'win':'title'); storeSave(); }
  else if(id==='buy'||id==='wbuy') buy(b.kind);
  else if(id==='next') nextRoom();
  else if(id==='collect'){ save.brass+=awayGain; save.total+=awayGain; awayGain=0; storeSave(); }
  else if(id==='rewind') doRewind();
}
function releaseButton(b){
  if(!b) return;
  if(b.id==='left') keys.left=false;
  else if(b.id==='right') keys.right=false;
}
function pointerEnd(e){ releaseButton(pointMap[e.pointerId]); delete pointMap[e.pointerId]; }
cvs.addEventListener('pointerdown',function(e){
  e.preventDefault();
  var p=toVirtual(e), b=null;
  for(var i=uiButtons.length-1;i>=0;i--){ if(inRect(p,uiButtons[i])){b=uiButtons[i];break;} }
  pointMap[e.pointerId]=b; pressButton(b);
},{passive:false});
cvs.addEventListener('pointerup',pointerEnd);
cvs.addEventListener('pointercancel',pointerEnd);
cvs.addEventListener('pointerleave',pointerEnd);
window.addEventListener('keydown',function(e){
  if(e.code==='ArrowLeft'||e.code==='KeyA') keys.left=true;
  if(e.code==='ArrowRight'||e.code==='KeyD') keys.right=true;
  if(e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW'){ if(!e.repeat) jumpQueued=true; e.preventDefault(); }
  if(e.code==='ShiftLeft'||e.code==='KeyJ'){ if(!e.repeat) dashQueued=true; }
  if(e.code==='Enter'&&(state==='title'||state==='win')) newRun();
});
window.addEventListener('keyup',function(e){
  if(e.code==='ArrowLeft'||e.code==='KeyA') keys.left=false;
  if(e.code==='ArrowRight'||e.code==='KeyD') keys.right=false;
});

/* ---------- physics ---------- */
function solids(){
  var list=[];
  for(var i=0;i<roomData.platforms.length;i++) list.push(roomData.platforms[i]);
  if(roomData.door && !doorOpen()) list.push(roomData.door);
  return list;
}
function doorOpen(){
  for(var i=0;i<roomData.plates.length;i++){ if(!platePressed(roomData.plates[i])) return false; }
  return true;
}
function bodies(){
  var list=[{x:player.x,y:player.y,w:player.w,h:player.h}];
  for(var i=0;i<clones.length;i++){
    var c=clonePos(clones[i]);
    if(c) list.push({x:c.x,y:c.y,w:player.w,h:player.h});
  }
  return list;
}
function platePressed(pl){
  var bs=bodies();
  for(var i=0;i<bs.length;i++){
    var b=bs[i];
    var ox=b.x+b.w>pl.x+4 && b.x<pl.x+pl.w-4;
    var feet=b.y+b.h;
    if(ox && feet>pl.y-10 && feet<pl.y+pl.h+14) return true;
  }
  return false;
}
function overlap(a,b){
  return a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y;
}
function moveAndCollide(p,dt){
  var list=solids(), i, s, box;
  p.x+=p.vx*dt;
  box={x:p.x,y:p.y,w:p.w,h:p.h};
  for(i=0;i<list.length;i++){
    s=list[i];
    if(overlap(box,s)){
      if(p.vx>0) p.x=s.x-p.w; else if(p.vx<0) p.x=s.x+s.w;
      p.vx=0; box.x=p.x;
    }
  }
  if(p.x<0) p.x=0;
  if(p.x+p.w>W) p.x=W-p.w;
  p.y+=p.vy*dt;
  box.y=p.y;
  p.onGround=false;
  for(i=0;i<list.length;i++){
    s=list[i];
    if(overlap(box,s)){
      if(p.vy>0){ p.y=s.y-p.h; p.vy=0; p.onGround=true; p.jumps=0; }
      else if(p.vy<0){ p.y=s.y+s.h; p.vy=0; }
      box.y=p.y;
    }
  }
}
function canDouble(){ return save.up.djump>0||rb.djump; }
function canDash(){ return save.up.dash>0||rb.dash; }
function doJump(){
  var maxJumps=canDouble()?2:1;
  var used=player.onGround?0:player.jumps;
  if(player.onGround || used<maxJumps){
    var power=player.onGround?JUMP:DJUMP;
    player.vy=-power;
    player.onGround=false;
    player.jumps=used+1;
  }
}
function clonePos(c){
  if(!c.frames.length) return null;
  var f=c.frames[Math.min(c.idx,c.frames.length-1)];
  return {x:f.x,y:f.y,f:f.f};
}
function updateClones(dt){
  for(var i=0;i<clones.length;i++){
    var c=clones[i];
    c.pt+=dt;
    while(c.idx+1<c.frames.length && c.frames[c.idx+1].t<=c.pt) c.idx++;
  }
}
function update(dt){
  if(brassFlash>0) brassFlash-=dt;
  if(state!=='play') return;
  if(flash>0) flash-=dt;
  if(hintT>0) hintT-=dt;
  lifeT+=dt;

  var ax=0;
  if(keys.left) ax-=1;
  if(keys.right) ax+=1;
  if(ax!==0) player.facing=ax;

  if(player.dashT>0){
    player.dashT-=dt;
    player.vx=player.facing*DASH_SPEED;
  } else {
    var target=ax*speedCap();
    player.vx+=(target-player.vx)*Math.min(1,dt*14);
    if(Math.abs(player.vx)<6) player.vx=0;
  }
  if(player.dashCool>0) player.dashCool-=dt;
  if(dashQueued){
    dashQueued=false;
    if(canDash() && player.dashCool<=0 && player.dashT<=0){ player.dashT=DASH_TIME; player.dashCool=DASH_COOL; }
  }
  if(jumpQueued){ jumpQueued=false; doJump(); }

  player.vy+=GRAV*dt;
  if(player.vy>1600) player.vy=1600;
  moveAndCollide(player,dt);
  if(player.y>H+200) endLife();

  frames.push({t:lifeT,x:player.x,y:player.y,f:player.facing});
  updateClones(dt);

  for(var i=0;i<coins.length;i++){
    var c=coins[i];
    if(c.taken) continue;
    var d=Math.hypot((player.x+player.w/2)-c.x,(player.y+player.h/2)-c.y);
    if(d<34){ c.taken=true; runCoins++; addBrass(1); burst(c.x,c.y); }
  }

  if(overlap({x:player.x,y:player.y,w:player.w,h:player.h},roomData.goal) && doorOpen()){
    addBrass(8+6*roomIndex);
    state='shop'; storeSave(); return;
  }
  loopT-=dt;
  if(loopT<=0) endLife();
}

/* ---------- shop (per run) ---------- */
var SHOP=[
  {kind:'loop', label:'Longer loop', desc:'+2 seconds this run'},
  {kind:'slot', label:'Clone slot',  desc:'one more ghost this run'},
  {kind:'djump',label:'Double jump', desc:'jump again in the air'},
  {kind:'dash', label:'Dash',        desc:'quick burst forward'}
];
function cost(kind){
  if(kind==='loop') return 5+rb.loop*2;
  if(kind==='slot') return 8+rb.slot*6;
  return 8;
}
function bought(kind){
  if(kind==='djump') return canDouble();
  if(kind==='dash') return canDash();
  return false;
}
function buy(kind){
  if(kind==='wloop'||kind==='wslot'||kind==='wgreed'||kind==='widle'||kind==='wboot'||kind==='wdjump'||kind==='wdash'){
    workshopBuy(kind.slice(1)); return;
  }
  var c=cost(kind);
  if(bought(kind)||runCoins<c) return;
  runCoins-=c;
  if(kind==='loop') rb.loop+=2;
  if(kind==='slot') rb.slot+=1;
  if(kind==='djump') rb.djump=true;
  if(kind==='dash') rb.dash=true;
}
function nextRoom(){
  if(roomIndex+1<ROOMS.length){ state='play'; resetRoom(roomIndex+1); }
  else { state='win'; storeSave(); }
}

/* ---------- workshop (persistent) ---------- */
var WORK=[
 {k:'loop', name:'Longer loop',  desc:'+1 second on the clock', max:8,  base:20,  mul:1.55},
 {k:'slot', name:'Clone slot',   desc:'+1 ghost kept per loop', max:4,  base:45,  mul:1.9},
 {k:'greed',name:'Brass sense',  desc:'+20% brass from all sources', max:25, base:28, mul:1.5},
 {k:'idle', name:'Night shift',  desc:'+0.08 brass/sec while away', max:25, base:40, mul:1.5},
 {k:'boot', name:'Spring boots', desc:'+6% run speed', max:8, base:50, mul:1.7},
 {k:'djump',name:'Double jump',  desc:'unlocked for every run', max:1, base:130, mul:1},
 {k:'dash', name:'Dash',         desc:'unlocked for every run', max:1, base:180, mul:1}
];
function wCost(it){ return Math.floor(it.base*Math.pow(it.mul,save.up[it.k])); }
function workshopBuy(k){
  var it=null;
  for(var i=0;i<WORK.length;i++) if(WORK[i].k===k) it=WORK[i];
  if(!it) return;
  if(save.up[k]>=it.max) return;
  var c=wCost(it);
  if(save.brass<c) return;
  save.brass-=c; save.up[k]+=1; storeSave(); flash=0.2;
}
var PRESTIGE_NEED=500;
function prestigeGain(){
  if(save.cycle<PRESTIGE_NEED) return 0;
  return Math.max(1,Math.floor(Math.sqrt(save.cycle/PRESTIGE_NEED)));
}
function doRewind(){
  var g=prestigeGain();
  if(g<=0) return;
  save.gears+=g; save.rewinds+=1;
  save.brass=0; save.cycle=0;
  for(var k in save.up) save.up[k]=0;
  storeSave(); flash=0.35;
}
