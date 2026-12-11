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
  up:{loop:0,slot:0,greed:0,idle:0,boot:0,djump:0,dash:0,
      hand:0,energy:0,c_rush:0,c_tick:0,c_weight:0,c_slow:0},t:Date.now()};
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
var GRAV=2400, MOVE=340, JUMP=1010, DJUMP=880, DASH_SPEED=1050, DASH_TIME=0.16, DASH_COOL=0.55;

var ROOMS=[
 {name:'First Shift', tag:'the workshop street', spawn:{x:50,y:840}, w:1620,
  platforms:[{x:0,y:920,w:1620,h:40},{x:420,y:806,w:150,h:20},{x:690,y:700,w:140,h:20},{x:990,y:790,w:180,h:20}],
  plates:[{x:150,y:906,w:92,h:14}],
  door:{x:1300,y:700,w:28,h:220}, goal:{x:1392,y:820,w:80,h:100},
  coins:[{x:250,y:870},{x:330,y:870},{x:520,y:766},{x:590,y:766},{x:555,y:716},{x:760,y:660},{x:830,y:660},
         {x:795,y:612},{x:1060,y:750},{x:1130,y:750},{x:1180,y:870},{x:1240,y:870},{x:900,y:870},{x:960,y:830}],
  decor:[{k:'window',x:70,y:620,w:96,h:130},{k:'window',x:250,y:584,w:84,h:112},{k:'window',x:760,y:560,w:80,h:106},
         {k:'pipe',x:266,y:640,h:280},{k:'pipe',x:930,y:560,h:360},
         {k:'lamp',x:640,y:920},{k:'lamp',x:1080,y:920},{k:'crate',x:1214,y:920},{k:'barrel',x:1150,y:920}],
  hint:'Stand on the plate. Let the clock run out. Then walk through.'},
 {name:'Two Hands', tag:'inside the tower', spawn:{x:40,y:840}, w:1800,
  platforms:[{x:0,y:920,w:1800,h:40},{x:330,y:790,w:150,h:20},{x:600,y:680,w:140,h:20},
             {x:880,y:600,w:140,h:20},{x:1160,y:760,w:190,h:20}],
  plates:[{x:60,y:906,w:88,h:14},{x:1190,y:746,w:88,h:14}],
  door:{x:1490,y:700,w:28,h:220}, goal:{x:1580,y:820,w:80,h:100},
  coins:[{x:400,y:756},{x:470,y:756},{x:435,y:706},{x:660,y:646},{x:730,y:646},{x:695,y:596},{x:920,y:566},
         {x:990,y:566},{x:955,y:516},{x:1220,y:726},{x:1290,y:726},{x:200,y:870},{x:760,y:870},{x:1400,y:870},{x:1450,y:870},{x:520,y:870}],
  decor:[{k:'window',x:120,y:600,w:92,h:124},{k:'window',x:700,y:560,w:80,h:108},{k:'window',x:1000,y:600,w:80,h:106},
         {k:'pipe',x:520,y:580,h:340},{k:'pipe',x:1400,y:540,h:380},
         {k:'lamp',x:520,y:920},{k:'lamp',x:1300,y:920},{k:'barrel',x:1010,y:920},{k:'crate',x:1690,y:920},{k:'barrel',x:1740,y:920}],
  hint:'Two plates, far apart. One body cannot hold both.'},
 {name:'Up High', tag:'above the clouds', spawn:{x:30,y:840}, w:1700,
  platforms:[{x:0,y:920,w:1700,h:40},{x:200,y:800,w:170,h:20},{x:430,y:700,w:150,h:20},
             {x:700,y:610,w:130,h:20},{x:950,y:520,w:170,h:20},{x:1250,y:650,w:150,h:20}],
  plates:[{x:1010,y:506,w:88,h:14}],
  door:{x:1440,y:700,w:28,h:220}, goal:{x:1530,y:820,w:80,h:100},
  coins:[{x:260,y:766},{x:330,y:766},{x:295,y:716},{x:490,y:666},{x:560,y:666},{x:525,y:616},{x:760,y:576},
         {x:830,y:576},{x:795,y:526},{x:1010,y:486},{x:1080,y:486},{x:1310,y:616},{x:1380,y:616},
         {x:120,y:870},{x:380,y:870},{x:600,y:870},{x:900,y:870},{x:1600,y:870}],
  decor:[{k:'window',x:600,y:560,w:86,h:116},{k:'window',x:1300,y:590,w:80,h:106},{k:'pipe',x:1400,y:600,h:320},
         {k:'lamp',x:120,y:920},{k:'lamp',x:920,y:920},{k:'lamp',x:1250,y:920},{k:'crate',x:1650,y:920},{k:'barrel',x:300,y:920}],
  hint:'Climb high. Leave a ghost on the top plate.'},
 {name:'The Long Yard', tag:'night shift, outside', spawn:{x:40,y:840}, w:2100,
  platforms:[{x:0,y:920,w:2100,h:40},{x:300,y:810,w:180,h:20},{x:560,y:720,w:150,h:20},
             {x:820,y:800,w:200,h:20},{x:1100,y:700,w:170,h:20},{x:1360,y:600,w:160,h:20},{x:1620,y:780,w:230,h:20}],
  plates:[{x:80,y:906,w:88,h:14},{x:880,y:786,w:88,h:14},{x:1410,y:586,w:88,h:14}],
  door:{x:1830,y:700,w:28,h:220}, goal:{x:1920,y:820,w:80,h:100},
  coins:[{x:360,y:776},{x:430,y:776},{x:620,y:686},{x:690,y:686},{x:655,y:636},{x:892,y:766},{x:960,y:766},
         {x:1160,y:666},{x:1230,y:666},{x:1195,y:616},{x:1350,y:540},{x:1560,y:540},{x:1680,y:746},
         {x:1750,y:746},{x:200,y:870},{x:700,y:870},{x:1050,y:870},{x:1500,y:870},{x:1900,y:870}],
  decor:[{k:'window',x:300,y:600,w:88,h:120},{k:'window',x:900,y:590,w:84,h:112},{k:'window',x:1550,y:580,w:80,h:110},
         {k:'pipe',x:1700,y:540,h:380},{k:'pipe',x:660,y:620,h:300},
         {k:'lamp',x:520,y:920},{k:'lamp',x:1250,y:920},{k:'lamp',x:2040,y:920},
         {k:'barrel',x:700,y:920},{k:'barrel',x:1300,y:920},{k:'crate',x:1000,y:920},{k:'block',x:1410,y:586}],
  hint:'A brass weight holds the top plate. Two more need ghosts.'}
];

