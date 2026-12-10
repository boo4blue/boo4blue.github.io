"use strict";
/* ---------- screens ---------- */
function drawTitle(t){
  uiButtons=[];
  drawBackdrop(t,0,true);
  paintText('CLOCK',W/2,236,66,'#fff7e4','#f2b544',INK,11);
  paintText('WORK',W/2,306,66,'#fff7e4','#f2b544',INK,11);
  ctx.save();
  ctx.textAlign='center';
  ctx.font='600 17px ui-rounded,system-ui,sans-serif';
  ctx.lineWidth=5; ctx.strokeStyle='rgba(46,26,18,0.5)';
  ctx.strokeText('ten seconds. then you again.',W/2,344);
  ctx.fillStyle='rgba(255,246,230,0.95)';
  ctx.fillText('ten seconds. then you again.',W/2,344);
  ctx.restore();

  card(56,368,W-112,86,16,0.94);
  gearIcon(88,410,14,'#c98a3c');
  smallCardText(brassStr(save.brass),108,418,24);
  smallCardText('brass',108,434,11,'rgba(46,26,18,0.55)');
  ctx.fillStyle='rgba(74,47,34,0.35)';
  ctx.fillRect(226,390,2,44);
  gearIcon(258,410,14,'#2f8f83');
  smallCardText(String(save.gears),278,418,24);
  smallCardText('gears  (+'+(save.gears*25)+'% brass)',278,434,11,'rgba(46,26,18,0.55)');

  var y=470;
  if(awayGain>0&&awaySecs>=60){
    card(56,y,W-112,92,16,0.96);
    smallCardText('NIGHT SHIFT',76,y+26,13,'rgba(46,26,18,0.6)');
    smallCardText('+'+brassStr(awayGain)+' brass',76,y+56,26);
    smallCardText('for '+timeStr(awaySecs)+' away',76,y+76,12,'rgba(46,26,18,0.6)');
    bigButton({id:'collect',label:'COLLECT',x:W-186,y:y+22,w:118,h:50,fs:17},'#8ff0c4','#3f9c72','#123b28');
  } else {
    smallCardText('coins bank as brass. spend it in the workshop.',W/2,y+40,13,'rgba(255,246,230,0.9)','center');
  }

  drawKid(W/2-64,700,1,false,t);
  drawKid(W/2+64,700,-1,true,t);
  bigButton({id:'play',label:'PLAY',x:W/2-130,y:720,w:260,h:80,fs:26},'#ffdf9a','#e8a93c','#3a2113');
  bigButton({id:'workshop',label:'WORKSHOP',x:W/2-130,y:812,w:260,h:64,fs:19},'#fff3da','#e3bd90','#3a2113');
  grainOverlay(0.35); vignette(0.4);
}
function drawPlay(t){
  uiButtons=[];
  drawBackdrop(t,roomIndex,false);
  for(var i=0;i<roomData.platforms.length;i++) platformArt(roomData.platforms[i]);
  drawGoal(t);
  drawDoor(t);
  for(i=0;i<roomData.plates.length;i++) platPlate(roomData.plates[i]);
  drawCoinsArt(t);
  drawClonesArt(t);
  drawKid(player.x+player.w/2,player.y+player.h,player.facing,false,t);
  drawParticles();
  grainOverlay(0.4); vignette(0.45);
  drawHUD(t);
  drawHint();
  drawControls();
  if(flash>0){
    ctx.save(); ctx.globalAlpha=flash*0.55; ctx.fillStyle='#ffeccb';
    ctx.fillRect(0,0,W,H); ctx.restore();
  }
}
function drawShop(t){
  uiButtons=[];
  drawBackdrop(t,roomIndex,true);
  ctx.save(); ctx.globalAlpha=0.62; ctx.fillStyle='#1d0f0a'; ctx.fillRect(0,0,W,H); ctx.restore();
  card(34,96,W-68,700,22,0.98);
  paintText('THE SHOP',W/2,164,34,'#fff7e4','#f2b544',INK,8);
  coinIcon(W/2-56,196,12);
  smallCardText(String(runCoins),W/2-38,203,20);
  smallCardText('brass '+brassStr(save.brass)+'  kept',W/2+64,203,13,'rgba(46,26,18,0.6)','center');

  for(var i=0;i<SHOP.length;i++){
    var it=SHOP[i], y=232+i*112;
    var has=bought(it.kind), c=cost(it.kind), can=!has&&runCoins>=c;
    var b={id:can?'buy':'none',kind:it.kind,x:58,y:y,w:W-116,h:96};
    var g=ctx.createLinearGradient(0,y,0,y+96);
    if(has){ g.addColorStop(0,'#cfe4cf'); g.addColorStop(1,'#9fbe9f'); }
    else if(can){ g.addColorStop(0,'#fff6e0'); g.addColorStop(1,'#f6d99f'); }
    else { g.addColorStop(0,'#e2d6c6'); g.addColorStop(1,'#c3b3a1'); }
    rr(b.x,b.y,b.w,b.h,20); ctx.fillStyle=g; ctx.fill();
    ctx.lineWidth=3.5; ctx.strokeStyle=INK2; ctx.stroke();
    smallCardText(it.label,b.x+22,b.y+40,19,has?'#3d5c3d':INK);
    smallCardText(it.desc,b.x+22,b.y+66,13,has?'#5d7c5d':'rgba(46,26,18,0.68)');
    smallCardText(has?'owned':(c+' coins'),b.x+b.w-22,b.y+52,19,INK,'right');
    if(can) uiButtons.push(b);
  }
  bigButton({id:'next',label:(roomIndex+1<ROOMS.length?'NEXT ROOM':'FINISH'),x:W/2-118,y:700,w:236,h:74,fs:21},'#a5ecd8','#2f8f83','#0e3630');
  ctx.restore();
}
function drawWorkshop(t){
  uiButtons=[];
  drawBackdrop(t,1,true);
  ctx.save(); ctx.globalAlpha=0.66; ctx.fillStyle='#160d09'; ctx.fillRect(0,0,W,H); ctx.restore();
  card(30,40,W-60,790,22,0.98);
  paintText('WORKSHOP',W/2,100,32,'#fff7e4','#f2b544',INK,8);
  gearIcon(70,134,12,'#c98a3c');
  smallCardText(brassStr(save.brass)+' brass',88,140,16);
  smallCardText(String(save.gears)+' gears  (+'+(save.gears*25)+'%)',W-70,140,13,'rgba(46,26,18,0.6)','right');

  for(var i=0;i<WORK.length;i++){
    var it=WORK[i], y=158+i*74;
    var lvl=save.up[it.k];
    var isMax=lvl>=it.max;
    var c=wCost(it), can=!isMax&&save.brass>=c;
    var b={id:can?'wbuy':'none',kind:'w'+it.k,x:48,y:y,w:W-96,h:66};
    var g=ctx.createLinearGradient(0,y,0,y+66);
    if(isMax){ g.addColorStop(0,'#d8ead8'); g.addColorStop(1,'#a8c4a8'); }
    else if(can){ g.addColorStop(0,'#fff7e6'); g.addColorStop(1,'#f3d19a'); }
    else { g.addColorStop(0,'#e6dccd'); g.addColorStop(1,'#c8b8a6'); }
    rr(b.x,b.y,b.w,b.h,15); ctx.fillStyle=g; ctx.fill();
    ctx.lineWidth=3; ctx.strokeStyle='rgba(74,47,34,0.8)'; ctx.stroke();
    smallCardText(it.name,b.x+18,b.y+27,17);
    smallCardText(it.desc,b.x+18,b.y+49,12,'rgba(46,26,18,0.66)');
    smallCardText(isMax?'MAX':(brassStr(c)+' b'),b.x+b.w-18,b.y+30,16,INK,'right');
    smallCardText('lv '+lvl+'/'+it.max,b.x+b.w-18,b.y+52,11,'rgba(46,26,18,0.55)','right');
    if(can) uiButtons.push(b);
  }

  var y2=158+WORK.length*74+6;
  var gain=prestigeGain();
  var canR=gain>0;
  var rb2={id:canR?'rewind':'none',label:canR?('REWIND  +'+gain+' gear'+(gain>1?'s':'')):'REWIND locked',x:48,y:y2,w:W-96,h:54,fs:17};
  var g2=ctx.createLinearGradient(0,y2,0,y2+54);
  if(canR){ g2.addColorStop(0,'#a9e4ff'); g2.addColorStop(1,'#5aa4c8'); }
  else { g2.addColorStop(0,'#dcd2c4'); g2.addColorStop(1,'#bcae9d'); }
  rr(rb2.x,rb2.y,rb2.w,rb2.h,16); ctx.fillStyle=g2; ctx.fill();
  ctx.lineWidth=3; ctx.strokeStyle='rgba(74,47,34,0.8)'; ctx.stroke();
  ctx.fillStyle=INK; ctx.font='800 17px ui-rounded,system-ui,sans-serif';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(rb2.label,W/2,y2+24);
  ctx.font='600 11px ui-rounded,system-ui,sans-serif';
  ctx.fillStyle='rgba(46,26,18,0.6)';
  ctx.fillText(canR?'resets brass + upgrades, keeps gears':'earn '+brassStr(Math.max(0,PRESTIGE_NEED-save.cycle))+' more this cycle',W/2,y2+41);
  if(canR) uiButtons.push(rb2);

  bigButton({id:'back',label:'BACK',x:W/2-90,y:752,w:180,h:56,fs:18},'#fff3da','#e3bd90','#3a2113');
  ctx.textAlign='left'; ctx.textBaseline='alphabetic';
  ctx.restore();
}
function drawWin(t){
  uiButtons=[];
  drawBackdrop(t,2,true);
  ctx.save(); ctx.globalAlpha=0.62; ctx.fillStyle='#160d09'; ctx.fillRect(0,0,W,H); ctx.restore();
  card(40,180,W-80,520,22,0.98);
  paintText('SHIFT OVER',W/2,260,34,'#fff7e4','#f2b544',INK,8);
  smallCardText('you built '+clones.length+' ghosts',W/2,300,15,'rgba(46,26,18,0.7)','center');

  gearIcon(110,348,15,'#c98a3c');
  smallCardText('brass this run',130,344,13,'rgba(46,26,18,0.6)');
  smallCardText('+'+brassStr(brassRun),130,372,24);
  smallCardText('total banked  '+brassStr(save.brass),W/2,420,14,'rgba(46,26,18,0.6)','center');
  smallCardText('cycle  '+brassStr(save.cycle)+' / '+brassStr(PRESTIGE_NEED)+' to rewind',W/2,448,12,'rgba(46,26,18,0.55)','center');

  bigButton({id:'again',label:'PLAY AGAIN',x:W/2-118,y:490,w:236,h:72,fs:20},'#ffdf9a','#e8a93c','#3a2113');
  bigButton({id:'workshop',label:'WORKSHOP',x:W/2-118,y:574,w:236,h:60,fs:17},'#a5ecd8','#2f8f83','#0e3630');
  ctx.restore();
}
function timeStr(sec){
  sec=Math.floor(sec);
  var h=Math.floor(sec/3600), m=Math.floor((sec%3600)/60);
  if(h>0) return h+'h '+m+'m';
  if(m>0) return m+'m';
  return sec+'s';
}

/* ---------- loop ---------- */
var last=0;
function frame(ts){
  var dt=last?Math.min(0.033,(ts-last)/1000):0.016;
  last=ts;
  var t=ts/1000;
  update(dt);
  updateDust(dt);
  if(state==='title') drawTitle(t);
  else if(state==='play') drawPlay(t);
  else if(state==='shop') drawShop(t);
  else if(state==='workshop') drawWorkshop(t);
  else drawWin(t);
  requestAnimationFrame(frame);
}

loadSave(); calcAway(); initGrain();
resetRoom(0); state='title'; storeSave();
requestAnimationFrame(frame);
