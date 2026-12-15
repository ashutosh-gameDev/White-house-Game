export const DAY=86400000;
export const DT=1/60;
const DYNAMIC_STAGE_DAY=20797; // 2026-12-10 UTC
const TERRAIN_UPDATE_DAY=20800; // 2026-12-13 UTC
const LONG_STAGE_DAY=20802; // 2026-12-15 UTC
const mapLengths={compact:320,large:560,rally:800,expedition:1200};
export const FINISH_GATE={postOffset:5.45,postWidth:.32,crossingOffset:.15};
export const inputCodes='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
export function mulberry32(seed){
 return ()=>{
  let t=seed=(seed+0x6D2B79F5)|0;
  t=Math.imul(t^(t>>>15),t|1);
  t^=t+Math.imul(t^(t>>>7),t|61);
  return ((t^(t>>>14))>>>0)/4294967296;
 };
}
export function eventFor(now=Date.now()){
 const day=Math.floor(now/DAY), seed=(Math.imul(day,2654435761)^0x7413ef18)>>>0;
 const rand=mulberry32(seed);
 const prefix=['Khimsar','Hampi','Majuli','Chitkul','Malana','Mandawa','Kumbalangi','Ziro'];
 const suffix=['Village Trail','River Road','Hill Track','Field Loop','Ghat Run','Dirt Stage'];
 const name=prefix[Math.floor(rand()*prefix.length)]+' '+suffix[Math.floor(rand()*suffix.length)];
 const biome=Math.floor(rand()*3);
 if(day<DYNAMIC_STAGE_DAY)return {day,seed,name,biome,length:448+Math.floor(rand()*5)*32};
 const offset=day-DYNAMIC_STAGE_DAY;
 const layout=routeDesigns[(offset*5+1)%routeDesigns.length];
 const length=day>=TERRAIN_UPDATE_DAY?mapLengths.rally:layout==='straight'?560:[320,560,800][Math.floor(rand()*3)];
 return {day,seed,name,biome,length,layout};
}
export const palettes=[
 {sky:0xb7d6c5,water:0x3eaea6,road:0xc37945,shore:0xefcc8a,meadow:0xdab35f,rock:0xa97675,trees:[0xd47937,0xecab52,0x427652]},
 {sky:0xbad1ce,water:0x397f8b,road:0xb68b61,shore:0xd4c6a2,meadow:0x819859,rock:0x697682,trees:[0x255942,0x528154,0x71834c]},
 {sky:0xe3c7aa,water:0x5eaba4,road:0xc38552,shore:0xecc48e,meadow:0xe0aa6d,rock:0xa56751,trees:[0x8f7542,0x587452,0xa99658]}
];
export const regions={
 plains:{label:'Northern Plains',name:'Doaba Canal Road',length:576,river:true,base:3.5,grade:.9,bend:13,rough:.6,edge:.2,trees:.55,features:'Open farm roads and a canal bridge',sky:0xc9ddda,water:0x428f89,road:0xaa7748,shore:0xd1bf91,meadow:0x98a95e,rock:0x9d8a71,treesColor:[0x637d36,0x7e923e,0x456343]},
 kutch:{label:'Rann of Kutch',name:'Dhordo Salt Flats',length:608,river:false,base:2.5,grade:.33,bend:7,rough:.18,edge:0,trees:0,features:'Wide salt flats, fast sweepers and salt mounds',sky:0xe4dce0,water:0x629eaa,road:0xb4a293,shore:0xe9e3d5,meadow:0xe8e1d3,rock:0xbab2aa,treesColor:[0x7b845e,0x919369,0x5f6956]},
 northeast:{label:'Northeast India',name:'Ziro Terrace Trail',length:512,river:true,base:6,grade:6,bend:32,rough:4.6,edge:.17,trees:.90,features:'Tight green ridges, forest and terraced fields',sky:0xaecbcc,water:0x347a7d,road:0xb28c59,shore:0xb1ae78,meadow:0x72964f,rock:0x537763,treesColor:[0x315e3c,0x6e9846,0x224f42]},
 thar:{label:'Thar Desert',name:'Khimsar Dune Run',length:544,river:false,base:5,grade:3.1,bend:23,rough:4.5,edge:0,trees:.10,features:'Soft sand ridges and broad dune crossings',sky:0xeed1a7,water:0x378b98,road:0xcd8d51,shore:0xebc78c,meadow:0xe0ad62,rock:0xa96b49,treesColor:[0x8b7d43,0x776f39,0x68683e]},
 himachal:{label:'Himachal Pradesh',name:'Chitkul Pine Pass',length:512,river:true,base:9,grade:8,bend:36,rough:7,edge:.10,trees:.80,features:'Steep switchbacks, pine slopes and snowy peaks',sky:0xb9cde1,water:0x488b99,road:0xaf855f,shore:0xc4bc9e,meadow:0x7b8d54,rock:0x818990,treesColor:[0x3b674b,0x456c45,0x294c42]},
 ladakh:{label:'Ladakh',name:'Hemis High Road',length:544,river:false,base:10,grade:7,bend:24,rough:10,edge:.04,trees:.015,features:'Dry high-altitude grades, scree and stark mountains',sky:0xbbd2e3,water:0x4b90a4,road:0xac8869,shore:0xd5ba90,meadow:0xc4a37c,rock:0x926d62,treesColor:[0x786a43,0x766b49,0x666147]}
};
export function regionalEvent(base,region){
 const settings=regions[region];
 return {...base,region,seed:(base.seed^Math.imul(Object.keys(regions).indexOf(region)+1,0x9e3779b1))>>>0,length:base.day>=DYNAMIC_STAGE_DAY?base.length:settings.length,name:settings.name};
}
export const routeDesigns=["02","08","18","01","03","05","06","11","12","14","17","straight"];
export function stageSettings(values={}){
 const settings={};
 for(const [key,max] of [['curves',10],['obstacles',50],['climb',12],['roughness',6],['houses',8]]){
  const value=values[key];
  if((typeof value==='number'||typeof value==='string')&&/^\d+$/.test(String(value))&&Number(value)<=max)settings[key]=Number(value);
 }
 for(const [key,choices] of [
  ['layout',routeDesigns],['mapSize',Object.keys(mapLengths)],['water',['river','pond','dry']],['terrain',Object.keys(regions)],['season',['spring','summer','autumn','winter']],
  ['light',['clear','sunset','night']],['weather',['clear','rain','snow','mist']]
 ]){
  if(choices.includes(values[key]))settings[key]=values[key];
 }
 return settings;
}
export function configuredStage(base,values){
 const {terrain,curves,obstacles,season,light,weather,layout,water,climb,roughness,houses,mapSize}=stageSettings(values);
 const event=terrain?regionalEvent(base,terrain):{...base};
 if(base.day>=DYNAMIC_STAGE_DAY&&mapSize)event.length=mapLengths[mapSize];
 else if(base.day>=DYNAMIC_STAGE_DAY&&layout==='straight'&&event.length<560)event.length=560;
 if(curves!==undefined)event.curves=curves;
 if(obstacles!==undefined)event.obstacles=obstacles;
 for(const [key,value] of Object.entries({layout,water,climb,roughness,houses})){
  if(value!==undefined)event[key]=value;
 }
 return {event,options:{season,light,weather:weather??(season==='winter'?'snow':season?'clear':undefined)}};
}
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const cubic=(a,b,c,d,t)=>b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)));
export function makeCourse(event){
 if(event.day>=DYNAMIC_STAGE_DAY)return makeReferenceCourse(event);
 const region=Object.hasOwn(regions,event.region)?regions[event.region]:null;
 const random=mulberry32(event.seed^0x2ba57489);
 const dynamic=event.day>=DYNAMIC_STAGE_DAY;
 const span=dynamic?16:region?16:32, count=event.length/span;
 const layoutRandom=mulberry32(event.seed^0x642df317);
 const crossing=Math.floor(count*(dynamic?.30+layoutRandom()*.36:.53))*span;
 const valleyHalf=dynamic?6+2*Math.floor(layoutRandom()*5):event.region==='himachal'?16:event.region==='northeast'?12:6;
 const gap=!dynamic&&region&&!region.river?[event.length+500,event.length+512]:[crossing-valleyHalf,crossing+valleyHalf];
 const range=25+random()*20;
 const controls=Array.from({length:count+1},(_,i)=>({
  x:i===0?0:(random()-.5)*2*range,
  y:5+random()*15
 }));
 controls[0]={x:0,y:5};
 controls[1]={x:(random()-.5)*8,y:6};
 for(let i=2;i<=count;i++){
  controls[i].x=clamp(controls[i].x,controls[i-1].x-33,controls[i-1].x+33);
  controls[i].y=clamp(controls[i].y,controls[i-1].y-6,controls[i-1].y+6);
 }
 const bank=Math.floor(crossing/span);
 const bridge=dynamic||Boolean(region?.river);
 const islandX=controls[bank].x;
 for(let i=bank-1;i<=bank+1;i++)controls[i]={x:islandX+(i-bank)*3,y:8+(i-bank)*.35};
 for(const i of [bank-2,bank+2]){
  const neighbor=controls[i+(i<bank?1:-1)];
  controls[i].x=clamp(controls[i].x,neighbor.x-30,neighbor.x+30);
  controls[i].y=clamp(controls[i].y,neighbor.y-6,neighbor.y+6);
 }
 controls[count].y=8;
 controls[count-1].y=9;
 controls[count].x=controls[count-1].x+(random()-.5)*12;
 if(region){
  const mountain=event.region==='himachal'||event.region==='ladakh';
  for(let i=0;i<=count;i++){
   const phase=i/count;
   const wave=[0,.7071,1,.7071,0,-.7071,-1,-.7071];
   const phaseOffset=Math.floor((event.seed>>>2)%4);
   const lane=wave[(i+phaseOffset)%wave.length];
   const peaks=mountain?(event.region==='himachal'?[0,.20,.78,1,.70,.43,.88,1,.71]:[0,.23,.49,.79,1,.94,1.28,1.43,1.62]):[];
   const t=phase*Math.max(0,peaks.length-1);
   const climb=mountain?lerp(peaks[Math.floor(t)],peaks[Math.min(peaks.length-1,Math.floor(t)+1)],t%1):0;
   const rise=region.base+region.grade*(.20+climb*(mountain?4.5:1)+(random()-.5)*(mountain?.45:.90));
   const amplitude=Math.max(20,region.bend)*(mountain?1.08:1);
   const lateral=amplitude*(lane*.94+(random()-.5)*.19);
   controls[i]={x:i===0?0:lateral,y:rise};
   if(i>0){
    controls[i].x=clamp(controls[i].x,controls[i-1].x-(mountain?25:20),controls[i-1].x+(mountain?25:20));
    controls[i].y=clamp(controls[i].y,controls[i-1].y-(mountain?5.9:2.6),controls[i-1].y+(mountain?5.9:2.6));
   }
  }
  if(region.river){
   const crossingHeight=controls[bank].y;
   const crossingX=lerp(controls[bank-1].x,controls[bank+1].x,.45);
   for(let i=bank-1;i<=bank+1;i++){
    controls[i]={x:crossingX+(i-bank)*(mountain?3.2:1.6),y:crossingHeight+(i-bank)*(mountain?2.4:.23)};
   }
   controls[bank-1].x=clamp(controls[bank-1].x,controls[bank-2].x-29,controls[bank-2].x+29);
   controls[bank-1].y=clamp(controls[bank-1].y,controls[bank-2].y-9,controls[bank-2].y+9);
   controls[bank+2].y=clamp(controls[bank+2].y,controls[bank+1].y-9,controls[bank+1].y+9);
   controls[bank+2].x=clamp(controls[bank+2].x,controls[bank+1].x-25,controls[bank+1].x+25);
  }
 }
 const rampsByRegion={plains:[110],kutch:[406],northeast:[114,400],thar:[106,226,418],himachal:[92,366],ladakh:[174,396]};
 const extras=region?[54,Math.round(event.length*.66/2)*2,event.length-54]:[];
 const rampCenters=[...(rampsByRegion[event.region]??[96,event.length-98]),...extras].filter(z=>Math.abs(z-gap[0])>24);
 if(!dynamic&&Number.isInteger(event.curves)&&event.curves>=0&&event.curves<=10){
  const amplitude=Math.min(region?.bend??28,event.length/(Math.max(1,event.curves)*3));
  for(const [i,point] of controls.entries()){
   point.x=amplitude*Math.sin(Math.PI*event.curves*i/count);
  }
 }

 const meander=(amp,frequency,phase,x)=>amp*Math.sin(x*frequency+phase);
 const riverPhase=dynamic?layoutRandom()*Math.PI*2:0;
 const ponds=dynamic?Array.from({length:1+Math.floor(layoutRandom()*3)},(_,i)=>({
  z:event.length*(.16+i*.31+layoutRandom()*.14),side:layoutRandom()<.5?-1:1,
  offset:30+layoutRandom()*10,width:10+layoutRandom()*6,length:14+layoutRandom()*11
 })):[];
 if(dynamic){
  // Open sections inspired by the reference sheets: comb, hooked S, and W.
  const profiles=[
   [0,-1,-1,.92,.92,-.84,-.84,.63,.63,0],
   [0,.74,1,.61,-.63,-1,-.46,.88,.78,0],
   [0,-.92,-.48,.94,.52,-.95,-.54,.82,.48,0]
  ];
  const profile=profiles[event.seed%profiles.length];
  const amplitude=(layoutRandom()<.5?-1:1)*(45+layoutRandom()*10);
  const curveScale=.8+(event.curves??5)*.04;
  const startHeight=Math.max(4,region?.base??5);
  const climb=16+layoutRandom()*10;
  const ridgeHeight=3.4+(region?.grade??3)*.55;
  const verticalPhase=layoutRandom()*Math.PI*2;
  for(let i=0;i<=count;i++){
   const progress=i/count;
   const offset=progress*(profile.length-1);
   const index=Math.min(profile.length-2,Math.floor(offset));
   const x=amplitude*curveScale*lerp(profile[index],profile[index+1],ease(offset-index));
   const hills=ridgeHeight*Math.sin(progress*Math.PI)*Math.sin(progress*Math.PI*5+verticalPhase);
   controls[i]={x,y:startHeight+climb*(.62*progress+.38*progress**3)+hills};
  }
  // Keep the crossing and both gates straight and let the river wind beyond the deck.
  const bridgeX=controls[bank].x;
  for(let i=bank-1;i<=bank+1;i++)controls[i].x=bridgeX;
  const maxShift=span*1.95;
  for(const direction of [-1,1]){
   for(let i=bank+2*direction;i>=0&&i<=count;i+=direction){
    const previous=controls[i-direction].x;
    controls[i].x=clamp(controls[i].x,previous-maxShift,previous+maxShift);
   }
  }
  controls[0].x=controls[1].x;
  controls[count].x=controls[count-1].x;
 }
 for(const pond of ponds)pond.x=controls[Math.round(pond.z/span)].x+pond.side*pond.offset;
 const at=z=>{
  const k=clamp(z/span,0,count),i=Math.min(count-1,Math.floor(k)),t=k-i;
  const a=controls[Math.max(0,i-1)],b=controls[i],c=controls[i+1],d=controls[Math.min(count,i+2)];
  return {x:cubic(a.x,b.x,c.x,d.x,t), y:cubic(a.y,b.y,c.y,d.y,t),z};
 };
 const boostRamps=region?rampCenters.filter(z=>Math.abs((at(z+6).x-at(z).x)-(at(z).x-at(z-6).x))<3.6).slice(0,2):[];
 if(region&&!boostRamps.length&&rampCenters.length)boostRamps.push(rampCenters[0]);
 function unpoweredHeight(z){
  const base=at(z).y;
  const bankDistance=Math.min(Math.abs(z-gap[0]),Math.abs(z-gap[1]));
  const bankRamp=1.15*ease(clamp(1-bankDistance/10,0,1));
  let ramp=0;
  for(const center of rampCenters){
   if(!boostRamps.includes(center))ramp=Math.max(ramp,1.45*ease(clamp(1-Math.abs(z-center)/10,0,1)));
  }
  return base+bankRamp+ramp;
 }
 const launchProfiles=boostRamps.map(end=>{
  const start=end-12,foot=unpoweredHeight(start);
  return {start,end,foot,lip:Math.max(foot+2.65,unpoweredHeight(end)+1.6)};
 });
 function roadHeight(z){
  const ramp=launchProfiles.find(profile=>z>=profile.start&&z<=profile.end);
  return ramp?lerp(ramp.foot,ramp.lip,(z-ramp.start)/(ramp.end-ramp.start)):unpoweredHeight(z);
 }
 const bridgePlanks=[];
 if(bridge){
  for(let z=gap[0]+1;z<gap[1];z+=2){
   const x=at(z).x,dx=at(z+1).x-at(z-1).x;
   const length=Math.sqrt(dx*dx+4);
   const qw=Math.sqrt((1+2/length)*.5),qy=dx/(2*length*qw);
   bridgePlanks.push({x,y:roadHeight(z),z,length,qy,qw});
  }
 }
 const shortcuts=[];
 if(region||dynamic){
  for(const [a,b] of [[36,104],[132,192],[event.length-166,event.length-96]]){
   if(a<gap[1]+5&&b>gap[0]-5)continue;
   const first=at(a),last=at(b);
   if(Math.max(...Array.from({length:9},(_,i)=>{
    const t=i/8;
    return Math.abs(at(lerp(a,b,t)).x-lerp(first.x,last.x,t));
   }))<3)continue;
   shortcuts.push({a,b,rampZ:Math.round((a+(b-a)*.57)/2)*2,x0:first.x,x1:last.x,y0:roadHeight(a),y1:roadHeight(b)});
  }
 }
 function shortcutAt(z){
  const link=shortcuts.find(path=>z>=path.a&&z<=path.b);
  if(!link)return null;
  const t=(z-link.a)/(link.b-link.a);
  return {x:lerp(link.x0,link.x1,t),y:lerp(link.y0,link.y1,t),strength:ease(clamp(Math.min(t,1-t)*7,0,1))};
 }
 const grid=region?{x:-148,z:-36,step:2,nx:149,nz:(event.length+72)/2+1}:{x:-108,z:-28,step:2,nx:109,nz:(event.length+56)/2+1};
 const levels=new Float32Array(grid.nx*grid.nz);
 const vertices=new Float32Array(levels.length*3);
 const indices=[];
 const facets=new Float32Array(levels.length);
 const rough=mulberry32(event.seed^0x84753f12);
 for(let j=0;j<grid.nz;j++){
  const z=grid.z+j*grid.step,c=at(z),road=roadHeight(z);
  const half=36+8*(random()-.5)+7*(z/event.length)+(dynamic?5*baseLedge(31,z*.55,event.seed):0);
  for(let i=0;i<grid.nx;i++){
   const x=grid.x+i*grid.step,index=j*grid.nx+i,d=Math.abs(x-c.x);
   const ledge=baseLedge(x,z,event.seed);
   const verge=ease(clamp((d-5.8)/5.8,0,1));
   const edge=Math.max(0,d-half)+Math.max(0,-z-15,z-event.length-15);
   let height=lerp(road,c.y-.35+ledge*3.3,verge)-1.38*edge;
   if(region){
    const far=ease(clamp((d-22)/40,0,1));
    const dune=event.region==='thar'?Math.abs(baseLedge(x+16,z*.65,event.seed))*7:0;
    const ridge=event.region==='himachal'||event.region==='ladakh'?far*(9+Math.abs(ledge)*region.rough*1.7):0;
    const terrace=event.region==='northeast'?Math.floor((c.y+far*5+ledge*2)/2.4)*2.4:region.base+ledge*region.rough+dune+ridge;
    const roam=event.region==='himachal'||event.region==='ladakh'?lerp(c.y,Math.max(.5,terrace),far):Math.max(.5,terrace);
    const shoulder=ease(clamp((d-5.8)/16,0,1));
    height=lerp(road,roam,shoulder);
    const headland=Math.min(1,Math.max(0,Math.min(z+25,event.length+25-z)/62));
    const coastCenter=c.x*.32;
    const tidalCurve=baseLedge(19,z*.56,event.seed^0x35fe79);
    const halfWidth=Math.max(Math.abs(c.x-coastCenter)+15,42+30*headland+tidalCurve*10);
    const coast=Math.max(0,Math.abs(x-coastCenter)-halfWidth);
    const endCoast=Math.max(0,-z-16,z-event.length-16);
    height-=coast*1.65+endCoast*2.6;
    if(coast>25||endCoast>16)height=Math.min(height,-3);

   }
   const shortcut=shortcutAt(z);
   if(shortcut){
    const distance=Math.abs(x-shortcut.x);
    const blend=shortcut.strength*ease(clamp((6.1-distance)/3.35,0,1))*ease(clamp((d-4.3)/3.5,0,1));
    height=lerp(height,shortcut.y,blend);
   }
   const deepValley=region?.river&&(event.region==='himachal'||event.region==='northeast');
   if(deepValley&&d>6){
    const bankDistance=Math.min(Math.abs(z-gap[0]),Math.abs(z-gap[1]));
    const cut=ease(clamp(1-bankDistance/21,0,1))*ease(clamp((d-6)/12,0,1));
    height=lerp(height,-4,cut*.82);
   }
   if(dynamic){
    const away=x-controls[bank].x;
    const winding=ease(clamp((Math.abs(away)-9)/29,0,1));
    const riverCenter=crossing+winding*(meander(22,.061,riverPhase,away)+meander(7,.112,riverPhase,away));
    const riverWidth=valleyHalf+winding*meander(3,.095,riverPhase,away);
    const channel=(d<9?Math.abs(z-crossing)-valleyHalf:Math.abs(z-riverCenter)-riverWidth);
    const riverBank=d<9?Number(channel>=0):ease(clamp(channel/7,0,1));
    height=lerp(deepValley?-8:-3,height,riverBank);
    for(const pond of ponds){
     if(d<11)continue;
     const distance=Math.hypot((x-pond.x)/pond.width,(z-pond.z)/pond.length);
     const pondBank=ease(clamp((distance-.74)/.40,0,1));
     height=lerp(-2.8,height,pondBank);
    }
   }else if(z>gap[0]&&z<gap[1])height=deepValley?-13:-3;
   levels[index]=Math.max(deepValley?-14:-4,height);
   vertices.set([x,levels[index],z],index*3);
   facets[index]=rough();
   if(i<grid.nx-1&&j<grid.nz-1){
    const a=index,b=index+1,c=index+grid.nx,d=c+1;
    indices.push(a,c,b,b,c,d);
   }
  }
 }
 function heightAt(x,z){
  if(region&&(x<grid.x||x>grid.x+(grid.nx-1)*2||z<grid.z||z>grid.z+(grid.nz-1)*2))return -4;
  const gx=clamp((x-grid.x)/2,0,grid.nx-1.00001),gz=clamp((z-grid.z)/2,0,grid.nz-1.00001);
  const ix=Math.floor(gx),iz=Math.floor(gz),u=gx-ix,v=gz-iz,a=iz*grid.nx+ix,b=a+1,c=a+grid.nx,d=c+1;
  return u+v<=1?levels[a]*(1-u-v)+levels[b]*u+levels[c]*v:levels[d]*(u+v-1)+levels[b]*(1-v)+levels[c]*(1-u);
 }
 const route=[];
 for(let z=0;z<=event.length;z+=2){
  const p=at(z);
  route.push({x:p.x,y:roadHeight(z),z});
 }
 const buildings=[];
 const villageSites=dynamic?[.075,.11,.24,.27,.35,.64,.69,.78,.83,.92]:[.085,.30,.74,.925];
 for(const [i,fraction] of villageSites.entries()){
  const z=Math.round(event.length*fraction/2)*2,side=i%2?1:-1;
  if(z>gap[0]-17&&z<gap[1]+17)continue;
  const x=at(z).x+side*(13+random()*2),y=heightAt(x,z);
  const alternate=shortcutAt(z);
  if(y<1.5||alternate&&Math.abs(x-alternate.x)<7)continue;
  buildings.push({x,y,z,w:4.1+random()*2,d:4.3+random()*2,h:(region?4.8:2.6)+random()*(region?2.4:1.1),side,tone:i%3});
 }
 const props=[];
 const obstacleTarget=event.obstacles??Infinity;
 for(let i=0;i<(event.obstacles===undefined?(dynamic?640:430):20000)&&props.length<obstacleTarget;i++){
  const z=-16+random()*(event.length+32),x=at(z).x+(random()-.5)*114;
  const shortcut=shortcutAt(z);
  if(shortcut&&Math.abs(x-shortcut.x)<5.8)continue;
  if(Math.abs(x-at(z).x)<10.8||Math.min(Math.abs(z),Math.abs(z-event.length))<5)continue;
  const y=heightAt(x,z);
  if(y<1.1||buildings.some(b=>Math.abs(b.x-x)<b.w*.5+3&&Math.abs(b.z-z)<b.d*.5+3)||props.some(p=>(p.x-x)**2+(p.z-z)**2<10))continue;
  const scale=.75+random()*1.45;
  const vegetation=random();
  if(region&&event.region==='kutch'&&vegetation>.15)continue;
  if(region&&Math.abs(x-at(z).x)<30&&vegetation>.39)continue;
  props.push({x,y,z,scale,tree:region?vegetation<region.trees:vegetation>.28,tone:Math.floor(random()*3)});
 }
 const checkpoints=route.filter((p,i)=>i%12===0&&(p.z<gap[0]-5||p.z>gap[1]+6));
 const a=route[0],b=route[2], dx=b.x-a.x,dz=b.z-a.z;
 const len=Math.sqrt(dx*dx+dz*dz),w=Math.sqrt((1+dz/len)/2);
 return {event,region,dynamic,route,props,buildings,gap,bridge,bridgePlanks,shortcuts,shortcutAt,rampCenters,boostRamps,launchProfiles,grid,vertices,indices:Uint32Array.from(indices),facets,at,roadHeight,heightAt,checkpoints,spawn:{x:a.x,y:a.y+1.05,z:a.z,qy:dx/(2*len*w),qw:w}};
}
function baseLedge(x,z,seed){
 const point=(i,j)=>{
  let n=Math.imul(i,374761393)^Math.imul(j,668265263)^seed;
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/2147483648-1;
 };
 const px=x/11,pz=z/13,ix=Math.floor(px),iz=Math.floor(pz);
 const u=ease(px-ix),v=ease(pz-iz);
 return lerp(lerp(point(ix,iz),point(ix+1,iz),u),lerp(point(ix,iz+1),point(ix+1,iz+1),u),v);
}