var camX=0;
function levelW(){ return Math.max(W,roomData.w||W); }
function updateCam(dt){
  var target=player.x+player.w/2-W/2;
  target=Math.max(0,Math.min(levelW()-W,target));
  camX+=(target-camX)*Math.min(1,dt*8);
  if(Math.abs(target-camX)<0.4) camX=target;
}

var state='title', roomIndex=0, roomData=ROOMS[0], prevState='title';
var frames=[], clones=[], loopT=10, lifeT=0, coins=[], hintT=0, flash=0, runCoins=0;
var rb={loop:0,slot:0,djump:false,dash:false};
var player={x:0,y:0,w:30,h:56,vx:0,vy:0,onGround:false,jumps:0,facing:1,dashT:0,dashCool:0,holdT:0,slowT:0};

/* ---------- cards: one hand per 10 second loop ---------- */
var CARD_DEFS={
  hop:{name:'HOP',  desc:'free jump',    col:'#a5ecd8'},
  rush:{name:'RUSH', desc:'free dash',    col:'#ffdf9a'},
  hold:{name:'HOLD', desc:'freeze 0.6s',  col:'#d6e4ff'},
  tick:{name:'TICK', desc:'+2 seconds',   col:'#ffd0bf'},
  weight:{name:'WEIGHT', desc:'drop a weight', col:'#e2c9a6'},
  slow:{name:'SLOW', desc:'float 2 s',    col:'#d9c7ff'}
};
var pile=[], hand=[], energy=2, lifeCards=[], cardPulse=0, cardPulseKind='', weights=[];
function handSize(){ return 3+save.up.hand; }
function maxEnergy(){ return 2+save.up.energy; }
function unlockedKinds(){
  var list=['hop','hold'];
  if(save.up.c_rush) list.push('rush');
  if(save.up.c_tick) list.push('tick');
  if(save.up.c_weight) list.push('weight');
  if(save.up.c_slow) list.push('slow');
  return list;
}
function shufflePile(){
  pile=[];
  var kinds=unlockedKinds();
  for(var i=0;i<2;i++) for(var k=0;k<kinds.length;k++) pile.push(kinds[k]);
  for(var j=pile.length-1;j>0;j--){ var m=Math.floor(Math.random()*(j+1)), tmp=pile[j]; pile[j]=pile[m]; pile[m]=tmp; }
}
function drawHand(){
  hand=[]; energy=maxEnergy();
  var n=handSize();
  for(var i=0;i<n;i++){
    if(!pile.length) shufflePile();
    hand.push(pile.pop());
  }
}
function playCard(i){
  if(state!=='play') return;
  var k=hand[i];
  if(!k||energy<=0) return;
  energy--; hand[i]=null;
  if(k==='hop'){ player.holdT=0; player.vy=-JUMP*0.82; player.onGround=false; player.jumps=Math.max(player.jumps,1); }
  else if(k==='rush'){ player.holdT=0; player.dashT=DASH_TIME; player.dashCool=Math.max(player.dashCool,DASH_COOL); }
  else if(k==='hold'){ player.holdT=0.55; player.dashT=0; }
  else if(k==='tick'){ loopT+=2; }
  else if(k==='slow'){ player.slowT=2; }
  else if(k==='weight'){ weights.push({x:player.x+player.w/2-15,y:player.y+player.h-6,w:30,h:26,vx:0,vy:0,onGround:false,jumps:0}); }
  lifeCards.push({t:lifeT,kind:k});
  cardPulse=0.7; cardPulseKind=k;
  burst(player.x+player.w/2,player.y+player.h-30);
}

