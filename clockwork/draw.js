"use strict";
/* ---------- game art ---------- */
function platformArt(p,pi){
  var bricks=p.h>=30, rad=bricks?10:12;
  ctx.save(); ctx.globalAlpha=0.28;
  rr(p.x+4,p.y+9,p.w,p.h,rad); ctx.fillStyle='#2a1410'; ctx.fill(); ctx.restore();

  rr(p.x,p.y,p.w,p.h,rad);
  var g=ctx.createLinearGradient(0,p.y,0,p.y+p.h);
  g.addColorStop(0,'#fff3da'); g.addColorStop(0.45,'#f6d6ae'); g.addColorStop(1,'#d9a778');
  ctx.fillStyle=g; ctx.fill();
  ctx.lineWidth=4; ctx.strokeStyle=INK2; ctx.lineJoin='round'; ctx.stroke();

  ctx.save(); rr(p.x,p.y,p.w,p.h,rad); ctx.clip();
  ctx.beginPath(); ctx.moveTo(p.x,p.y+5); ctx.lineTo(p.x+p.w,p.y+3);
  ctx.lineWidth=5; ctx.strokeStyle='rgba(255,255,255,0.75)'; ctx.stroke();
  if(bricks){
    ctx.strokeStyle='#a06a3e'; ctx.lineWidth=2;
    for(var by=p.y+22;by<p.y+p.h;by+=20){
      ctx.globalAlpha=0.22;
      ctx.beginPath(); ctx.moveTo(p.x,by); ctx.lineTo(p.x+p.w,by); ctx.stroke();
      ctx.globalAlpha=0.15;
      for(var bx=p.x+((by-p.y)%40?0:20);bx<p.x+p.w;bx+=40){
        ctx.beginPath(); ctx.moveTo(bx,by-20); ctx.lineTo(bx,by); ctx.stroke();
      }
    }
  } else {
    ctx.globalAlpha=0.16; ctx.strokeStyle='#8a5630'; ctx.lineWidth=2;
    for(var px=p.x+34;px<p.x+p.w-8;px+=46){
      ctx.beginPath(); ctx.moveTo(px,p.y+3); ctx.lineTo(px,p.y+p.h-3); ctx.stroke();
    }
    ctx.globalAlpha=0.35; ctx.fillStyle='#b07a4f';
    for(var i=0;i<Math.floor(p.w/22);i++){
      var sx=p.x+10+i*22, sy=p.y+p.h-7-((i*13)%9);
      ctx.beginPath(); ctx.arc(sx,sy,1.8,0,Math.PI*2); ctx.fill();
    }
  }
  ctx.restore();

  ctx.save(); ctx.globalAlpha=0.5; ctx.fillStyle='#c98a3c';
  for(var rv=p.x+14;rv<p.x+p.w-8;rv+=28){
    ctx.beginPath(); ctx.arc(rv,p.y+Math.min(11,p.h-7),2.1,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();

  if(p.y<H-90){
    for(var c=0;c<2;c++){
      var cx=p.x+(c?p.w-14:14), len=24+((c*8+p.x)%14);
      ctx.save(); ctx.globalAlpha=0.5; ctx.strokeStyle='#4a2f22'; ctx.lineWidth=2.2;
      for(var l=0;l<len;l+=7){
        ctx.beginPath(); ctx.ellipse(cx,p.y+p.h+l+3.5,2.6,3.6,0,0,Math.PI*2); ctx.stroke();
      }
      ctx.restore();
    }
  }
}

/* ---------- level decor ---------- */
function drawDecor(t){
  var d=roomData.decor; if(!d) return;
  for(var i=0;i<d.length;i++){
    var o=d[i];
    if(o.k==='window') decorWindow(o,t);
    else if(o.k==='pipe') decorPipe(o,t);
    else if(o.k==='lamp') decorLamp(o,t);
    else if(o.k==='crate') decorCrate(o,t);
    else if(o.k==='barrel') decorBarrel(o,t);
    else if(o.k==='block') decorBlock(o,t);
  }
}
function decorBlock(o,t){
  var w=30,h=26,x=o.x,y=o.y-h;
  ctx.save(); ctx.globalAlpha=0.3; ctx.fillStyle='#2a1410';
  rr(x+2,y+h-3,w,6,3); ctx.fill(); ctx.restore();
  rr(x,y,w,h,6);
  var g=ctx.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,'#f6e3c2'); g.addColorStop(1,'#c98a3c');
  ctx.fillStyle=g; ctx.fill(); ctx.lineWidth=3; ctx.strokeStyle=INK2; ctx.stroke();
  gearShape(x+w/2,y+h/2,7,8,t*0.4,'#8a5a24',0.85);
  ctx.beginPath(); ctx.arc(x+w/2,y+h/2,3,0,Math.PI*2); ctx.fillStyle='#f6e3c2'; ctx.fill();
}
function decorWindow(o,t){
  var x=o.x,y=o.y,w=o.w,h=o.h;
  softGlow(x+w/2,y+h/2,w*1.1,'rgba(255,214,140,0.5)',0.35);
  rr(x-9,y-9,w+18,h+18,16); ctx.fillStyle='rgba(58,31,26,0.55)'; ctx.fill();
  rr(x,y,w,h,12);
  var g=ctx.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,'#ffe6b0'); g.addColorStop(0.55,'#f7c478'); g.addColorStop(1,'#dd9850');
  ctx.fillStyle=g; ctx.fill();
  ctx.lineWidth=5; ctx.strokeStyle='rgba(58,31,26,0.8)'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x+w/2,y+4); ctx.lineTo(x+w/2,y+h-4);
  ctx.moveTo(x+4,y+h*0.46); ctx.lineTo(x+w-4,y+h*0.46);
  ctx.lineWidth=4; ctx.strokeStyle='rgba(58,31,26,0.7)'; ctx.stroke();
  ctx.save(); ctx.globalAlpha=0.4; ctx.fillStyle='#fff8e4';
  ctx.beginPath(); ctx.moveTo(x+6,y+6); ctx.lineTo(x+w*0.5,y+6); ctx.lineTo(x+6,y+h*0.5); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function decorPipe(o,t){
  var x=o.x,y=o.y,h=o.h;
  rr(x,y,16,h,8);
  var g=ctx.createLinearGradient(x,0,x+16,0);
  g.addColorStop(0,'#e8c088'); g.addColorStop(0.45,'#b8813c'); g.addColorStop(1,'#7d5222');
  ctx.fillStyle=g; ctx.fill(); ctx.lineWidth=2.5; ctx.strokeStyle='rgba(58,31,26,0.75)'; ctx.stroke();
  for(var by=y+30;by<y+h-10;by+=64){
    rr(x-5,by,26,9,4); ctx.fillStyle='#8a5a24'; ctx.fill(); ctx.stroke();
  }
  rr(x-7,y-8,30,12,4); ctx.fillStyle='#a8703f'; ctx.fill(); ctx.stroke();
  rr(x-7,y+h-4,30,12,4); ctx.fillStyle='#a8703f'; ctx.fill(); ctx.stroke();
  gearShape(x+8,y+h*0.55,10,6,t*0.5,'#c98a3c',1);
  ctx.beginPath(); ctx.arc(x+8,y+h*0.55,3.2,0,Math.PI*2); ctx.fillStyle='#5b3a16'; ctx.fill();
}
function decorLamp(o,t){
  var x=o.x,y=o.y;
  ctx.save(); ctx.globalAlpha=0.25; ctx.fillStyle='#2a1410';
  rr(x-4,y-6,14,10,4); ctx.fill(); ctx.restore();
  rr(x-3,y-172,7,172,3);
  var pg=ctx.createLinearGradient(x-3,0,x+4,0);
  pg.addColorStop(0,'#8a5a24'); pg.addColorStop(0.5,'#c98a3c'); pg.addColorStop(1,'#6d4517');
  ctx.fillStyle=pg; ctx.fill(); ctx.lineWidth=2.5; ctx.strokeStyle='rgba(58,31,26,0.75)'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x,y-172); ctx.quadraticCurveTo(x,y-196,x+30,y-194);
  ctx.lineWidth=5; ctx.strokeStyle='#8a5a24'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x+30,y-194); ctx.lineTo(x+30,y-176);
  ctx.lineWidth=3; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x+14,y-176); ctx.lineTo(x+46,y-176); ctx.lineTo(x+38,y-160); ctx.lineTo(x+22,y-160);
  ctx.closePath();
  var sg=ctx.createLinearGradient(0,y-176,0,y-160);
  sg.addColorStop(0,'#f6d9a2'); sg.addColorStop(1,'#b8802f');
  ctx.fillStyle=sg; ctx.fill(); ctx.lineWidth=3; ctx.strokeStyle=INK2; ctx.stroke();
  ctx.beginPath(); ctx.arc(x+30,y-154,6,0,Math.PI*2);
  ctx.fillStyle='#fff3c0'; ctx.fill(); ctx.strokeStyle=INK2; ctx.lineWidth=2.4; ctx.stroke();
  softGlow(x+30,y-150,72,'rgba(255,216,140,0.6)',0.45+Math.sin(t*2+x)*0.07);
}
function decorCrate(o,t){
  var s=o.s||1, w=46*s, h=46*s, x=o.x, y=o.y-h;
  ctx.save(); ctx.globalAlpha=0.25; ctx.fillStyle='#2a1410';
  rr(x+3,y+6,w,h,6); ctx.fill(); ctx.restore();
  rr(x,y,w,h,6);
  var g=ctx.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,'#e6b783'); g.addColorStop(1,'#a8703f');
  ctx.fillStyle=g; ctx.fill(); ctx.lineWidth=3; ctx.strokeStyle='rgba(58,31,26,0.8)'; ctx.stroke();
  ctx.strokeStyle='rgba(110,68,34,0.8)'; ctx.lineWidth=3.5;
  ctx.beginPath(); ctx.moveTo(x+5,y+5); ctx.lineTo(x+w-5,y+h-5);
  ctx.moveTo(x+w-5,y+5); ctx.lineTo(x+5,y+h-5); ctx.stroke();
  ctx.strokeStyle='rgba(255,244,220,0.6)'; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(x+5,y+6); ctx.lineTo(x+w-5,y+6); ctx.stroke();
}
function decorBarrel(o,t){
  var w=42, h=56, x=o.x, y=o.y-h, cx=x+w/2;
  ctx.save(); ctx.globalAlpha=0.25; ctx.fillStyle='#2a1410';
  ctx.beginPath(); ctx.ellipse(cx,y+h,23,6,0,0,Math.PI*2); ctx.fill(); ctx.restore();
  ctx.beginPath();
  ctx.moveTo(x+5,y); ctx.quadraticCurveTo(x-4,y+h/2,x+5,y+h);
  ctx.lineTo(x+w-5,y+h); ctx.quadraticCurveTo(x+w+4,y+h/2,x+w-5,y); ctx.closePath();
  var g=ctx.createLinearGradient(x,0,x+w,0);
  g.addColorStop(0,'#c98a4c'); g.addColorStop(0.45,'#e0ab6a'); g.addColorStop(1,'#8d5a2b');
  ctx.fillStyle=g; ctx.fill(); ctx.lineWidth=3; ctx.strokeStyle=INK2; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(cx,y+2,w*0.4,5,0,0,Math.PI*2);
  ctx.fillStyle='#f0cd97'; ctx.fill(); ctx.lineWidth=2.5; ctx.strokeStyle=INK2; ctx.stroke();
  for(var b=0;b<2;b++){
    var by=y+h*(b?0.72:0.24);
    ctx.beginPath(); ctx.moveTo(x+4,by); ctx.quadraticCurveTo(cx,by-3,x+w-4,by);
    ctx.lineWidth=5; ctx.strokeStyle='#7d5222'; ctx.stroke();
  }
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
  var n=roomData.plates.length, done=0;
  for(var pi=0;pi<n;pi++) if(platePressed(roomData.plates[pi])) done++;
  for(pi=0;pi<n;pi++){
    ctx.beginPath(); ctx.arc(d.x+d.w/2-(n-1)*8+pi*16,d.y-48,5.5,0,Math.PI*2);
    ctx.fillStyle=pi<done?'#8ef0bf':'rgba(255,240,214,0.6)'; ctx.fill();
    ctx.lineWidth=2.4; ctx.strokeStyle='rgba(58,31,26,0.75)'; ctx.stroke();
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
function drawWeights(t){
  for(var i=0;i<weights.length;i++){
    var w=weights[i];
    ctx.save(); ctx.globalAlpha=0.3; ctx.fillStyle='#2a1410';
    rr(w.x+2,w.y+w.h-3,w.w,7,3); ctx.fill(); ctx.restore();
    rr(w.x,w.y,w.w,w.h,6);
    var g=ctx.createLinearGradient(0,w.y,0,w.y+w.h);
    g.addColorStop(0,'#f6e3c2'); g.addColorStop(1,'#c98a3c');
    ctx.fillStyle=g; ctx.fill();
    ctx.lineWidth=3; ctx.strokeStyle=INK2; ctx.stroke();
    gearShape(w.x+w.w/2,w.y+w.h/2,7,8,0.3,'#8a5a24',0.85);
    ctx.beginPath(); ctx.arc(w.x+w.w/2,w.y+w.h/2,3,0,Math.PI*2);
    ctx.fillStyle='#f6e3c2'; ctx.fill();
  }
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
  var frac=Math.max(0,Math.min(1,loopT/loopLen()));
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
