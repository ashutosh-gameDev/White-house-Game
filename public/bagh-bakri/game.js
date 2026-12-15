const CAPTURE_TARGET=15;
const board=document.querySelector('#board');
const svg=board.querySelector('svg');
const points=Array.from({length:25},(_,i)=>[i%5,Math.floor(i/5)]);
const linked=(a,b)=>{
 if(!points[a]||!points[b])return false;
 const [x,y]=points[a], [u,v]=points[b];
 const dx=Math.abs(x-u),dy=Math.abs(y-v);
 return Math.max(dx,dy)===1&&(!dx||!dy||(x+y)%2===0);
};
const neighbors=points.map((_,a)=>points.flatMap((_,b)=>linked(a,b)?[b]:[]));
const buttons=points.map(([x,y],i)=>{
 for(const j of neighbors[i].filter(j=>j>i)){
  const line=document.createElementNS('http://www.w3.org/2000/svg','line');
  for(const [key,value] of Object.entries({x1:x*100,y1:y*100,x2:points[j][0]*100,y2:points[j][1]*100}))line.setAttribute(key,value);
  svg.append(line);
 }
 const button=document.createElement('button');
 button.className='point';button.style.left=8+21*x+'%';button.style.top=8+21*y+'%';
 button.onclick=()=>{if(turn===side.value)play(i);};board.append(button);return button;
});
const side=document.querySelector("#side");
const rules=document.querySelector("#rules"),outcome=document.querySelector("#outcome");
let pieces,turn,caught,selected,winner,seen,botTimer,chain;
const visitedInChain=new Set();
let audio;
function unlockSound(){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio)return;
 try{audio??=new Audio();audio.resume().catch(()=>{});}catch{}
}
document.addEventListener("pointerdown",unlockSound,{passive:true});
document.addEventListener("keydown",unlockSound);
function moveSound(capture){
 if(audio?.state!=="running")return;
 const time=audio.currentTime, tone=audio.createOscillator(), volume=audio.createGain();
 tone.type=capture?"triangle":"sine";
 tone.frequency.setValueAtTime(capture?320:650,time);
 tone.frequency.exponentialRampToValueAtTime(capture?86:290,time+.13);
 volume.gain.setValueAtTime(.13,time);
 volume.gain.exponentialRampToValueAtTime(.001,time+.16);
 tone.connect(volume).connect(audio.destination);tone.start(time);tone.stop(time+.17);
}
function animateMove(from,to,capture){
 if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 const token=buttons[from].cloneNode(true);
 token.querySelector(".stack")?.remove();
 token.classList.add("moving-token");
 token.tabIndex=-1;token.setAttribute("aria-hidden","true");board.append(token);
 const dx=buttons[to].offsetLeft-buttons[from].offsetLeft;
 const dy=buttons[to].offsetTop-buttons[from].offsetTop;
 const animation=token.animate([
  {transform:"translate(0,0)"},
  {transform:"translate("+dx*.5+"px,"+(dy*.5-(capture?16:0))+"px)"},
  {transform:"translate("+dx+"px,"+dy+"px)"}
 ],{duration:220,easing:"ease-out"});
 buttons[to].classList.add("arriving");
 const finishMove=()=>{token.remove();buttons[to].classList.remove("arriving");};
 animation.finished.then(finishMove,finishMove);
}
const isSheep=piece=>piece>0;
function moves(from){
 const options=neighbors[from].flatMap(mid=>{
  if(!pieces[mid])return [{to:mid}];
  if(pieces[from]!=='lion'||!isSheep(pieces[mid]))return [];
  const [x,y]=points[from], [u,v]=points[mid];
  const to=points.findIndex(([a,b])=>a===2*u-x&&b===2*v-y);
  return linked(mid,to)&&!pieces[to]?[{to,capture:mid}]:[];
 });
 return chain&&pieces[from]==='lion'?options.filter(move=>move.capture!==undefined&&!visitedInChain.has(move.to)):options;
}
function render(){
 const options=selected===null?[]:moves(selected);
 for(const [i,button] of buttons.entries()){
  button.classList.toggle('occupied',Boolean(pieces[i]));
  button.classList.toggle('lion',pieces[i]==='lion');
  button.classList.toggle('sheep',isSheep(pieces[i]));
  button.innerHTML=pieces[i]==='lion'?'🦁':isSheep(pieces[i])?'<svg class="sheep-face" viewBox="0 0 32 32" aria-hidden="true"><path fill="#6a5143" d="M10 12Q0 8 2 17l7 2m13-7q10-4 8 5l-7 2"/><ellipse cx="16" cy="18" rx="9" ry="11" fill="#b68970"/><path fill="#fff9ef" d="M7 13Q3 7 9 6q0-5 6-3 5-4 8 2 7 1 3 8-3 3-6 0-4 3-7 0-4 3-6 0Z"/><circle cx="12" cy="18" r="1.4"/><circle cx="20" cy="18" r="1.4"/><path d="m14 23 2 2 2-2" fill="none" stroke="#47352d" stroke-width="1.5"/></svg>':'';
  if(pieces[i]>1)button.insertAdjacentHTML('beforeend','<span class="stack">'+pieces[i]+'</span>');
  button.setAttribute('aria-label', (isSheep(pieces[i])?pieces[i]+' sheep':pieces[i]||'Empty')+' at row '+(points[i][1]+1)+', column '+(points[i][0]+1));
  button.classList.toggle('selected',i===selected);
  button.classList.toggle('legal',options.some(move=>move.to===i));
 }
 document.querySelector('#turn').textContent=winner||(turn!==side.value?'Bot is thinking…':turn==='lion'?(chain?'Lion: make another jump.':'Lion: select your piece, then move or jump.'):'Sheep: select a stack, then move one sheep.');
 document.querySelector('#score').textContent=(20-caught)+' sheep remaining · '+caught+' of '+CAPTURE_TARGET+' captured';
}
function applyMove(from,to,capture){
 if(turn==='sheep'){
  pieces[from]--;
  pieces[to]++;
 }else{
  pieces[from]=0;
  pieces[to]='lion';
  if(capture!==undefined)pieces[capture]--;
 }
}
function play(i){
 if(winner)return;
 const owned=turn==='lion'?pieces[i]==='lion':isSheep(pieces[i]);
 const move=selected===null?null:moves(selected).find(move=>move.to===i);
 if(!move){
  if(owned&&!chain)selected=i===selected?null:i;
  render();
  return;
 }
 if(move.capture!==undefined){
  visitedInChain.add(selected);
  visitedInChain.add(i);
 }
 animateMove(selected,i,move.capture!==undefined);
 moveSound(move.capture!==undefined);
 applyMove(selected,i,move.capture);
 selected=null;
 if(move.capture!==undefined){
  caught++;
  chain=true;
  if(caught<CAPTURE_TARGET&&moves(i).length){
   selected=i;
   render();
   scheduleBot();
   return;
  }
 }
 chain=false;
 visitedInChain.clear();
 turn=turn==='lion'?'sheep':'lion';
 if(turn==='sheep'&&!pieces.some((piece,i)=>isSheep(piece)&&moves(i).length))turn='lion';
 if(caught>=CAPTURE_TARGET)winner='Lion wins! '+CAPTURE_TARGET+' sheep captured.';
 else if(turn==='lion'&&!moves(pieces.indexOf('lion')).length)winner='Sheep win! The lion is trapped.';
 const key=[turn,...pieces].join(',');
 const visits=(seen.get(key)||0)+1;
 seen.set(key,visits);
 if(!winner&&visits>=3)winner='Draw. The position repeated three times.';
 render();
 if(winner){
  const result=winner.startsWith('Lion')?'lion':winner.startsWith('Sheep')?'sheep':'draw';
  document.querySelector('#outcome-title').textContent=result==='draw'?'Draw':result===side.value?'You win!':'You lose';
  document.querySelector('#outcome-detail').textContent=winner;
  outcome.showModal();
 }
 scheduleBot();
}
function reset(){
 clearTimeout(botTimer);
 if(outcome.open)outcome.close();
 visitedInChain.clear();
 pieces=Array(25).fill(0);pieces[12]='lion';
 for(const point of [6,8,16,18])pieces[point]=5;
 turn='sheep';chain=false;caught=0;selected=null;winner='';seen=new Map();render();scheduleBot();
}
function scheduleBot(){
 if(winner||rules.open||turn===side.value)return;
 botTimer=setTimeout(()=>{
  const choices=[];
  for(const [i,piece] of pieces.entries()){
   if(turn==='lion'?piece==='lion':isSheep(piece)){
    for(const move of moves(i))choices.push({...move,from:i});
   }
  }
  function rate({from,to,capture}){
   const previousFrom=pieces[from],previousTo=pieces[to],previousCapture=pieces[capture];
   applyMove(from,to,capture);
   const lionMoves=moves(pieces.indexOf('lion'));
   const jumps=lionMoves.filter(move=>move.capture!==undefined).length;
   const [x,y]=points[to];
   const center=4-Math.abs(2-x)-Math.abs(2-y);
   const score=turn==='lion'
    ? (capture!==undefined?30:0)+lionMoves.length+center*.2
    : (lionMoves.length===0?100:0)-jumps*10-lionMoves.length+center*.3;
   if(capture!==undefined)pieces[capture]=previousCapture;
   pieces[to]=previousTo;
   pieces[from]=previousFrom;
   return score+Math.random()*.2;
  }
  const best=choices.map(choice=>({choice,score:rate(choice)})).sort((a,b)=>b.score-a.score)[0];
  if(!best)return;
  selected=best.choice.from??null;
  play(best.choice.to);
 },360);
}
side.onchange=reset;
document.querySelector('#reset').onclick=reset;
document.querySelector('#again').onclick=reset;
document.querySelector('#review').onclick=()=>outcome.close();
document.querySelector('#help').onclick=()=>{
 clearTimeout(botTimer);
 document.querySelector('#start').textContent='Back to game';
 rules.showModal();
};
document.querySelector('#start').onclick=()=>rules.close();
rules.onclose=scheduleBot;
rules.showModal();
reset();
