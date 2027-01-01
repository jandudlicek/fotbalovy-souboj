'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const names=squad.map(player=>player.name);
const short=names.map((n,i)=>({3:n,6:'Raúl',10:'Di Stéfano',19:'Van Nistelrooy',24:'Van Basten',41:'Del Piero',47:'C. Ronaldo'}[i]||n.split(' ').pop()));
const countries='BRA BRA BRA BRA FRA FRA ESP ENG NED NED ARG POR GER CIV CZE ENG ENG ESP ITA NED BRA ARG GER FRA NED ESP CZE ITA ITA GER ARG COL'.split(' ').concat(squad.slice(32).map(p=>p.country));
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const stage=$('#stage');
let turned=false;
function orient(){
 turned=touch&&innerHeight>innerWidth;
 document.documentElement.classList.toggle('turned',turned)
}
orient();
const heads=squad.map(item=>{
 const img=new Image();
 const bytes=Uint8Array.from(atob(item.url.split(',')[1]),ch=>ch.charCodeAt(0));
 img.src=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
 return img
});
document.body.classList.toggle('touch',touch);
// Convertible notebooks may report touch support with a mouse as primary input.
document.body.classList.toggle('desktop',!touch||matchMedia('(pointer:fine) and (hover:hover)').matches);
const selected=[0,4],dialog=$('dialog'),canvas=$('canvas'),ctx=canvas.getContext('2d');
let level=1,wind=false,rain=false,rule=5,ticks=0,sound=false,ac,phase='menu',paused=false;
function beep(f=440,t=.1,end=f){
 if(!sound||!window.AudioContext)return;
 ac??=new AudioContext();if(ac.state==='suspended')ac.resume();
 const a=ac.createOscillator(),v=ac.createGain(),now=ac.currentTime;
 a.frequency.value=f;a.frequency.exponentialRampToValueAtTime(end,now+t);
 v.gain.value=.065;v.gain.exponentialRampToValueAtTime(.0001,now+t);
 a.connect(v).connect(ac.destination);a.start();a.stop(now+t)
}
function face(i){
 if(i>=20)return '<i class="face cut" style="background-image:url('+heads[i].src+'),radial-gradient(ellipse at bottom,#28548a,#030e24 77%)"></i>';
 return '<i class="face" style="background-image:url(legendy-'+(i<10?'a':'b')+'.webp);background-position:'+i%5*25+'% '+(Math.floor(i/5)%2*100)+'%"></i>'}
function cards(){
 all('.card').forEach((el,k)=>{
 let i=selected[k];el.setAttribute('aria-live','polite');el.innerHTML=face(i)+'<label>'+(k?'SOUPEŘ':'TY')+'</label><div class="name">'+short[i]+'<small>'+countries[i]+' · #'+squad[i].number+' · VYBRAT ▾</small></div>';el.title=names[i]
 })
}
function show(title,html){
 $('#dialogTitle').textContent=title;$('#content').innerHTML=html;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0
}
function picker(title,current,onPick,blocked=-1){
 show(title,'<div class="grid">'+names.map((n,i)=>'<button class="pick '+(current===i?'chosen':'')+'" '+(i===blocked?'disabled':'')+'>'+face(i)+'<em>'+n+'</em></button>').join('')+'</div>');
 all('.pick').forEach((e,i)=>e.onclick=()=>{onPick(i);dialog.close()});
 const chosen=$('.pick.chosen');chosen.focus({preventScroll:true});
 const grid=$('.grid');grid.scrollTop=chosen.offsetTop-(grid.clientHeight-chosen.offsetHeight)/2;
}
all('article').forEach((a,k)=>{
 const draw=document.createElement('button');
 draw.className='random';
 draw.setAttribute('aria-label',k?'Náhodně vybrat soupeře':'Náhodně vybrat svého hráče');
 draw.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3.3" stroke-linecap="round" d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/></svg>';
 draw.onclick=()=>{
  const pool=names.map((_,i)=>i).filter(i=>!selected.includes(i));
  selected[k]=pool[Math.floor(Math.random()*pool.length)];
  cards();beep(400,.09,750)
 };
 a.append(draw);
 function shift(d){do{selected[k]=(selected[k]+d+names.length)%names.length}while(selected[k]===selected[1-k]);cards();beep(350,.06,670)}
 a.children[0].onclick=()=>shift(-1);a.children[2].onclick=()=>shift(1);
 a.children[1].onclick=()=>picker(k?'Vyber soupeře':'Vyber svou legendu',selected[k],i=>{selected[k]=i;cards()},selected[1-k])
});
const surfaces={
 grass:['Tráva','Běžný odskok a rychlé zastavení','#91df54'],
 ice:['Led','Dlouhý skluz a pomalé brzdění','#9fefff'],
 mud:['Bahno','Pomalý běh, míč rychle zapadne','#d59a68',{pace:.73,jump:.88,bounce:.29,roll:.935}],
 moon:['Měsíc','Nízká gravitace • vyskoč na bránu','#c3cbeb',{gravity:.43,jump:.91,bounce:.68,roll:.995}],
 sand:['Písek','Kratší skoky a měkký dopad','#ffd282',{pace:.88,jump:.79,bounce:.45,roll:.96}],
 rubber:['Guma','Pružný povrch a vysoké odrazy','#ff8669',{jump:1.13,bounce:.94,roll:.988}],
 water:['Pod vodou','Odpor vody zpomaluje střely','#43edee',{pace:.81,gravity:.61,jump:.86,bounce:.57,drag:.57}]
};
const roofs={
 flat:['Rovný',u=>6],
 arch:['Klenba',u=>22+198*(2*u-1)**2],
 peak:['Střecha',u=>32+198*Math.abs(2*u-1)],
 valley:['Véčko',u=>226-192*Math.abs(2*u-1)],
 wave:['Vlny',u=>118-90*Math.cos(4*Math.PI*u)],
 random:['Náhodný',null]
};
const valid=(map,key,def)=>Object.hasOwn(map,key)?key:def;
let surface='grass',roof='flat',activeRoof='flat',second=false,pin=0;
try{
 surface=valid(surfaces,localStorage.getItem('souboj.surface'),'grass');
 roof=valid(roofs,localStorage.getItem('souboj.roof'),'flat')
}catch{}
let ice=surface==='ice',physics={};
function profile(key,n=96){
 return Array.from({length:n+1},(_,i)=>[i/n,roofs[key][1](i/n)])
}
function arenaPicker(map,isRoof){
 const current=isRoof?roof:surface;
 show(isRoof?'Tvar stropu':'Prostředí','<div class="arenaList">'+Object.entries(map).map(([key,[name,detail]],index)=>{
 const icon=isRoof?(detail?'<svg viewBox="0 0 100 32"><polyline points="'+profile(key,40).map(([u,y])=>[2+96*u,3+y*.11].join(',')).join(' ')+'" fill="none" stroke="currentColor" stroke-width="3"/></svg>':'<b>?</b>'):'<i aria-hidden="true" style="--row:'+index+'"></i>';
 return '<button aria-pressed="'+(current===key)+'" data-arena="'+key+'">'+icon+'<span>'+name+(isRoof?(detail?'':'<small>Los před každým zápasem</small>'):'<small>'+detail+'</small>')+'</span></button>'
 }).join('')+'</div>');
 all('[data-arena]').forEach(btn=>btn.onclick=()=>{
  const key=btn.dataset.arena;
  if(isRoof)roof=key;else{surface=key;ice=surface==='ice'}
  try{localStorage.setItem(isRoof?'souboj.roof':'souboj.surface',key)}catch{}
  settings();dialog.close();beep(520,.07,700)
 })
}
function settings(){
 Scenery.select(surface);
 const precipitation=$('#weather button:last-child');
 precipitation.querySelector('use').setAttribute('href',ice?'#snow':'#rain');
 precipitation.lastChild.textContent=ice?'Sníh':'Déšť';
 $('#terrain').textContent=surfaces[surface][0]+' ▾';
 $('#roof').textContent=roofs[roof][0]+' ▾';
 $('#terrain').style.color=surfaces[surface][2];
 $('#terrain').onclick=()=>arenaPicker(surfaces,false);
 $('#roof').onclick=()=>arenaPicker(roofs,true);
 for(let [group,n] of [['level',level],['weather',!wind&&!rain?0:-1]]){
 all('#'+group+' button').forEach((e,i)=>{
 e.classList.toggle('active',n===i);e.setAttribute('aria-pressed',group==='weather'&&i?(i===1?wind:rain):n===i);
 e.onclick=()=>{if(group==='level')level=i;else if(!i)wind=rain=false;else if(i===1)wind=!wind;else rain=!rain;settings();beep(520,.07,700)}
 })}
 $('#hint').textContent=touch?'Vlevo pohyb · Vpravo skok a kop · Podrž tlačítko s míčem a pusť pro silnější kop':'← → pohyb · ↑ skok · Mezerník nebo ↓ kop · Podrž a pusť pro silnější kop'
}
cards();settings();
// The menu and the pitch share the same four frames, in a single texture.
const ballTypes=[
 {id:'classic',name:'Klasika',detail:'Černobílý míč'},
 {id:'trionda',name:'Trionda',detail:'MS 2026'},
 {id:'teamgeist',name:'Teamgeist',detail:'MS 2006'},
 {id:'jabulani',name:'Jabulani',detail:'MS 2010'}
];
const ballSheet=new Image();
ballSheet.src='mice.webp';
const chooseBall=$('#chooseBall');
let ballIndex=0;
try{
 const saved=localStorage.getItem('legendy.mic');
 ballIndex=Math.max(0,ballTypes.findIndex(b=>b.id===saved))
}catch{} // Embedded browsers can disable storage.
function displayBall(){
 const {name}=ballTypes[ballIndex];
 $('#ballName').textContent=name;
 chooseBall.style.setProperty('--frame',ballIndex);
 chooseBall.setAttribute('aria-label','Vybrat míč, nyní '+name)
}
displayBall();
chooseBall.onclick=()=>{
 const cards=ballTypes.map(({name,detail},index)=>
  '<button class="ballOption" style="--frame:'+index+'" aria-pressed="'+(index===ballIndex)+'">'+
  '<i class="ballArt" aria-hidden="true"></i><span>'+name+'</span><small>'+detail+'</small></button>'
 );
 show('Vyber míč','<div class="ballList">'+cards.join('')+'</div>');
 const options=all('.ballOption');
 options.forEach((button,index)=>button.onclick=()=>{
  ballIndex=index;displayBall();
  try{localStorage.setItem('legendy.mic',ballTypes[index].id)}catch{}
  dialog.close();beep(400,.08,670)
 });
 options[ballIndex].focus({preventScroll:true})
};
const formats=[3,5,7,10,-60,-120,-180,-300];
function label(n){return n>0?'Do '+n+' gólů': -n/60+' min'}
$('#rules').onclick=()=>{
 const group=ns=>'<div class="choices">'+ns.map(n=>'<button data-rule="'+n+'" class="'+(n===rule?'':'secondary')+'">'+label(n)+'</button>').join('')+'</div>';
 show('Délka zápasu','Na góly'+group(formats.slice(0,4))+'Na čas'+group(formats.slice(4)));
 for(const b of all('[data-rule]'))b.onclick=()=>{rule=Number(b.dataset.rule);$('#rules').textContent=label(rule);dialog.close()}
};
const install=$('#install');
let offer,installed=matchMedia('(display-mode: standalone)').matches||!!navigator.standalone||
 (matchMedia('(display-mode: fullscreen)').matches&&!document.fullscreenElement);
