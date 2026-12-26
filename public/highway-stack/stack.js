export const STEP=1/60, MAX_TICKS=36000, DECK=300, TARGET=230, BLOCK=21;
export const deckOffset=(tick,supply=false)=>supply?Math.sin(tick*STEP*2.1+1.4)*5:Math.sin(tick*STEP*1.65)*4;
export const cargoWidth=kind=>[21,29,37][kind]??21;
const cargoHull={left:TARGET-70,right:TARGET+118};
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
export const stackSeed=day=>day;
export function createStack(){
 return {ticks:0,x:430,y:225,vx:0,vy:0,angle:0,spin:0,supplier:545,cargo:true,cargoKind:0,loadedAt:-60,loose:[],carrying:false,falling:null,debris:[],splashes:[],blocks:[],done:false};
}
function overlap(a,b){
 return Math.min(a.x+cargoWidth(a.kind)/2,b.x+cargoWidth(b.kind)/2)-
  Math.max(a.x-cargoWidth(a.kind)/2,b.x-cargoWidth(b.kind)/2);
}
function aboveCrates(base,blocks){
 const group=new Set([base]);
 for(const support of group){
  for(const crate of blocks){
   if(Math.abs(support.y-crate.y-BLOCK)<.25&&overlap(crate,support)>0)group.add(crate);
  }
 }
 return group;
}
function topple(run,group,direction){
 run.blocks=run.blocks.filter(crate=>!group.has(crate));
 for(const crate of group)run.debris.push({...crate,vx:direction*34,vy:-12,angle:0,spin:direction*2.6});
}
function checkBalance(run,deck){
 for(const crate of run.blocks){
  const half=cargoWidth(crate.kind)/2;
  const supportedBy=run.blocks.filter(base=>Math.abs(base.y-crate.y-BLOCK)<.25&&overlap(crate,base)>0);
  const contacts=supportedBy.map(base=>[base.x-cargoWidth(base.kind)/2,base.x+cargoWidth(base.kind)/2]);
  if(Math.abs(crate.y+BLOCK/2-deck)<.25)contacts.push([cargoHull.left,cargoHull.right]);
  const left=Math.max(crate.x-half,Math.min(...contacts.map(contact=>contact[0])));
  const right=Math.min(crate.x+half,Math.max(...contacts.map(contact=>contact[1])));
  const group=aboveCrates(crate,run.blocks);
  let moment=0,mass=0;
  for(const load of group){const weight=cargoWidth(load.kind);moment+=load.x*weight;mass+=weight;}
  const center=moment/mass;
  if(left>right||center<left+.8||center>right-.8){
   topple(run,group,center<(left+right)/2||!contacts.length&&crate.x<TARGET?-1:1);
   return;
  }
 }
}

