const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
let player={x:360,y:420,hp:40,maxHp:40,mp:20,maxMp:20,atk:7,def:4,xp:0,level:1,potions:3,facing:1};
let enemies=[],wraithKills=0,questComplete=false,inCombat=false,muted=false,last=0,messageTimer=0;
const keys={},size=48;
const map=[
"################################",
"#......#####......####.......##",
"#......#####......####.......##",
"#..............................#",
"#....##......TT......##....====#",
"#....##......TT......##....====#",
"#..................######......#",
"###.######.####.########..######",
"#...######.####.########..######",
"#..............................#",
"#.####...#####.####...#####....#",
"#.####...#####.####...#####....#",
"#..............................#",
"#........TTT............TTT....#",
"##################..############",
"#................................#",
"################################"
];
// normalize render by scaling 34 columns; map is a visual 720x540 board
function isWall(x,y){let c=Math.floor(x/size),r=Math.floor(y/size);if(r<0||r>=map.length||c<0||c>=34)return true;return map[r]?.[c]=='#'||map[r]?.[c]=='='||map[r]?.[c]=='T'}
function resetEnemies(){enemies=[{x:520,y:245,hp:24,maxHp:24,type:'ASH WRAITH',alive:true},{x:180,y:130,hp:22,maxHp:22,type:'ASH WRAITH',alive:true},{x:560,y:430,hp:26,maxHp:26,type:'FEN WRAITH',alive:true},{x:90,y:360,hp:20,maxHp:20,type:'ASH WRAITH',alive:true}];}
resetEnemies();

