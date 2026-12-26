import {BLOCK,DECK,MAX_TICKS,STEP,TARGET,createStack,stepStack,deckOffset,cargoWidth} from './stack.js';
const $=id=>document.getElementById(id);
const ctx=$('highway').getContext('2d');
const droneArt=new Image();droneArt.src='/highway-stack/drone.png';
const cargoArt=new Image(), supplyArt=new Image();
cargoArt.src='/highway-stack/cargo-ship.png';
supplyArt.src='/highway-stack/supply-boat.png';
const cargoArtByKind=['crate.png','container-medium.png','container-wide.png'].map(file=>{const image=new Image();image.src='/highway-stack/'+file;return image;});
const controls=[...document.querySelectorAll('[data-thruster]')];
const pointers=new Map(),keys=new Set();
const keyBits={KeyA:1,ArrowLeft:1,KeyD:2,ArrowRight:2};
let dropQueued=false;
let run=createStack(),inputs='',playing=false,crashAt=0,countdownUntil=0,last=0,acc=0,driver,leaderboard=[],message='';
try{
 driver=localStorage.getItem('highway-stack-driver');
 if(!driver){driver=crypto.randomUUID();localStorage.setItem('highway-stack-driver',driver);}
}catch{}
driver??=crypto.randomUUID();
const clearInput=()=>{pointers.clear();keys.clear();dropQueued=false;};
$('drop').onclick=()=>{if(playing&&!countdownUntil)dropQueued=true;};
window.addEventListener('blur',clearInput);
for(const button of controls){
 button.onpointerdown=event=>{
  button.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId,Number(button.dataset.thruster));
 };
 for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,event=>pointers.delete(event.pointerId));
}
window.addEventListener('keydown',event=>{
 if(event.code==='Enter'&&!event.repeat&&!playing&&!$('board').open){
  event.preventDefault();start();return;
 }
 if((event.code==='ArrowDown'||event.code==='KeyS')&&playing&&!$('board').open){event.preventDefault();if(!event.repeat&&!countdownUntil)dropQueued=true;return;}
 if(!playing||$('board').open||!keyBits[event.code])return;
 event.preventDefault();keys.add(event.code);
});
window.addEventListener('keyup',event=>keys.delete(event.code));
function box(x,y,w,h,color,r=0){
 ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
}
function circle(x,y,r,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}

