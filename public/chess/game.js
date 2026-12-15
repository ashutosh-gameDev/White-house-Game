import {Chess} from '/vendor/chess-rules.js';

const game=new Chess();
const board=document.querySelector('#board');
const status=document.querySelector('#status');
const difficulty=document.querySelector('#difficulty');
const moves=document.querySelector('#moves');
const promotion=document.querySelector('#promotion');
const retry=document.querySelector('#retry');
const pieceArt={
 "p": [
  "M16 5a4 4 0 0 1 2 7.5c0 5 2 7 5 9H9c3-2 5-4 5-9A4 4 0 0 1 16 5Z",
  "M13 14h6"
 ],
 "r": [
  "M8 5h4v4h2V5h4v4h2V5h4v8l-3 2v5l3 4H8l3-4v-5l-3-2Z",
  "M9 13h14M11 19h10"
 ],
 "n": [
  "M7 24c1-6 5-8 10-13l-6 5-5-2 7-7 4-1 2-3 3 4c5 3 6 10 5 17Z",
  "M20 9c3 3 4 7 4 12M15 10h1"
 ],
 "b": [
  "M16 4c4 4 8 8 8 12 0 3-2 4-4 5l3 3H9l3-3c-2-1-4-2-4-5 0-4 4-8 8-12Z",
  "M18 9l-4 5m-4 4h12"
 ],
 "q": [
  "M5 7l6 4 1-7 4 7 4-7 1 7 6-4-5 14 2 3H8l2-3Z",
  "M10 17h12m-12 4h12"
 ],
 "k": [
  "M15 3h2v3h4v2h-4v4l8-2c1 4-1 8-5 10l4 4H8l4-4c-4-2-6-6-5-10l8 2V8h-4V6h4Z",
  "M12 17q4 3 8 0m-8 3h8"
 ]
};
const names={p:'pawn',r:'rook',n:'knight',b:'bishop',q:'queen',k:'king'};
const ratingDisplay=document.querySelector('#rating');
const ratingKey='whg-chess-rating-v1';
let playerRating=600,botRating=null,ratingChange=null;
try{const saved=Number(localStorage.getItem(ratingKey));if(saved>=100&&saved<=4000)playerRating=Math.round(saved);}catch{}
for(const rating of [300,450,600,750,900,1050,1200,1320,1450,1600,1750,1900,2050,2200,2400,2600,2800,3000,3190])difficulty.add(new Option(rating+' Elo',rating));
function selectBot(){
 const center=Math.max(300,Math.min(3190,playerRating));
 const low=Math.max(300,center-175),high=Math.min(3190,center+175);
 return difficulty.value==='random'?Math.round(low+Math.random()*(high-low)):Number(difficulty.value);
}
function updateRating(){
 if(!game.isGameOver()||ratingChange!==null)return;
 const result=game.isCheckmate()?Number(game.turn()==='b'):.5;
 const expected=1/(1+10**((botRating-playerRating)/400));
 const next=Math.max(100,Math.min(4000,playerRating+Math.round(32*(result-expected))));
 ratingChange=next-playerRating;
 playerRating=next;
 try{localStorage.setItem(ratingKey,String(playerRating));}catch{}
}
const cells=new Map();
let selected=null,lastMove=null,pendingPromotion=null;
let drag=null,suppressClick=false;
let engine=null,engineReady=false,thinking=false,failed=false,deadline;

