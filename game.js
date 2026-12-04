(() => {
const svg=document.getElementById('board'), NS='http://www.w3.org/2000/svg';
const colors={red:'#ff4755',green:'#08a51b',yellow:'#ffc900',blue:'#0868ee'};
const names=['red','green','yellow','blue'];
// 52 outer track cells, clockwise; the four home lanes lead from the track toward the centre.
const track=[
[6,13],[6,12],[6,11],[6,10],[6,9],[6,8],[5,7],[4,7],[3,7],[2,7],[1,7],[0,7],
[0,6],[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],
[7,0],[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[9,6],[10,6],[11,6],[12,6],[13,6],
[14,6],[14,7],[13,7],[12,7],[11,7],[10,7],[9,7],[8,8],[8,9],[8,10],[8,11],[8,12],
[8,13],[8,14],[7,14],[6,14]
];
// Start positions: green, yellow, blue, red are offset around track. Player order is Red, Green, Yellow, Blue.
const starts={red:0,green:13,yellow:26,blue:39};
const lanes={red:[[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],green:[[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],yellow:[[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],blue:[[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]]};
const yards={green:[[2.25,2.25],[4.25,2.25],[2.25,4.25],[4.25,4.25]],yellow:[[10.75,2.25],[12.75,2.25],[10.75,4.25],[12.75,4.25]],red:[[2.25,10.75],[4.25,10.75],[2.25,12.75],[4.25,12.75]],blue:[[10.75,10.75],[12.75,10.75],[10.75,12.75],[12.75,12.75]]};
const safe=[0,8,13,21,26,34,39,47];
let players=names.map(n=>({name:n,tokens:[-1,-1,-1,-1]})),turn=0,roll=null,legal=[],finished=false;
const player=()=>players[turn], col=n=>colors[n];
function el(tag,attrs={},parent=svg){let e=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));parent.appendChild(e);return e}
function rect(x,y,w,h,fill,stroke='#ddd',sw=.06){return el('rect',{x:x*40,y:y*40,width:w*40,height:h*40,fill,stroke,'stroke-width':sw*40})}
function drawBoard(){
 svg.innerHTML='';
 // quadrant blocks and inset home yards
 [['green',0,0],['yellow',9,0],['red',0,9],['blue',9,9]].forEach(([n,x,y])=>{
  rect(x,y,6,6,col(n),col(n),0);
  rect(x+1,y+1,4,4,'#fff','#d8d8d8',.07);
 });
 // white path grid
 for(let y=0;y<15;y++)for(let x=0;x<15;x++){
  let inQuadrant=(x<6||x>8)&&(y<6||y>8);
  if(!inQuadrant) rect(x,y,1,1,'#fff','#e4e1da',.055);
 }
 // colored home lanes
 Object.entries(lanes).forEach(([n,cells])=>cells.forEach(([x,y],i)=>rect(x,y,1,1,col(n), '#ffffff',.05)));
 // colored starting squares
 Object.entries(starts).forEach(([n,i])=>{let [x,y]=track[i];rect(x,y,1,1,col(n),'#fff',.05)});
 // safe star spaces
 [0,8,13,21,26,34,39,47].forEach(i=>{let [x,y]=track[i];el('text',{x:(x+.5)*40,y:(y+.69)*40,'text-anchor':'middle','font-size':23,fill:'#111'},svg).textContent='★'});
 // centre four triangles
 const cx=300,cy=300;
 [['green',[[240,240],[360,240],[300,300]]],['yellow',[[240,240],[240,360],[300,300]]],['blue',[[360,240],[360,360],[300,300]]],['red',[[240,360],[360,360],[300,300]]]].forEach(([n,p])=>el('polygon',{points:p.map(a=>a.join(',')).join(' '),fill:col(n),stroke:'#fff','stroke-width':2}));
 el('circle',{cx,cy,r:22,fill:'#fff',stroke:'#ddd','stroke-width':1});
 el('text',{x:cx,y:cy+9,'text-anchor':'middle','font-size':27,fill:'#111'},svg).textContent='★';
}
function tokenPos(n,i,progress){
 if(progress===-1){let [x,y]=yards[n][i];return [(x+.5)*40,(y+.5)*40]}
 if(progress>=58){let [x,y]=lanes[n][5];return [(x+.5)*40,(y+.5)*40]}
 if(progress>=52){let [x,y]=lanes[n][progress-52];return [(x+.5)*40,(y+.5)*40]}
 let [x,y]=track[(starts[n]+progress)%52];return [(x+.5)*40,(y+.5)*40];
}
function renderTokens(){
 svg.querySelectorAll('.token-group').forEach(e=>e.remove());
 players.forEach(p=>p.tokens.forEach((v,i)=>{
  let [x,y]=tokenPos(p.name,i,v),g=el('g',{class:'token-group'});
  let c=col(p.name),selectable=legal.includes(i)&&p===player();
  el('circle',{cx:x,cy:y,r:14,fill:c,opacity:.35,stroke:c,'stroke-width':2},g);
  el('path',{d:`M ${x} ${y-17} C ${x-10} ${y-17} ${x-12} ${y-4} ${x} ${y+8} C ${x+12} ${y-4} ${x+10} ${y-17} ${x} ${y-17} Z`,fill:c,stroke:'#fff','stroke-width':2,class:'token'+(selectable?' selectable':'')},g);
  el('circle',{cx:x,cy:y-10,r:4.2,fill:'#fff'},g);
  if(selectable){g.style.cursor='pointer';g.addEventListener('click',()=>moveToken(p.name,i))}
 }));
}
const pipPositions={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
function drawDie(button,value){
 button.innerHTML='';
 const visible=pipPositions[value]||pipPositions[1];
 for(let i=0;i<9;i++){
  const pip=document.createElement('span');
  pip.className='pip'+(visible.includes(i)?' on':'');
  button.appendChild(pip);
 }
}
function legalMoves(p,r){
 return p.tokens.map((v,i)=>({v,i})).filter(({v})=>{
  if(v===-1)return r===6;
  return v+r<=58;
 }).map(x=>x.i);
}
function updateUI(){
 document.getElementById('turnText').textContent=finished?'Game finished':`${player().name[0].toUpperCase()+player().name.slice(1)}'s turn`;
 document.getElementById('hint').textContent=roll===null?'Roll the dice to start':legal.length?`You rolled ${roll} • Tap a highlighted token`:'No move available';
 document.querySelectorAll('.dice').forEach(b=>{
  let n=b.dataset.player;b.disabled=finished||n!==player().name||roll!==null;
  b.classList.toggle('active',n===player().name&&!finished);b.style.setProperty('--p',col(n));
 });
 players.forEach(p=>{let count=p.tokens.filter(v=>v===58).length;document.getElementById(p.name+'Count').textContent=`${count}/4 finished`});
}
function toast(s){let t=document.getElementById('toast');t.textContent=s;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),1900)}
function rollDice(n){
 if(finished||n!==player().name||roll!==null)return;
 let b=document.querySelector(`[data-player="${n}"]`);b.classList.add('rolling');
 setTimeout(()=>{
  b.classList.remove('rolling');roll=Math.floor(Math.random()*6)+1;drawDie(b,roll);
  legal=legalMoves(player(),roll);renderTokens();updateUI();
  if(!legal.length){toast(`${n.toUpperCase()} rolled ${roll}. No moves!`);setTimeout(nextTurn,1000)}
  else toast(`${n.toUpperCase()} rolled ${roll}`);
 },350);
}
function moveToken(n,i){
 if(n!==player().name||roll===null||!legal.includes(i))return;
 let p=player(),v=p.tokens[i];p.tokens[i]=v===-1?0:v+roll;
 // capture opponent tokens when landing on a non-safe square
 let newProgress=p.tokens[i],global=(starts[n]+newProgress)%52;
 if(newProgress<52&&!safe.includes(global)){
  players.filter(q=>q.name!==n).forEach(q=>q.tokens=q.tokens.map(t=>{
   if(t>=0&&t<52&&(starts[q.name]+t)%52===global){toast(`${n.toUpperCase()} captured a token!`);return -1}return t;
  }));
 }
 let six=roll===6,won=p.tokens.every(t=>t===58);
 roll=null;legal=[];renderTokens();updateUI();
 if(won){finished=true;updateUI();toast(`${n.toUpperCase()} wins the game!`);return}
 if(six){toast(`${n.toUpperCase()} gets another turn!`);return}
 nextTurn();
}
function nextTurn(){roll=null;legal=[];turn=(turn+1)%4;renderTokens();updateUI()}
document.querySelectorAll('.dice').forEach(b=>{drawDie(b,1);b.addEventListener('click',()=>rollDice(b.dataset.player));});
document.getElementById('newGame').addEventListener('click',()=>{
 players=names.map(n=>({name:n,tokens:[-1,-1,-1,-1]}));turn=0;roll=null;legal=[];finished=false;
 document.querySelectorAll('.dice').forEach(b=>drawDie(b,1));renderTokens();updateUI();toast('New game started');
});
drawBoard();renderTokens();updateUI();
})();