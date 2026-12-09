const cache=new Map(),pending=new Map(),best=new Map();
const today=()=>Math.floor(Date.now()/86400000);
const scoreUrl=url=>url.endsWith('?')?url.slice(0,-1):url;
const prefix='arcade-board-v1:';
const fallbackTtl=120_000;

export function cachedScores(url){
 const key=scoreUrl(url);
 if(!cache.has(key)){
  try{cache.set(key,JSON.parse(localStorage.getItem(prefix+key)));}catch{}
 }
 const entry=cache.get(key);
 return entry?.day===today()?entry:null;
}
export function rememberScores(url,data){
 const key=scoreUrl(url),entry={day:today(),expires:Date.now()+fallbackTtl,data};
 cache.set(key,entry);
 try{localStorage.setItem(prefix+key,JSON.stringify(entry));}catch{}
}
export async function readScores(url){
 const key=scoreUrl(url),entry=cachedScores(key);
 if(entry?.expires>Date.now())return entry.data;
 if(pending.has(key))return pending.get(key);
 const request=fetch(key,{signal:AbortSignal.timeout(6000)}).then(async response=>{
  if(!response.ok)throw Error('Leaderboard unavailable.');
  const data=await response.json();
  const latest=cachedScores(key);
  if(latest&&latest!==entry)return latest.data;
  rememberScores(key,data);
  return data;
 }).finally(()=>pending.delete(key));
 pending.set(key,request);
 return request;
}
export function confirmedBest(game,day,id,fallback){
 const key='arcade-best-v1:'+game+':'+id;
 if(!best.has(key)){
  try{best.set(key,JSON.parse(localStorage.getItem(key)));}catch{}
 }
 const entry=best.get(key);
 return entry?.day===day&&Number.isFinite(entry.value)?entry.value:fallback;
}
export function rememberBest(game,day,id,value){
 const key='arcade-best-v1:'+game+':'+id,entry={day,value};
 best.set(key,entry);
 try{localStorage.setItem(key,JSON.stringify(entry));}catch{}
}