install.hidden=installed;
function installGuide(){
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&touch;
 const how=ios?'V Safari klepni na Sdílet → Přidat na plochu a zapni Otevřít jako webovou aplikaci.':
 touch?'Otevři hru přímo v Chromu. V nabídce ⋮ zvol Přidat na plochu → Instalovat. Pokud vidíš jen zástupce, zůstaň chvíli ve hře a zkus to znovu.':
 'V Chromu nebo Edge použij ikonu instalace v adresním řádku nebo nabídku prohlížeče.';
 show('Instalace hry','<p>'+how+'</p><button id="nativeInstall" hidden>Instalovat aplikaci</button><p><button id="copyGame">Kopírovat adresu hry</button></p><small id="installState" role="status"></small>');
 $('#nativeInstall').hidden=!offer;
 $('#nativeInstall').onclick=promptInstall;
 $('#copyGame').onclick=async()=>{
  const state=$('#installState');
  try{await navigator.clipboard.writeText(location.origin+'/');state.textContent='Adresa zkopírována.'}
  catch{state.textContent=location.origin+'/';state.style.userSelect='text'}
 };
}
window.addEventListener('beforeinstallprompt',e=>{
 if(installed)return;
 e.preventDefault();offer=e;install.hidden=false;
 if(dialog.open&&$('#nativeInstall'))$('#nativeInstall').hidden=false
});
window.addEventListener('appinstalled',()=>{
 installed=true;offer=null;install.hidden=true;
 if(dialog.open&&$('#nativeInstall'))dialog.close()
});
async function promptInstall(){
 if(!offer)return installGuide();
 const event=offer;offer=null;
 if(dialog.open)dialog.close();
 try{
  await event.prompt();
  const choice=await event.userChoice;
  if(choice.outcome!=='accepted'&&!installed)installGuide()
 }catch{if(!installed)installGuide()}
}
install.onclick=promptInstall;
$('#help').onclick=()=>show('Jak hrát','<p>Začínáš vlevo a útočíš doprava. Při hře na čas si v poločase vyměníte strany. Po čtyřech sekundách sevření mezi hráči míč praskne a dostanete nový. Vyhrává první hráč s vybraným počtem gólů nebo hráč s vyšším skóre po uplynutí času. Počítá se jen čistý čas hry. V samostatném zápase může být remíza. V turnaji se při remíze hraje na zlatý gól. Můžeš couvnout až do branky. Gól platí, až když celý míč překročí čáru pod břevnem. Hlavičkuješ automaticky při kontaktu s míčem. Výskok dodá úderu sílu.</p><p>Šipky ← → nebo A a D pro pohyb, ↑ nebo W pro skok, mezerník nebo ↓ pro střelu. Esc pozastaví hru.</p><p>Na dotykové obrazovce drž šipky pro běh. Vpravo je skok a tlačítko s míčem.</p><p>Krátce ťukni pro běžný kop. Pro silnější střelu podrž tlačítko a pusť ho, když je míč u nohy. Zlatý ukazatel nad hráčem znamená plnou sílu.</p><p>Na ledu se pomaleji rozbíháš a déle brzdíš. Míč po dopadu víc klouže a méně skáče. Vítr stáčí míč. Na ledu se místo deště zobrazí sníh. V dešti víc kloužeš a míč méně skáče. Oba vlivy můžeš kombinovat.</p>');
function syncPauseAudio(){
 const button=$('#pauseAudio');
 if(!button)return;
 button.title=$('#audio').title;
 button.setAttribute('aria-pressed',String(sound));
 button.querySelector('use').setAttribute('href',sound?'#sound':'#mute')
}
function toggleSound(){
 sound=!sound;
 $('#audio use').setAttribute('href',sound?'#sound':'#mute');
 $('#audio').title=sound?'Vypnout zvuk':'Zapnout zvuk';
 $('#audio').setAttribute('aria-pressed',String(sound));
 syncPauseAudio();
 if(sound){if(ac?.state==='suspended')ac.resume();beep()}
 else if(ac?.state==='running')ac.suspend()
}
$('#audio').onclick=toggleSound;
const direct=location.href;
function standalone(){
 if(phase!=='menu'){paused=true;clear()}
 
 show('Celá obrazovka','<p>V tomto okně nejde skrýt lištu. Otevři hru v samostatném prohlížeči a zkus tlačítko celé obrazovky znovu.</p><a target="_blank" rel="noopener" href="#">Otevřít samostatně ↗</a>');
 $('#content a').href=direct;
 dialog.onclose=()=>{dialog.onclose=onDismiss;if(phase!=='menu'){paused=false;pause()}}
}
async function expand(){
 try{
 if(document.fullscreenElement){await document.exitFullscreen();return}
 if(document.fullscreenEnabled===false||!document.documentElement.requestFullscreen){standalone();return}
 await document.documentElement.requestFullscreen();
 if(touch)try{await screen.orientation.lock('landscape')}catch{}
 }catch{standalone()}
}
$('#expand').onclick=$('#wide').onclick=expand;
if(touch)document.addEventListener('click',async e=>{
 if(!e.isTrusted||e.target.closest('#expand,#wide,#install,dialog')||document.fullscreenElement||
    matchMedia('(display-mode: fullscreen)').matches||!document.fullscreenEnabled)return;
 try{
  await document.documentElement.requestFullscreen({navigationUI:'hide'});
  await screen.orientation.lock('landscape')
 }catch{}
},{capture:true,once:true});
const keys=new Set(),pointers=new Map();
let queuedJump=0,queuedKick=0,queuedPower=0,chargeStart=null;
// Taps keep the original impulse. Measure hold time independently of frame rate.
function power(){
 return chargeStart===null?0:clamp((performance.now()-chargeStart-120)/580,0,1)
}
function releaseKick(cancelled=false){
 if(chargeStart===null||input()[3])return;
 const strength=power();
 chargeStart=null;
 if(cancelled||paused||!['ready','play'].includes(phase))return;
 queuedPower=strength;queuedKick=.16;
 if(phase==='play')consume()
}
function clear(){
 keys.clear();pointers.clear();queuedJump=queuedKick=queuedPower=0;chargeStart=null;
 all('#pad button').forEach(b=>b.classList.remove('pressed'))
}
function input(){
 const a=[0,0,0,0];
 for(let code of keys)a[codes[code]]=1;
 for(let p of pointers.values())if(p.k>=0)a[p.k]=1;
 return a
}
function action(k){
 if(paused||!['ready','play'].includes(phase))return;
 if(k===2)queuedJump=.16;
 if(k===3&&chargeStart===null)chargeStart=performance.now();
 if(phase==='play')consume()
}
function consume(){
 const p=players[0];
 if(queuedJump>0&&grounded(p)){jump(p);queuedJump=0}
 if(queuedKick>0&&p.cd<=0){kick(p,queuedPower);queuedKick=0}
}
const codes={ArrowLeft:0,KeyA:0,ArrowRight:1,KeyD:1,ArrowUp:2,KeyW:2,Space:3,ArrowDown:3};
onkeydown=e=>{
 if(dialog.open)return;
 if(phase==='menu'){if(!$('#cup').hidden){if(e.code==='Escape')exitCup();return}if(e.code==='Enter'&&document.activeElement===document.body)begin();return}
 if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();pause();return}
 let k=codes[e.code];if(k===undefined)return;e.preventDefault();if(!e.repeat){keys.add(e.code);action(k)}
};
onkeyup=e=>{if(keys.delete(e.code)&&codes[e.code]===3)releaseKick()};
function grab(e,k){
 e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
 pointers.set(e.pointerId,{k});
 if(k>=0){e.currentTarget.classList.add('pressed');action(k)}
}
const buttons=all('#pad button');
buttons.forEach((b,k)=>{
 b.onpointerdown=e=>grab(e,k);
 if(k<2)b.onpointermove=e=>{
  const p=pointers.get(e.pointerId);
  if(!p)return;
  const rect=$('#field').getBoundingClientRect();
  const x=turned?e.clientY-rect.top:e.clientX-rect.left;
  const mid=(buttons[0].offsetLeft+buttons[0].offsetWidth+buttons[1].offsetLeft)/2+$('#pad').offsetLeft;
  const dir=x<mid-2?0:x>mid+2?1:p.k;
  if(p.k!==dir){p.k=dir;buttons.slice(0,2).forEach((btn,i)=>btn.classList.toggle('pressed',[...pointers.values()].some(t=>t.k===i)))}
 }
});
function release(e,cancelled=false){
 const p=pointers.get(e.pointerId);if(!p)return;
 pointers.delete(e.pointerId);
 if(p.k===3)releaseKick(cancelled);
 if(![...pointers.values()].some(t=>t.k===p.k))buttons[p.k]?.classList.remove('pressed')
}
onpointerup=e=>release(e);
onpointercancel=e=>release(e,true);
document.addEventListener('lostpointercapture',e=>release(e,true));
function pause(){
 if(paused||phase==='menu'||phase==='end')return;
 paused=true;clear();show('Pauza','<p>'+$('#hint').textContent+'</p><button id="resume">Pokračovat</button><button class="secondary" id="pauseAudio" aria-label="Zvuk"><svg aria-hidden="true"><use href="#mute"/></svg></button><button class="secondary" id="back">Menu</button>');
 $('#resume').onclick=()=>dialog.close();
 syncPauseAudio();
 $('#pauseAudio').onclick=toggleSound;
 if(cupMatch){

  $('#back').onclick=()=>{
   show('Opustit zápas?','<p>Dosavadní výsledky zůstanou uložené. Tento zápas začne příště od začátku.</p><button id="leave">Opustit zápas</button><button class="secondary" id="resume">Hrát dál</button>');
   $('#resume').onclick=()=>dialog.close();$('#leave').onclick=home
  }
 }else $('#back').onclick=home
}
function home(){
 phase='menu';paused=false;clear();$('#game').hidden=true;dialog.close();
 players=null;
 if(cupMatch){cupMatch=null;showHub();return}
 $('#menu').hidden=false
}
$('#pause').onclick=pause;$('#close').onclick=()=>dialog.close();
dialog.onclose=onDismiss;function onDismiss(){if(phase==='end'){home();return}paused=false;clear();last=performance.now()};
window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
const lineX=130,limitX=82;
let H=750,renderH=750,fieldPan=0;
let W=1500,drift=0;
function resizePitch(){
 const before=turned;
 orient();
 if(before!==turned)clear();
 H=touch?818:798;
 const field=$('#field');
 const width=field.clientWidth||stage.clientWidth,height=field.clientHeight||stage.clientHeight;
 if(!width||!height)return;
 const next=clamp(Math.round(H*width/height),960,touch?2650:3400);
 if(players&&W!==next){
  for(const p of [...players,ball,anchor]){
   const edge=Math.min(p.x,W-p.x);
   const scaled=edge<lineX?edge:lineX+(edge-lineX)*(next-2*lineX)/(W-2*lineX);
   p.x=p.x<W/2?scaled:next-scaled
  }
  target*=next/W
 }
 W=next;const scale=Math.min(1.5,Math.max(1,height*(window.devicePixelRatio||1)/H),2800/W);
 // Keep the playable area fixed and extend only the painted foreground.
 renderH=touch?Math.round(H*canvas.clientHeight/height):H;
 fieldPan=touch?$('#game').scrollTop*H/height:0;
 canvas.width=Math.round(W*scale);canvas.height=Math.round(renderH*scale);
 if(players)draw()
}
onresize=resizePitch;
if('ResizeObserver' in window)new ResizeObserver(resizePitch).observe(stage);
const floor=600,R=22,bar=404,clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
let quiet=0,anchor,players,ball,score,timer,time,think,target,windX,last=0,acc=0,confetti=[];
let cupMatch=null,sudden='',gameGolden=false;
function clock(){
 if(sudden)return sudden==='total'?'O POSTUP':'ZLATÝ GÓL';
 const t=Math.ceil(ticks/120);
 return rule>0?label(rule):(second?'2. · ':'1. · ')+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
}
function hud(){
 const leg=$('#legInfo');
 leg.hidden=!cupMatch;
 if(cupMatch){
  const first=cupMatch.first;
  const sum=first?pairScore(first,cup.me).map((v,i)=>v+score[i]).join(' : '):'';
  leg.textContent=(sudden==='total'?'Zlatý gól o postup':roundTitle(cup))+(sum?'  ·  Celkem '+sum:'');
  leg.textContent=leg.textContent.replace(' · ','\n');
  leg.classList.toggle('overtime',!!sudden)
 }
 $('#score').classList.toggle('overtime',!!sudden);
 const order=second?[1,0]:[0,1], [left,right]=order.map(i=>selected[i]);
 $('#score').classList.toggle('reverse',second);
 $('#score').innerHTML=face(left)+'<i>'+short[left]+'</i><span>'+order.map(i=>score[i]).join(' : ')+'<small>'+clock()+'</small></span><i>'+short[right]+'</i>'+face(right)
}
function start(){
 second=false;
 const pool=Object.keys(roofs).filter(k=>roofs[k][1]);
 activeRoof=roof==='random'?pool[Math.floor(Math.random()*pool.length)]:roof;
 physics={pace:1,jump:1,gravity:1,drag:0,bounce:.77,roll:.991,...surfaces[surface][3]};
 dialog.close();paused=false;sudden='';gameGolden=false;$('#menu').hidden=true;$('#cup').hidden=true;$('#game').hidden=false;
 $('#game').classList.toggle('icy',ice);
 $('#game').classList.toggle('wet',rain);
 $('#game').scrollTop=0;
 $('#pad').hidden=!touch;
 resizePitch();ticks=Math.max(0,-rule*120);score=[0,0];drift=time=acc=0;last=performance.now();clear();hud();serve();beep(1100,.23,1450)
}
async function begin(){
 if(phase!=='menu'||dialog.open||$('#start').disabled||(!$('#cup').hidden&&!cupMatch))return;
 const btn=$('#start'),arena=surface;
 btn.disabled=true;
 if(touch&&screen.orientation?.lock)try{screen.orientation.lock('landscape').catch(()=>{})}catch{}
 try{
  const a=selected.join('-');
  await Promise.all([Scenery.prepare(arena),ballSheet.decode().catch(()=>{}),...selected.map(i=>heads[i].decode())]);
  if(arena===surface&&a===selected.join('-')&&!dialog.open&&($('#cup').hidden||cupMatch))start()
 }catch{
  if(arena!==surface||dialog.open)return;
  show('Načtení obrázků','Nepodařilo se načíst obrázky. Zkontroluj, že je hra rozbalená celá, a obnov stránku.')
 }finally{btn.disabled=false}
}
$('#start').onclick=begin;
function serve(){
 Scenery.reset();
 chargeStart=null;queuedKick=queuedPower=0;
 pin=0;players=(second?[-1,1]:[1,-1]).map(d=>({d,x:W*(.5-d*.25),y:floor,vx:0,vy:0,cd:0,hit:false}));
 ball={x:W/2,y:Math.max(180,roofs[activeRoof][1](.5)+R+14),vx:(Math.random()<.5?-1:1)*(120+Math.random()*70),vy:0,angle:0};
 quiet=0;anchor={...ball};phase='ready';timer=1.15;think=0;target=W*.75;windX=0;confetti=[];$('#banner').textContent='PŘIPRAV SE'
}
function goal(side){
 const k=second?1-side:side;
 ball.vx=(side?-1:1)*clamp(Math.abs(ball.vx),215,460);
 ball.vy=clamp(ball.vy,-150,240);
 if(sudden==='total')cupMatch.decider=selected[k];else score[k]++;
 clear();hud();phase='goal';timer=1.6;$('#banner').textContent=k?'GÓL SOUPEŘE':'GÓÓÓL!';
 beep(k?330:740,.55,k?140:1480);
 confetti=Array.from({length:90},()=>({x:side?lineX:W-lineX,y:520,vx:(side?1:-1)*Math.random()*500,vy:-Math.random()*780,c:['#caff44','#fff','#00eeff','#ff875b'][Math.floor(Math.random()*4)]}))
}
function finish(){
 if(cupMatch){
  if(sudden==='total'){completeCupMatch(cupMatch.decider);return}
  const [x,y]=cupMatch.a===cup.me?score:[score[1],score[0]];
  const need=Cup.nextGoal(cupMatch,x,y);
  if(need){
   sudden=need;
   if(need==='game')gameGolden=true;
   clear();serve();timer=2.1;hud();beep(540,.3,980);
   $('#banner').textContent=need==='game'?'ZLATÝ GÓL':'ZLATÝ GÓL O POSTUP';
   return
  }
  completeCupMatch(null);return
 }
 phase='end';clear();show(score[0]===score[1]?'Remíza':score[0]>score[1]?'Vítězství!':'Prohra', '<h2>'+short[selected[0]]+'　'+score.join(' : ')+'　'+short[selected[1]]+'</h2><button id="again">Odveta</button><button class="secondary" id="back">Menu</button>');
 $('#again').onclick=start;$('#back').onclick=home
}
function grounded(p){return p.y>=floor-.1||p.onBar}
function jump(p){if(grounded(p)){
 p.vy=p.onBar?-210:-685*physics.jump;
 p.onBar=false;if(p===players[0])beep(210,.12,450)}}
