"use strict";
/* ---------- game art ---------- */
function platformArt(p,pi){
  ctx.save(); ctx.globalAlpha=0.28;
  rr(p.x+4,p.y+9,p.w,p.h,12); ctx.fillStyle='#2a1410'; ctx.fill(); ctx.restore();

  rr(p.x,p.y,p.w,p.h,12);
  var g=ctx.createLinearGradient(0,p.y,0,p.y+p.h);
  g.addColorStop(0,'#fff3da'); g.addColorStop(0.45,'#f6d6ae'); g.addColorStop(1,'#d9a778');
  ctx.fillStyle=g; ctx.fill();
  ctx.lineWidth=4; ctx.strokeStyle=INK2; ctx.lineJoin='round'; ctx.stroke();

  ctx.save(); rr(p.x,p.y,p.w,p.h,12); ctx.clip();
  ctx.beginPath(); ctx.moveTo(p.x,p.y+5); ctx.lineTo(p.x+p.w,p.y+3);
  ctx.lineWidth=5; ctx.strokeStyle='rgba(255,255,255,0.75)'; ctx.stroke();
  ctx.globalAlpha=0.35; ctx.fillStyle='#b07a4f';
  for(var i=0;i<Math.floor(p.w/22);i++){
    var sx=p.x+10+i*22, sy=p.y+p.h-7-((i*13)%9);
    ctx.beginPath(); ctx.arc(sx,sy,1.8,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
}
function platPlate(p){
  var on=platePressed(p);
  var y=p.y+(on?5:0);
  ctx.save(); ctx.globalAlpha=0.3; ctx.fillStyle='#2a1410';
  rr(p.x+2,p.y+6,p.w,p.h,7); ctx.fill(); ctx.restore();
  rr(p.x,y,p.w,p.h,7);
  var g=ctx.createLinearGradient(0,y,0,y+p.h);
  if(on){ g.addColorStop(0,'#8ef0bf'); g.addColorStop(1,'#3f9c72'); }
  else { g.addColorStop(0,'#e6dcc9'); g.addColorStop(1,'#a99c8a'); }
  ctx.fillStyle=g; ctx.fill(); ctx.lineWidth=3.5; ctx.strokeStyle=INK2; ctx.stroke();
  ctx.save(); ctx.globalAlpha=on?0.9:0.5; ctx.fillStyle='#fff8e4';
  for(var i=0;i<3;i++){ ctx.beginPath(); ctx.arc(p.x+14+i*(p.w-28)/2,y+p.h/2,2.2,0,Math.PI*2); ctx.fill(); }
  ctx.restore();
}
function drawDoor(t){
  var d=roomData.door; if(!d) return;
  var open=doorOpen();
  ctx.save(); ctx.globalAlpha=0.32; ctx.fillStyle='#2a1410';
  rr(d.x-12,d.y-14,d.w+28,d.h+18,12); ctx.fill(); ctx.restore();

  rr(d.x-12,d.y-18,d.w+24,d.h+18,11);
  var fg=ctx.createLinearGradient(d.x-12,0,d.x+d.w+12,0);
  fg.addColorStop(0,'#f0c884'); fg.addColorStop(0.45,'#c98a3c'); fg.addColorStop(1,'#875424');
  ctx.fillStyle=fg; ctx.fill(); ctx.lineWidth=4; ctx.strokeStyle=INK2; ctx.stroke();

  rr(d.x,d.y,d.w,d.h,4); ctx.fillStyle='#23130d'; ctx.fill();

  ctx.save();
  rr(d.x,d.y,d.w,d.h,4); ctx.clip();
  var yy=d.y+(open?(d.h+12):0);
  if(open){
    var lg=ctx.createLinearGradient(0,d.y,0,d.y+d.h);
    lg.addColorStop(0,'#ffe9ae'); lg.addColorStop(1,'#f0b248');
    ctx.fillStyle=lg; ctx.fillRect(d.x,d.y,d.w,d.h);
    softGlow(d.x+d.w/2,d.y+d.h*0.55,70,'rgba(255,230,160,0.8)',0.8);
  }
  rr(d.x+2,yy,d.w-4,d.h-2,3);
  var dg=ctx.createLinearGradient(d.x,yy,d.x+d.w,yy);
  dg.addColorStop(0,'#e9bd72'); dg.addColorStop(0.5,'#c98a3c'); dg.addColorStop(1,'#9a6229');
  ctx.fillStyle=dg; ctx.fill(); ctx.lineWidth=2; ctx.strokeStyle='#553318'; ctx.stroke();
  ctx.strokeStyle='rgba(85,51,24,0.7)'; ctx.lineWidth=1.6;
  rr(d.x+5,yy+12,d.w-10,72,3); ctx.stroke();
  rr(d.x+5,yy+100,d.w-10,86,3); ctx.stroke();
  ctx.beginPath(); ctx.arc(d.x+d.w-7,yy+d.h*0.55,2.4,0,Math.PI*2);
  ctx.fillStyle='#fff0c4'; ctx.fill();
  ctx.restore();

  gearShape(d.x+d.w/2,d.y-18,9,8,t*0.2,'#f7dfa8',0.95);
  if(!open){
    softGlow(d.x+d.w/2,d.y+d.h*0.5,44,'rgba(255,220,140,0.55)',0.5);
  }
}
function drawGoal(t){
  var g=roomData.goal;
  softGlow(g.x+g.w/2,g.y+g.h/2,64,'rgba(255,236,160,0.85)',0.55+Math.sin(t*3)*0.12);
  rr(g.x,g.y,g.w,g.h,15);
  var gg=ctx.createLinearGradient(g.x,g.y,g.x,g.y+g.h);
  gg.addColorStop(0,'#ffe9a6'); gg.addColorStop(1,'#e9a93c');
  ctx.fillStyle=gg; ctx.fill(); ctx.lineWidth=4; ctx.strokeStyle=INK2; ctx.stroke();
  ctx.save(); ctx.translate(g.x+g.w/2,g.y+g.h/2);
  gearShape(0,0,15,8,t*0.9,'#fff8e0',0.9);
  ctx.beginPath(); ctx.arc(0,0,4,0,Math.PI*2); ctx.fillStyle=INK2; ctx.fill();
  ctx.restore();
}
function drawCoinsArt(t){
  for(var i=0;i<coins.length;i++){
    var c=coins[i]; if(c.taken) continue;
    var yy=c.y+Math.sin(t*3+c.bob)*5;
    ctx.save(); ctx.globalAlpha=0.3; ctx.fillStyle='#3a1c12';
    ctx.beginPath(); ctx.ellipse(c.x,c.y+16,10,3.5,0,0,Math.PI*2); ctx.fill(); ctx.restore();
    var g=ctx.createRadialGradient(c.x-4,yy-5,1,c.x,yy,14);
    g.addColorStop(0,'#fff3c0'); g.addColorStop(0.6,'#f2b544'); g.addColorStop(1,'#b4761f');
    ctx.beginPath(); ctx.arc(c.x,yy,13,0,Math.PI*2); ctx.fillStyle=g; ctx.fill();
    ctx.lineWidth=3; ctx.strokeStyle='#6d4517'; ctx.stroke();
    ctx.beginPath(); ctx.arc(c.x,yy,5,0,Math.PI*2); ctx.fillStyle='#8a5a1c'; ctx.fill();
  }
}
function drawKid(x,y,facing,ghost,t){
  var C=ghost? {body:'#7fc6ea',dark:'#3f83a8',skin:'#ddf1ff',ink:'#12384f',hair:'#4b86a8',scarf:'#a6ecff',boot:'#2f6a8a'}
             : {body:'#e8704b',dark:'#a83a2b',skin:'#ffd6ac',ink:'#2e1a12',hair:'#55301f',scarf:'#2f8f83',boot:'#3f5d6b'};
  ctx.save(); ctx.translate(x,y);
  if(ghost) ctx.globalAlpha=0.52;
  if(!ghost){
    ctx.save(); ctx.globalAlpha=0.22; ctx.fillStyle='#2a1410';
    ctx.beginPath(); ctx.ellipse(0,0,21,6.5,0,0,Math.PI*2); ctx.fill(); ctx.restore();
  }
  var sw=ghost?2:Math.sin(t*13)*7;
  ctx.lineCap='round';
  ctx.strokeStyle=C.ink; ctx.lineWidth=12;
  ctx.beginPath(); ctx.moveTo(-6,-22); ctx.lineTo(-7-sw*0.45,-3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6,-22); ctx.lineTo(7+sw*0.45,-3); ctx.stroke();
  ctx.strokeStyle=C.boot; ctx.lineWidth=6;
  ctx.beginPath(); ctx.moveTo(-6,-22); ctx.lineTo(-7-sw*0.45,-3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6,-22); ctx.lineTo(7+sw*0.45,-3); ctx.stroke();

  var bg=ctx.createLinearGradient(-16,-48,18,-12);
  bg.addColorStop(0,ghost?'#b6e9ff':'#f58a63'); bg.addColorStop(1,C.dark);
  rr(-15,-48,30,34,13); ctx.fillStyle=bg; ctx.fill();
  ctx.lineWidth=4; ctx.strokeStyle=C.ink; ctx.stroke();

  ctx.strokeStyle=C.scarf; ctx.lineWidth=6;
  ctx.beginPath(); ctx.moveTo(-11,-45);
  ctx.quadraticCurveTo(-27,-40,-31+Math.sin(t*4)*3,-28); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(11,-45);
  ctx.quadraticCurveTo(25,-40,28+Math.sin(t*4+1)*3,-30); ctx.stroke();

  ctx.beginPath(); ctx.arc(-26,-25,6.5,0,Math.PI*2); ctx.fillStyle=C.skin; ctx.fill();
  ctx.lineWidth=3; ctx.strokeStyle=C.ink; ctx.stroke();
  ctx.beginPath(); ctx.arc(26,-27,6.5,0,Math.PI*2); ctx.fillStyle=C.skin; ctx.fill(); ctx.stroke();

  rr(-14,-60,28,15,7); ctx.fillStyle=ghost?'#9bd9f2':'#c9553c'; ctx.fill();
  ctx.lineWidth=3.5; ctx.strokeStyle=C.ink; ctx.stroke();

  var hg=ctx.createRadialGradient(-6,-70,2,0,-64,22);
  hg.addColorStop(0,'#fff2e0'); hg.addColorStop(1,C.skin);
  ctx.beginPath(); ctx.arc(0,-64,18.5,0,Math.PI*2); ctx.fillStyle=hg; ctx.fill();
  ctx.lineWidth=4; ctx.strokeStyle=C.ink; ctx.stroke();

  ctx.save(); ctx.beginPath();
  ctx.arc(0,-64,17.8,Math.PI*1.02,Math.PI*1.98); ctx.closePath();
  ctx.fillStyle=C.hair; ctx.fill(); ctx.restore();

  ctx.strokeStyle=ghost?'#3f83a8':'#8a5a2c'; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(-11,-75); ctx.lineTo(11,-75); ctx.stroke();
  ctx.beginPath(); ctx.arc(-8,-75,5,0,Math.PI*2); ctx.fillStyle='#cfe9f5'; ctx.fill(); ctx.lineWidth=2.6; ctx.strokeStyle=C.ink; ctx.stroke();
  ctx.beginPath(); ctx.arc(8,-75,5,0,Math.PI*2); ctx.fillStyle='#cfe9f5'; ctx.fill(); ctx.stroke();

  var eo=facing*3;
  ctx.fillStyle=C.ink;
  ctx.beginPath(); ctx.arc(-6+eo,-63,3,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(7+eo,-63,3,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#fff';
  ctx.beginPath(); ctx.arc(-5+eo,-64.4,1,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(8+eo,-64.4,1,0,Math.PI*2); ctx.fill();

  ctx.beginPath(); ctx.arc(1+eo,-56,4.6,0.18*Math.PI,0.82*Math.PI);
  ctx.lineWidth=2.2; ctx.strokeStyle=C.ink; ctx.stroke();

  ctx.save(); ctx.globalAlpha=ghost?0.3:0.55;
  ctx.beginPath(); ctx.arc(0,-64,18.5,Math.PI*1.1,Math.PI*1.5);
  ctx.lineWidth=3.4; ctx.strokeStyle='#fff6dc'; ctx.stroke(); ctx.restore();
  ctx.restore();
}
function drawClonesArt(t){
  for(var i=0;i<clones.length;i++){
    var p=clonePos(clones[i]); if(!p) continue;
    ctx.save();
    ctx.shadowColor='rgba(143,211,255,0.75)'; ctx.shadowBlur=18;
    drawKid(p.x+player.w/2,p.y+player.h,p.f,true,t);
    ctx.restore();
  }
}

/* ---------- UI chrome ---------- */
function card(x,y,w,h,r,alpha){
  ctx.save(); ctx.globalAlpha=alpha===undefined?1:alpha;
  ctx.fillStyle='rgba(38,20,14,0.20)';
  rr(x+2,y+5,w,h,r); ctx.fill();
  var g=ctx.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,'rgba(255,245,226,0.97)'); g.addColorStop(1,'rgba(245,219,185,0.95)');
  rr(x,y,w,h,r); ctx.fillStyle=g; ctx.fill();
  ctx.lineWidth=3; ctx.strokeStyle='rgba(74,47,34,0.75)'; ctx.stroke();
  ctx.restore();
}
function gearIcon(x,y,r,col){
  gearShape(x,y,r,8,0.4,col,1);
  ctx.beginPath(); ctx.arc(x,y,r*0.34,0,Math.PI*2); ctx.fillStyle='rgba(255,245,220,0.95)'; ctx.fill();
}
function coinIcon(x,y,r){
  var g=ctx.createRadialGradient(x-r*0.35,y-r*0.4,1,x,y,r);
  g.addColorStop(0,'#fff3c0'); g.addColorStop(0.7,'#f2b544'); g.addColorStop(1,'#b4761f');
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle=g; ctx.fill();
  ctx.lineWidth=2; ctx.strokeStyle='#6d4517'; ctx.stroke();
}
function bigButton(b,top,bot,labelCol){
  ctx.save();
  ctx.globalAlpha=0.35; ctx.fillStyle='#2a1410';
  rr(b.x+3,b.y+7,b.w,b.h,20); ctx.fill(); ctx.globalAlpha=1;
  var g=ctx.createLinearGradient(0,b.y,0,b.y+b.h);
  g.addColorStop(0,top); g.addColorStop(1,bot);
  rr(b.x,b.y,b.w,b.h,20); ctx.fillStyle=g; ctx.fill();
  ctx.lineWidth=4; ctx.strokeStyle=INK2; ctx.stroke();
  ctx.save(); ctx.globalAlpha=0.5;
  rr(b.x+6,b.y+6,b.w-12,b.h*0.4,12); ctx.fillStyle='rgba(255,255,255,0.55)'; ctx.fill(); ctx.restore();
  ctx.fillStyle=labelCol||'#2e1a12';
  ctx.font='800 '+(b.fs||22)+'px ui-rounded,system-ui,sans-serif';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(b.label,b.x+b.w/2,b.y+b.h/2+1);
  ctx.restore();
  uiButtons.push(b);
}
function smallCardText(str,x,y,size,col,align){
  ctx.fillStyle=col||INK;
  ctx.font='700 '+size+'px ui-rounded,system-ui,sans-serif';
  ctx.textAlign=align||'left'; ctx.textBaseline='alphabetic';
  ctx.fillText(str,x,y);
}

/* ---------- HUD ---------- */
function drawHUD(t){
  var visible=state==='play';
  card(16,14,250,66,16,visible?1:0.9);
  smallCardText(roomData.name,32,44,20);
  smallCardText(roomData.tag,32,64,13,'rgba(46,26,18,0.65)');

  card(W-206,14,190,66,16,1);
  gearIcon(W-186,47,13,'#c98a3c');
  smallCardText(brassStr(save.brass),W-166,54,22);
  smallCardText('brass',W-166,68,11,'rgba(46,26,18,0.55)');
  if(save.gears>0) smallCardText('+'+save.gears*25+'%',W-34,68,11,'rgba(46,26,18,0.55)','right');

  var cx=W/2, cy=214, r=44;
  var frac=Math.max(0,loopT/loopLen());
  ctx.save(); ctx.globalAlpha=0.22; ctx.fillStyle='#2a1410';
  ctx.beginPath(); ctx.arc(cx,cy+4,r+15,0,Math.PI*2); ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.arc(cx,cy,r+15,0,Math.PI*2); ctx.fillStyle='rgba(255,240,214,0.93)'; ctx.fill();
  ctx.lineWidth=3; ctx.strokeStyle='rgba(74,47,34,0.6)'; ctx.stroke();
  for(var i=0;i<10;i++){
    var a=(Math.PI*2/10)*i-Math.PI/2;
    ctx.beginPath();
    ctx.moveTo(cx+Math.cos(a)*(r+4),cy+Math.sin(a)*(r+4));
    ctx.lineTo(cx+Math.cos(a)*(r+9),cy+Math.sin(a)*(r+9));
    ctx.lineWidth=2.5; ctx.strokeStyle='rgba(74,47,34,0.35)'; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(cx,cy,r+1,0,Math.PI*2);
  ctx.lineWidth=3; ctx.strokeStyle='rgba(74,47,34,0.35)'; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx,cy,r,-Math.PI/2,-Math.PI/2+Math.PI*2*frac);
  ctx.lineWidth=12; ctx.lineCap='round';
  ctx.strokeStyle=frac<0.25?'#d2452f':'#2f8f83'; ctx.stroke();
  smallCardText(String(Math.ceil(Math.max(0,loopT))),cx,cy+10,32,INK,'center');

  for(var j=0;j<slots();j++){
    ctx.beginPath(); ctx.arc(cx-((slots()-1)*11)+j*22,cy+r+32,6,0,Math.PI*2);
    ctx.fillStyle=j<clones.length?'#8fd3ff':'rgba(255,240,214,0.35)'; ctx.fill();
    ctx.lineWidth=2; ctx.strokeStyle='rgba(74,47,34,0.5)'; ctx.stroke();
  }
  if(brassFlash>0){
    ctx.save(); ctx.globalAlpha=Math.min(1,brassFlash*2);
    smallCardText('+brass',W-186,96,14,'rgba(255,240,214,0.9)','left');
    ctx.restore();
  }
}
function drawHint(){
  if(hintT<=0) return;
  ctx.save(); ctx.globalAlpha=Math.min(1,hintT/1.2);
  ctx.font='600 17px ui-rounded,system-ui,sans-serif';
  ctx.textAlign='center';
  var lines=wrap(roomData.hint,W-110);
  for(var i=0;i<lines.length;i++){
    ctx.lineWidth=5; ctx.strokeStyle='rgba(46,26,18,0.55)';
    ctx.strokeText(lines[i],W/2,700+i*24);
    ctx.fillStyle='rgba(255,244,224,0.95)';
    ctx.fillText(lines[i],W/2,700+i*24);
  }
  ctx.restore(); ctx.textAlign='left';
}
function wrap(text,maxW){
  var words=text.split(' '), lines=[], line='';
  for(var i=0;i<words.length;i++){
    var test=line?line+' '+words[i]:words[i];
    if(ctx.measureText(test).width>maxW && line){ lines.push(line); line=words[i]; }
    else line=test;
  }
  if(line) lines.push(line);
  return lines;
}
function drawControls(){
  var y=H-146, btns=[];
  btns.push({id:'left', x:22, y:y, w:92, h:92, label:'<'});
  btns.push({id:'right',x:126,y:y, w:92, h:92, label:'>'});
  btns.push({id:'jump', x:W-134,y:y-74,w:106,h:106,label:'JUMP',fs:20});
  if(canDash()) btns.push({id:'dash',x:W-134,y:y+46,w:106,h:106,label:'DASH',fs:20});
  for(var i=0;i<btns.length;i++){
    var b=btns[i];
    ctx.save();
    ctx.beginPath(); ctx.arc(b.x+b.w/2,b.y+b.h/2,b.w/2,0,Math.PI*2);
    ctx.fillStyle='rgba(255,240,214,0.13)'; ctx.fill();
    ctx.lineWidth=2.5; ctx.strokeStyle='rgba(255,240,214,0.34)'; ctx.stroke();
    ctx.fillStyle='rgba(255,246,230,0.72)';
    ctx.font='800 '+(b.fs||28)+'px ui-rounded,system-ui,sans-serif';
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(b.label,b.x+b.w/2,b.y+b.h/2+1);
    ctx.restore();
    uiButtons.push(b);
  }
  ctx.textAlign='left'; ctx.textBaseline='alphabetic';
}
