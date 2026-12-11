"use strict";
/* ---------- painted look helpers ---------- */
var PAL=[
 {sky:['#ffcf9a','#f79b73','#b5565c'], ridge:['#b1585a','#8a4149','#542a38'], light:'#ffe1a0',
  orb:'#fff0c0', orbGlow:'rgba(255,214,140,0.35)', fog:'rgba(255,196,150,0.20)'},
 {sky:['#31505a','#22434e','#152f3a'], ridge:['#35635f','#25505a','#15333f'], light:'#a9edd4',
  orb:'#d8fff2', orbGlow:'rgba(140,230,210,0.22)', fog:'rgba(120,220,205,0.13)'},
 {sky:['#c6e7f2','#9ccbe2','#6b9cbb'], ridge:['#9dc4d8','#79a5c2','#547f9e'], light:'#fff8d8',
  orb:'#fff9de', orbGlow:'rgba(255,250,220,0.45)', fog:'rgba(255,255,255,0.28)'},
 {sky:['#2e2b4c','#252a45','#151a2e'], ridge:['#3c3757','#2c2947','#191832'], light:'#ffe8a8',
  orb:'#fff6d2', orbGlow:'rgba(255,226,156,0.26)', fog:'rgba(150,166,224,0.13)'}
];
var grain=null, grainPat=null;
function initGrain() {
  var g=document.createElement('canvas'); g.width=g.height=132;
  var gx=g.getContext('2d'), img=gx.createImageData(132,132);
  for(var i=0;i<img.data.length;i+=4){
    var v=Math.random()*255|0;
    img.data[i]=v; img.data[i+1]=v; img.data[i+2]=v; img.data[i+3]=22;
  }
  gx.putImageData(img,0,0); grain=g; grainPat=ctx.createPattern(g,'repeat');
}
function grainOverlay(a){
  if(!grainPat) return;
  ctx.save(); ctx.globalAlpha=a; ctx.fillStyle=grainPat; ctx.fillRect(0,0,W,H); ctx.restore();
}
function vignette(a){
  var g=ctx.createRadialGradient(W/2,H*0.46,H*0.22,W/2,H*0.5,H*0.8);
  g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(26,10,6,'+a+')');
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
}
function rr(x,y,w,h,r){
  var k=Math.min(r,Math.abs(w)/2,Math.abs(h)/2);
  ctx.beginPath();
  ctx.moveTo(x+k,y);
  ctx.arcTo(x+w,y,x+w,y+h,k);
  ctx.arcTo(x+w,y+h,x,y+h,k);
  ctx.arcTo(x,y+h,x,y,k);
  ctx.arcTo(x,y,x+w,y,k);
  ctx.closePath();
}
function softGlow(x,y,r,col,a){
  var g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col); g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha=a; ctx.fillStyle=g;
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); ctx.restore();
}
function ridge(y0,amp,freq,seed,c1,c2,drift,fac){
  var pts=[], x, y;
  var off=(typeof camX==='number'?camX:0)*(fac===undefined?0.2:fac);
  for(x=-40;x<=W+40;x+=16){
    y=y0+Math.sin((x+off)*freq+seed+drift)*amp+Math.sin((x+off)*freq*2.7+seed*2+drift*0.6)*amp*0.34;
    pts.push([x,y]);
  }
  var g=ctx.createLinearGradient(0,y0-amp,0,H);
  g.addColorStop(0,c1); g.addColorStop(1,c2);
  ctx.beginPath(); ctx.moveTo(-40,H+12);
  for(var i=0;i<pts.length;i++) ctx.lineTo(pts[i][0],pts[i][1]);
  ctx.lineTo(W+40,H+12); ctx.closePath();
  ctx.fillStyle=g; ctx.fill();
  ctx.save(); ctx.globalAlpha=0.09; ctx.lineWidth=2; ctx.strokeStyle='#fff3d6';
  ctx.beginPath(); ctx.moveTo(pts[0][0],pts[0][1]);
  for(i=1;i<pts.length;i++) ctx.lineTo(pts[i][0],pts[i][1]);
  ctx.stroke(); ctx.restore();
}
function gearShape(x,y,r,teeth,rot,col,alpha){
  ctx.save(); ctx.translate(x,y); ctx.rotate(rot); ctx.globalAlpha=alpha;
  ctx.beginPath();
  for(var i=0;i<teeth*2;i++){
    var a=(Math.PI*i)/teeth, rr2=(i%2)?r:r*1.18;
    ctx.lineTo(Math.cos(a)*rr2,Math.sin(a)*rr2);
  }
  ctx.closePath(); ctx.fillStyle=col; ctx.fill();
  ctx.beginPath(); ctx.arc(0,0,r*0.3,0,Math.PI*2);
  ctx.fillStyle=col; ctx.fill();
  ctx.restore();
}
function paintText(txt,x,y,size,col1,col2,ink,w){
  ctx.save();
  ctx.font='800 '+size+'px ui-rounded,system-ui,-apple-system,sans-serif';
  ctx.textAlign='center'; ctx.textBaseline='alphabetic';
  ctx.lineJoin='round';
  var g=ctx.createLinearGradient(0,y-size,0,y+size*0.15);
  g.addColorStop(0,col1); g.addColorStop(1,col2);
  ctx.lineWidth=w||Math.max(6,size*0.16); ctx.strokeStyle=ink||INK;
  ctx.strokeText(txt,x,y+size*0.04);
  ctx.fillStyle=g; ctx.fillText(txt,x,y);
  ctx.restore();
}

