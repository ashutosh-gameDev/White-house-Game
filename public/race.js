import {DT,inputCodes,FINISH_GATE} from './course.js';
import {ready,createVehicle,place,updateVehicle} from './vehicle.js';
export {ready};
export const clock=ticks=>Math.round(ticks*1000/60);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const turnIn=.31, center=.36;
function steeringCurve(speed){
 const x=speed/18;
 if(x===0)return .56;
 let low=0,high=Math.max(1,x);
 for(let i=0;i<23;i++){
  const m=(low+high)*.5,m2=m*m,m4=m2*m2;
  if(m4*m4*m2<x)low=m;else high=m;
 }
 const r=(low+high)*.5;
 return .56/(1+x*r*r*r);
}
export function snapshot(car){
 const {body,vehicle}=car.sim,p=body.translation(),q=body.rotation(),v=body.linvel();
 return {p,q,v,wheels:[0,1,2,3].map(i=>({
  spin:vehicle.wheelRotation(i)??0,length:vehicle.wheelSuspensionLength(i)??.52
 }))};
}
export function makeCar(course){
 const sim=createVehicle(course);
 place(sim,course.spawn);
 return {sim,pose:snapshot({sim}),ticks:0,done:false,routeChecked:false,routeProgress:0,steer:0,angle:0,checkpoint:-1,
  jumpHeld:false,launchUsed:false,airTicks:0,landingTicks:0,drift:false,grounded:false,speed:0,forward:0,reset:false};
}
function recover(car,course){
 place(car.sim,course.spawn);
 car.checkpoint=-1;
 car.routeChecked=false;
 car.routeProgress=0;
 car.reset=true;car.steer=0;car.angle=0;car.launchUsed=false;car.airTicks=0;car.landingTicks=0;
}
export function step(car,mask,course){
 if(car.done)return;
 const previous=car.pose, {p,q,v}=previous;
 const sx=2*(q.w*q.y+q.x*q.z),sz=1-2*(q.x*q.x+q.y*q.y);
 const forward=v.x*sx+v.z*sz,speed=Math.sqrt(v.x*v.x+v.z*v.z);
 const lateral=v.x*sz-v.z*sx;
 const steer=Number(Boolean(mask&1))-Number(Boolean(mask&2));
 const gas=Boolean(mask&4),brake=Boolean(mask&8),jump=Boolean(mask&32);
 const reverse=brake&&!gas&&forward<.5;
 const grounded=[0,1,2,3].filter(i=>car.sim.vehicle.wheelIsInContact(i)).length>=2;
 const drift=grounded&&Boolean(mask&16)&&steer!==0&&forward>7;
 if(grounded){
  if(car.airTicks>=7&&speed>4)car.landingTicks=20;
  car.airTicks=0;
 }else{
  car.airTicks++;
 }
 const landing=grounded?car.landingTicks/20:0;
 const contactGrip=landing||(!grounded&&car.airTicks>=7&&v.y<0?1:0);
 const landingSlide=landing>0&&Math.abs(lateral)>1.85&&speed>5;
 if(car.landingTicks>0)car.landingTicks--;
 const steeringChange=(steer-car.steer)*(steer?turnIn:center);
 car.steer+=clamp(steeringChange,-.26,.26);
 car.angle=car.steer*steeringCurve(speed)*(1-.71*landing);
 const gap=course.gap,atLip=!course.bridge&&p.z>=gap[0]-3.1&&p.z<=gap[0]&&Math.abs(p.x-course.at(p.z).x)<5.5;
 const waterLaunch=atLip&&grounded&&forward>10&&!car.launchUsed;
 if(waterLaunch)car.launchUsed=true;
 if(!atLip)car.launchUsed=false;
 const zNext=p.z+v.z*DT;
 const shortcutRamp=course.shortcuts.some(link=>{
  const ramp=course.shortcutAt(link.rampZ);
  return p.z<link.rampZ&&zNext>=link.rampZ&&Math.abs(p.x-ramp.x)<3.6&&Math.abs(ramp.x-course.at(link.rampZ).x)>5;
 });
 const onPoweredRamp=course.boostRamps.some(z=>p.z<z&&zNext>=z&&Math.abs(p.x-course.at(z).x)<=3.55);
 const rampBoost=onPoweredRamp&&grounded&&forward>10.5;
 const roadRamp=course.rampCenters.some(z=>p.z<z&&zNext>=z&&(!course.region||Math.abs(p.x-course.at(z).x)<5.4));
 const terrain=course.ford!=null?course.heightAt(p.x,p.z):0;
 const shallow=terrain<0&&terrain>=-.75&&p.y<1.4;
 const jumpRamp=grounded&&forward>10&&course.jumpRamps?.some(distance=>{
  const lip=course.frame(distance);
  const x=p.x-lip.x,z=p.z-lip.z;
  const before=z*lip.nx-x*lip.nz;
  const ahead=(v.z*lip.nx-v.x*lip.nz)*DT;
  return before<0&&before+ahead>=0&&Math.abs(x*lip.nx+z*lip.nz)<4.5;
 });
 const ramp=jumpRamp||((shortcutRamp||roadRamp)&&forward>13&&grounded);
 const launch=waterLaunch?6.35:rampBoost?6.45:grounded&&jump&&!car.jumpHeld?4.8:ramp?3.65:0;
 const corner=Math.abs(car.steer)*clamp((speed-8)/12,0,1);
 const limit=33-corner*(drift?7:13);
 const throttleForce=3400*clamp((limit-forward)/7,0,1)*(1-corner*.27);
 const force=reverse?(forward>-7?-1850:0):gas&&!brake?throttleForce*(shallow?.62:1):0;
 updateVehicle(car.sim,{angle:car.angle,force,brake:brake&&!reverse?34:shallow&&forward>8?Math.min(28,(forward-8)*2.8):drift?5:grounded&&forward>limit+1?Math.min(14,(forward-limit)*2):0,drift,landing:contactGrip,landingSlide:contactGrip>0&&Math.abs(lateral)>1.85,grounded:grounded&&!launch,launch,boost:rampBoost?Math.min(6.5,Math.max(1.75,36-forward)):0});
 car.jumpHeld=jump;car.ticks++;car.pose=snapshot(car);
 const next=car.pose.p;
 car.shallow=shallow;car.grounded=grounded;car.rampBoost=rampBoost;car.drift=drift||landingSlide;car.slip=Math.abs(lateral);
 car.speed=speed;car.forward=forward;car.reset=false;car.missedCheckpoint=false;
 if(next.y<.26&&course.heightAt(next.x,next.z)<(course.ford!=null?-.75:0)){
  recover(car,course);car.pose=snapshot(car);return;
 }
 // Progress follows the course along z. A shortcut can rejoin after a missed sample.
 const {checkpoints}=course;
 if(course.freeform){
  const route=course.nearest(next.x,next.z);
  if(route.distance<30&&Math.abs(route.point.y-next.y)<10){
   car.routeProgress=Math.max(car.routeProgress,clamp(route.along/course.event.length,0,1));
  }
  const check=course.routeCheck;
  if(check&&!car.routeChecked){
   const nearMarkers=Math.hypot(check.x-next.x,check.z-next.z)<24&&Math.abs(check.y-next.y)<9;
   const middle=route.along/course.event.length;
   const start=course.route[0],finish=course.route.at(-1);
   const awayFromGates=Math.min(Math.hypot(next.x-start.x,next.z-start.z),Math.hypot(next.x-finish.x,next.z-finish.z))>32;
   if(nearMarkers||(middle>=.34&&middle<=.71&&route.distance<17&&awayFromGates&&Math.abs(route.point.y-next.y)<9))car.routeChecked=true;
  }
  if(entersFinishGate(course,p,next)){
   if(!check||car.routeChecked)car.done=true;
   else car.missedCheckpoint=true;
  }
  return;
 }
 if(checkpoints[car.checkpoint+1]?.z<=next.z){
  if(course.heightAt(next.x,next.z)>0){
   while(checkpoints[car.checkpoint+1]?.z<=next.z)car.checkpoint++;
  }else{
   car.missedCheckpoint=true;
  }
 }
 if(!entersFinishGate(course,previous.p,next))return;
 if(car.checkpoint>=checkpoints.length-2)car.done=true;
 else car.missedCheckpoint=true;
}
export function entersFinishGate(course,previous,next){
 if(course.freeform){
  const gate=course.frame(course.event.length);
  const depth=p=>(p.z-gate.z)*gate.nx-(p.x-gate.x)*gate.nz;
  const side=p=>(p.x-gate.x)*gate.nx+(p.z-gate.z)*gate.nz;
  const half=FINISH_GATE.postOffset-FINISH_GATE.postWidth/2;
  let entry=0,exit=1;
  // Clip the car's movement against the finish volume in gate coordinates.
  for(const [start,end,min,max] of [
   [depth(previous),depth(next),-2.25,2.25],
   [side(previous),side(next),-half,half],
   [previous.y-gate.y,next.y-gate.y,-.5,4.5]
  ]){
   const delta=end-start;
   if(delta===0){
    if(start<min||start>max)return false;
    continue;
   }
   const a=(min-start)/delta,b=(max-start)/delta;
   entry=Math.max(entry,Math.min(a,b));
   exit=Math.min(exit,Math.max(a,b));
   if(entry>exit)return false;
  }
  return true;
 }
 const line=course.event.length;
 const start=line+FINISH_GATE.crossingOffset,end=start+3.5;
 const dz=next.z-previous.z;
 if(dz<0||next.z<start||previous.z>end)return false;
 const entry=dz===0?0:clamp((start-previous.z)/dz,0,1);
 const exit=dz===0?1:clamp((end-previous.z)/dz,0,1);
 const center=course.at(line).x;
 const dx=next.x-previous.x;
 const first=previous.x+dx*entry-center,last=previous.x+dx*exit-center;
 const half=FINISH_GATE.postOffset-FINISH_GATE.postWidth/2;
 return Math.min(first,last)<half&&Math.max(first,last)>-half;
}
export function verify(course,inputs){
 const car=makeCar(course);
 try{
  for(let i=0;i<inputs.length;i++){
   step(car,inputCodes.indexOf(inputs[i]),course);
   if(car.done)return i===inputs.length-1?clock(car.ticks):null;
  }
  return null;
 }finally{car.sim.dispose();}
}