export function stepStack(run,input){
 if(run.done)return;
 const priorDeck=deckOffset(run.ticks);
 run.ticks++;
 const deckChange=deckOffset(run.ticks)-priorDeck;
 const cargoDeck=DECK+deckOffset(run.ticks),supplyDeck=DECK+deckOffset(run.ticks,true);
 for(const crate of run.blocks)crate.y+=deckChange;
 const left=input&1,right=(input>>1)&1,drop=Boolean(input&4);
 const wasCarrying=run.carrying;
 const beforeX=run.x,beforeY=run.y;
 run.spin+=(left-right)*4.6*STEP;
 run.spin+=( -run.angle*5.4-run.spin*4.8)*STEP;
 run.angle=clamp(run.angle+run.spin*STEP,-.72,.72);
 const thrust=(left+right)*(run.carrying?330:350);
 run.vx=(run.vx+Math.sin(run.angle)*thrust*STEP)*(left&&right?.945:.974);
 run.vy=clamp((run.vy+(230-Math.cos(run.angle)*thrust)*STEP)*.985,-115,42);
 run.x+=run.vx*STEP;
 run.y+=run.vy*STEP;

 const canGrab=(x,y,kind,previousX=x)=>{
  const reach=cargoWidth(kind)/2+17;
  const before=beforeX-previousX,after=run.x-x;
  const crossesCargo=Math.min(before,after)<=reach&&Math.max(before,after)>=-reach;
  const hookBefore=beforeY+20,hookAfter=run.y+20;
  return !run.carrying&&crossesCargo&&Math.min(hookBefore,hookAfter)<=y+15&&Math.max(hookBefore,hookAfter)>=y-25;
 };
 const previousSupplier=run.supplier;
 run.supplier=616+204*Math.cos(run.ticks*STEP*.53+1.93);
 if(previousSupplier<797&&run.supplier>=797&&!run.cargo){
  run.cargo=true;run.cargoKind=(run.cargoKind+1)%3;run.loadedAt=run.ticks;
 }
 if(run.ticks%980===190){
  const wave=Math.floor(run.ticks/570);
  run.loose.push({x:780,y:324,kind:(wave+1)%3,age:0});
 }
 for(const parcel of run.loose){
  parcel.age++;
  const previousX=parcel.x;
  parcel.x-=.87;
  parcel.y=324+Math.sin(parcel.age*.10)*3+Math.max(0,parcel.age-775)*.16;
  if(parcel.age<870&&canGrab(parcel.x,parcel.y,parcel.kind,previousX)){
   run.carrying=true;run.heldKind=parcel.kind;parcel.taken=true;
  }
  if(parcel.age===870&&!parcel.taken)run.splashes.push({x:parcel.x,tick:run.ticks});
 }
 run.loose=run.loose.filter(parcel=>!parcel.taken&&parcel.age<930);
 if(run.cargo&&run.ticks-run.loadedAt>=26&&canGrab(run.supplier,supplyDeck-BLOCK/2,run.cargoKind,previousSupplier)){
  run.cargo=false;run.carrying=true;run.heldKind=run.cargoKind;
 }
 if(wasCarrying&&drop&&!run.falling){
  run.carrying=false;
  run.falling={kind:run.heldKind,x:run.x,y:run.y+22,vx:clamp(run.vx*.24,-28,28),vy:clamp(run.vy*.32,-24,28),angle:run.angle*.45,spin:run.spin*.55};
 }
 const block=run.falling;
 if(block){
  const previous=block.y+BLOCK/2,previousX=block.x;
  const halfWidth=cargoWidth(block.kind)/2;
  block.vy=Math.min(105,block.vy+285*STEP);block.x+=block.vx*STEP;block.y+=block.vy*STEP;
  block.angle=(block.angle+block.spin*STEP)*.988;
  for(const crate of run.blocks){
   if(Math.abs(block.y-crate.y)>=BLOCK-1)continue;
   const reach=halfWidth+cargoWidth(crate.kind)/2;
   if(Math.abs(previousX-crate.x)>=reach&&Math.abs(block.x-crate.x)<reach){
    block.x=crate.x+Math.sign(previousX-crate.x)*reach;
    block.vx*=-.32;
    block.spin+=block.vx*.022;
   }
  }
  const bottom=block.y+BLOCK/2;
  const surfaces=[{x:(cargoHull.left+cargoHull.right)/2,half:(cargoHull.right-cargoHull.left)/2,top:cargoDeck},...run.blocks.map(crate=>({
   x:crate.x,half:cargoWidth(crate.kind)/2,top:crate.y-BLOCK/2
  }))];
  const landing=surfaces.filter(surface=>Math.abs(block.x-surface.x)<halfWidth+surface.half&&
   previous<=surface.top-deckChange+.08&&bottom>=surface.top).sort((a,b)=>a.top-b.top)[0];
  if(landing){
   const offset=block.x-landing.x;
   const edge=Math.abs(offset)>landing.half-2;
   const relativeSpeed=block.vy-deckChange/STEP;
   block.y=landing.top-BLOCK/2;
   block.vy=deckChange/STEP-Math.max(0,relativeSpeed)*(edge?.09:.24);
   block.vx*=edge?.92:.53;
   block.spin=(block.spin+Math.sign(offset)*Math.min(relativeSpeed,90)*.007)*.65;
   if(edge){
    const side=Math.sign(offset);
    block.vx+=side*7;
    block.angle+=side*.08;
   }else if(relativeSpeed<18&&Math.abs(block.vx)<7){
    run.blocks.push({kind:block.kind,x:block.x,y:block.y});
    run.falling=null;
   }
  }else if(bottom>=342){run.splashes.push({x:block.x,tick:run.ticks});run.falling=null;}
 }
 const shipHit=(center,width,cabWidth,deck)=>{
  const left=center-width/2,right=center+width/2;
  return (run.y+8>=deck-5&&run.x+13>left&&run.x-13<right+cabWidth)||
   (run.y+8>=deck-16&&run.x+13>right-2&&run.x-13<right+cabWidth);
 };
 if(run.x< -65||run.x>825||run.y< -55)run.crash='Signal lost. You flew out of range.';
 else if(run.y+8>=342)run.crash='You hit the water.';
 else{
  const hit=run.blocks.find(crate=>Math.abs(run.x-crate.x)<12+cargoWidth(crate.kind)/2&&Math.abs(run.y-crate.y)<17);
  if(hit){
   const side=hit.x-run.x;
   if(Math.abs(side)>10&&run.vx*side>35){
    topple(run,aboveCrates(hit,run.blocks),Math.sign(side));
    run.vx*=-.35;
    run.y=Math.min(run.y,hit.y-9);
    run.vy=Math.min(run.vy,-22);
   }else run.crash='You hit the stack.';
  }else{
   const hullHit=run.x+13>cargoHull.left&&run.x-13<cargoHull.right&&run.y+8>=cargoDeck&&run.y-8<=cargoDeck+23;
   if(hullHit||shipHit(run.supplier,48,38,supplyDeck))run.crash='You hit a ship.';
  }
 }
 checkBalance(run,cargoDeck);
 for(const crate of run.debris){
  crate.vy=Math.min(110,crate.vy+285*STEP);crate.x+=crate.vx*STEP;crate.y+=crate.vy*STEP;crate.angle+=crate.spin*STEP;
  if(crate.y+BLOCK/2>=342)run.splashes.push({x:crate.x,tick:run.ticks});
 }
 run.debris=run.debris.filter(crate=>crate.y+BLOCK/2<342);
 run.splashes=run.splashes.filter(splash=>run.ticks-splash.tick<42);
 run.done=Boolean(run.crash)||run.ticks>=MAX_TICKS;
}
export function verifyStack(_seed,inputs){
 if(typeof inputs!=='string'||inputs.length>MAX_TICKS||!/^[0-7]+$/.test(inputs))return null;
 const run=createStack();
 for(let i=0;i<inputs.length;i++){
  stepStack(run,Number(inputs[i]));
  if(run.done)return i===inputs.length-1?run.blocks.length:null;
 }
 return null;
}
