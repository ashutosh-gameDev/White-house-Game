import {cachedScores,readScores} from '/score-cache.js';
import {games} from '/game-cards.js';
import {countries,drawFlag,normalizeCountry} from '/countries.js';

import {bindPlayerName} from '/player-name.js';
bindPlayerName(document.querySelector('#playerName'));

const picker=document.querySelector('#boardGame');
const list=document.querySelector('#boardRows');
const status=document.querySelector('#boardStatus');
let request=0;
picker.replaceChildren(...games.filter(game=>game.board||game.id==='rail').map(game=>new Option(game.title,game.id)));
const fromGame=new URLSearchParams(location.search).get('game');
picker.value=Array.from(picker.options).some(option=>option.value===fromGame)?fromGame:games[0].id;
const prettyTime=ms=>Math.floor(ms/60000)+':'+(ms%60000/1000).toFixed(3).padStart(6,'0');
async function showBoard(){
 const token=++request,game=games.find(game=>game.id===picker.value);
 if(!game.board){
  list.replaceChildren();
  if(game.id!=='rail'){status.textContent='This game has no leaderboard.';return;}
  let score=0;
  try{score=Number(localStorage.getItem('spiral-rail-best'))||0;}catch{}
  status.textContent='High score on this device: '+score+' m';
  return;
 }
 const previous=cachedScores(game.board)?.data?.scores;
 const draw=scores=>{
  status.textContent=scores.length?'':'No scores yet today.';
  list.replaceChildren(...scores.map(score=>{
   const row=document.createElement('li'),value=document.createElement('strong');
   const country=normalizeCountry(score.country);
   if(country){
    const flag=drawFlag(country);
    flag.setAttribute('role','img');flag.setAttribute('aria-label',countries[country]);
    row.append(flag);
   }
   value.textContent=game.id==='elastic'?score.hits+' white hits':game.id==='rally'?prettyTime(score.ms):score.distance+' m';
   row.append(score.name,value);
   return row;
  }));
 };
 if(previous)draw(previous);
 else{list.replaceChildren();status.textContent='';}
 try{
  const {scores}=await readScores(game.board);
  if(token===request)draw(scores);
 }catch{if(token===request&&!previous)status.textContent='Scores unavailable.';}
}
picker.onchange=()=>void showBoard();
void showBoard();
