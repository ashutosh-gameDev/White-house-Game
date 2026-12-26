export const games=[
 {id:'rally',title:'Daily Rally',href:'/daily-rally',board:'/api/event'},
 {id:'glider',title:'Space Glider',href:'/space-glider',board:'/api/glider'},
 {id:'rail',title:'Spiral Rail',href:'/spiral-rail'},
 {id:'jelly',title:'Pathru',href:'/pathru',board:'/api/jelly'},
 {id:'elastic',title:'Touch Red',href:'/touch-red',board:'/api/touch-red'},
 {id:'chess',title:'Chess',href:'/chess'},
 {id:'bagh-bakri',title:'Lion Chase',href:'/bagh-bakri'},
 {id:'sand-tetris',title:'Sand Tetris',href:'/sand-tetris'},
 {id:'highway-stack',title:'Ocean Stack',href:'/highway-stack'}
];

if(location.pathname!=='/practice'){
 for(const shelf of document.querySelectorAll('[data-other-games]')){
  const cards=games.filter(game=>game.id!==shelf.dataset.otherGames).map(game=>{
   const link=document.createElement('a');
   link.className='game-card';
   link.href=game.href;

   const logo=document.createElement('span');
   logo.className='game-logo game-logo--'+game.id;
   logo.setAttribute('aria-hidden','true');
   const mark=document.createElement('i');
   mark.className='game-logo-mark';
   logo.append(mark);

   const title=document.createElement('strong');
   title.textContent=game.title;
   const arrow=document.createElement('span');
   arrow.className='game-card-arrow';
   arrow.setAttribute('aria-hidden','true');
   arrow.textContent='→';
   link.append(logo,title,arrow);
   return link;
  });
  shelf.replaceChildren(...cards);
  shelf.hidden=!cards.length;
 }
}
