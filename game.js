(() => {
  const canvas=document.querySelector('#world'),ctx=canvas.getContext('2d'),mini=document.querySelector('#minimap'),mctx=mini.getContext('2d');
  let W=innerWidth,H=innerHeight,dpr=1;
  function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();
  const world={w:2800,h:2200,road:116,step:410};
  const roadsX=[180,590,1000,1410,1820,2230,2640],roadsY=[150,560,970,1380,1790,2200];
  const player={x:590,y:970,angle:0,speed:0,health:100};let camera={x:0,y:0};let playing=false,inCar=true,job=false,jobPhase=0,cash=8650,heat=0,time=0;
  const goal={x:2230,y:560};
  const colors=['#51534c','#414943','#555149','#4b514b','#5c5549','#434c4d','#4d4d47'];
  const buildings=[];
  for(let ix=0;ix<roadsX.length-1;ix++)for(let iy=0;iy<roadsY.length-1;iy++){
    const x=roadsX[ix]+world.road/2+12,y=roadsY[iy]+world.road/2+12,w=world.step-world.road-24,h=world.step-world.road-24;
    let seed=(ix*31+iy*17+9);const rng=()=>{seed=(seed*9301+49297)%233280;return seed/233280};
    const park=(ix===2&&iy===2)||(ix===4&&iy===3);
    if(park){buildings.push({x,y,w,h,park:true,seed});continue}
    const cols=2+(rng()>.5?1:0),rows=2+(rng()>.45?1:0),gap=9,bw=(w-gap*(cols+1))/cols,bh=(h-gap*(rows+1))/rows;
    for(let cx=0;cx<cols;cx++)for(let cy=0;cy<rows;cy++){
      const px=x+gap+cx*(bw+gap),py=y+gap+cy*(bh+gap),ww=bw*(.78+rng()*.2),hh=bh*(.78+rng()*.2);
      buildings.push({x:px,y:py,w:ww,h:hh,color:colors[Math.floor(rng()*colors.length)],height:18+rng()*35,seed:rng()*100});
    }
  }
  const traffic=[];const trafficColors=['#a49a85','#35545a','#6c5144','#9e4338','#b5b5a8','#536351'];
  for(let i=0;i<25;i++){const horizontal=i%2===0,road=(horizontal?roadsY:roadsX)[Math.floor(Math.random()*(horizontal?roadsY.length:roadsX.length))];traffic.push({x:horizontal?Math.random()*world.w:road+(Math.random()-.5)*26,y:horizontal?road+(Math.random()-.5)*26:Math.random()*world.h,a:horizontal?(Math.random()>.5?0:Math.PI):Math.PI/2,spd:30+Math.random()*40,color:trafficColors[i%trafficColors.length],phase:Math.random()*9})}
  const rain=Array.from({length:180},()=>({x:Math.random()*W,y:Math.random()*H,l:8+Math.random()*14,s:250+Math.random()*250}));
  const keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault();if(e.key==='Enter'&&playing&&!job)acceptJob();if(e.key.toLowerCase()==='e'&&playing)toggleCar()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
  document.querySelector('#startButton').onclick=()=>{playing=true;document.querySelector('#startOverlay').classList.add('gone');toast('YOU ARE ON YOUR OWN TONIGHT')};document.querySelector('#acceptJob').onclick=acceptJob;
  function acceptJob(){if(job)return;job=true;jobPhase=0;document.querySelector('#missionCard').classList.add('hidden');document.querySelector('#objective').classList.remove('hidden');document.querySelector('#objectiveText').textContent='Get to the marina';toast('JOB ACCEPTED · DRIVE TO THE MARINA')}
  function completeJob(){cash+=2400;document.querySelector('#cash').textContent='$'+cash.toLocaleString();job=false;jobPhase=0;document.querySelector('#objective').classList.add('hidden');document.querySelector('#missionCard').classList.remove('hidden');document.querySelector('#missionCard h1').innerHTML='NICE <em>WORK.</em>';document.querySelector('#missionCard p').innerHTML='Word gets around. There may be<br/>another job when you’re ready.';document.querySelector('#acceptJob span').textContent='TAKE ANOTHER JOB';document.querySelector('#jobDistance').textContent='0.8 MI';toast('HANDOFF COMPLETE · +$2,400')}
  function toggleCar(){if(Math.abs(player.speed)>10)return toast('SLOW DOWN FIRST');inCar=!inCar;document.querySelector('#vehicleName').textContent=inCar?'KARIN ASTEROPE':'ON FOOT';toast(inCar?'BACK IN THE DRIVER’S SEAT':'ON FOOT · FIND A RIDE')}
  let toastTimer;function toast(t){const el=document.querySelector('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2200)}
  function nearRoad(x,y){return roadsX.some(v=>Math.abs(x-v)<world.road*.54)||roadsY.some(v=>Math.abs(y-v)<world.road*.54)}
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function update(dt){time+=dt;if(!playing)return;
    const f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0),turn=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
    const max=inCar?175:35;player.speed+=f*(inCar?100:45)*dt;if(!f)player.speed*=Math.pow(inCar ? .975 : .91,dt*60);if(keys[' '])player.speed*=Math.pow(.9,dt*60);player.speed=clamp(player.speed,-55,max);
    const turnFactor=Math.min(1,Math.abs(player.speed)/28);player.angle+=turn*turnFactor*(inCar?1.8:2.8)*dt*Math.sign(player.speed||1);
    let nx=player.x+Math.cos(player.angle)*player.speed*dt,ny=player.y+Math.sin(player.angle)*player.speed*dt;
    if(!nearRoad(nx,ny)){player.speed*=-.22;nx=player.x;ny=player.y;if(Math.abs(player.speed)>48){player.health-=3;heat=Math.min(5,heat+.08)}}player.x=clamp(nx,20,world.w-20);player.y=clamp(ny,20,world.h-20);
    for(const c of traffic){c.x+=Math.cos(c.a)*c.spd*dt;c.y+=Math.sin(c.a)*c.spd*dt;if(c.x<0)c.x=world.w;if(c.x>world.w)c.x=0;if(c.y<0)c.y=world.h;if(c.y>world.h)c.y=0;const dx=c.x-player.x,dy=c.y-player.y;if(dx*dx+dy*dy<1250){player.speed*=.7;heat=Math.min(5,heat+.12);toast('VEHICLE COLLISION · HEAT INCREASED')}}
    camera.x=clamp(player.x-W*.5,0,world.w-W);camera.y=clamp(player.y-H*.5,0,world.h-H);
    const dist=Math.hypot(goal.x-player.x,goal.y-player.y);if(job&&jobPhase===0&&dist<95){jobPhase=1;document.querySelector('#objectiveText').textContent='Package secured · lose the tail';document.querySelector('#objectiveLabel').textContent='PACKAGE COLLECTED';heat=Math.max(heat,1);toast('PACKAGE SECURED · POLICE ARE LOOKING')}
    if(job&&jobPhase===1&&dist>380){jobPhase=2;document.querySelector('#objectiveText').textContent='Deliver the package';document.querySelector('#objectiveLabel').textContent='SHAKE THE TAIL';toast('YOU LOST THEM · MAKE THE DROP')}
    if(job&&jobPhase===2&&dist<105)completeJob();
    const speed=Math.abs(player.speed);document.querySelector('#speed').textContent=String(Math.round(speed*.62)).padStart(3,'0');if(job){const miles=dist/1600;document.querySelector('#objectiveDistance').textContent=miles.toFixed(1)+' mi'}
    document.querySelector('#stars').textContent='★'.repeat(Math.ceil(heat))+'☆'.repeat(5-Math.ceil(heat));heat=Math.max(0,heat-dt*.008);
    for(const r of rain){r.y+=r.s*dt;r.x-=r.s*.17*dt;if(r.y>H){r.y=-r.l;r.x=Math.random()*W}}
  }
  function roundRect(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
  function drawCar(c,x,y,a,color,playerCar=false){c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#0008';roundRect(c,-15,-8,36,20,5);c.fill();c.fillStyle=color;roundRect(c,-18,-10,36,20,5);c.fill();c.fillStyle=playerCar?'#273c3e':'#333b39';roundRect(c,-9,-8,18,16,4);c.fill();c.fillStyle='#617176';c.globalAlpha=.65;roundRect(c,-7,-7,12,14,3);c.fill();c.globalAlpha=1;c.fillStyle='#ffebbd';c.fillRect(15,-7,2,4);c.fillRect(15,3,2,4);c.fillStyle='#b93b32';c.fillRect(-18,-7,2,4);c.fillRect(-18,3,2,4);c.fillStyle='#171a19';c.fillRect(-10,-12,8,2);c.fillRect(6,-12,8,2);c.fillRect(-10,10,8,2);c.fillRect(6,10,8,2);if(playerCar){c.shadowColor='#f2d6a0';c.shadowBlur=20;c.fillStyle='#f3d8a0';c.globalAlpha=.2;c.beginPath();c.moveTo(16,-7);c.lineTo(125,-32);c.lineTo(125,32);c.lineTo(16,7);c.fill();c.globalAlpha=1}c.restore()}
  function draw(){ctx.clearRect(0,0,W,H);ctx.save();ctx.translate(-camera.x,-camera.y);ctx.fillStyle='#202722';ctx.fillRect(0,0,world.w,world.h);
    // Ground texture and city blocks
    for(let x=0;x<world.w;x+=48)for(let y=0;y<world.h;y+=48){ctx.fillStyle=((x*13+y*7)%5===0)?'#252b25':'#222822';ctx.fillRect(x,y,46,46)}
    for(const r of roadsY){ctx.fillStyle='#363a36';ctx.fillRect(0,r-world.road/2,world.w,world.road);ctx.fillStyle='#414540';ctx.fillRect(0,r-world.road/2,world.w,4);ctx.fillRect(0,r+world.road/2-4,world.w,4);ctx.strokeStyle='#77766a';ctx.globalAlpha=.45;ctx.setLineDash([25,25]);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,r);ctx.lineTo(world.w,r);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1}
    for(const r of roadsX){ctx.fillStyle='#363a36';ctx.fillRect(r-world.road/2,0,world.road,world.h);ctx.fillStyle='#414540';ctx.fillRect(r-world.road/2,0,4,world.h);ctx.fillRect(r+world.road/2-4,0,4,world.h);ctx.strokeStyle='#77766a';ctx.globalAlpha=.4;ctx.setLineDash([25,25]);ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(r,world.h);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1}
    // Wet street sheen
    ctx.globalAlpha=.16;for(let i=0;i<110;i++){const x=(i*197+43)%world.w,y=(i*137+22)%world.h;if(nearRoad(x,y)){ctx.fillStyle=i%2?'#c4c7b4':'#b3aaa0';ctx.fillRect(x,y,2+(i%5),1)}}ctx.globalAlpha=1;
    // Crosswalks and lamps
    for(const x of roadsX)for(const y of roadsY){ctx.fillStyle='#77766e';ctx.globalAlpha=.5;for(let j=-4;j<=4;j++){ctx.fillRect(x-66,y+j*9,18,4);ctx.fillRect(x+48,y+j*9,18,4);ctx.fillRect(x+j*9,y-66,4,18);ctx.fillRect(x+j*9,y+48,4,18)}ctx.globalAlpha=1}
    // Blocks, buildings, parks
    for(const b of buildings){if(b.park){ctx.fillStyle='#303b30';ctx.fillRect(b.x,b.y,b.w,b.h);ctx.fillStyle='#51534a';for(let j=0;j<4;j++){ctx.fillRect(b.x+15,b.y+25+j*52,b.w-30,3);ctx.fillRect(b.x+30+j*62,b.y+12,3,b.h-24)}for(let j=0;j<24;j++){const tx=b.x+20+(j*67)%(b.w-40),ty=b.y+22+(j*43)%(b.h-44);ctx.fillStyle=j%3?'#536348':'#6b674d';ctx.beginPath();ctx.arc(tx,ty,7+(j%3),0,7);ctx.fill()}continue}
      ctx.fillStyle='#111713';ctx.fillRect(b.x-5,b.y-3,b.w+10,b.h+11);ctx.fillStyle=b.color;ctx.fillRect(b.x,b.y,b.w,b.h);ctx.fillStyle='#66665b';ctx.globalAlpha=.22;ctx.fillRect(b.x+4,b.y+4,b.w-8,3);ctx.globalAlpha=1;
      // rooftop detail, window grids
      ctx.fillStyle='#303a37';const rw=Math.min(35,b.w*.34),rh=Math.min(28,b.h*.32);ctx.fillRect(b.x+b.w*.5-rw/2,b.y+b.h*.5-rh/2,rw,rh);ctx.strokeStyle='#707068';ctx.lineWidth=1;ctx.strokeRect(b.x+b.w*.5-rw/2,b.y+b.h*.5-rh/2,rw,rh);
      for(let wx=b.x+8;wx<b.x+b.w-5;wx+=15){for(let wy=b.y+8;wy<b.y+b.h-5;wy+=14){if((Math.floor(wx+wy+b.seed)%7)<2){ctx.fillStyle='#d0a66b';ctx.globalAlpha=.44;ctx.fillRect(wx,wy,4,3)}}}ctx.globalAlpha=1;
      ctx.fillStyle='#9a8060';ctx.globalAlpha=.5;ctx.fillRect(b.x+b.w*.5-4,b.y+b.h-5,8,5);ctx.globalAlpha=1;
    }
    // Street lamps with warm pools
    for(const x of roadsX)for(const y of roadsY){for(const [ox,oy] of [[-74,-73],[74,73]]){const gx=x+ox,gy=y+oy;const gr=ctx.createRadialGradient(gx,gy,0,gx,gy,64);gr.addColorStop(0,'#deb97625');gr.addColorStop(1,'#e0bb7000');ctx.fillStyle=gr;ctx.fillRect(gx-64,gy-64,128,128);ctx.fillStyle='#d8c18c';ctx.fillRect(gx-2,gy-2,4,4)}}
    if(job&&jobPhase===0){ctx.save();ctx.translate(goal.x,goal.y);ctx.strokeStyle='#e9a34e';ctx.globalAlpha=.7+.25*Math.sin(time*4);ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,26+Math.sin(time*3)*4,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#e9a34e';ctx.font='14px Manrope';ctx.fillText('◆',-6,5);ctx.restore()}
    for(const c of traffic)drawCar(ctx,c.x,c.y,c.a,c.color);
    drawCar(ctx,player.x,player.y,player.angle,inCar?'#73806f':'#c38754',inCar);
    if(!inCar){ctx.fillStyle='#e3bc87';ctx.beginPath();ctx.arc(player.x,player.y,5,0,7);ctx.fill();ctx.fillStyle='#293632';ctx.fillRect(player.x-4,player.y+4,8,10)}
    ctx.restore();
    // Rain and atmospheric streaks
    ctx.strokeStyle='#b5c4c0';ctx.lineWidth=1;ctx.globalAlpha=.23;for(const r of rain){ctx.beginPath();ctx.moveTo(r.x,r.y);ctx.lineTo(r.x-3,r.y+r.l);ctx.stroke()}ctx.globalAlpha=1;
    // GPS route arrow from player to mission
    if(job){const sx=goal.x-camera.x,sy=goal.y-camera.y;if(sx<20||sx>W-20||sy<20||sy>H-20){const a=Math.atan2(sy-H/2,sx-W/2),rx=clamp(W/2+Math.cos(a)*(W*.36),24,W-24),ry=clamp(H/2+Math.sin(a)*(H*.36),90,H-70);ctx.save();ctx.translate(rx,ry);ctx.rotate(a);ctx.fillStyle='#e9a34e';ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-8,-6);ctx.lineTo(-5,0);ctx.lineTo(-8,6);ctx.fill();ctx.restore()}}
    drawMini();
  }
  function drawMini(){mctx.fillStyle='#29302a';mctx.fillRect(0,0,192,192);mctx.fillStyle='#414640';for(const x of roadsX)mctx.fillRect(x/world.w*192-2,0,4,192);for(const y of roadsY)mctx.fillRect(0,y/world.h*192-2,192,4);for(const b of buildings)if(b.park){mctx.fillStyle='#536348';mctx.fillRect(b.x/world.w*192,b.y/world.h*192,b.w/world.w*192,b.h/world.h*192)}mctx.fillStyle='#737568';mctx.beginPath();mctx.arc(player.x/world.w*192,player.y/world.h*192,3,0,7);mctx.fill();if(job){mctx.fillStyle='#e9a34e';mctx.beginPath();mctx.arc(goal.x/world.w*192,goal.y/world.h*192,3,0,7);mctx.fill()}}
  let last=performance.now();function frame(now){const dt=Math.min((now-last)/1000,.04);last=now;update(dt);draw();requestAnimationFrame(frame)}requestAnimationFrame(frame);
})();