/* ---------- particles ---------- */
var dust=[], sparks=[];
for(var di=0;di<26;di++) dust.push({x:Math.random()*W,y:Math.random()*H,r:1+Math.random()*2.6,vx:(Math.random()-0.5)*8,vy:-4-Math.random()*10,a:0.15+Math.random()*0.35});
function updateDust(dt){
  for(var i=0;i<dust.length;i++){
    var d=dust[i];
    d.x+=d.vx*dt; d.y+=d.vy*dt;
    if(d.y<-10){ d.y=H+10; d.x=Math.random()*W; }
    if(d.x<-10) d.x=W+10; if(d.x>W+10) d.x=-10;
  }
  for(var j=sparks.length-1;j>=0;j--){
    var s=sparks[j];
    s.x+=s.vx*dt; s.y+=s.vy*dt; s.vy+=900*dt; s.life-=dt;
    if(s.life<=0) sparks.splice(j,1);
  }
}
function burst(x,y){
  for(var i=0;i<9;i++){
    var a=Math.random()*Math.PI*2, sp=60+Math.random()*170;
    sparks.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-90,life:0.5+Math.random()*0.4,r:1.4+Math.random()*2.4});
  }
}
function drawDust(){
  for(var i=0;i<dust.length;i++){
    var d=dust[i];
    ctx.save(); ctx.globalAlpha=d.a; ctx.fillStyle='#fff4d8';
    ctx.beginPath(); ctx.arc(d.x,d.y,d.r,0,Math.PI*2); ctx.fill(); ctx.restore();
  }
}
function drawSparks(){
  for(var j=0;j<sparks.length;j++){
    var s=sparks[j];
    ctx.save(); ctx.globalAlpha=Math.max(0,Math.min(1,s.life*1.6));
    ctx.fillStyle='#ffe08a';
    ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,Math.PI*2); ctx.fill(); ctx.restore();
  }
}
function drawParticles(){ drawDust(); drawSparks(); }

