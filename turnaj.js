'use strict';
// All fixtures retain the same orientation in the return leg. A separate
// deciding goal affects qualification only, never the second leg's score.
const Cup=(()=>{
 const durations=[30,60,120,180,300];
 const rounds=['Skupiny','Osmifinále','Čtvrtfinále','Semifinále','Finále'];
 const fixtures=[[[0,1],[2,3]],[[0,2],[3,1]],[[0,3],[1,2]]];
 function draw(me,last){
  const ids=Array.from({length:squad.length},(_,i)=>i);
  for(let i=ids.length-1;i;i--){
   const j=Math.floor(Math.random()*(i+1));
   [ids[i],ids[j]]=[ids[j],ids[i]]
  }
  let i=ids.indexOf(me);
  if(i>=32){
   const j=Math.floor(Math.random()*32);
   [ids[i],ids[j]]=[ids[j],ids[i]];i=j
  }
  ids.length=32;
  if((i>>2)===last){
   let j=Math.floor(Math.random()*28);
   if(j>=last*4)j+=4;
   [ids[i],ids[j]]=[ids[j],ids[i]]
  }
  return ids
 }
 function create(me,seconds,options,ids=null,last=-1){
  ids??=draw(me,last);
  options={legs:2,ice:false,...options};
  if(![1,2].includes(options.legs)||typeof options.ice!=='boolean')throw Error('Chybné nastavení');
  const groups=Array.from({length:8},(_,g)=>ids.slice(g*4,g*4+4));
  return {me,seconds,options,groups,stage:0,day:0,history:[],pairs:[],champion:null}
 }
 function table(t,g){
  const stats=t.groups[g].map(id=>({id,played:0,wins:0,gf:0,ga:0}));
  const row=id=>stats.find(r=>r.id===id);
  const duels=t.history.slice(0,3).flat().filter(m=>m.group===g);
  for(const match of duels){
   const {a,b,x,y}=match,l=row(a),r=row(b);
   l.played++;r.played++;l.gf+=x;l.ga+=y;r.gf+=y;r.ga+=x;
   (x>y?l:r).wins++
  }
  const tieSize=s=>stats.filter(r=>s.wins===r.wins&&s.gf===r.gf&&s.ga===r.ga).length;
  return stats.slice().sort((a,b)=>{
   const diff=b.wins-a.wins||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf;
   if(diff)return diff;
   const duel=tieSize(a)===2&&duels.find(m=>[m.a,m.b].includes(a.id)&&[m.a,m.b].includes(b.id));
   return duel?(duel.winner===a.id?-1:1):t.groups[g].indexOf(a.id)-t.groups[g].indexOf(b.id)
  })
 }
 function schedule(t){
  if(t.champion!==null)return [];
  if(!t.stage)return t.groups.flatMap((ids,group)=>fixtures[t.day].map(([i,j])=>({a:ids[i],b:ids[j],group})));
  return t.pairs.map(([a,b],i)=>({a,b,first:t.day?t.history.at(-1)[i]:null}))
 }
 function mine(t,list=schedule(t)){return list.find(m=>m.a===t.me||m.b===t.me)}
 function nextGoal(m,x,y){
  if(x===y)return 'game';
  if(m.first&&m.first.x+x===m.first.y+y)return 'total';
  return ''
 }
 function result(m,x,y,golden=false,extra=null){
  if(!Number.isInteger(x)||!Number.isInteger(y)||Math.min(x,y)<0||x===y||
    (golden&&Math.abs(x-y)!==1))throw Error('Chybné skóre');
  const diff=x-y+(m.first?m.first.x-m.first.y:0);
  if(!diff?extra!==m.a&&extra!==m.b:extra!==null)throw Error('Chybné rozhodnutí dvojzápasu');
  return {a:m.a,b:m.b,group:m.group,x,y,golden,extra,winner:diff>0?m.a:diff<0?m.b:extra}
 }
 function simulate(t,m){
  const goals=()=>{
   let n=0;
   for(let i=0;i<t.seconds;i++)if(Math.random()<.056)n++;
   return n
  };
  let x=goals(),y=goals(),golden=x===y;
  if(golden){if(Math.random()<.5)x++;else y++}
  const extra=nextGoal(m,x,y)==='total'?(Math.random()<.5?m.a:m.b):null;
  return result(m,x,y,golden,extra)
 }
 function advance(t,results){
  t.history.push(results);
  if(!t.stage){
   if(++t.day<3)return;
   const top=t.groups.map((_,g)=>table(t,g).slice(0,2).map(r=>r.id));
   // Winners and runners-up from one group can only meet in the final.
   t.pairs=[0,2,4,6,1,3,5,7].map(i=>[top[i][0],top[i^1][1]]);
   t.stage=1;t.day=0
  }else if(t.stage===4)t.champion=results[0].winner;
  else if(t.options.legs===2&&!t.day)t.day=1;
  else{
   t.pairs=[];
   for(let i=0;i<results.length;i+=2)t.pairs.push([results[i].winner,results[i+1].winner]);
   t.stage++;t.day=0
  }
 }
 function submit(t,left,right,golden,decider=null){
  const list=schedule(t),m=mine(t,list);
  if(!m)throw Error('Žádný další zápas');
  const [x,y]=m.a===t.me?[left,right]:[right,left];
  const played=result(m,x,y,golden,decider);
  advance(t,list.map(p=>p===m?played:simulate(t,p)));
  while(t.champion===null&&!mine(t))advance(t,schedule(t).map(p=>simulate(t,p)));
  return played
 }
 function restore(data){
  const {me,seconds,options:o,groups,history}=JSON.parse(data);
  const ids=groups.flat();
  if(!ids.includes(me)||ids.length!==32||new Set(ids).size!==32||
    !ids.every(n=>Number.isInteger(n)&&n>=0&&n<squad.length)||!durations.includes(seconds)||
    ![0,1,2].includes(o.level)||![0,1,2,3].includes(o.ballIndex)||
    typeof o.rain!=='boolean'||typeof o.wind!=='boolean'||!Array.isArray(history)||history.length>10)
   throw Error('Neplatné nastavení');
  const t=create(me,seconds,o,ids);
  for(const batch of history){
   const list=schedule(t);
   if(!list.length||batch.length!==list.length)throw Error('Neplatné kolo');
   advance(t,list.map((m,i)=>{
    const {x,y,golden,extra}=batch[i];
    return result(m,x,y,!!golden,extra)
   }))
  }
  if(t.champion===null&&!mine(t))throw Error('Neúplný turnaj');
  return t
 }
 return {durations,rounds,create,table,schedule,mine,nextGoal,submit,restore}
})();
if(typeof module!=='undefined')module.exports=Cup;