for(let rank=8;rank>=1;rank--){
 for(let file=0;file<8;file++){
  const square='abcdefgh'[file]+rank;
  const button=document.createElement('button');
  button.type='button';
  button.className='cell'+((file+rank)%2===1?' dark':'');
  button.onclick=event=>{if(!suppressClick||event.detail===0)selectSquare(square);};
  button.addEventListener('pointerdown',event=>beginDrag(event,square,button));
  button.addEventListener('keydown',event=>{
   const offset={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[event.key];
   if(!offset)return;
   event.preventDefault();
   cells.get('abcdefgh'[file+offset[0]]+(rank+offset[1]))?.focus();
  });
  cells.set(square,button);
  board.append(button);
 }
}

const advantage=document.querySelector('#advantage');
const reviewControls=document.querySelector('#review-controls');
const reviewBack=document.querySelector('#review-back');
const reviewForward=document.querySelector('#review-forward');
const reviewMove=document.querySelector('#review-move');
let reviewPosition=null,reviewIndex=0,reviewHistory=[];
const reviewScores=new Map();
function showAdvantage(){
 const position=reviewPosition??game;
 const value=position.isCheckmate()?{score:position.turn()==='w'?-1:1,mate:true}:position.isDraw()?{score:0,mate:false}:reviewScores.get(reviewIndex);
 advantage.hidden=!reviewPosition||!value;
 if(advantage.hidden)return;
 const {score,mate}=value;
 const share=mate?(score>0?100:0):50+46*Math.tanh(score/420);
 advantage.style.setProperty('--white-share',share+'%');
 advantage.setAttribute('aria-valuenow',Math.round(share));
 advantage.setAttribute('aria-valuetext',score===0?'Even position':(score>0?'White':'Black')+' advantage');
}

function drawPiece(piece){
 const token=document.createElement('span');
 token.className='piece '+piece.type+(piece.color==='b'?' black':'');
 token.setAttribute('aria-hidden','true');
 const drawing=document.createElementNS('http://www.w3.org/2000/svg','svg');
 drawing.setAttribute('viewBox','0 0 32 32');
 const [body,detail]=pieceArt[piece.type];
 for(const [shape,kind] of [[body,'body'],['M8 24h16l2 3v2H6v-2Z','body'],[detail,'detail']]){
  const path=document.createElementNS(drawing.namespaceURI,'path');
  path.setAttribute('d',shape);
  path.setAttribute('class',kind);
  drawing.append(path);
 }
 token.append(drawing);
 return token;
}
for(const button of promotion.querySelectorAll('button[value]')){
 button.prepend(drawPiece({type:button.value,color:'w'}));
}
const resultPanel=document.querySelector('#result-panel');
resultPanel.addEventListener('close',()=>{
 if(!game.isGameOver())return;
 reviewHistory=game.history({verbose:true});
 reviewControls.hidden=false;
 stepTo(reviewHistory.length);
});
document.querySelector('#play-again').onclick=()=>document.querySelector('#restart').click();
function stepTo(index){
 reviewIndex=index;
 const move=reviewHistory[index-1];
 reviewPosition=new Chess(move?.after??reviewHistory[0]?.before);
 reviewBack.disabled=index===0;
 reviewForward.disabled=index===reviewHistory.length;
 reviewMove.textContent=move?index+' / '+reviewHistory.length+' · '+move.san:'Start';
 render();
}
reviewBack.onclick=()=>stepTo(reviewIndex-1);
reviewForward.onclick=()=>stepTo(reviewIndex+1);
function render(){
 if(game.isGameOver()){
  document.querySelector('#result-heading').textContent=game.isCheckmate()?(game.turn()==='b'?'You win':'Stockfish wins'):'Draw';
  const signedChange=(ratingChange>=0?'+':'')+ratingChange;
  document.querySelector('#result-rating').textContent='Bot rated '+botRating+' Elo · Your rating '+playerRating+' ('+signedChange+' Elo)';
 }
 showAdvantage();
 ratingDisplay.textContent='Your rating '+playerRating+(botRating===null?'':' · Bot '+botRating)+(ratingChange===null?'':' · '+(ratingChange>=0?'+':'')+ratingChange);
 const position=reviewPosition??game;
 const highlighted=reviewPosition?reviewHistory[reviewIndex-1]:lastMove;
 const legal=selected?game.moves({square:selected,verbose:true}):[];
 for(const [square,cell] of cells){
  const piece=position.get(square);
  cell.classList.toggle('selected',square===selected);
  cell.classList.toggle('hint',legal.some(move=>move.to===square));
  cell.classList.toggle('last',square===highlighted?.from||square===highlighted?.to);
  cell.classList.toggle('check',position.isCheck()&&piece?.type==='k'&&piece.color===position.turn());
  cell.setAttribute('aria-label',square+(piece?' '+(piece.color==='w'?'white ':'black ')+names[piece.type]:' empty'));
  cell.replaceChildren();
  if(piece){
   cell.append(drawPiece(piece));
  }
  for(const [show,cls,text] of [[square[0]==='a','rank',square[1]],[square[1]==='1','file',square[0]]]){
   if(!show)continue;
   const label=document.createElement('span');
   label.className='coord '+cls;
   label.textContent=text;
   label.setAttribute('aria-hidden','true');
   cell.append(label);
  }
 }
 if(game.isCheckmate())status.textContent=game.turn()==='w'?'Checkmate. Stockfish wins.':'Checkmate. You win.';
 else if(game.isStalemate())status.textContent='Draw by stalemate.';
 else if(game.isDraw())status.textContent='Draw.';
 else if(failed)status.textContent='Stockfish could not respond. Retry the engine to continue.';
 else if(game.turn()==='b')status.textContent=engineReady?'Stockfish is thinking…':'Starting Stockfish…';
 else status.textContent=game.isCheck()?'Your move. You’re in check.':'Your move. You play White.';
 retry.hidden=!failed;
}

let audioContext, botAnimation;
board.addEventListener('pointerdown',enableSound);
board.addEventListener('keydown',enableSound);
function enableSound(){
 try{
  audioContext??=new AudioContext();
  if(audioContext.state==='suspended')void audioContext.resume().catch(()=>{});
 }catch{}
}
function playSound(capture){
 if(audioContext?.state!=='running')return;
 const now=audioContext.currentTime;
 const tone=audioContext.createOscillator(),volume=audioContext.createGain();
 tone.type='triangle';
 tone.frequency.setValueAtTime(capture?245:410,now);
 tone.frequency.exponentialRampToValueAtTime(capture?92:180,now+.09);
 volume.gain.setValueAtTime(.075,now);
 volume.gain.exponentialRampToValueAtTime(.001,now+.11);
 tone.connect(volume).connect(audioContext.destination);
 tone.start(now);tone.stop(now+.12);
}
function clearBotAnimation(){
 if(!botAnimation)return;
 const {animation,token,cell}=botAnimation;
 botAnimation=null;
 animation.cancel();token.remove();cell.classList.remove('bot-landing');
}
function recordBot(move){
 const source=cells.get(move.from),cell=cells.get(move.to);
 const token=source.querySelector('.piece')?.cloneNode(true);
 const from=source.getBoundingClientRect(),to=cell.getBoundingClientRect();
 const animate=token&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 record(move,animate);
 if(!animate)return;
 cell.classList.add('bot-landing');
 token.classList.add('bot-slide');
 Object.assign(token.style,{left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.height+'px'});
 document.body.append(token);
 const animation=token.animate([
  {transform:'translate(0,0)'},
  {transform:'translate('+(to.left-from.left)+'px,'+(to.top-from.top)+'px)'}
 ],{duration:210,easing:'ease-out'});
 botAnimation={animation,token,cell};
 animation.onfinish=()=>{
  if(botAnimation?.animation!==animation)return;
  clearBotAnimation();
  showResult();
 };
}
function showResult(){
 if(game.isGameOver()&&!resultPanel.open)resultPanel.showModal();
}
function record(move,deferResult=false){
 playSound(Boolean(move.captured));

 if(botRating===null){botRating=selectBot();difficulty.disabled=true;}
 updateRating();
 lastMove=move;
 const history=game.history();
 if(history.length%2){
  const entry=document.createElement('li');
  entry.textContent=move.san;
  moves.append(entry);
 }else moves.lastElementChild.textContent+='  '+move.san;
 moves.scrollTop=moves.scrollHeight;
 selected=null;
 render();
 if(!deferResult)showResult();
}

function beginDrag(event,square,cell){
 if(event.button!==0||drag||botAnimation||promotion.open||game.turn()!=='w'||game.isGameOver()||game.get(square)?.color!=='w')return;
 drag={id:event.pointerId,square,cell,x:event.clientX,y:event.clientY,token:null};
 cell.setPointerCapture(event.pointerId);
}
board.addEventListener('pointermove',event=>{
 if(drag?.id!==event.pointerId)return;
 if(!drag.token){
  if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<6)return;
  selected=drag.square;
  render();
  const piece=drag.cell.querySelector('.piece');
  const size=drag.cell.getBoundingClientRect().width;
  drag.token=piece.cloneNode(true);
  drag.token.classList.add('drag-token');
  drag.token.style.setProperty('--drag-size',size+'px');
  document.body.append(drag.token);
  drag.cell.classList.add('drag-origin');
 }
 drag.token.style.left=event.clientX+'px';
 drag.token.style.top=event.clientY+'px';
});
function finishDrag(event,drop){
 if(drag?.id!==event.pointerId)return;
 const {square,cell,token}=drag;
 drag=null;
 if(!token)return;
 token.remove();
 cell.classList.remove('drag-origin');
 suppressClick=true;
 setTimeout(()=>{suppressClick=false;},0);
 if(!drop){render();return;}
 const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('.cell');
 const destination=[...cells].find(([,button])=>button===target)?.[0];
 if(destination&&destination!==square&&game.moves({square,verbose:true}).some(move=>move.to===destination)){
  selectSquare(destination);
 }else render();
}
board.addEventListener('pointerup',event=>finishDrag(event,true));
board.addEventListener('pointercancel',event=>finishDrag(event,false));
board.addEventListener('lostpointercapture',event=>finishDrag(event,false));