const elevationTiles=["XD5UHx8fHx8fHylFWUgmH3VQIh8jOjwkIlGHhYCTWyQfHx8gSWJ0m4dZNzMwV4wsHyApSX6AfH49OW6HZTaNLihWhYxxLylXsHZZXIE5gCdJlmdKNjpvXppXKU1uTGwjUo8wSDdwUS5ZgDBiVEN4JjyCJEJcbCoxcXctY10xiDAnfCU6hkQpW4k1I0FvNJFII3goTp04KV9+NicocZuNQSZ5KXO5ZDdTiodteKuYQiM5hChWi6KVkpWcpJA9ZUsfTJAsIiw4NTI1PEAzJVJ8J0WNZ0NQXlxdX2BaSUV+eSgnXYuOe3Vzc3FycXqJf0wgHiUwKSAfHx8eHh4gKCohHw==","Y2EwHx8eHx8fHy1JVkgoH1ByKR8fHitRZXGAjJmWYSQeHh4fHyJZkmJBOzE8dY04HyEoIx4na4w3PmNcL0SXPyZZeHNENVuWjJCJlVkzkDNIjYx5jmRBWF1JQH9rM4AiWJAwJSlWhFRPZHeFTC5zH0qAIiMzMkuDkJmnjTEtch8shyw3d4puPzs7QJdSLnEfIH44RZuxjo90SESLYDF8HyKCOUKhZyYpS4OTj0cykCwzlDEugFxbZkYrRD4tVZU8RZk3IXF6UUVcaElEW4eNOzqTeWOaSy0fLFaQlZuUbSojV4qSYS0fHx8kRGdxYTUfHiExMyQfHx8fHh4kJyEfHw==","c48rHzBUVz4oJS5PXFQwH2FqLCZllI+AcXhzfY2QZCkfHx8se4lFJyc3PDgydIcwHx8fI2qJQi0zcouDS0iHKx8nMShBjnthfYA4gl1NciMyd5F7YGBmfnI5OIo8YFUfXYVBY4tFKSonJnBpJHNAH2dxLDlzpFxiWDJfcTCGSx5CkXeNZJt7fJd3LYg/eV0eIj9aQiN0bFFmjD9Mb01rHh8gHx8zklcqLFh+XJE1hSkvYnRzi4cuHR4mY5N4L4pBX5ZYX2I5Li0tLTBHODGRUGOWTD5LX2BfX2FfSj5pkkY/dYuCcG1sbW1rbHSDflgnHyktJR8eHh8fHx8gJioiHg=="].map(encoded=>Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)));