/* ---------- backdrop ---------- */
function drawBackdrop(t,pi,full){
  var P=PAL[Math.min(pi||0,PAL.length-1)];
  var cm=(typeof camX==='number'?camX:0);
  var g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,P.sky[0]); g.addColorStop(0.55,P.sky[1]); g.addColorStop(1,P.sky[2]);
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);

  softGlow(W*0.72,H*0.17,220,P.orbGlow,1);
  ctx.beginPath(); ctx.arc(W*0.72,H*0.17,74,0,Math.PI*2);
  ctx.fillStyle=P.orb; ctx.fill();
  ctx.save(); ctx.globalAlpha=0.5; ctx.beginPath(); ctx.arc(W*0.72,H*0.17,74,0,Math.PI*2);
  ctx.lineWidth=3; ctx.strokeStyle='#fff8e4'; ctx.stroke(); ctx.restore();

  gearShape(W*0.18-cm*0.05,H*0.30,86,12,t*0.06,'#ffffff',0.10);
  gearShape(W*0.86-cm*0.08,H*0.52,54,10,-t*0.09,'#ffffff',0.08);

  ridge(H*0.62,46,0.0055,1.3,P.ridge[0],P.ridge[1],t*0.02,0.10);
  ridge(H*0.75,38,0.007,3.1,P.ridge[1],P.ridge[2],t*0.04,0.16);
  ridge(H*0.88,26,0.009,5.3,P.ridge[2],'#3a1c24',t*0.06,0.24);

  midground(pi||0,t);

  var fg=ctx.createLinearGradient(0,H*0.55,0,H);
  fg.addColorStop(0,'rgba(0,0,0,0)'); fg.addColorStop(1,P.fog);
  ctx.fillStyle=fg; ctx.fillRect(0,H*0.5,W,H*0.5);

  if(full!==false){ grainOverlay(0.5); vignette(0.42); }
}