function draw(){
 ctx.clearRect(0,0,720,540);
 // ground
 const grd=ctx.createLinearGradient(0,0,720,540);grd.addColorStop(0,'#596150');grd.addColorStop(.55,'#465044');grd.addColorStop(1,'#384238');ctx.fillStyle=grd;ctx.fillRect(0,0,720,540);
 // subtle road
 ctx.fillStyle='#77705a';ctx.beginPath();ctx.moveTo(0,390);ctx.bezierCurveTo(180,330,280,390,720,270);ctx.lineTo(720,340);ctx.bezierCurveTo(330,430,180,390,0,470);ctx.fill();
 ctx.globalAlpha=.12;ctx.fillStyle='#d1c39b';for(let i=0;i<30;i++){ctx.fillRect((i*83)%720,(i*47)%540,2+(i%3),1)}ctx.globalAlpha=1;
 // tiles / vegetation
 for(let r=0;r<map.length;r++)for(let c=0;c<34;c++){
  let ch=map[r]?.[c],x=c*size,y=r*size;
  if(ch=='#'||ch=='='){ctx.fillStyle=ch=='='?'#6f6a58':'#313a32';ctx.fillRect(x,y,size,size);ctx.strokeStyle='#252d27';ctx.strokeRect(x+1,y+1,size-2,size-2);if(ch=='#'&&r%3==0){ctx.fillStyle='#5c6657';ctx.fillRect(x+8,y+10,32,3)}}
  if(ch=='T'){ctx.fillStyle='#27352b';ctx.beginPath();ctx.arc(x+24,y+24,20,0,7);ctx.fill();ctx.fillStyle='#4d6148';ctx.beginPath();ctx.arc(x+20,y+18,16,0,7);ctx.fill();ctx.fillStyle='#1d281f';ctx.fillRect(x+21,y+30,7,18)}
 }
 // ruins / bridge details
 ctx.fillStyle='#777663';ctx.fillRect(82,270,180,13);ctx.fillStyle='#4b5144';ctx.fillRect(82,283,180,6);
 ctx.fillStyle='#5c624f';for(let i=0;i<5;i++){ctx.fillRect(100+i*34,250,8,26)}
 ctx.fillStyle='#756f5a';ctx.fillRect(610,115,8,95);ctx.fillRect(555,115,126,8);
 // bones / flowers
 ctx.fillStyle='#aaa485';ctx.fillRect(290,190,22,3);ctx.fillRect(300,182,3,19);ctx.fillStyle='#9eaa75';for(let i=0;i<12;i++){ctx.fillRect((i*109+23)%700,(i*73+62)%530,3,3)}
 // enemies
 enemies.forEach(e=>{if(!e.alive)return;ctx.save();ctx.translate(e.x,e.y);ctx.globalAlpha=.9;ctx.fillStyle='#344037';ctx.beginPath();ctx.moveTo(0,-20);ctx.quadraticCurveTo(22,-12,18,18);ctx.lineTo(-18,18);ctx.quadraticCurveTo(-22,-12,0,-20);ctx.fill();ctx.fillStyle='#99a071';ctx.fillRect(-8,-4,5,3);ctx.fillRect(4,-4,5,3);ctx.fillStyle='#d3b46a';ctx.fillRect(-6,-3,2,2);ctx.fillRect(6,-3,2,2);ctx.restore()});
 // player
 ctx.save();ctx.translate(player.x,player.y);ctx.scale(player.facing,1);ctx.fillStyle='#2f3b34';ctx.beginPath();ctx.ellipse(0,10,13,16,0,0,7);ctx.fill();ctx.fillStyle='#b6a47c';ctx.beginPath();ctx.arc(0,-8,9,0,7);ctx.fill();ctx.fillStyle='#59655a';ctx.beginPath();ctx.arc(0,-11,11,Math.PI,0);ctx.lineTo(10,-8);ctx.lineTo(-10,-8);ctx.fill();ctx.fillStyle='#d4c8a4';ctx.fillRect(-3,-9,2,2);ctx.fillRect(3,-9,2,2);ctx.strokeStyle='#ddd1a7';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(10,-2);ctx.lineTo(24,-18);ctx.stroke();ctx.restore();
 // exploration particles
 ctx.fillStyle='rgba(205,190,137,.28)';for(let i=0;i<8;i++)ctx.fillRect((performance.now()/40+i*97)%720,(i*83+30)%540,1,1);
}
function update(dt){if(inCombat)return;let dx=0,dy=0;if(keys.w||keys.ArrowUp)dy-=1;if(keys.s||keys.ArrowDown)dy+=1;if(keys.a||keys.ArrowLeft)dx-=1;if(keys.d||keys.ArrowRight)dx+=1;if(dx||dy){let d=Math.hypot(dx,dy);dx/=d;dy/=d;let nx=player.x+dx*150*dt/1000,ny=player.y+dy*150*dt/1000;if(!isWall(nx,player.y))player.x=nx;if(!isWall(player.x,ny))player.y=ny;if(dx)player.facing=dx>0?1:-1}
 for(const e of enemies){if(e.alive&&Math.hypot(e.x-player.x,e.y-player.y)<28){startCombat(e);break}}
 if(player.y<230&&player.x>575&&!questComplete){questComplete=true;showMessage('THE RUINED GATE — QUEST COMPLETE');player.xp+=20;updateUI()}
 $('coordText').textContent=`X ${Math.max(1,Math.round(player.x/72))} · Y ${Math.max(1,Math.round(player.y/54))}`;
}
let currentEnemy=null;
function startCombat(e){inCombat=true;currentEnemy=e;$('combatModal').classList.remove('hidden');$('enemyName').textContent=e.type;$('enemyHpBar').style.width=(e.hp/e.maxHp*100)+'%';$('enemyVisual').style.filter=e.type=='FEN WRAITH'?'hue-rotate(35deg)':'none';}
function enemyHit(){if(!currentEnemy||!inCombat)return;let dmg=Math.max(1,currentEnemy.type=='FEN WRAITH'?9:7-Math.floor(player.def/3)+Math.floor(Math.random()*4));player.hp=Math.max(0,player.hp-dmg);updateUI();if(player.hp<=0){player.hp=player.maxHp;inCombat=false;$('combatModal').classList.add('hidden');player.x=360;player.y=420;showMessage('THE PATH RESTORES YOU')}}
$('attackBtn').onclick=()=>{if(!currentEnemy)return;let dmg=player.atk+Math.floor(Math.random()*5)-2;currentEnemy.hp-=dmg;$('enemyHpBar').style.width=(Math.max(0,currentEnemy.hp)/currentEnemy.maxHp*100)+'%';if(currentEnemy.hp<=0){currentEnemy.alive=false;wraithKills++;player.xp+=12;if(player.xp>=30){player.level++;player.xp-=30;player.maxHp+=8;player.hp=player.maxHp;player.atk+=2;player.def+=1;showMessage('LEVEL 2 — THE EMBERS AWAKEN')}else showMessage('WRAITH VANQUISHED');if(wraithKills>=3)$('bountyEntry').queryStyle('');inCombat=false;$('combatModal').classList.add('hidden');updateUI()}else enemyHit()};
$('focusBtn').onclick=()=>{player.mp=Math.min(player.maxMp,player.mp+8);enemyHit();updateUI()};
function usePotion(){if(player.potions<=0||inCombat&&false){showMessage('NO TONICS REMAIN');return}if(player.hp>=player.maxHp){showMessage('HEALTH ALREADY FULL');return}player.potions--;player.hp=Math.min(player.maxHp,player.hp+18);updateUI();showMessage('HEALTH RESTORED');}
$('potionBtn').onclick=usePotion;$('tonicBtn').onclick=()=>{usePotion();if(inCombat)enemyHit()};
$('fleeBtn').onclick=()=>{inCombat=false;$('combatModal').classList.add('hidden');player.x=Math.max(40,player.x-35)};
function showMessage(t){$('message').textContent=t;$('message').classList.remove('hidden');clearTimeout(messageTimer);messageTimer=setTimeout(()=>$('message').classList.add('hidden'),2200)}
function updateUI(){ $('hpText').textContent=`${player.hp} / ${player.maxHp}`;$('mpText').textContent=`${player.mp} / ${player.maxMp}`;$('hpBar').style.width=(player.hp/player.maxHp*100)+'%';$('mpBar').style.width=(player.mp/player.maxMp*100)+'%';$('atkText').textContent=player.atk;$('defText').textContent=player.def;$('xpText').textContent=player.xp;$('levelText').textContent=`LEVEL ${player.level}`;$('potionCount').textContent=player.potions;$('modalPotionCount').textContent=`${player.potions} remaining`;}
function buildInventory(){const grid=$('itemGrid');grid.innerHTML='';['✦','◆','♦','◈','⌁','','',''].forEach((v,i)=>{let d=document.createElement('div');d.className='item';d.innerHTML=v?`<span class="gems">${v}</span>${i<4?'<b>'+([2,1,1,3][i])+'</b>':''}`:'';grid.appendChild(d)});}
buildInventory();updateUI();
window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' '){e.preventEvent; if(!inCombat){for(const en of enemies)if(en.alive&&Math.hypot(en.x-player.x,en.y-player.y)<55)startCombat(en)}}if(e.key.toLower&&e.key.toLowerCase()==='q')usePotion()});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
$('journalTab').onclick=()=>{$('inventoryView').classList.add('hidden');$('journalView').classList.remove('hidden');$('journalTab').classList.add('active');document.querySelector('.panel-tabs button:first-child').classList.remove('active')};document.querySelector('.panel-tabs button:first-child').onclick=()=>{$('journalView').classList.add('hidden');$('inventoryView').classList.remove('hidden');$('journalTab').classList.remove('active');document.querySelector('.panel-tabs button:first-child').classList.add('active')};
$('saveBtn').onclick=()=>{localStorage.setItem('emberIronSave',JSON.stringify({player,wraithKills,questComplete}));showMessage('GAME SAVED')};
$('soundBtn').onclick=()=>{muted=!muted;$('soundBtn').textContent=muted?'×':'♪'};
const saved=localStorage.getItem('emberIronSave');if(saved){try{let s=JSON.parse(saved);Object.assign(player,s.player);wraithKills=s.wraithKills||0;questComplete=!!s.questComplete;updateUI()}catch(e){}}
function loop(t){let dt=Math.min(32,t-last||16);last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