function makeReferenceCourse(event){
 const landscapeSize=event.length;
 const refreshed=event.day>=TERRAIN_UPDATE_DAY;
 const extended=event.day>=LONG_STAGE_DAY;
 if(refreshed)event={...event,length:extended?800:320};
 const region=regions[event.region]??null;
 const random=mulberry32(event.seed^0x799853d1);
 const rotation=Math.floor(random()*4)*Math.PI/2;
 const mirror=random()<.5?-1:1;
 const defaultClimb=5+random()*2;
 const climb=event.climb??defaultClimb;
 // Open traces of route silhouettes 02, 08 and 18 from the reference sheet.
 const traces=[
  [[-47,42],[-34,26],[-44,3],[-30,-10],[-15,2],[-12,25],[12,27],[24,13],[14,-10],[-14,-25],[-20,-41],[4,-50],[23,-39],[45,-47],[49,-26],[34,-6],[39,13],[51,34],[34,46]],
  [[-48,37],[-32,45],[-18,35],[3,41],[26,45],[45,31],[32,15],[11,13],[3,1],[15,-10],[4,-22],[-15,-15],[-25,0],[-39,1],[-44,-19],[-27,-39],[-7,-50],[16,-41],[37,-34],[45,-17]],
  [[-47,37],[-27,44],[-8,41],[12,47],[39,40],[45,21],[25,12],[9,21],[-12,22],[-24,10],[-39,-5],[-48,-20],[-30,-34],[-16,-24],[1,-11],[23,-12],[17,-31],[3,-46],[27,-48],[44,-37]]
,
  [[-48,39],[-22,46],[10,41],[36,49],[48,28],[35,6],[31,-18],[43,-37],[28,-51],[8,-39],[9,-15],[-3,1],[-23,17],[-34,3],[-25,-21],[-39,-39]],
  [[-44,40],[-18,47],[8,37],[34,43],[49,23],[36,3],[40,-18],[29,-40],[5,-48],[-17,-37],[-24,-16],[-13,-5],[5,-22],[19,-17],[17,4],[4,20],[-15,21],[-35,12],[-46,-6]],
  [[-46,40],[-22,43],[2,40],[27,49],[46,34],[44,10],[29,-8],[41,-29],[28,-49],[5,-48],[-13,-37],[-7,-14],[9,10],[-4,25],[-23,19],[-33,1],[-46,-12]],
  [[-43,44],[-17,43],[7,48],[34,39],[49,21],[34,4],[22,-13],[35,-31],[19,-50],[-2,-39],[-10,-18],[-30,-20],[-45,-5],[-28,10],[-6,11],[9,26],[-10,31],[-33,23]],
  [[-46,42],[-18,46],[10,46],[38,44],[46,27],[27,17],[3,22],[-24,22],[-43,8],[-36,-12],[-19,-25],[-31,-42],[-15,-51],[7,-34],[14,-13],[30,-7],[43,-21],[35,-42],[16,-47]],
  [[-45,38],[-29,47],[-14,28],[-15,9],[7,3],[28,13],[43,0],[29,-17],[7,-16],[-16,-28],[-40,-21],[-44,-38],[-24,-49],[-3,-42],[18,-49],[44,-40],[50,-18],[45,12],[48,36],[26,46]],
  [[-46,40],[-22,47],[1,36],[26,44],[45,31],[39,12],[49,-8],[40,-28],[23,-46],[3,-44],[-7,-25],[-24,-34],[-44,-27],[-45,-9],[-30,5],[-9,2],[8,14],[20,29]],
  [[-47,42],[-27,48],[-7,40],[16,47],[40,36],[43,12],[36,-9],[46,-30],[31,-47],[10,-42],[2,-21],[15,-8],[5,10],[-18,9],[-28,-12],[-45,-18],[-49,-38]]
 ];
 const design=routeDesigns.indexOf(event.layout);
 const {length}=event;
 const roadScale=length/320;
 const straight=[[-43,44],[-42,17],[-40,-17],[-34,-41],[-16,-49],[6,-43],[17,-25],[15,2],[13,28],[23,44],[40,42],[49,25],[50,-5],[48,-42]];
 const traceSource=event.layout==='straight'?straight:traces[design<0?event.seed%3:design];
 const routePoints=[...traceSource];
 if(refreshed){
  const separation=([x,z])=>Math.hypot(x-routePoints[0][0],z-routePoints[0][1]);
  let furthest=1;
  for(let i=2;i<routePoints.length;i++){
   if(separation(routePoints[i])>separation(routePoints[furthest]))furthest=i;
  }
  routePoints.splice(furthest+1);
 }
 const [firstX,firstZ]=routePoints[0], [lastX,lastZ]=routePoints.at(-1);
 const routeScale=extended?660/Math.hypot(lastX-firstX,lastZ-firstZ):.84*roadScale;
 const scale=Math.max(landscapeSize/320,extended?routeScale:0);
 const trace=routePoints.map(([u,v])=>{
  const x=u*mirror*routeScale,z=v*routeScale;
  return [x*Math.cos(rotation)-z*Math.sin(rotation),x*Math.sin(rotation)+z*Math.cos(rotation)];
 });
 const curve=[];
 let arclength=0;
 for(let i=0;i<trace.length-1;i++){
  const a=trace[Math.max(0,i-1)],b=trace[i],c=trace[i+1],d=trace[Math.min(trace.length-1,i+2)];
  for(let sample=0;sample<12;sample++){
   const t=sample/12;
   const straightWeight=refreshed&&Math.hypot(c[0]-b[0],c[1]-b[1])>=(extended?48:15)
    ?ease(clamp(Math.min(t,1-t)*(extended?6:4.5),0,1)):0;
   const x=lerp(cubic(a[0],b[0],c[0],d[0],t),lerp(b[0],c[0],t),straightWeight);
   const z=lerp(cubic(a[1],b[1],c[1],d[1],t),lerp(b[1],c[1],t),straightWeight);
   const previous=curve.at(-1);
   if(previous)arclength+=Math.hypot(x-previous.x,z-previous.z);
   curve.push({x,z,distance:arclength});
  }
 }
 const [endX,endZ]=trace.at(-1),last=curve.at(-1);
 arclength+=Math.hypot(endX-last.x,endZ-last.z);
 curve.push({x:endX,z:endZ,distance:arclength});
 const tile=elevationTiles[(design<0?event.seed:design)%elevationTiles.length];
 const crossing=Math.round((.095+random()*.025)*length/2)*2;
 const bridge=event.water!=='pond'&&event.water!=='dry';
 const gap=bridge?[crossing-5,crossing+5]:[length+100,length+110];
 const ford=refreshed&&event.water!=='dry'?Math.round(length*.53/2)*2:null;
 const jumpRamps=refreshed?[.29,.74].map(fraction=>Math.round(length*fraction/2)*2):[];
 function traceAt(distance){
  const t=distance/length;
  const target=t*arclength;
  let low=0,high=curve.length-1;
  while(high-low>1){
   const mid=(low+high)>>1;
   if(curve[mid].distance<target)low=mid;else high=mid;
  }
  const a=curve[low],b=curve[high];
  const blend=(target-a.distance)/(b.distance-a.distance);
  let y=(refreshed?2.7:4.5)+climb*t+(climb===0?0:.5)*Math.sin(t*Math.PI*4);
  if(ford!==null)y=lerp(-.38,y,ease(clamp((Math.abs(distance-ford)-5)/33,0,1)));
  for(const lip of jumpRamps){
   const before=distance-lip;
   if(before>=-12&&before<=0)y+=1.75*(1+before/12);
   else if(before>0&&before<5)y+=1.75*(1-before/5);
  }
  return {x:lerp(a.x,b.x,blend),z:lerp(a.z,b.z,blend),y};
 }
 const bridgeStart=traceAt(crossing-7),bridgeEnd=traceAt(crossing+7);
 function at(distance){
  const point=traceAt(distance);
  if(!refreshed||!bridge||Math.abs(distance-crossing)>=18)return point;
  const blend=1-ease(clamp((Math.abs(distance-crossing)-7)/11,0,1));
  const t=(distance-crossing+7)/14;
  return {
   x:lerp(point.x,lerp(bridgeStart.x,bridgeEnd.x,t),blend),
   y:lerp(point.y,lerp(bridgeStart.y,bridgeEnd.y,t),blend),
   z:lerp(point.z,lerp(bridgeStart.z,bridgeEnd.z,t),blend)
  };
 }
 const roadHeight=distance=>at(distance).y;
 function frame(distance){
  const point=at(distance),before=at(distance-.75),after=at(distance+.75);
  const yaw=Math.atan2(after.x-before.x,after.z-before.z);
  return {...point,yaw,nx:Math.cos(yaw),nz:-Math.sin(yaw)};
 }
 const route=Array.from({length:length/2+1},(_,i)=>at(i*2));
 const samples=Array.from({length:length/2+15},(_,i)=>at((i-7)*2));
 function nearest(x,z){
  let best=Infinity,index=0;
  for(let i=0;i<samples.length;i++){
   const p=samples[i],d=(x-p.x)**2+(z-p.z)**2;
   if(d<best){best=d;index=i;}
  }
  return {distance:Math.sqrt(best),along:(index-7)*2,point:samples[index]};
 }
 const step=extended?4:2;
 const extent=Math.ceil(74*scale/step)*step;
 const size=2*extent/step+1;
 const grid={x:-extent,z:-extent,step,nx:size,nz:size};
 const vertices=new Float32Array(grid.nx*grid.nz*3),facets=new Float32Array(grid.nx*grid.nz),indices=[];
 const inlet=frame(crossing);
 const coastPhase=((event.seed>>>8)%360)*Math.PI/180;
 const coastAspect=.72+(event.seed%19)/100;
 const start=frame(0),finish=frame(length);
 const separation=Math.hypot(finish.x-start.x,finish.z-start.z);
 const directX=(finish.x-start.x)/separation,directZ=(finish.z-start.z)/separation;
 const trenches=refreshed?[.35,.65].map(t=>({
  x:lerp(start.x,finish.x,t),z:lerp(start.z,finish.z,t),half:Math.min(52,separation*.32)
 })):[];

 const pondAngle=rotation+(random()-.5)*Math.PI,pondRadius=(47+random()*7)*scale;
 const pondX=Math.cos(pondAngle)*pondRadius,pondZ=Math.sin(pondAngle)*pondRadius;
 for(let j=0;j<grid.nz;j++)for(let i=0;i<grid.nx;i++){
  const x=grid.x+i*step,z=grid.z+j*step,index=j*grid.nx+i;
  const {distance,along,point}=nearest(x,z),radius=Math.hypot(x,z);
  const u=clamp((x/scale+67)/134,0,1)*14.999,v=clamp((z/scale+67)/134,0,1)*14.999;
  const col=Math.floor(u),row=Math.floor(v);
  const l=row*16+col;
  const image=lerp(lerp(tile[l],tile[l+1],u-col),lerp(tile[l+16],tile[l+17],u-col),v-row)/255;
  const hill=(refreshed?2.8:6.5)+(image-.42)*(event.roughness??1.8);
  // Wide rolling hills with a smaller second wave to break up the shape.
  const hills=extended?(event.roughness??3)*(
   1.6+1.1*Math.sin((x+z*.43)/37+coastPhase)*Math.cos((z-x*.29)/49)+
   .45*Math.sin((x-z)/18+coastPhase)
  )*ease(clamp((distance-10)/23,0,1)):0;
  const angle=Math.atan2(z,x)-coastPhase;
  const outline=(56+7*Math.sin(angle*3)+5*Math.cos(angle*5))*scale;
  const coastDistance=radius*Math.hypot(Math.cos(angle),Math.sin(angle)/coastAspect);
  const coast=refreshed?Math.min(Math.max(0,coastDistance-outline),Math.max(0,distance-12)):Math.max(0,radius-59*scale);
  let height=lerp(point.y,hill+hills,ease(clamp((distance-5)/17,0,1)))-coast*2.1;
  const dx=x-inlet.x,dz=z-inlet.z;
  const lateral=dx*inlet.nx+dz*inlet.nz;
  const channel=Math.abs(-dx*inlet.nz+dz*inlet.nx-2*Math.sin(lateral*.35));
  if(along>gap[0]&&along<gap[1]&&distance<7)height=-3;
  else if(distance>7){
   const river=Number(bridge)*ease(clamp((8-channel)/5,0,1))*(refreshed?1:ease(clamp((29-Math.abs(lateral))/13,0,1)));
   const pond=event.water==='dry'?0:ease(clamp((12-Math.hypot(x-pondX,z-pondZ))/5,0,1));
   height=lerp(height,-3,Math.max(river,pond));
  }
  if(ford!==null){
   const crossingPoint=1-ease(clamp((Math.abs(along-ford)-5)/13,0,1));
   const crossingWidth=1-ease(clamp((distance-7)/5,0,1));
   height=lerp(height,Math.min(height,point.y),crossingPoint*crossingWidth);
  }
  if(distance>8){
   for(const trench of trenches){
    const tx=x-trench.x,tz=z-trench.z;
    const depth=Math.abs(tx*directX+tz*directZ);
    const alongTrench=Math.abs(tx*directZ-tz*directX);
    const cut=(1-ease(clamp((depth-3)/3,0,1)))*
     (1-ease(clamp((alongTrench-trench.half+5)/5,0,1)))*ease(clamp((distance-8)/5,0,1));
    height=lerp(height,-3.8,cut);
   }
  }
  vertices.set([x,Math.max(-4,height),z],3*index);
  facets[index]=random();
  if(i<grid.nx-1&&j<grid.nz-1)indices.push(index,index+grid.nx,index+1,index+1,index+grid.nx,index+grid.nx+1);
 }
 if(refreshed){
  // Water cells reachable from the terrain boundary are part of the ocean.
  const wet=new Uint8Array(grid.nx*grid.nz);
  const queue=[];
  function visit(index){
   if(wet[index]||vertices[index*3+1]>=0)return;
   wet[index]=1;queue.push(index);
  }
  for(let row=0;row<grid.nz;row++){
   visit(row*grid.nx);visit(row*grid.nx+grid.nx-1);
  }
  for(let col=0;col<grid.nx;col++){
   visit(col);visit((grid.nz-1)*grid.nx+col);
  }
  for(let next=0;next<queue.length;next++){
   const i=queue[next],col=i%grid.nx,row=Math.floor(i/grid.nx);
   if(col>0)visit(i-1);
   if(col+1<grid.nx)visit(i+1);
   if(row>0)visit(i-grid.nx);
   if(row+1<grid.nz)visit(i+grid.nx);
  }
  for(let i=0;i<wet.length;i++){
   if(!wet[i]&&vertices[i*3+1]<-.55)vertices[i*3+1]=event.water==='dry'?.1:-.45;
  }
 }
 function heightAt(x,z){
  const u=(x-grid.x)/step,v=(z-grid.z)/step,i=Math.floor(u),j=Math.floor(v);
  if(i<0||j<0||i>=grid.nx-1||j>=grid.nz-1)return -4;
  const a=j*grid.nx+i,b=a+1,c=a+grid.nx,d=c+1,fx=u-i,fz=v-j;
  const y=k=>vertices[k*3+1];
  return fx+fz<=1?y(a)*(1-fx-fz)+y(b)*fx+y(c)*fz:y(d)*(fx+fz-1)+y(b)*(1-fz)+y(c)*(1-fx);
 }
 const buildings=[];
 for(const [i,s] of [24,43,108,117,188,201,260,276].entries()){
  if(buildings.length>=(event.houses??8))break;
  const p=frame(s*roadScale),side=i%2?1:-1,x=p.x+p.nx*side*13,z=p.z+p.nz*side*13;
  const y=heightAt(x,z);
  if(y<1||nearest(x,z).distance<10.5||buildings.some(b=>Math.hypot(b.x-x,b.z-z)<10))continue;
  buildings.push({x,y,z,side,w:4.4,d:4.4,h:5+random()*2,tone:i%3});
  for(let j=0;j<grid.nz;j++)for(let k=0;k<grid.nx;k++){
   const index=(j*grid.nx+k)*3,px=vertices[index],pz=vertices[index+2];
   const distance=Math.max(Math.abs(px-x),Math.abs(pz-z));
   if(distance>6)continue;
   const blend=ease(clamp((6-distance)/1.7,0,1));
   vertices[index+1]=lerp(vertices[index+1],y,blend);
  }
 }
 const bridgePlanks=[];
 for(let s=gap[0]-1;bridge&&s<=gap[1]+1;s+=1.5){
  const p=frame(s),a=at(s-.75),b=at(s+.75);
  bridgePlanks.push({...p,length:Math.hypot(b.x-a.x,b.z-a.z),qy:Math.sin(p.yaw/2),qw:Math.cos(p.yaw/2)});
 }
 const props=[];
 for(let i=0;i<(refreshed?620:420)*scale&&props.length<(event.obstacles??Math.round((refreshed?165:115)*scale));i++){
  const x=(random()-.5)*122*scale,z=(random()-.5)*122*scale,y=heightAt(x,z);
  if(y<1||nearest(x,z).distance<8.5||props.some(p=>(p.x-x)**2+(p.z-z)**2<10))continue;
  props.push({x,y,z,tree:random()>(region?.trees===0?.9:refreshed?.15:.32),scale:.75+random()*1.45,tone:Math.floor(random()*3)});
 }
 let routeCheck;
 if(separation<46&&!refreshed){
  const nx=(finish.z-start.z)/separation,nz=(start.x-finish.x)/separation;
  const candidates=[];
  for(let i=4;i<=16;i++){
   const x=lerp(start.x,finish.x,i/20),z=lerp(start.z,finish.z,i/20);
   const clearance=nearest(x,z).distance;
   if(clearance>8.1&&heightAt(x,z)>1)candidates.push({x,z,clearance});
  }
  candidates.sort((a,b)=>b.clearance-a.clearance);
  const divider=candidates[0];
  if(divider){
   for(const offset of [0,-2.7,2.7,-5.4,5.4]){
    const x=divider.x+nx*offset,z=divider.z+nz*offset,y=heightAt(x,z);
    if(y<1||nearest(x,z).distance<8.1||buildings.some(b=>Math.hypot(b.x-x,b.z-z)<6))continue;
    props.push({x,y,z,scale:2.55,tree:false,tone:0,divider:true});
   }
  }
  const middle=route.slice(Math.floor(route.length*.35),Math.ceil(route.length*.70));
  routeCheck=middle.reduce((best,point)=>{
   const clearance=p=>Math.min(Math.hypot(p.x-start.x,p.z-start.z),Math.hypot(p.x-finish.x,p.z-finish.z));
   return clearance(point)>clearance(best)?point:best;
  });
 }
 const checkpoints=Array.from({length:length/16},(_,i)=>frame(i*16));
 checkpoints.push(frame(length));
 return {event,region,dynamic:true,freeform:true,routeCheck,ford,jumpRamps,landscapeSize:scale*320,routeLength:arclength,grid,vertices,facets,indices:Uint32Array.from(indices),
  route,at,frame,nearest,roadHeight,heightAt,checkpoints,gap,bridge,bridgePlanks,props,buildings,
  shortcuts:[],shortcutAt:()=>null,rampCenters:[],boostRamps:[],launchProfiles:[],
  spawn:{x:start.x,y:start.y+1.05,z:start.z,qy:Math.sin(start.yaw/2),qw:Math.cos(start.yaw/2)}};
}