function selectSquare(square){
 if(botAnimation||game.turn()!=='w'||game.isGameOver()||promotion.open)return;
 if(selected){
  const choices=game.moves({square:selected,verbose:true}).filter(move=>move.to===square);
  if(choices.length){
   if(choices[0].promotion){
    pendingPromotion={from:selected,to:square};
    promotion.returnValue='';
    promotion.showModal();
   }else play({from:selected,to:square});
   return;
  }
 }
 selected=selected===square?null:game.get(square)?.color==='w'?square:null;
 render();
}

function play(move){
 record(game.move(move));
 requestMove();
}
promotion.addEventListener('close',()=>{
 const move=pendingPromotion;
 pendingPromotion=null;
 if(move&&['q','r','b','n'].includes(promotion.returnValue))play({...move,promotion:promotion.returnValue});
});

function stopEngine(){
 clearTimeout(deadline);
 engine?.terminate();
 engine=null;
 engineReady=false;
 thinking=false;
}
function engineFailed(){
 stopEngine();
 failed=true;
 render();
}
function requestMove(){
 if(game.isGameOver()||game.turn()!=='b'||thinking)return;
 if(!engine){
  try{
   const worker=new Worker('/vendor/stockfish-19-lite-single.js');
   engine=worker;
   worker.onerror=()=>{if(engine===worker)engineFailed();};
   worker.onmessage=({data})=>{
    if(engine!==worker||typeof data!=='string')return;
    for(const line of data.split(/\r?\n/)){
     if(line==='uciok')worker.postMessage('isready');
     if(line==='readyok'){
      engineReady=true;
      clearTimeout(deadline);
      requestMove();
     }
     const score=line.match(/\bscore (cp|mate) (-?\d+)/);
     if(thinking&&score&&!/\b(?:lowerbound|upperbound)\b/.test(line)){
      reviewScores.set(game.history().length,{score:-Number(score[2]),mate:score[1]==='mate'});
     }
     const best=line.match(/^bestmove ([a-h][1-8])([a-h][1-8])([qrbn])?/);
     if(!best||!thinking)continue;
     clearTimeout(deadline);
     thinking=false;
     try{
     const move={from:best[1],to:best[2],promotion:best[3]};
     if(botRating<1320&&Math.random()<(1320-botRating)/1150){
      const legal=game.moves();
      recordBot(game.move(legal[Math.floor(Math.random()*legal.length)]));
     }else recordBot(game.move(move));
    }
     catch{engineFailed();}
    }
   };
   deadline=setTimeout(engineFailed,20000);
   worker.postMessage('uci');
  }catch{engineFailed();}
  return;
 }
 if(!engineReady)return;
 thinking=true;
 engine.postMessage('setoption name UCI_LimitStrength value true');
 engine.postMessage('setoption name UCI_Elo value '+Math.max(1320,botRating));
 engine.postMessage('position startpos moves '+game.history({verbose:true}).map(move=>move.lan).join(' '));
 engine.postMessage('go depth 12');
 deadline=setTimeout(engineFailed,20000);
 render();
}
retry.onclick=()=>{failed=false;requestMove();render();};
document.querySelector('#restart').onclick=()=>{
 clearBotAnimation();
 advantage.hidden=true;
 reviewControls.hidden=true;
 reviewPosition=null;
 reviewHistory=[];
 reviewScores.clear();
 if(resultPanel.open)resultPanel.close();
 pendingPromotion=null;
 if(drag)finishDrag({pointerId:drag.id},false);
 if(promotion.open)promotion.close();
 stopEngine();
 game.reset();
 botRating=null;
 ratingChange=null;
 difficulty.disabled=false;
 lastMove=selected=null;
 failed=false;
 moves.replaceChildren();
 render();
};
render();