function band(base,amp,offset,color,island=false){
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,390);
 for(let x=0;x<=760;x+=5){
  const wave=Math.sin((x+offset)/(island?69:34));
  ctx.lineTo(x,base+(island?-(Math.max(0,wave)**2):wave+.45*Math.sin((x-offset)/71))*amp);
 }
 ctx.lineTo(760,390);ctx.closePath();ctx.fill();
}
function ship(x,w,big,t,deck){
 const left=x-w/2,right=x+w/2,cab=big?55:38;
 ctx.save();ctx.translate(0,deck);
 const art=big?cargoArt:supplyArt, width=w+cab+7;
 if(art.complete&&art.naturalWidth){
  const height=width*art.naturalHeight/art.naturalWidth;
  ctx.drawImage(art,left-7,11-height,width,height);
 }else{
 const hull=ctx.createLinearGradient(0,-5,0,24);
 hull.addColorStop(0,big?'#ec7951':'#509f9d');
 hull.addColorStop(.39,big?'#b94b3b':'#317f83');
 hull.addColorStop(1,big?'#5f2e40':'#213e59');
 ctx.fillStyle=hull;ctx.beginPath();
 ctx.moveTo(left-9,-5);ctx.lineTo(right+cab,-5);ctx.lineTo(right+cab-16,19);ctx.lineTo(left+6,24);ctx.closePath();ctx.fill();
 box(left,-5,w,6,'#675349',2);
 box(left+2,-5,w-4,1.3,'#ffe0a0');
 for(let i=5;i<w-3;i+=11)box(left+i,-4,.8,3,'#332e37');
 for(let i=7;i<w-6;i+=14)box(left+i,4,6,1,'#e9a47d85');
 box(left+2,6,w+cab-14,3,'#e8b985',1);
 box(right-2,-16,cab-2,17,big?'#f3d9ac':'#e2e5d1',3);
 for(let i=0;i<(big?3:2);i++)box(right+4+i*11,-13,7,6,'#365a6b',1);
 box(right,-17,cab-6,2,'#fff0bd',1);
 box(right+9,-24,4,8,'#393f48',1);
 box(right+8,-25,6,2,'#be6952',1);
 box(right+cab-12,-6,4,2,'#ffe692',1);
 if(big){
  box(right+10,-27,18,4,'#584e56',1);
  circle(right+24,-27,2.5,'#eac795');
 }
 box(right+10,-35,2,11,'#344854');
 box(right+12,-35,10,5,'#ef9860',1);
 for(let i=0;i<(big?5:2);i++)circle(left+10+i*19,15,2,'#edcb91');
 }
 for(let i=0;i<7;i++)box(left-(t*27+i*11)%76,23+i%3*3,11,1.5,'#b7e0d6',1);
 ctx.restore();
}
function crate(x,y,kind=0){
 const width=cargoWidth(kind),left=x-width/2;
 const art=cargoArtByKind[kind];
 if(art?.complete&&art.naturalWidth){ctx.drawImage(art,left,y-BLOCK/2,width,BLOCK);return;}
 const paint=['#e7ad60','#b65e4e','#568c9e'][kind];
 box(left,y-BLOCK/2,width,BLOCK,paint,2);
 box(left+1,y-BLOCK/2+1,width-2,2,'#fff0ba88',1);
 if(kind===0){
  box(left+3,y-8,3,16,'#8d5b3c');
  box(left+width-6,y-8,3,16,'#8d5b3c');
  box(left+1,y+5,width-2,3,'#805634');
 }else{
  for(let dx=3;dx<width-3;dx+=5)box(left+dx,y-7,1.5,14,'#252e4b55',1);
  box(left+2,y+6,width-4,2,'#262c4d90',1);
  box(left+width-8,y-6,5,3,'#f9dc9b',1);
 }
}
function waterSplash(x,age){
 if(age>=1)return;
 ctx.save();ctx.globalAlpha=1-age;
 ctx.strokeStyle='#c9f5ee';ctx.lineWidth=2;
 ctx.beginPath();ctx.ellipse(x,342,4+46*age,2+8*age,0,0,Math.PI*2);ctx.stroke();
 for(let i=0;i<13;i++){
  const spread=(i-6)*9*age;
  const lift=4*age*(1-age)*(20+i%4*10);
  circle(x+spread,342-lift,1+i%3,'#c0edf1');
 }
 ctx.restore();
}
function draw(input,now){
 const t=run.ticks*STEP;

 const sky=ctx.createLinearGradient(0,0,0,260);
 sky.addColorStop(0,'#293a68');sky.addColorStop(.47,'#897b9a');sky.addColorStop(.78,'#e6a389');sky.addColorStop(1,'#ffd29a');
 box(0,0,760,390,sky);
 const glow=ctx.createRadialGradient(568,111,14,568,111,110);
 glow.addColorStop(0,'#ffdc9fa5');glow.addColorStop(1,'#ffcf8900');
 box(451,0,235,221,glow);
 circle(568,111,40,'#ffdda1');
 for(let i=0;i<13;i++){
  const x=((i*143-t*(i%2+2))%950+950)%950-130;
  box(x,53+i*21%137,42+i*17%79,1+i%3,'#ffd7b032',2);
 }
 for(let i=0;i<5;i++){
  const x=((i*184-t*6)%940+940)%940-90,y=55+i%2*30;
  box(x-14,y+4,75,7,'#f4c0ae66',5);
  box(x,y,49,8,'#eab4a694',7);
  box(x+10,y-5,27,8,'#f7c9af91',5);
 }
 for(const [base,amp,speed,color] of [[232,28,4,'#6c6983'],[246,17,10,'#465d76'],[250,2,17,'#518e9a'],[279,3,32,'#327487'],[309,4,49,'#285d77']]){
  band(base,amp,t*speed,color,base<250);
 }
 const lighthouseX=123+Math.sin(t*.10)*19;
 const beam=ctx.createLinearGradient(lighthouseX,205,lighthouseX+112,205);
 beam.addColorStop(0,'#ffe7ad75');beam.addColorStop(1,'#ffe7ad00');
 ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(lighthouseX,205);
 ctx.lineTo(lighthouseX+115,191+Math.sin(t*.9)*8);ctx.lineTo(lighthouseX+115,218+Math.sin(t*.9)*8);ctx.closePath();ctx.fill();
 box(lighthouseX-23,244,49,6,'#435a70',3);
 ctx.fillStyle='#f2d5ad';ctx.beginPath();ctx.moveTo(lighthouseX-5,208);ctx.lineTo(lighthouseX+5,208);ctx.lineTo(lighthouseX+8,245);ctx.lineTo(lighthouseX-8,245);ctx.closePath();ctx.fill();
 box(lighthouseX-6,221,12,5,'#b45b56');
 box(lighthouseX-6,202,12,7,'#465467',2);
 circle(lighthouseX,205,2.7,'#ffe4a4');
 ctx.fillStyle='#a85050';ctx.beginPath();ctx.moveTo(lighthouseX-8,202);ctx.lineTo(lighthouseX,196);ctx.lineTo(lighthouseX+8,202);ctx.fill();
 for(let i=0;i<34;i++){
  const x=((i*113-t*(12+i%4*7))%810+810)%810-20;
  box(x,255+i*29%85+Math.sin(x/28+t*2)*2,9+i%7*3,1.3,'#a1d6d6',1);
 }
 const cargoDeck=DECK+deckOffset(run.ticks),supplyDeck=DECK+deckOffset(run.ticks,true);
 for(let i=0;i<28;i++){
  const x=568+Math.sin(i*8.73+t*.75)*(14+i*1.6);
  box(x,249+i*3.6,7+i%5*3,1.2,i%3?'#f8bc8866':'#ffdda8a0',2);
 }
 ship(TARGET,126,true,t,cargoDeck);
 ship(run.supplier,48,false,t,supplyDeck);
 band(332,3,t*65,'#255b77');
 band(362,5,t*91,'#1a4d69');
 for(let i=0;i<10;i++){
  const x=((i*93-t*83)%810+810)%810-20;
  box(x,369+Math.sin(x/40+t*3)*5+i%3*5,21+i%4*6,1,'#6099aa',1);
 }
 if(run.cargo){
  const loading=Math.min(1,(run.ticks-run.loadedAt)/26);
  ctx.save();
  ctx.beginPath();ctx.rect(run.supplier-27,supplyDeck-25,54,26);ctx.clip();
  crate(run.supplier+36*(1-loading),supplyDeck-BLOCK/2,run.cargoKind);
  ctx.restore();
 }
 for(const parcel of run.loose){
  ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,(930-parcel.age)/60));
  crate(parcel.x,parcel.y,parcel.kind);ctx.restore();
  box(parcel.x-13,parcel.y+6,26,1.5,'#b7ebe0a0',1);
 }
 run.blocks.forEach(block=>crate(block.x,block.y,block.kind));
 for(const block of run.debris){
  ctx.save();ctx.translate(block.x,block.y);ctx.rotate(block.angle);crate(0,0,block.kind);ctx.restore();
 }
 for(const splash of run.splashes)waterSplash(splash.x,(run.ticks-splash.tick)/42);
 if(run.falling){
  ctx.save();ctx.translate(run.falling.x,run.falling.y);ctx.rotate(run.falling.angle);
  crate(0,0,run.falling.kind);ctx.restore();
 }
 if(run.carrying)crate(run.x,run.y+22,run.heldKind);
 if(run.crash){
  if(run.crash.startsWith('Signal lost'))return;
  const age=Math.max(0,(now-crashAt)/630);
  if(run.crash.includes('water')){waterSplash(run.x,age);return;}
  ctx.save();
  ctx.globalAlpha=Math.max(0,1-age);
  circle(run.x,run.y,8+age*42,run.crash.includes('water')?'#b9edf0':'#ffb45f');
  for(let i=0;i<18;i++){
   const a=i*Math.PI/9,r=age*(24+i%6*9);
   circle(run.x+Math.cos(a)*r,run.y+Math.sin(a)*r+age*12,2+i%4,run.crash.includes('water')?'#d5f5f1':i%3?'#ff8552':'#fff0a4');
  }
  ctx.restore();
  return;
 }
 if(run.x<0||run.x>760||run.y<0){
  ctx.fillStyle='#ffe0a0';ctx.font='bold 15px system-ui';ctx.textAlign='center';
  ctx.fillText(run.y<0?'↑ Drone':run.x<0?'← Drone':'Drone →',Math.max(39,Math.min(721,run.x)),Math.max(21,Math.min(322,run.y)));
 }
 ctx.save();ctx.translate(run.x,run.y);ctx.rotate(run.angle);
 if(droneArt.complete&&droneArt.naturalWidth)ctx.drawImage(droneArt,-31,-15,62,30);
 else{box(-19,-2,38,5,'#334750',2);box(-10,-8,20,16,'#f6b859',6);box(-5,-5,10,7,'#284958',3);}
 for(const [x,bit] of [[-18,1],[18,2]]){
  if(!droneArt.naturalWidth){box(x-6,-7,12,10,'#324951',3);box(x-9,-8,18,3,'#d7f0e7',2);}
  const powered=Boolean(input&bit);
  const phase=powered?now*.072*(bit===1?1:-1):.4;
  const hub=x*1.22;
  if(powered){
   ctx.strokeStyle='#f0f7e986';ctx.lineWidth=1;
   ctx.beginPath();ctx.ellipse(hub,-9,10,2.6,0,0,Math.PI*2);ctx.stroke();
  }
  for(let i=0;i<2;i++){
   const angle=phase+i*Math.PI/2,dx=Math.cos(angle)*9,dy=Math.sin(angle)*2.5;
   ctx.strokeStyle=i?'#9fc5c8':'#e0f6ec';ctx.lineWidth=1.6;
   ctx.beginPath();ctx.moveTo(hub-dx,-9-dy);ctx.lineTo(hub+dx,-9+dy);ctx.stroke();
  }
  circle(hub,-9,1.7,'#243f49');
  if(powered){
   const length=15+4*Math.sin(now*.078+bit);
   const flame=ctx.createLinearGradient(x,1,x,length);
   flame.addColorStop(0,'#fff3ac');flame.addColorStop(.24,'#7cffff');flame.addColorStop(.56,'#30b7ff');flame.addColorStop(1,'#a568ff00');
   ctx.fillStyle=flame;ctx.beginPath();ctx.moveTo(x-4,0);ctx.quadraticCurveTo(x-5,length*.55,x,length);
   ctx.quadraticCurveTo(x+5,length*.55,x+4,0);ctx.fill();
   for(let spark=0;spark<4;spark++){
    const phase=(now*.008+spark*.24)%1;
    circle(x+Math.sin(spark*7+now*.014)*phase*7,4+phase*21,1.5-phase*.9,'#7ceeff');
   }
  }
 }
 ctx.restore();
}
function showRows(){
 $('rankings').replaceChildren(...leaderboard.map(row=>{
  const item=document.createElement('li');item.textContent=row.name+' · '+row.distance+' crates';return item;
 }));
}
async function scores(payload){
 try{
  const response=await fetch('/api/highway-stack',payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:undefined);
  const data=await response.json();
  if(!response.ok){
   const detail=response.status===422?'Replay could not be verified. Reload the game before your next flight.':data.error;
   throw Error(detail||'Leaderboard unavailable.');
  }
  leaderboard=data.scores??[];
  showRows();
  $('result').textContent=message||(leaderboard.length?'':'No scores yet.');
  return true;
 }catch(error){
  const detail=error instanceof TypeError||error instanceof SyntaxError?'Leaderboard unavailable.':error.message;
  $('result').textContent=[message,detail].filter(Boolean).join(' ');
  return false;
 }
}
function finish(){
 playing=false;clearInput();
 $('heading').textContent='Flight complete';
 message=[run.crash,run.blocks.length+' crates stacked.'].filter(Boolean).join(' ');
 $('result').textContent=message;showRows();$('board').showModal();
 if(!run.blocks.length){void scores();return;}
 const name='Pilot '+driver.slice(0,4).toUpperCase();
 const day=Math.floor(Date.now()/86400000);
 let best=0;
 try{best=Number(localStorage.getItem('highway-stack-best-world-v12'))||0;}catch{}
 if(run.blocks.length<=best){void scores();return;}
 const score=run.blocks.length;
 void scores({id:driver,name,inputs,day}).then(saved=>{
  if(saved){
   try{localStorage.setItem('highway-stack-best-world',String(score));}catch{}
  }
 });
}
function start(){
 if($('board').open)$('board').close();
 run=createStack();crashAt=0;inputs='';acc=0;playing=true;countdownUntil=performance.now()+3000;clearInput();$('start-panel').hidden=true;
 $('countdown').textContent='3';$('countdown').hidden=false;
}
$('start').onclick=start;$('again').onclick=start;
$('scores').onclick=()=>{
 if($('board').open)return;
 clearInput();message='';$('heading').textContent='World record leaderboard';
 $('result').textContent='';showRows();$('board').showModal();void scores();
};
$('board').onclose=()=>{if(!playing)$('start-panel').hidden=false;};
$('board').addEventListener('keydown',event=>{
 if(event.code==='Enter'&&!event.repeat&&run.done){event.preventDefault();start();}
});
function frame(now){
 const dt=Math.min(.1,(now-last)/1000);last=now;
 let input=0;
 for(const key of keys)input|=keyBits[key];
 for(const bit of pointers.values())input|=bit;
 for(const button of controls)button.classList.toggle('active',Boolean(input&Number(button.dataset.thruster)));
 if(countdownUntil){
  const remaining=countdownUntil-now;
  if(remaining>0){
   const digit=String(Math.ceil(remaining/1000));
   if($('countdown').textContent!==digit)$('countdown').textContent=digit;
  }else{
   countdownUntil=0;
   $('countdown').hidden=true;
  }
 }else if(playing&&!$('board').open){
  acc+=dt;
  while(acc>=STEP&&!run.done){
   acc-=STEP;
   const tickInput=input|(dropQueued?4:0);
   dropQueued=false;
   inputs+=tickInput;stepStack(run,tickInput);
  }
  if(run.done){
   if(!run.crash||run.crash.startsWith('Signal lost'))finish();
   else if(!crashAt)crashAt=now;
   else if(now-crashAt>=550)finish();
  }
 }
 $('drop').disabled=!playing||!run.carrying||Boolean(run.falling);
 $('count').textContent=run.blocks.length;
 $('time').textContent=Math.ceil((MAX_TICKS-run.ticks)*STEP);
 draw(input,now);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