function startLife(fresh){
  player.x=roomData.spawn.x; player.y=roomData.spawn.y-player.h;
  player.vx=0; player.vy=0; player.onGround=false; player.jumps=0;
  player.dashT=0; player.dashCool=0; player.facing=1; player.holdT=0; player.slowT=0;
  loopT=loopLen(); lifeT=0; frames=[{t:0,x:player.x,y:player.y,f:1}];
  lifeCards=[]; weights=[]; drawHand(); cardPulse=0; updateCam(1);
  if(fresh) clones=[];
  for(var i=0;i<clones.length;i++){clones[i].pt=0;clones[i].idx=0;clones[i].ci=0;}
  flash=0.25;
}
function resetRoom(idx){
  roomIndex=idx; roomData=ROOMS[idx];
  coins=roomData.coins.map(function(c){return {x:c.x,y:c.y,taken:false,bob:Math.random()*6};});
  startLife(true); hintT=4.5;
}
function endLife(){
  if(frames.length>4){
    clones.push({frames:frames.slice(),cards:lifeCards.slice(),pt:0,idx:0,ci:0});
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
  else if(id.indexOf('card')===0) playCard(b.ci);
  else if(id==='reset'){ if(state==='play') endLife(); }
  else if(id==='play'||id==='again') newRun();
  else if(id==='workshop'){ prevState=state; state='workshop'; }
  else if(id==='back'){ state=(prevState==='win'?'win':'title'); storeSave(); }
  else if(id==='tabgear'){ wsTab='gear'; }
  else if(id==='tabcards'){ wsTab='cards'; }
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
  if(e.code==='Digit1') playCard(0);
  if(e.code==='Digit2') playCard(1);
  if(e.code==='Digit3') playCard(2);
  if(e.code==='Digit4') playCard(3);
  if(e.code==='Digit5') playCard(4);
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
  var dec=roomData.decor;
  if(dec) for(var j=0;j<dec.length;j++){
    var o=dec[j];
    if(o.k==='crate'){ var s=o.s||1; list.push({x:o.x,y:o.y-46*s,w:46*s,h:46*s}); }
    else if(o.k==='barrel') list.push({x:o.x,y:o.y-56,w:42,h:56});
  }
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
  for(var j=0;j<weights.length;j++){
    var w=weights[j];
    list.push({x:w.x,y:w.y,w:w.w,h:w.h});
  }
  var dec=roomData.decor;
  if(dec) for(var m=0;m<dec.length;m++){
    var o=dec[m];
    if(o.k==='block') list.push({x:o.x,y:o.y-26,w:30,h:26});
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
  if(p.x+p.w>levelW()) p.x=levelW()-p.w;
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
    if(!c.cards) continue;
    while(c.ci<c.cards.length && c.cards[c.ci].t<=c.pt){
      var gp=clonePos(c);
      if(gp) burst(gp.x+player.w/2,gp.y+player.h-30);
      c.ci++;
    }
  }
}
function update(dt){
  if(brassFlash>0) brassFlash-=dt;
  if(cardPulse>0) cardPulse-=dt;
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

  if(player.slowT>0) player.slowT-=dt;
  if(player.holdT>0){
    player.holdT-=dt; player.vx=0; player.vy=0; player.onGround=false;
  } else {
    player.vy+=(player.slowT>0?GRAV*0.32:GRAV)*dt;
    if(player.vy>1600) player.vy=1600;
  }
  moveAndCollide(player,dt);
  for(var wi=0;wi<weights.length;wi++){
    var wt=weights[wi];
    wt.vy+=GRAV*dt;
    moveAndCollide(wt,dt);
  }
  if(player.y>H+200) endLife();

  updateCam(dt);
  frames.push({t:lifeT,x:player.x,y:player.y,f:player.facing});
  updateClones(dt);

  for(var i=0;i<coins.length;i++){
    var c=coins[i];
    if(c.taken) continue;
    var d=Math.hypot((player.x+player.w/2)-c.x,(player.y+player.h/2)-c.y);
    if(d<34){ c.taken=true; runCoins++; addBrass(2); burst(c.x,c.y); }
  }

  if(overlap({x:player.x,y:player.y,w:player.w,h:player.h},roomData.goal) && doorOpen()){
    addBrass(15+10*roomIndex);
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
  if(kind==='loop') return 2+rb.loop*2;
  if(kind==='slot') return 4+rb.slot*3;
  return 4;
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
 {k:'loop', name:'Longer loop',  desc:'+1 second on the clock', max:8,  base:10,  mul:1.55},
 {k:'slot', name:'Clone slot',   desc:'+1 ghost kept per loop', max:4,  base:24,  mul:1.9},
 {k:'greed',name:'Brass sense',  desc:'+20% brass from all sources', max:25, base:14, mul:1.5},
 {k:'idle', name:'Night shift',  desc:'+0.08 brass/sec while away', max:25, base:18, mul:1.5},
 {k:'boot', name:'Spring boots', desc:'+6% run speed', max:8, base:30, mul:1.7},
 {k:'djump',name:'Double jump',  desc:'unlocked for every run', max:1, base:70, mul:1},
 {k:'dash', name:'Dash',         desc:'unlocked for every run', max:1, base:90, mul:1}
];
var CARDWORK=[
 {k:'hand',    name:'Wider hand',   desc:'+1 card drawn each loop',   max:2, base:45,  mul:2.4},
 {k:'c_rush',  name:'Rush card',    desc:'unlock: free dash',        max:1, base:60,  mul:1, one:true},
 {k:'energy',  name:'Quick fingers',desc:'+1 card played each loop',  max:2, base:60,  mul:2.6},
 {k:'c_tick',  name:'Tick card',    desc:'unlock: +2 seconds',       max:1, base:90,  mul:1, one:true},
 {k:'c_weight',name:'Weight card',  desc:'unlock: drop a weight',    max:1, base:140, mul:1, one:true},
 {k:'c_slow',  name:'Slow card',    desc:'unlock: float 2 s',        max:1, base:180, mul:1, one:true}
];
var wsTab='gear';
function wCost(it){ return Math.floor(it.base*Math.pow(it.mul,save.up[it.k])); }
function findWork(k){
  for(var i=0;i<WORK.length;i++) if(WORK[i].k===k) return WORK[i];
  for(var j=0;j<CARDWORK.length;j++) if(CARDWORK[j].k===k) return CARDWORK[j];
  return null;
}
function workshopBuy(k){
  var it=findWork(k);
  if(!it) return;
  if(save.up[k]>=it.max) return;
  var c=wCost(it);
  if(save.brass<c) return;
  save.brass-=c; save.up[k]+=1; storeSave(); flash=0.2;
  if(k==='c_rush'||k==='c_tick'||k==='c_weight'||k==='c_slow') pile=[];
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
