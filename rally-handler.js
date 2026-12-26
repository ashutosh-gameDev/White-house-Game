import {createHash} from 'node:crypto';
import {readFile,writeFile,rename} from 'node:fs/promises';
import {DAY,eventFor,makeCourse,regionalEvent,regions,configuredStage} from './public/course.js';
import {normalizeCountry} from './public/countries.js';
import {ready,verify} from './public/race.js';
import {MAX_TICKS as STACK_TICKS,stackSeed,verifyStack} from './public/highway-stack/stack.js';
import {MAX_TICKS,flightDay,flightSeed,verifyFlight} from './public/space-glider/flight.js';
import {MAX_INPUT_SIZE,climbSeed,verifyClimb} from './public/jelly-hop/climb.js';

import {rankTouchRed} from './touch-red-scores.js';
import {utcDay,verifyShot} from './public/elastic-aim/physics.js';

await ready;
const previewOffset=Number(process.env.RALLY_PREVIEW_OFFSET??0);
if(!Number.isInteger(previewOffset)||Math.abs(previewOffset)>365)throw Error('Invalid RALLY_PREVIEW_OFFSET');
const previewEvent=previewOffset?eventFor(Date.now()+DAY*previewOffset):null;
const cloud=!previewEvent&&process.env.FIREBASE_PROJECT_ID?await (await import('./firebase-scores.js')).firebaseScores():null;
const db=new URL(previewEvent?'./scores-regional-preview-v11.json':'./scores-rapier-v9.json',import.meta.url);
let scores={};
if(!cloud&&!process.env.VERCEL){
 try{scores=JSON.parse(await readFile(db,'utf8'));}
 catch(error){if(error.code!=='ENOENT')throw error;}
}
const mime={svg:'image/svg+xml',wasm:'application/wasm',js:'text/javascript',html:'text/html',css:'text/css',ttf:'font/ttf',png:'image/png',webp:'image/webp',xml:'application/xml',txt:'text/plain'};
const assets=new Map(['/index.html','/style.css','/game.js','/course.js','/vehicle.js','/rally-car.js','/race.js','/audio.js','/player-name.js','/score-cache.js','/result-share.js','/countries.js','/rally-dust.ttf','/game-cards.js','/game-cards.css','/logo-mark-wide.png','/favicon.png']
 .map(path=>[path,'public'+path]));