function wrapX(x,period){ return ((x%period)+period)%period; }
function skyHouse(x,y,w,h){
  var g=ctx.createLinearGradient(0,y,0,H*0.9);
  g.addColorStop(0,'#80424a'); g.addColorStop(1,'#47212e');
  ctx.fillStyle=g;
  ctx.beginPath(); ctx.moveTo(x,H*0.92); ctx.lineTo(x,y);
  ctx.lineTo(x+w*0.5,y-26); ctx.lineTo(x+w,y); ctx.lineTo(x+w,H*0.92); ctx.closePath(); ctx.fill();
  ctx.save();
  for(var j=0;j<7;j++){
    for(var i=0;i<4;i++){
      var wx=x+22+i*44, wy=y+34+j*52;
      if(wx>x+w-18||wy>H*0.86||((i+j*3)%4)===0) continue;
      ctx.globalAlpha=0.16+((i*2+j)%5)*0.045;
      ctx.fillStyle='#ffd489'; ctx.fillRect(wx,wy,9,13);
    }
  }
  ctx.restore();
}
function midground(pi,t){
  var cam=(typeof camX==='number'?camX:0);
  if(pi===0){
    var period=640, off=cam*0.34;
    for(var i=0;i<5;i++){
      var bw=124+(i%2)*20, bh=126+((i*47)%84), by=H*0.80-bh;
      for(var k=-1;k<=1;k++) skyHouse(wrapX(-34+i*122-off,period)+k*period-120,by,bw,bh);
    }
    ctx.save(); ctx.globalAlpha=0.5; ctx.fillStyle='#3d1b28';
    ctx.fillRect(-10,H*0.90,W+20,60); ctx.restore();
  } else if(pi===1){
    var p1=580, o1=cam*0.4;
    ctx.save();
    for(var c=0;c<2;c++){
      for(var k1=-1;k1<=1;k1++){
        var cx=wrapX((c?470:-20)-o1,p1)+k1*p1;
        var cg=ctx.createLinearGradient(cx,0,cx+90,0);
        cg.addColorStop(0,'#16323c'); cg.addColorStop(0.5,'#24454d'); cg.addColorStop(1,'#122b34');
        ctx.fillStyle=cg; ctx.fillRect(cx,H*0.16,90,H*0.78);
        ctx.beginPath(); ctx.arc(cx+45,H*0.16,45,Math.PI,0); ctx.fill();
      }
    }
    gearShape(W*0.5-cam*0.06,H*0.34,120,14,t*0.05,'#7fd6c2',0.09);
    gearShape(W*0.86-cam*0.1,H*0.62,64,10,-t*0.08,'#7fd6c2',0.10);
    ctx.globalAlpha=0.35;
    ctx.strokeStyle='#7fd6c2'; ctx.lineWidth=2;
    for(var k=0;k<3;k++){
      ctx.beginPath(); ctx.moveTo(W*0.5-cam*0.06,H*0.34);
      ctx.lineTo(W*0.5-cam*0.06+Math.cos(t*0.3+k*2.1)*180,H*0.34+Math.sin(t*0.3+k*2.1)*120);
      ctx.stroke();
    }
    ctx.restore();
  } else if(pi===2){
    var p2=620, o2=cam*0.5;
    var cc=[[130,H*0.60,1.0],[380,H*0.68,0.8],[220,H*0.78,1.15],[470,H*0.86,0.9],[60,H*0.90,0.85]];
    for(var m=0;m<cc.length;m++){
      for(var k2=-1;k2<=1;k2++){
        var bx=wrapX(cc[m][0]-o2,p2)+k2*p2+Math.sin(t*0.06+m)*8, by=cc[m][1], s=cc[m][2];
        ctx.save(); ctx.globalAlpha=0.5;
        ctx.beginPath(); ctx.ellipse(bx,by,110*s,30*s,0,0,Math.PI*2);
        ctx.fillStyle='#eef8fd'; ctx.fill();
        ctx.beginPath(); ctx.ellipse(bx-30*s,by-12*s,62*s,26*s,0,0,Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(bx+42*s,by-8*s,54*s,22*s,0,0,Math.PI*2); ctx.fill();
        ctx.restore();
        ctx.save(); ctx.globalAlpha=0.22;
        ctx.beginPath(); ctx.ellipse(bx,by+10*s,100*s,18*s,0,0,Math.PI*2);
        ctx.fillStyle='#9dc0d6'; ctx.fill(); ctx.restore();
      }
    }
  } else {
    var p3=600, o3=cam*0.3, fy=H*0.84;
    for(var b=0;b<4;b++){
      for(var k3=-1;k3<=1;k3++){
        var bx2=wrapX(b*160-o3,p3)+k3*p3-80;
        var bw2=140+(b%2)*46, bh2=200+((b*53)%90);
        var bg=ctx.createLinearGradient(0,fy-bh2,0,fy+40);
        bg.addColorStop(0,'#2b2743'); bg.addColorStop(1,'#1b182e');
        ctx.fillStyle=bg; ctx.fillRect(bx2,fy-bh2,bw2,bh2+40);
        ctx.beginPath(); ctx.moveTo(bx2,fy-bh2); ctx.lineTo(bx2+bw2*0.5,fy-bh2-26); ctx.lineTo(bx2+bw2,fy-bh2); ctx.closePath(); ctx.fill();
        ctx.fillStyle='#201d33'; ctx.fillRect(bx2+bw2*0.64,fy-bh2-70,24,76);
        for(var j2=0;j2<5;j2++){
          for(var i2=0;i2<3;i2++){
            if(((i2*2+j2*3)%5)===0) continue;
            ctx.fillStyle='rgba(255,214,140,'+(0.24+((i2+j2)%3)*0.13).toFixed(2)+')';
            ctx.fillRect(bx2+22+i2*44,fy-bh2+28+j2*40,11,16);
          }
        }
      }
    }
    ctx.save(); ctx.globalAlpha=0.55; ctx.fillStyle='#151327';
    ctx.fillRect(-10,H*0.90,W+20,70);
    ctx.fillStyle='#252140';
    for(var f=-10;f<W+20;f+=26) ctx.fillRect(f,H*0.865,6,44);
    ctx.restore();
  }
}
