'use strict';
const lobby=$('#cup'),cupKey='legendy.turnaj.v7',letters='ABCDEFGH';
const trophy='<svg aria-hidden="true"><use href="#cupIcon"/></svg>';
const levels=['Lehká','Střední','Těžká'];
const duration=s=>s===30?'30 s':s/60+' min';
const groupOf=t=>t.groups.findIndex(g=>g.includes(t.me));
const other=(m,id)=>m.a===id?m.b:m.a;
const pairScore=(m,id)=>m.a===id?[m.x,m.y]:[m.y,m.x];
const fmt=arr=>arr.join(' : ');
const playerName=id=>'<div class="person">'+face(id)+'<span>'+short[id]+'</span></div>';
const options=()=>({level,wind,rain,ice,surface,roof,ballIndex});
let cup=null,canSave=true,quick=null,setupPlayer,seconds=60,groupTab,stageTab;
try{
 const data=localStorage.getItem(cupKey);
 if(data)cup=Cup.restore(data)
}catch{canSave=false}
function saveCup(){
 try{localStorage.setItem(cupKey,JSON.stringify(cup));canSave=true}catch{canSave=false}
}
function roundTitle(t){
 if(!t.stage)return 'Skupina '+letters[groupOf(t)]+' · '+(t.day+1)+'. kolo';
 return Cup.rounds[t.stage]+(t.stage===4||t.options.legs===1?'':t.day?' · Odveta':' · 1. zápas')
}
function modeName(){
 $('#openCup span').textContent=cup&&cup.champion===null?'POKRAČOVAT V TURNAJI':'TURNAJ'
}
modeName();
$('#openCup').onclick=()=>{
 if($('#start').disabled)return;
 quick={...options(),selected:[...selected],rule};
 if(cup)showHub();else setupCup()
};
function exitCup(){
 if($('#start').disabled||phase!=='menu')return;
 cupMatch=null;
 if(quick){
  selected.splice(0,2,...quick.selected);
  ({rule,level,rain,wind,ice,surface,roof,ballIndex}=quick);
  quick=null;cards();displayBall();settings()
 }
 lobby.hidden=true;$('#menu').hidden=false;modeName();$('#openCup').focus({preventScroll:true})
}
function rulesCup(){
 show('Pravidla turnaje','<div class="cupRules"><p>Vyber si jednu legendu. Odehraješ své zápasy, ostatní dohrají počítačoví soupeři. Délka je stejná pro celý turnaj. Při remíze vyhrává první, kdo dá gól v prodloužení.</p><p><strong>Skupiny</strong> · Ve čtyřčlenné skupině hraje každý s každým jednou. Výhra má hodnotu 3 bodů. Postupují první dva. Rozhodují body, rozdíl skóre, vstřelené góly, při shodě dvou hráčů vzájemný zápas a nakonec pořadí při losu.</p><p><strong>Play-off</strong> · Od osmifinále do semifinále hraješ podle volby jeden zápas nebo dvojzápas. U dvojzápasu se sčítá skóre. Při shodě součtu rozhodne samostatný zlatý gól o postup. Do skóre odvety se už nezapočítá. Finále se hraje jednou.</p><p>Výsledky se ukládají po zápase v tomto prohlížeči. Rozehraný zápas se po zavření spustí znovu.</p></div>')
}
function shell(title,body,foot){
 $('#menu').hidden=true;lobby.hidden=false;
 lobby.innerHTML='<div class="cupTop"><button id="cupHome"><svg><use href="#house"/></svg> Menu</button><div>'+trophy+title+'</div><button id="cupHelp">Pravidla</button></div>'+
  '<div class="cupBody">'+body+'</div><div class="cupFoot">'+foot+'</div>';
 $('#cupHome').onclick=exitCup;$('#cupHelp').onclick=rulesCup
}
function setupCup(){
 Scenery.select(quick.surface);
 setupPlayer=quick.selected[0];seconds=quick.rule<0?-quick.rule:60;
 const opts=quick;let legs=cup?.options.legs??2;
 const weather=[opts.wind?'Vítr':'',opts.rain?(opts.ice?'Sníh':'Déšť'):''].filter(Boolean).join(' + ')||'Jasno';
 shell('Turnaj',
 '<div class="cupPanel hero"><div class="eyebrow">Tvoje legenda</div><button id="cupPick"></button></div>'+
 '<div class="cupPanel setup"><div class="eyebrow">32 legend · 8 skupin · 1 vítěz</div><div class="cupTitle">Délka zápasu</div>'+
 '<div class="times">'+Cup.durations.map(n=>'<button data-sec="'+n+'">'+duration(n)+'</button>').join('')+'</div>'+
 '<div class="cupTitle">Play-off</div><div class="times"><button data-legs="1">1 zápas</button><button data-legs="2">2 zápasy s odvetou</button></div>'+
 '<div class="sudden">Finále vždy na 1 zápas · Při remíze zlatý gól.</div><button class="cupAction" id="drawCup">'+trophy+'Rozlosovat turnaj</button></div>',
 'Nastavení z menu &nbsp; · &nbsp; '+levels[opts.level]+' &nbsp; · &nbsp; '+surfaces[opts.surface][0]+' · Strop: '+roofs[opts.roof][0]+' · '+weather+' &nbsp; · &nbsp; '+ballTypes[opts.ballIndex].name);
 const portrait=()=>$('#cupPick').innerHTML=face(setupPlayer)+'<div>'+names[setupPlayer]+'<small>'+countries[setupPlayer]+' · #'+squad[setupPlayer].number+' · Změnit hráče</small></div>';
 portrait();
 $('#cupPick').onclick=()=>picker('Tvoje legenda',setupPlayer,id=>{setupPlayer=id;portrait()});
 function choose(n){
  seconds=n;
  all('[data-sec]').forEach(btn=>btn.setAttribute('aria-pressed',+btn.dataset.sec===n))
 }
 function setLegs(n){
  legs=n;
  all('[data-legs]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.legs===legs))
 }
 setLegs(legs);
 all('[data-legs]').forEach(b=>b.onclick=()=>setLegs(+b.dataset.legs));
 choose(seconds);
 all('[data-sec]').forEach(btn=>btn.onclick=()=>choose(+btn.dataset.sec));
 $('#drawCup').onclick=()=>{
  cup=Cup.create(setupPlayer,seconds,{level:opts.level,wind:opts.wind,rain:opts.rain,ballIndex:opts.ballIndex,legs,ice:opts.ice,surface:opts.surface,roof:opts.roof},null,cup?groupOf(cup):-1);
  saveCup();showHub();beep(540,.15,860)
 }
}
function newCup(){
 if(cupMatch)return;
 if(cup.champion!==null){setupCup();return}
 show('Začít nový turnaj?','<p>Novým losováním nahradíš rozehraný turnaj.</p><button id="resetCup">Nastavit nový</button><button id="keep" class="secondary">Zpět</button>');
 $('#resetCup').onclick=()=>{dialog.close();setupCup()};
 $('#keep').onclick=()=>dialog.close()
}
function badge(id){
 return '<div class="badge">'+face(id)+'<span>'+short[id]+'</span></div>'
}
function showHub(){
 Scenery.select(valid(surfaces,cup.options.surface,cup.options.ice?'ice':'grass'));
 modeName();groupTab=groupOf(cup);stageTab=cup.stage;
 const m=Cup.mine(cup),me=cup.me;
 const saved=canSave?'Uloženo v tomto prohlížeči':'Ukládání není dostupné';
 const hero=m?
  '<div class="eyebrow">'+roundTitle(cup)+'</div><div class="pair">'+badge(me)+'<strong>VS</strong>'+badge(other(m,me))+'</div>'+
  '<div class="meta">'+(m.first?'První zápas &nbsp; '+fmt(pairScore(m.first,me)):duration(cup.seconds)+' &nbsp; · &nbsp; '+levels[cup.options.level]+' obtížnost')+'</div>'+
  '<button class="cupAction" id="playCup">Hrát zápas</button>':
  '<div class="eyebrow">'+(cup.champion===me?'Pohár je tvůj!':'Vítěz turnaje')+'</div><div class="winner">'+badge(cup.champion)+trophy+'</div>'+
  '<div class="meta">'+outcome()+'</div><button id="another" class="cupAction">Nový turnaj</button>';
 shell('Turnaj','<div class="cupPanel fixture">'+hero+'</div><div class="cupPanel chart"><nav id="rounds"></nav><div id="board"></div></div>',
 '<div>'+saved+' &nbsp; · &nbsp; '+duration(cup.seconds)+' · '+surfaces[valid(surfaces,cup.options.surface,cup.options.ice?'ice':'grass')][0]+' · Strop: '+roofs[valid(roofs,cup.options.roof,'flat')][0]+' · Play-off '+cup.options.legs+'×</div><button id="history">Moje zápasy</button>'+(m?'<button id="newCup">Nový turnaj</button>':''));
 $('#history').onclick=historyCup;
 if(m){
  $('#newCup').onclick=newCup;
  $('#playCup').onclick=async()=>{
   if(cupMatch||$('#start').disabled)return;
   $('#playCup').disabled=true;
   cupMatch=m;selected[0]=me;selected[1]=other(m,me);
   ({level,wind,rain,ice,ballIndex}=cup.options);rule=-cup.seconds;
   surface=valid(surfaces,cup.options.surface,ice?'ice':'grass');
   ice=surface==='ice';
   roof=valid(roofs,cup.options.roof,'flat');
   await begin();
   if(phase==='menu'){cupMatch=null;$('#playCup').disabled=false}
  }
 }else $('#another').onclick=newCup;
 renderBoard()
}
function outcome(){
 const n=cup.history.filter(list=>Cup.mine(cup,list)).length;
 if(cup.me===cup.champion)return 'Vítězství ve finále';
 if(cup.options.legs===1)return ['Konec ve skupině','Konec v osmifinále','Konec ve čtvrtfinále','Konec v semifinále','Druhé místo'][n-3];
 return ({3:'Konec ve skupině',5:'Konec v osmifinále',7:'Konec ve čtvrtfinále',9:'Konec v semifinále',10:'Druhé místo'})[n]
}
function renderBoard(){
 $('#rounds').innerHTML=Cup.rounds.map((title,i)=>'<button data-stage="'+i+'" '+(i>cup.stage?'disabled':'')+' aria-pressed="'+(i===stageTab)+'">'+title+'</button>').join('');
 all('[data-stage]').forEach(b=>b.onclick=()=>{stageTab=+b.dataset.stage;renderBoard()});
 if(stageTab===0)renderGroup();else renderBracket()
}
function renderGroup(){
 const rows=Cup.table(cup,groupTab);
 $('#board').innerHTML='<div class="groups">'+letters.split('').map((l,i)=>'<button data-group="'+i+'" class="'+(groupOf(cup)===i?'own':'')+'" aria-pressed="'+(i===groupTab)+'">'+l+'</button>').join('')+'</div>'+
 '<table><thead><tr><th>Hráč</th><th>Z</th><th>V</th><th>Skóre</th><th>Body</th></tr></thead><tbody>'+
 rows.map((r,i)=>'<tr class="'+(r.id===cup.me?'mine ':'')+(i<2?'topTwo':'')+'"><td><div>'+(i+1)+'. '+playerName(r.id)+'</div></td><td>'+r.played+'</td><td>'+r.wins+'</td><td>'+r.gf+' : '+r.ga+'</td><td>'+r.wins*3+'</td></tr>').join('')+
 '</tbody></table><div class="groupFoot"><div>Postupují první dva</div><button id="details">Zápasy skupiny '+letters[groupTab]+'</button></div>';
 all('[data-group]').forEach(b=>b.onclick=()=>{groupTab=+b.dataset.group;renderGroup()});
 $('#details').onclick=()=>{
  const listing=[0,1,2].map(day=>(cup.history[day]||Cup.schedule({...cup,stage:0,day,champion:null})).filter(m=>m.group===groupTab).map(m=>matchRow(m,day+1+'. kolo')).join('')).join('');
  show('Skupina '+letters[groupTab],listing+legend())
 }
}
function matchRow(m,caption,first=m.a){
 const suffix=m.extra!=null?' · Postup zlatým gólem – '+short[m.extra]:'';
 return '<div class="resultRow"><div>'+caption+suffix+'</div><div>'+short[first]+'</div><div>'+(m.x==null?'–':fmt(pairScore(m,first))+(m.golden?' *':''))+'</div><div>'+short[other(m,first)]+'</div></div>'
}
function legend(){return '<div class="note">* Rozhodl zlatý gól.</div>'}
function historyCup(){
 const list=cup.history.flatMap((batch,i)=>{
  const m=Cup.mine(cup,batch);
  return m?[matchRow(m,i<3?'Skupina · '+(i+1)+'. kolo':cup.options.legs===1?Cup.rounds[i-2]:i===9?'Finále':Cup.rounds[1+Math.floor((i-3)/2)]+(i%2?' · 1. zápas':' · Odveta'),cup.me)]:[]
 });
 show('Moje zápasy',list.length?list.join('')+legend():'<p>První zápas tě teprve čeká.</p>')
}
function renderBracket(){
 const start=3+(stageTab-1)*cup.options.legs,final=stageTab===4;
 const first=cup.history[start]||Cup.schedule(cup);
 const single=cup.options.legs===1;
 const second=final||single?null:cup.history[start+1];
 const pair=(a,b)=>a==null?'–':a+':'+b;
 if(final){
  const m=first[0];
  $('#board').innerHTML='<div class="final"><div class="eyebrow">Finále</div><div class="pair">'+badge(m.a)+'<strong>'+(m.x==null?'VS':fmt([m.x,m.y]))+'</strong>'+badge(m.b)+'</div><div class="meta">'+(m.golden?'Rozhodl zlatý gól':m.x==null?'Jediný zápas o titul':'Konečný výsledek')+'</div></div>';return
 }
 $('#board').innerHTML='<div class="bracketTitle"><div>'+Cup.rounds[stageTab]+'</div><div>'+(single?'Jeden zápas':'1. zápas · Odveta · Celkem')+'</div></div><div class="bracket round'+stageTab+'">'+first.map((m,i)=>{
  const ret=second?.[i],winner=single?m.winner:ret?.winner;
  const total=ret?pair(m.x+ret.x,m.y+ret.y):'–';
  const player=id=>stageTab>1?playerName(id):short[id];
  return '<div class="tie '+([m.a,m.b].includes(cup.me)?'mine':'')+'"><div class="'+(winner===m.a?'won':'')+'">'+player(m.a)+'</div><div class="tieScores '+(single?'solo':'')+'"><div>'+pair(m.x,m.y)+(m.golden?'*':'')+'</div><div>'+pair(ret?.x,ret?.y)+(ret?.golden?'*':'')+'</div><div>'+total+(ret?.extra!=null?'†':'')+'</div></div><div class="'+(winner===m.b?'won':'')+'">'+player(m.b)+'</div></div>'
 }).join('')+'</div><div class="key">* Zlatý gól'+(single?'':' &nbsp; · &nbsp; † Zlatý gól o postup')+'</div>';
}
function completeCupMatch(decider){
 phase='end';clear();
 const me=cup.me,wasStage=cup.stage,second=cupMatch.first,prior=roundTitle(cup);
 const played=Cup.submit(cup,score[0],score[1],gameGolden,decider);
 saveCup();
 const through=wasStage!==cup.stage&&Cup.mine(cup);
 const title=cup.champion===me?'Vyhrál jsi turnaj!':cup.champion!==null?outcome():through?'Postup!':score[0]>score[1]?'Vítězství!':'Prohra';
 const sum=second?'Celkem '+fmt(pairScore(second,me).map((v,i)=>v+score[i])):'';
 const extra=decider!==null?' · Zlatý gól o postup – '+short[decider]:'';
 const info=cup.champion===null?'Dále · '+roundTitle(cup):'Vítěz turnaje · '+names[cup.champion];
 show(title,matchRow(played,prior,me)+'<div class="recap">'+sum+extra+'</div>'+(gameGolden?legend():'')+'<p>'+info+'</p><button id="hub">Přehled turnaje</button>');
 $('#hub').onclick=home
}