assets.set('/','public/index.html');
for(const color of ['w','b'])for(const piece of 'PNBRQK'){
 const path='/chess/pieces/'+color+piece+'.svg';
 assets.set(path,'public'+path);
}
assets.set('/chess/pieces/LICENSE.txt','public/chess/pieces/LICENSE.txt');
for(const path of ['/highway-stack','/highway-stack/','/highway-stack/index.html'])assets.set(path,'public/highway-stack/index.html');
for(const name of ['game.css','game.js','stack.js','drone.png','cargo-ship.png','supply-boat.png','crate.png','container-medium.png','container-wide.png'])assets.set('/highway-stack/'+name,'public/highway-stack/'+name);
for(const path of ['/sand-tetris','/sand-tetris/','/sand-tetris/index.html'])assets.set(path,'public/sand-tetris/index.html');
for(const path of ['/bagh-bakri','/bagh-bakri/','/bagh-bakri/index.html'])assets.set(path,'public/bagh-bakri/index.html');
for(const name of ['game.css','game.js'])assets.set('/bagh-bakri/'+name,'public/bagh-bakri/'+name);
for(const path of ['/chess','/chess/','/chess/index.html'])assets.set(path,'public/chess/index.html');
for(const name of ['game.css','game.js'])assets.set('/chess/'+name,'public/chess/'+name);
assets.set('/vendor/chess-rules.js','node_modules/chess.js/dist/esm/chess.js');
assets.set('/vendor/chess-rules-license.txt','node_modules/chess.js/LICENSE');
assets.set('/vendor/stockfish-19-lite-single.js','node_modules/stockfish/bin/stockfish-19-lite-single.js');
assets.set('/vendor/stockfish-19-lite-single.wasm','node_modules/stockfish/bin/stockfish-19-lite-single.wasm');
assets.set('/vendor/stockfish-license.txt','node_modules/stockfish/Copying.txt');
assets.set('/daily-rally','public/daily-rally.html');
assets.set('/daily-rally/','public/daily-rally.html');
for(const name of ['robots.txt','sitemap.xml'])assets.set('/'+name,'public/'+name);
for(const game of ['daily-rally','space-glider','spiral-rail','pathru','touch-red'])assets.set('/screenshots/'+game+'.webp','public/screenshots/'+game+'.webp');
assets.set('/space-glider','public/space-glider/index.html');
assets.set('/spiral-rail','public/spiral-rail/index.html');
assets.set('/jelly-hop','public/jelly-hop/index.html');
assets.set('/pathru','public/jelly-hop/index.html');
assets.set('/elastic-aim','public/elastic-aim/index.html');
assets.set('/touch-red','public/elastic-aim/index.html');
assets.set('/elastic-aim/','public/elastic-aim/index.html');
for(const file of ['index.html','game.css','game.js','physics.js'])assets.set('/elastic-aim/'+file,'public/elastic-aim/'+file);
assets.set('/pathru/','public/jelly-hop/index.html');
assets.set('/games','public/index.html');
assets.set('/games/','public/index.html');
assets.set('/games/index.html','public/index.html');
for(const file of ['hub.css','hub.js'])assets.set('/games/'+file,'public/games/'+file);
assets.set('/jelly-hop/','public/jelly-hop/index.html');
for(const file of ['index.html','game.css','game.js','climb.js'])assets.set('/jelly-hop/'+file,'public/jelly-hop/'+file);
assets.set('/spiral-rail/','public/spiral-rail/index.html');
for(const file of ['index.html','game.css','game.js'])assets.set('/spiral-rail/'+file,'public/spiral-rail/'+file);
assets.set('/space-glider/','public/space-glider/index.html');
for(const file of ['index.html','game.css','game.js','flight.js'])assets.set('/space-glider/'+file,'public/space-glider/'+file);
assets.set('/vendor/three.module.js','node_modules/three/build/three.module.js');
assets.set('/vendor/three.core.js','node_modules/three/build/three.core.js');
assets.set('/vendor/rapier.mjs','node_modules/@dimforge/rapier3d-compat/rapier.mjs');
let cachedCourse, writes=Promise.resolve();
const board=day=>Object.entries(scores[day]??{}).sort((a,b)=>a[1].ms-b[1].ms).slice(0,50);
const publicBoard=rankings=>rankings.map(({id,name,ms,country})=>({
 name,ms,country:normalizeCountry(country),driverKey:createHash('sha256').update(id).digest('hex')
}));
const rivalLimit=10;
const carIds=new Set(['expedition','hatch','coupe','buggy','truck']);
const normalizeCar=id=>carIds.has(id)?id:'expedition';
const publicReplay=({name,ms,inputs,country,car})=>({name,ms,inputs,country:normalizeCountry(country),car:normalizeCar(car)});
const localRankings=day=>board(day).map(([id,entry])=>({...entry,id}));
const snapshot=day=>cloud?cloud.snapshot(day,rivalLimit+1):
 {rankings:localRankings(day),runs:board(day).slice(0,rivalLimit+1)};