function kick(p,strength=0){if(p.cd<=0){p.cd=.38;p.hit=false;p.strength=strength}}
function bot(p,dt){
 const axis=x=>second?W-x:x,px=axis(p.x),bx=axis(ball.x),vx=second?-ball.vx:ball.vx;
 // Recover on the goal side before attempting another shot.
 if(p.onBar&&ball.y>bar)return p.d;
 const behind=bx-px;
 if(behind>1 && bx<W-lineX+R){
  target=Math.min(W-limitX,bx+78);
  const closing=[285,354,400][level]*physics.pace*Math.sqrt(W/1200)*1.24-vx;
  if(behind<57&&ball.y>floor-64&&p.y>floor-56&&p.vy>0)kick(p);
  else if(ball.y>floor-92 && behind<Math.max(82,closing*.235+27) && px<W-lineX-54){
   jump(p)
  }
  think=0;
  return -p.d
 }
 think-=dt;
 if(think<=0){
 think=[.19,.095,.055][level];let z=[48,17,6][level],pred=bx+vx*[.14,.22,.24][level];
 if(level===2&&vx>0)pred=bx+vx*Math.min(.36,Math.max(0,(px-bx)/vx));
 target=clamp(pred+57+(Math.random()-.5)*z*2,Math.min([.304,.175,.14][level]*W,axis(players[0].x)+96),W-limitX);
 let gap=px-bx;
 if(gap>-24&&gap<155&&ball.y>floor-315&&ball.y<floor-124&&Math.random()<[.64,.91,1][level])jump(p);
 if(gap>-5&&gap<144&&ball.y>floor-138&&(quiet>.35||Math.random()<[.8,1,1][level]))kick(p)
 }
 return Math.abs(target-px)<16?0:(second?-1:1)*Math.sign(target-px)
}
function bounce(x,y,r,vx=0,vy=0,force=.78){
 const b=ball,dx=b.x-x,dy=b.y-y,dist=Math.hypot(dx,dy);
 if(dist>=R+r)return;
 let nx=dist?dx/dist:0,ny=dist?dy/dist:-1;
 b.x=x+nx*(r+R);b.y=y+ny*(r+R);
 let speed=(b.vx-vx)*nx+(b.vy-vy)*ny;
 if(speed<0){b.vx-=(1+force)*speed*nx;b.vy-=(1+force)*speed*ny;if(speed<-150)beep(145,.09,58)}
}
// Treat the bar as a capsule. A ball on top of the net stays in play.
function goalFrame(){
 const b=ball;
 for(const x of [lineX,W-lineX])bounce(x,bar,6,0,0,.83);
 if(b.x<lineX||b.x>W-lineX){
  if(b.y<bar&&b.y>bar-R-6){
   b.y=bar-R-6;b.vy=-Math.abs(b.vy)*.73;
   b.vx+=(b.x<W/2?1:-1)*10
  }else if(b.y>=bar&&b.y<bar+R+6){
   b.y=bar+R+6;b.vy=Math.abs(b.vy)*.7
  }
 }
 if(b.y>=bar+R+6&&(b.x<lineX-R||b.x>W-lineX+R)){
  goal(b.x>W/2?0:1);return true
 }
 return false
}
function keepUnderBar(p){
 const depth=Math.min(p.x,W-p.x);
 const top=bar-6;
 const wasAbove=p.aboveBar;
 p.onBar=false;
 if(surface==='moon'){
  if(p.y<=top)p.aboveBar=true;
  if(p.aboveBar&&depth<=lineX+24&&p.y<=top+10){
   if(p.y>=top&&p.vy>=0){p.y=top;p.vy=0;p.onBar=true}
   p.inGoal=false;return
  }
  if(p.y>top)p.aboveBar=false;
  if(wasAbove&&p.y<bar+148&&depth<lineX+47&&p.vy>=0){
   if(depth<=lineX+24){p.x=p.x<W/2?lineX+25:W-lineX-25;p.vx=0}
   p.aboveBar=true;p.inGoal=false;return
  }
 }
 // A jumping player has to land before entering the net from the side.
 if(depth<lineX+47&&p.y<bar+148){
  if(p.inGoal){p.y=bar+148;p.vy=Math.max(0,p.vy)}
  else{p.x=p.x<W/2?lineX+47:W-lineX-47;p.vx=0}
 }
 p.inGoal=Math.min(p.x,W-p.x)<lineX+47
}
function halftime(){
 second=true;clear();serve();hud();timer=2.6;
 $('#banner').innerHTML='Poločas<small>změna stran</small>';
 beep(940,.32,1160)
}
function atHalf(){return rule<0&&!second&&ticks===-rule*60}
function checkPin(dt){
 const [a,b]=players;
 const trapped=Math.abs(a.x-b.x)<137&&players.every(p=>{
  const dx=(ball.x-p.x)*p.d,dy=p.y-ball.y;
  return dx>=-3&&(Math.hypot(dx,dy-91)<72||Math.hypot(dx,dy-35)<55||Math.hypot(dx-19,dy-14)<44)
 });
 pin=trapped?pin+dt:0;
 if(pin>=4-1e-8){
  clear();phase='burst';timer=.62;beep(470,.16,36);
  $('#banner').textContent='';
  return true
 }
 return false
}
let rail=[],railKey='';
function ceiling(){
 if(railKey!==activeRoof+W){
  railKey=activeRoof+W;
  rail=profile(activeRoof).map(([u,y])=>[u*W,y])
 }
 return rail
}
function reflectRoof(b){
 const points=ceiling(),i=Math.floor(b.x*96/W),span=Math.ceil((R+4)*96/W)+1;
 for(let j=Math.max(0,i-span);j<Math.min(96,i+span);j++){
  const [x,y]=points[j],[endX,endY]=points[j+1],dx=endX-x,dy=endY-y;
  const t=clamp(((b.x-x)*dx+(b.y-y)*dy)/(dx*dx+dy*dy),0,1);
  const ax=x+dx*t,ay=y+dy*t;
  const dist=Math.hypot(b.x-ax,b.y-ay);
  if(dist>=R+3||!dist)continue;
  const nx=(b.x-ax)/dist,ny=(b.y-ay)/dist;
  b.x=ax+nx*(R+3);b.y=ay+ny*(R+3);
  const v=b.vx*nx+b.vy*ny;
  if(v<0){b.vx-=1.78*v*nx;b.vy-=1.78*v*ny}
 }
 b.x=clamp(b.x,R,W-R)
}
function drawRoof(){
 const points=ceiling();
 c.save();c.beginPath();c.moveTo(0,0);
 for(const [x,y] of points)c.lineTo(x,y);
 c.lineTo(W,0);c.closePath();
 c.globalAlpha=1;c.fillStyle='#000';c.fill();c.restore()
}
function drawBurst(){
 const t=1-timer/.62;
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,x=Math.cos(a),y=Math.sin(a),d=18+100*t;
  line(ball.x+d*x,ball.y+d*y,ball.x+(d+32*(1-t))*x,ball.y+(d+32*(1-t))*y,6*(1-t),i%2?'#fff':'#ffe563')
 }
}