const ghost=({rankings,runs})=>{
 const leader=rankings[0];
 const replay=runs.find(([id,entry])=>id===leader?.id&&entry.ms===leader.ms)?.[1];
 return replay?.inputs?publicReplay({...replay,country:leader.country}):null;
};
async function save(day,id,name,ms,inputs,country,car){
 if(cloud)return cloud.save(day,id,name,ms,inputs,country,car);
 const operation=writes.then(async()=>{
  const previous=scores[day]??{};
  const prior=previous[id];
  const retainsTime=prior&&prior.ms<=ms;
  if(retainsTime&&(!country||country===prior.country))return;
  const entry=retainsTime?{...prior,country}:{name,ms,inputs,country:country??prior?.country??null,car};
  const top=Object.entries({...previous,[id]:entry}).sort((a,b)=>a[1].ms-b[1].ms).slice(0,50);
  if(!top.some(([key])=>key===id))return;
  const next={...scores,[day]:Object.fromEntries(top)};
  const temp=new URL(previewEvent?'./scores-regional-preview-v11.tmp':'./scores-rapier-v9.tmp',import.meta.url);
  await writeFile(temp,JSON.stringify(next));
  await rename(temp,db);
  scores=next;
 });
 writes=operation.catch(()=>{});
 return operation;
}
function json(res,status,payload){
 res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
 res.end(JSON.stringify(payload));
}
const savedFlights={"highway-stack":{allTime:true,seed:stackSeed,verify:verifyStack,limit:STACK_TICKS},glider:{storageKey:"glider-v2",seed:flightSeed,verify:verifyFlight,limit:MAX_TICKS},jelly:{seed:climbSeed,verify:verifyClimb,limit:MAX_INPUT_SIZE}};
const publicFlight=(day,runs,id,seed)=>{
 const index=runs.findIndex(run=>run.id===id);
 return {
  day,seed,rank:index<0?null:index+1,
  scores:runs.map(({name,distance,country})=>({name,distance,country})),
  ghost:runs.length?{name:runs[0].name,inputs:runs[0].inputs}:null
 };
};
async function handleFlight(req,res,url,game){
 const day=flightDay(),store=savedFlights[game],seed=store.seed(day);
 const boardDay=store.allTime?0:day;
 if(store.local?.day!==boardDay)store.local={day:boardDay,runs:[]};
 if(process.env.VERCEL&&!cloud)return json(res,503,{error:'Leaderboard storage is not configured.'});
 if(req.method==='GET'){
  if(cloud&&(!store.cached||store.cached.day!==day||store.cached.until<Date.now())){
   const entry={day,until:Date.now()+45_000};
   entry.result=cloud.flightBoard(boardDay,store.storageKey??game).catch(error=>{
    if(store.cached===entry)store.cached=null;
    throw error;
   });
   store.cached=entry;
  }
  const rows=cloud?await store.cached.result:store.local.runs;
  const driver=url.searchParams.get('driver');
  if(url.searchParams.get('mode')==='live'){
   const rivals=rows.filter(run=>run.id!==driver).slice(0,6).map(({name,inputs})=>({name,inputs}));
   return json(res,200,{day,rivals});
  }
  return json(res,200,publicFlight(day,rows,driver,seed));
 }
 if(req.method!=='POST')return json(res,405,{error:'Method not allowed.'});
 let raw='';
 for await(const chunk of req){
  raw+=chunk;
  if(raw.length>store.limit+500)return json(res,413,{error:'Flight too large.'});
 }
 let run;
 try{run=JSON.parse(raw);}catch{return json(res,400,{error:'Invalid flight.'});}
 const {id,name,inputs,country}=run??{};
 if(run?.day!==day)return json(res,409,{error:'A new UTC course is ready. Reload to submit a new flight.'});
 if(typeof name!=='string'||!name.trim()||name.length>20||typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)){
  return json(res,400,{error:'Invalid pilot.'});
 }
 const distance=store.verify(seed,inputs);
 if(distance===null)return json(res,422,{error:'Flight replay could not be verified.'});
 const record={id,name:name.trim(),inputs,country:normalizeCountry(country),distance};
 let rows;
 if(cloud){
  rows=await cloud.saveFlight(boardDay,record,store.storageKey??game);
  store.cached=null;
 }else{
  const current=store.local.runs;
  const previous=current.find(row=>row.id===id);
  rows=previous?.distance>=distance?current:
   [...current.filter(row=>row.id!==id),record].sort((a,b)=>b.distance-a.distance).slice(0,20);
  store.local.runs=rows;
 }
 return json(res,200,{...publicFlight(day,rows,id,seed),distance});
}
let touchRedCache;
let localTouchRed;
async function handleTouchRed(req,res,url){
 const day=utcDay();
 if(process.env.VERCEL&&!cloud)return json(res,503,{error:'Leaderboard storage is not configured.'});
 if(localTouchRed?.day!==day)localTouchRed={day,runs:[]};
 const respond=(runs,id,extra={})=>{
  const rank=runs.findIndex(row=>row.id===id)+1;
  return json(res,200,{day,rank:rank||null,scores:runs.map(({name,hits})=>({name,hits})),...extra});
 };
 if(req.method==='GET'){
  if(cloud&&(!touchRedCache||touchRedCache.day!==day||touchRedCache.until<=Date.now())){
   const entry={day,until:Date.now()+45_000};
   entry.rows=cloud.touchRedBoard(day).catch(error=>{
    if(touchRedCache===entry)touchRedCache=null;
    throw error;
   });
   touchRedCache=entry;
  }
  return respond(cloud?await touchRedCache.rows:localTouchRed.runs,url.searchParams.get('driver'));
 }
 if(req.method!=='POST')return json(res,405,{error:'Method not allowed.'});
 let raw='';
 for await(const chunk of req){
  raw+=chunk;
  if(raw.length>512)return json(res,413,{error:'Shot payload too large.'});
 }
 let shot;
 try{shot=JSON.parse(raw);}catch{return json(res,400,{error:'Invalid shot.'});}
 if(shot?.day!==day)return json(res,409,{error:'A new UTC table is ready. Reload to play it.'});
 const {id,name,angle,speed,ticks}=shot;
 if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)||typeof name!=='string'||!name.trim()||name.length>20){
  return json(res,400,{error:'Invalid driver.'});
 }
 const hits=verifyShot(day,angle,speed,ticks);
 if(hits===null)return json(res,422,{error:'The shot did not clear the table.'});
 const run={id,name:name.trim(),hits};
 if(cloud){
  const rows=await cloud.saveTouchRed(day,run);
  touchRedCache=null;
  return respond(rows,id,{hits});
 }
 localTouchRed.runs=rankTouchRed(localTouchRed.runs,run);
 return respond(localTouchRed.runs,id,{hits});
}

export async function handleRequest(req,res,endpoint){
 try{
  const url=new URL(req.url,'http://localhost'),path=endpoint??url.pathname;
  if(req.method==='GET'&&assets.has(path)){
   const file=assets.get(path),vendor=path.startsWith('/vendor/');
   const data=await readFile(new URL('./'+file,import.meta.url));
   res.writeHead(200,{'Content-Type':file.endsWith('.wasm')?'application/wasm':(mime[file.split('.').at(-1)]??'text/javascript')+'; charset=utf-8',
    'Cache-Control':vendor?'public, max-age=86400':'no-cache'});
   return res.end(data);
  }
  if(path==='/api/touch-red')return await handleTouchRed(req,res,url);
  if(path==='/api/glider'||path==='/api/jelly'||path==='/api/highway-stack')return await handleFlight(req,res,url,path.slice(5));
  if(process.env.VERCEL&&!cloud)return json(res,503,{error:'Leaderboard storage is not configured.'});
  const requested=url.searchParams.get('region');
  const region=Object.hasOwn(regions,requested)?requested:'plains';
  const base=previewEvent?regionalEvent(previewEvent,region):eventFor();
  const {event,options}=!previewEvent&&cloud?configuredStage(base,await cloud.schedule(base.day)??{}):{event:base};
  const boardKey=previewEvent?event.day+'-'+region:event.day;
  if(req.method==='GET'&&path==='/api/event'){
   const board=await snapshot(boardKey);
   return json(res,200,{event,options,preview:Boolean(previewEvent),scores:publicBoard(board.rankings),ghost:ghost(board)});
  }
  if(req.method==='GET'&&path==='/api/rivals'){
   const driver=url.searchParams.get('driver');
   const {runs}=await snapshot(boardKey);
   const rivals=runs.filter(([id,entry])=>id!==driver&&entry.inputs).slice(0,rivalLimit).map(([,entry])=>publicReplay(entry));
   return json(res,200,{day:event.day,rivals});
  }
  if(req.method==='POST'&&path==='/api/result'){
   let raw='';
   for await(const chunk of req){
    raw+=chunk;
    if(raw.length>17000)return json(res,413,{error:'Run payload too large.'});
   }
   let run;
   try{run=JSON.parse(raw);}catch{return json(res,400,{error:'Invalid run.'});}
   const {day,id,name,inputs}=run??{};
   if(day!==event.day)return json(res,409,{error:'The next daily stage is ready. Reload to race it.'});
   if(typeof name!=='string'||!name.trim()||name.length>20||typeof id!=='string'||
    !/^[a-f0-9-]{36}$/.test(id)||typeof inputs!=='string'||!/^[0-9a-zA-Z_-]{60,14400}$/.test(inputs)){
    return json(res,400,{error:'Invalid run or driver name.'});
   }
   if(!cachedCourse||JSON.stringify(cachedCourse.event)!==JSON.stringify(event))cachedCourse=makeCourse(event);
   const ms=verify(cachedCourse,inputs);
   if(ms===null)return json(res,422,{error:'The replay did not finish the stage.'});
   const car=normalizeCar(run.car);
   const saved=await save(boardKey,id,name.trim(),ms,inputs,normalizeCountry(run.country),car);
   const current=await snapshot(boardKey);
   const rankings=saved?.rankings??current.rankings;
   const index=rankings.findIndex(row=>row.id===id);
   const leader=index===0&&saved?.replay
    ?publicReplay(saved.replay)
    :ghost({rankings,runs:current.runs});
   return json(res,200,{ms,rank:index<0?null:index+1,scores:publicBoard(rankings),ghost:leader});
  }
  return json(res,404,{error:'Page not found.'});
 }catch(error){
  console.error(error);
  if(!res.headersSent)json(res,500,{error:'Could not process the race.'});
  else res.end();
 }
}