function tick(dt){
 const timed=rule<0&&phase==='play'&&!sudden;
 if(timed)ticks--;
 advance(dt);
 if(timed&&ticks%120===0){
  $('#score small').textContent=clock();
  if(phase!=='goal'){if(!ticks)finish();else if(atHalf())halftime()}
 }
}
// Sweep the soles across the top of the ball before the ordinary body
// contacts. A landing transfers momentum to the ball and ends in a slide.
function landOnBall(p,b,oldBallY){
 const dx=p.x-b.x,offset=Math.abs(dx);
 const supported=p.slideDir||0;
 const top=Math.min(floor-R,b.y)-R-7;
 if(p.onBar||offset>=54||p.y<top-(supported?10:2)||p.vy<0||
    (!supported&&(p.prevY>oldBallY-R-7+2||p.prevY>=floor||p.vy<=0))){
  p.slideDir=0;return false
 }
 const side=supported||(offset>3?Math.sign(dx):Math.sign(p.vx-b.vx)||-p.d);
 const slip=Math.max(0,offset-30);
 const contact=top+24-Math.sqrt(Math.max(0,24*24-slip*slip));
 if(!supported&&p.y<contact-2){p.slideDir=0;return false}
 if(!supported){
  const force=clamp((p.vy-b.vy)*.22,85,198);
  b.vx=clamp(b.vx*.57-side*force,-650,650);
  b.vy=Math.max(0,b.vy*.35,p.vy*.46);
  p.vx=side*Math.max(108,Math.min(310,p.vx*side));
  p.slideDir=side
 }
 p.y=contact;p.vy=0;
 // Do not let braking or a held arrow balance the player on the ball.
 if(p.vx*side<106)p.vx=106*side;
 if(b.y>=floor-R-1){b.y=floor-R;b.vy=0}
 return true
}
function advance(dt){
 time+=dt;windX=wind?245*Math.sin(time*.91)+90*Math.sin(time*2.7):0;drift+=windX*dt*1.8;timer-=dt;queuedKick-=dt;queuedJump-=dt;
 if(phase==='burst'){
  if(timer<=0){serve();$('#banner').textContent=''}
  return
 }
 if(phase==='ready'){if(timer<=0){phase='play';$('#banner').textContent=''}return}
 if(phase==='goal'){
  const b=ball;
  b.x+=b.vx*dt;b.angle+=b.vx*dt/R;
  if(b.x<66||b.x>W-66){b.x=clamp(b.x,66,W-66);b.vx*=-.2}
  b.vx*=.976;b.vy+=1300*dt;b.y+=b.vy*dt;
  if(b.y>floor-R){b.y=floor-R;b.vy*=-.28}
  if(b.y<bar+R+6){b.y=bar+R+6;b.vy=0}
  for(let p of confetti){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=960*dt}if(timer<=0){if(rule>0?score.includes(rule):!ticks)finish();else if(atHalf())halftime();else serve()}return}
 const a=input(),b=ball;
 if(checkPin(dt))return;
 if(pin>0||Math.hypot(anchor.x-b.x,anchor.y-b.y)>33){quiet=0;anchor={...b}}
 else if((quiet+=dt)>3){serve();$('#banner').textContent='';return}
 consume();
 if(a[2])jump(players[0]);
 players.forEach((p,k)=>{
 let want=k?bot(p,dt)*[285,354,400][level]:(a[1]-a[0])*365;
 const retreat=want*p.d<0;
 // Short backstep over a rolling ball when the defender is already within boot range.
 const rear=(p.x-b.x)*p.d;
 if(retreat&&p.y===floor&&p.vy===0&&rear>0&&rear<69&&b.y>=floor-46&&Math.abs(b.vy)<160&&Math.abs(b.vx)<360&&!p.inGoal) p.vy=-490*Math.sqrt(physics.gravity);
 if(retreat)want*=1.24;
 want*=physics.pace*Math.sqrt(W/1200);
 let limit=(retreat?(ice?1.38:1.55):1)*(ice?(want?rain?940:1280:rain?530:740):rain?1550:3900)*dt;p.vx+=clamp(want-p.vx,-limit,limit);
 p.x=clamp(p.x+dt*p.vx,limitX,W-limitX);
 if(p.x===limitX||p.x===W-limitX)p.vx=0;
 p.prevY=p.y;
 p.vy+=1710*physics.gravity*dt;p.y+=p.vy*dt;
 if(surface==='moon'&&p.y<160){p.y=160;p.vy=Math.max(0,p.vy)}
 if(p.y>=floor){
  if(p.vy>185)Scenery.land(p.x/W,time,p.vy);
  p.y=floor;p.vy=0
 }
 p.cd-=dt
 });
 let [l,r]=second?[players[1],players[0]]:players,overlap=87-(r.x-l.x);
 if(overlap>0){l.x=clamp(l.x-overlap/2,limitX,W-limitX-87);r.x=l.x+87}
 for(const p of players)keepUnderBar(p);
 // If the crossbar stopped a jumping player, keep the other player outside his body.
 if(r.x-l.x<87){
  if(l.x<W/2)r.x=l.x+87;else l.x=r.x-87
 }
 // A ball wedged between both boots stays there until someone backs off or jumps.
 if(pin>0&&r.x-l.x<114&&l.y===floor&&r.y===floor&&b.y>=floor-51){
  b.x=(l.x+r.x)/2;b.y=floor-R;b.vx=b.vy=0;
  return
 }
 const oldBallY=b.y;
 b.vx+=windX*dt;b.vy+=1290*physics.gravity*dt;
 if(physics.drag){b.vx*=1-physics.drag*dt;b.vy*=1-physics.drag*dt}
 b.x+=b.vx*dt;b.y+=b.vy*dt;b.angle+=b.vx*dt/32;
 if(goalFrame())return;
 for(let p of players){
 if(landOnBall(p,b,oldBallY))continue;
 let dx=(b.x-p.x)*p.d,dy=p.y-b.y;
 if(!p.hit&&p.cd>.19&&(dx>=-13||(dx>=-57&&dy<55&&p.vy>0))&&dx<118&&dy<94&&dy>-18){
 p.hit=true;
 const speed=(p===players[1]?[610,645,688][level]:635)+Math.max(0,p.vx*p.d)*.45;
 // Keep the original arc and speed limit, including on a running shot.
 b.vx=p.d*Math.min(980,speed+180*p.strength);
 b.vy=-(445+Math.max(0,dy)*2.1);beep(260+90*p.strength,.16,48)
 }
 // Tuck the trailing foot on takeoff. Keep head and chest solid.
 const vault=dx<8&&(p.vy<0||(p.vy>0&&p.vx*p.d<0&&dx>-48))&&dy<66&&b.y>floor-90;
 if(vault)continue;
 const recover=dx<0&&p.vx*p.d<0&&dy<68;
 const bodySpeed=recover?p.vx*.12:p.vx;
 bounce(p.x,p.y-91,45,bodySpeed*.72,p.vy*.74,recover?.16:.91);
 bounce(p.x,p.y-35,28,bodySpeed*.75,p.vy*.7,recover?.12:.78);
 bounce(p.x+p.d*19,p.y-14,17,bodySpeed*.8,p.vy*.6,recover?.12:.78)
 }
 if(goalFrame())return;
 if(b.x<R||b.x>W-R){b.x=clamp(b.x,R,W-R);b.vx*=-.84}
 reflectRoof(b)
 if(b.y>=floor-R){
  b.y=floor-R;
  if(b.vy>180){beep(115,.08,52);Scenery.land(b.x/W,time,b.vy)}
  b.vy=b.vy>55?-b.vy*(ice?(rain?.48:.64):physics.bounce*(rain?.74:1)):0;
  b.vx*=ice?(b.vy?.99:.998):(b.vy?.966:physics.roll)
 }
 b.vx=clamp(b.vx,-980,980);b.vy=clamp(b.vy,-910,980)
}
const c=ctx;
function circle(x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()}
function box(x,y,w,h,r,color){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()}
function line(x,y,a,b,w,color){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=w;c.strokeStyle=color;c.stroke()}
function grad(y,a,b,h){let g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
// Depth order for both goals: grass and the far side, players and ball,
// then the near side net and the upright. No separate goal animation mask.
const rearBase=24, rearTop=32;
function goalSide(k){
 c.save();
 if(k){c.translate(W,0);c.scale(-1,1)}
}
function sidePanel(){
 c.beginPath();
 c.moveTo(rearBase,floor);c.lineTo(rearTop,bar);
 c.lineTo(lineX,bar);c.lineTo(lineX,floor);c.closePath()
}
function behindGoal(k){
 goalSide(k);
 sidePanel();
 c.fillStyle=grad(bar,'#071c47bc','#08234760',floor-bar);c.fill();
 line(rearBase,floor,rearBase+16,floor-17,4,'#a8c0d7');
 line(rearBase+16,floor-17,lineX,floor-17,4,'#a8c0d7');
 line(rearBase+16,floor-17,rearTop+12,bar+12,4,'#7896b9');
 c.restore()
}
function frontGoal(k){
 goalSide(k);
 c.save();sidePanel();c.clip();
 // Only the part behind the goal line is seen through the mesh.
 c.fillStyle=grad(bar,'#03163236','#01284a0f',floor-bar);c.fill();
 c.beginPath();
 for(let x=-100;x<250;x+=20){
  c.moveTo(x,bar);c.lineTo(x-100,floor);
  c.moveTo(x,bar);c.lineTo(x+100,floor)
 }
 c.strokeStyle='#08213a40';c.lineWidth=3.1;c.stroke();
 const mesh=grad(bar,'#d5f4ffb6','#d5f4ffaa',floor-bar);
 mesh.addColorStop(.28,'#d5f4ff82');mesh.addColorStop(.63,'#d5f4ff82');
 c.strokeStyle=mesh;c.lineWidth=1.65;c.stroke();
 c.restore();
 const accent=k?'#ff8745':'#3beaff';
 for(const [x,y,a,b,w] of [[rearBase,floor,rearTop,bar,6],[rearBase,floor,lineX,floor,6],[rearTop,bar,lineX,bar,10],[lineX,bar,lineX,floor,7]]){
  line(x,y+2,a,b+2,w+3,'#132641');line(x,y,a,b,w,'#a5c4db');line(x-1,y-1,a-1,b-1,w*.68,'#fff')
 }
 line(lineX-14,floor+5,lineX+12,floor+5,4,'#fff');
 line(rearTop+5,bar+10,lineX-6,bar+10,5,accent);
 c.restore()
}
function shadow(x,w){c.save();c.translate(x,floor+3);c.scale(1,.17);circle(0,0,w,'#02162e69');c.restore()}
const skins=[['#d98a51','#8e4533'],['#ffbf86','#c77249'],['#a86042','#723322'],['#f5a46d','#bd5838'],['#ffd19d','#c97c59']];
function avatar(p,k){
 const dark='#05152d',color=k?'#ff7338':'#18dfff',light=k?'#ffcf6a':'#a7ffff',deep=k?'#b5271b':'#0756bf';
 shadow(p.x,50);c.save();c.translate(p.x,p.y);c.scale(p.d,1);
 let walk=p.slideDir?0:!grounded(p)?.65:Math.sin(time*19)*Math.min(1,Math.abs(p.vx)/300),s=Math.max(0,Math.sin(clamp((.38-p.cd)/.26,0,1)*Math.PI));
 for(let d of [-1,1]){
 c.save();c.translate(d*12,-37);c.rotate(-d*.49*walk-(d>0?s*1.52:0));
 line(0,0,0,27,17,dark);line(0,6,0,24,11,'white');line(0,13,0,16,11,color);
 if(d>0)c.translate(22*s,11*s);
 box(-11,20,36,18,8,dark);box(-8,21,30,10,5,grad(20,light,color,11));line(-6,34,21,34,3,'white');c.restore()
 }
 box(-28,-65,56,46,16,dark);box(-24,-62,48,35,12,grad(-62,color,deep,38));
 const id=selected[k],head=heads[id],skin=skins[squad[id].skin??[0,0,0,0,4,2,1,4,2,4,1,1,4,2,4,4,4,1,1,1,2,0,4,1,4,4,4,1,1,4,1,0][id]];
 for(let d of [-1,1]){circle(d*29,-42,11,dark);circle(d*29,-42,8,skin[0]);line(d*25,-50,d*31,-48,6,color)}
 c.save();c.scale(p.d,1);
 c.font='900 22px Arial';c.textAlign='center';c.textBaseline='middle';
 c.lineWidth=3;c.strokeStyle='#07172f';c.fillStyle='#fff';
 const num=String(squad[id].number);
 c.strokeText(num,0,-35,32);c.fillText(num,0,-35,32);c.restore();
 c.translate(0,-95);c.rotate(p.slideDir?-.12*p.slideDir*p.d:p.vx*p.d/4700);
 c.drawImage(head,-53,-52,106,104);
 c.restore()
}
function football(){
 const {x,y,angle}=ball;
 shadow(x,23);
 c.save();c.translate(x,y);
 circle(0,0,R+2.2,'#04152e');
 c.beginPath();c.arc(0,0,R,0,Math.PI*2);c.clip();
 if(ballSheet.naturalWidth){
  const size=ballSheet.naturalHeight;
  c.rotate(angle);
  c.drawImage(ballSheet,ballIndex*size,0,size,size,-R,-R,2*R,2*R);
 }else{
  // Stay playable if the extra texture is slow or missing.
  circle(0,0,R,'white');c.rotate(angle);
  for(let i=0;i<5;i++){
   circle(0,-R,7,'#101e37');c.rotate(Math.PI*2/5)
  }
  circle(0,0,8,'#101e37')
 }
 c.restore()
}
// Integrate wind displacement so particles follow gusts without teleporting.
const drops=(()=>{
 let seed=217;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 return Array.from({length:3},(_,k)=>Array.from({length:512},()=>({
  x:rand(),y:rand(),speed:620+k*190+rand()*225,len:9+k*5+rand()*8
 })))
})();
function snowfall(){
 const span=W+56,depth=renderH+28;
 for(let k=0;k<3;k++){
  c.beginPath();
  const count=Math.min(512,Math.round(W*renderH/(9200+k*3500)));
  for(let i=0;i<count;i++){
   const d=drops[k][i],sway=Math.sin(time*(.8+d.x)+i)*13;
   const u=d.x*span+drift*(.26+.1*k)+sway;
   const x=(u%span+span)%span-28;
   const y=(d.y*depth+time*(d.speed*.15+24*k))%depth-14;
   const r=.8+k*.65+d.len*.023;
   c.moveTo(x+r,y);c.arc(x,y,r,0,Math.PI*2)
  }
  c.fillStyle=['#def4ff91','#ecfaffc4','#ffffffed'][k];c.fill()
 }
}
function weatherScene(){
 if(rain){
  c.fillStyle=grad(0,'#06122bb8','#19467542',renderH);c.fillRect(0,0,W,renderH);
  c.fillStyle=grad(floor-82,'#a3d8ff00','#acdfff39',130);c.fillRect(0,floor-82,W,renderH-floor+82)
 }
 if(wind){
  const dir=Math.sign(windX)||1,power=Math.abs(windX)/335;
  c.save();c.globalAlpha=.35+power*.55;
  for(let i=0;i<16;i++){
   const x=((i*397+drift*(1+i%4*.19))%(W+300)+W+300)%(W+300)-150;
   const y=120+(i*137)%395+Math.sin(time*2.7+i)*16;
   c.save();c.translate(x,y);c.scale(dir,1);
   const length=65+power*86;
   const streak=c.createLinearGradient(-length,0,9,0);
   streak.addColorStop(0,'#dafbff00');streak.addColorStop(1,'#edffffed');
   c.strokeStyle=streak;c.lineWidth=3;c.beginPath();c.moveTo(-length,6);
   c.bezierCurveTo(-length*.56,-11,-15,14,0,0);
   if(i%3===0)c.bezierCurveTo(17,-19,-16,-23,-10,-9);
   c.stroke();line(-length*.65,12,-16,12,1.8,streak);
   if(i%2&&!ice){c.translate(10,4);c.rotate(Math.sin(i+time*5));c.beginPath();c.ellipse(0,0,9,3.8,0,0,Math.PI*2);c.fillStyle=i%4===1?'#e7ff59':'#ffc658';c.fill()}
   c.restore()
  }
  c.restore()
 }
 if(rain&&ice){snowfall();return}
 if(rain){
  // Positions and speeds are independent of pixel density and frame rate.
  const span=W+80,dropHeight=renderH+40;
  for(let layer=0;layer<3;layer++){
   c.beginPath();
   for(let i=0;i<Math.min(512,Math.round(W*renderH/12400));i++){
    const d=drops[layer][i],vx=wind?windX*.92:64;
    const u=d.x*span+(wind?drift*.51:time*64);
    const x=(u%span+span)%span-40,y=(d.y*dropHeight+time*d.speed)%dropHeight-40;
    c.moveTo(x,y);c.lineTo(x+d.len*vx/d.speed,y+d.len)
   }
   c.strokeStyle=['#c9e6ff47','#d6efff68','#e2f6ff87'][layer];
   c.lineWidth=1+layer*.28;c.stroke()
  }
  for(let i=0;i<43;i++){
   const f=(time*2.8+i*.23)%1,x=(i*413+Math.floor(time*2.8+i*.23)*97)%W,y=floor-63+i*37%197;
   c.beginPath();c.ellipse(x,y,1+12*f,1+2*f,0,0,Math.PI*2);c.strokeStyle='rgba(200,241,255,'+(.82-f*.8)+')';c.stroke()
  }
 }
}
function weatherHud(){
 if(!wind&&!rain)return;
 const x=W/2,y=touch?137:126;
 c.save();c.translate(x,y);
 const width=wind&&rain?215:wind?148:107;
 box(-width/2,-21,width,42,18,'#041534e8');
 c.font='bold 22px Arial';c.fillStyle='#fff';c.textAlign='center';
 if(wind){
  const cx=rain?-38:0,dir=windX>=0?1:-1;
  c.fillText(Math.round(Math.abs(windX)/30)+' m/s',cx+20,8);
  c.save();c.translate(cx-41,0);c.scale(dir,1);
  for(let i of [-1,1])line(12,0,2,i*9,4,'#c0ff38');
  line(-16,0,12,0,4,'#c0ff38');c.restore()
 }
 if(rain){
  const x=wind?63:0;
  if(wind)line(29,-12,29,12,2,'#ffffff50');
  c.fillStyle='#83e5ff';c.fillText(ice?'Sníh':'Déšť',x,8)
 }
 c.restore()
}
function draw(){
 c.setTransform(canvas.width/W,0,0,canvas.height/renderH,0,0);c.lineCap='round';
 Scenery.paint(c,W,renderH,H,time,ball,activeRoof!=='flat',wind||rain,fieldPan);
 weatherScene();
 // Keep the entire ceiling opaque above all scenery and precipitation.
 drawRoof();behindGoal(0);behindGoal(1);
 players.forEach(avatar);
 const strength=power();
 if(strength>0){
  const x=clamp(players[0].x,58,W-58),y=players[0].y-174;
  box(x-54,y,108,16,8,'#03122c');
  box(x-50,y+4,100,8,4,'#334961');
  box(x-50,y+4,Math.max(4,100*strength),8,4,strength===1?'#ffcd42':'#32edff')
 }
 weatherHud();
 if(phase==='burst')drawBurst();else{
  if(phase!=='ready'||!$('#banner small'))football();
  if(pin>2){c.beginPath();c.arc(ball.x,ball.y,R+6,-Math.PI/2,-Math.PI/2+Math.PI*(pin-2));c.strokeStyle='#ffae36';c.lineWidth=5;c.stroke()}
 }
 frontGoal(0);frontGoal(1);
 const high=ball.y<116+fieldPan;
 $('#matchBar').style.opacity=high&&Math.abs(ball.x-W/2)<285?'.22':'1';
 $('#wide').style.opacity=high&&ball.x<145?'.22':'1';
 $('#pause').style.opacity=high&&ball.x>W-145?'.22':'1';
 for(let p of confetti)box(p.x,p.y,8,5,1,p.c)
}
function frame(now){
 if(!paused&&['play','goal','ready','burst'].includes(phase)){
 acc+=clamp((now-last)/1000,0,.25);
 while(acc>=1/120&&phase!=='end'){tick(1/120);acc-=1/120}
 draw()
 }
 last=now;requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

if('serviceWorker' in navigator && window.isSecureContext)
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>console.warn('Prohlížeč nepovolil registraci aplikace.'));

// Netlify inserts the badge after parsing. Measure only its outer frame.
if(touch){
 const game=$('#game'),field=$('#field');
 let frame;
 function measure(){
  const rect=frame?.getBoundingClientRect();
  const visible=rect&&rect.width&&rect.height&&rect.top<innerHeight&&rect.bottom>0&&
   getComputedStyle(frame).visibility!=='hidden'&&getComputedStyle(frame).opacity!=='0'&&rect.right>0&&rect.left<innerWidth;
  const space=visible?Math.min(Math.floor(innerHeight*.4),Math.ceil(innerHeight-rect.top)+8):0;
  game.style.setProperty('--badge',space+'px');
 }
 const observer=new ResizeObserver(measure);
 const changes=new MutationObserver(measure);
 function watch(){
  const next=document.getElementById('nl-badge-frame')||document.querySelector('iframe[title*="Powered by Netlify"]');
  if(next!==frame){
   observer.disconnect();changes.disconnect();frame=next;
   if(frame){observer.observe(frame);changes.observe(frame,{attributes:true})}
  }
  measure()
 }
 new MutationObserver(watch).observe(document.body,{childList:true});
 watch();
 window.addEventListener('resize',measure);
 document.addEventListener('fullscreenchange',measure);
 new ResizeObserver(()=>{if(!game.hidden)resizePitch()}).observe(field);
 game.addEventListener('scroll',()=>{
  fieldPan=game.scrollTop*H/Math.max(1,field.clientHeight);
  game.style.setProperty('--pan',game.scrollTop+'px')
 },{passive:true});
}
