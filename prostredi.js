'use strict';
// Vždy držíme jen plné pozadí právě zvolené arény. Miniatury jsou jeden malý pás.
const Scenery=(()=>{
 const files={
  grass:'stadion.webp',ice:'led.webp',mud:'bahno.webp',moon:'mesic.webp',
  sand:'pisek.webp',rubber:'guma.webp',water:'voda.webp'
 };
 const sky=new Image(),planets=new Image();
 const fauna=new Image();
 let shoal=[],nextFish=0,lastSea=-1,bag=[];
 function ocean(g,w,t){
  if(!fauna.naturalWidth)return;
  if(t<lastSea||lastSea<0){shoal=[];nextFish=t;bag=[]}
  lastSea=t;
  function spawn(big,initial){
   if(big&&!bag.length)bag=[3,4,5,6,7,8];
   const id=big?bag.splice(Math.floor(Math.random()*bag.length),1)[0]:Math.floor(Math.random()*3);
   const dir=Math.random()<.5?1:-1,size=[42,56,110,282,390,154,320,326,302][id]*(.83+Math.random()*.32)*Math.min(1,w/1200);
   const speed=(big?62:94)+Math.random()*44,phase=Math.random()*6.28;
   const lane=big?215+Math.random()*98:356+Math.random()*110;
   const n=big?1:2+Math.floor(Math.random()*4);
   for(let j=0;j<n;j++){
    const start=(initial?w*(big?.32:.54):-size*.6)-j*size*.86;
    shoal.push({id,dir,size:size*(j?(.67+Math.random()*.32):1),speed,phase:phase+j,y:lane+(j?Math.sin(j*4)*32:0),start,t})
   }
  }
  if(t>=nextFish){
   if(!shoal.some(f=>f.id>=3))spawn(true,!shoal.length);
   if(shoal.length<7)spawn(false,shoal.length===1&&nextFish===t);
   nextFish=t+4+Math.random()*3
  }
  for(let i=shoal.length-1;i>=0;i--){
   const f=shoal[i],a=t-f.t,z=f.size,u=f.start+a*f.speed;
   if(u>w+z){shoal.splice(i,1);continue}
   if(u<-z)continue;
   const beat=a*(f.id<3?2.7:1.04)+f.phase;
   g.save();
   g.translate(f.dir===1?u:w-u,f.y+Math.sin(beat)*10+Math.sin(a*.51)*9);
   g.scale(f.dir,1);g.rotate(.052*Math.cos(beat));
   g.globalAlpha=f.id<3?.69:.58;
   g.drawImage(fauna,418*(f.id%3)+2,418*Math.floor(f.id/3)+2,414,414,-z/2,-z/2,z,z);
   g.restore()
  }
 }
 let current='',plate=null;
 function select(key){
  if(current===key)return;
  current=key;lastSea=-1;
  if(key==='water'&&!fauna.hasAttribute('src'))fauna.src='more.png';
  plate=null;
  reset();
  sky.src=files[key];
  if(key==='moon'&&!planets.hasAttribute('src'))planets.src='planety.webp';
  document.body.style.setProperty('--scenery','url("'+files[key]+'")');
  document.body.dataset.scenery=key
 }
 async function prepare(key){
  select(key);
  await Promise.all([sky.decode(),key==='water'&&fauna.decode().catch(()=>{}),key==='moon'&&planets.decode()])
 }

 // The stadium image already contains a circle. Sample unpainted turf
 // from its outer quarter so every arena uses the same pitch geometry.
 function grass(g,w,h){
  const sw=sky.naturalWidth,sh=sky.naturalHeight;
  g.drawImage(sky,0,0,sw,sh*.7,0,0,w,525);
  for(let i=0;i<4;i++){
   g.save();g.translate((i+i%2)*w/4,0);g.scale(i%2?-1:1,1);
   g.drawImage(sky,0,sh*.7,sw*.247,sh*.30,0,524,w/4+.5,h-524);
   g.restore()
  }
 }
 // Statické vrstvy připravíme pouze při změně prostředí nebo velikosti okna.
 function landscape(g,w,h){
  const sw=sky.naturalWidth,sh=sky.naturalHeight;
  const sand=current==='sand';
  const crop=Math.max(.82,Math.min(sand ? .93 : 1,w/1500))*sw;
  const left=(sw-crop)*(sand ? .94 : .5);
  const top=Math.max(0,Math.min(sand ? .01 : .055,1-1500/w))*sh;
  const far=sh*.70;
  g.drawImage(sky,left,top,crop,far-top,0,0,w,525);
  g.drawImage(sky,left,far,crop,sh-far,0,524,w,h-524);
  const ice=current==='ice',night=current==='moon';
  const shade=g.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,night?'#00000000':'#03173124');
  shade.addColorStop(360/h,'#020d2100');
  shade.addColorStop(530/h,ice?'#9adfff1a':night?'#030a1b1a':'#05143232');
  shade.addColorStop(1,ice?'#15569330':'#03102e66');
  g.fillStyle=shade;g.fillRect(0,0,w,h);
 }
 // The two front posts are the projection anchors. Use one closed
 // outline and project all box corners through the same transform.
 function markings(g,w){
  const back=-79,front=91,lean=.48;
  const edge=y=>lineX-y*lean;
  const path=new Path2D();
  path.moveTo(edge(back),floor+back);
  path.lineTo(w-edge(back),floor+back);
  path.lineTo(w-edge(front),floor+front);
  path.lineTo(edge(front),floor+front);path.closePath();
  path.moveTo(w/2,floor+back);path.lineTo(w/2,floor+front);
  const rx=Math.min(137,w/2-lineX-266);
  path.moveTo(w/2+rx,floor);path.ellipse(w/2,floor,rx,42,0,0,Math.PI*2);
  path.moveTo(w/2+3,floor);path.ellipse(w/2,floor,3,1.8,0,0,Math.PI*2);
  for(const sign of [1,-1]){
   const box=new Path2D();
   for(const [x,y] of [[85,29],[188,54]]){
    box.moveTo(0,-y);box.lineTo(x,-y);box.lineTo(x,y);box.lineTo(0,y)
   }
   box.moveTo(188,-23);box.ellipse(188,0,37,23,0,-Math.PI/2,Math.PI/2);
   box.moveTo(141,0);box.arc(138,0,3,0,2*Math.PI);
   path.addPath(box,new DOMMatrix([sign,0,-lean*sign,1,sign===1?lineX:w-lineX,floor]))
  }
  // width, groove, sunlit edge, surface roughness
  const [width,dark,light,grain]={
   sand:[5.6,'#72411e','#ffe0a2',.78],mud:[5.8,'#372115','#f5d6ac',.92],
   water:[5.2,'#176388','#94fffa',.46],ice:[3.6,'#37658b','#efffff',.45],
   moon:[5,'#161c2b','#dfd8cc',.89],grass:[3.8,'#394d14','#f7ffdf',.57],
   rubber:[3.6,'#652e28','#ffe2ad',.26]
  }[current];
  const tile=document.createElement('canvas');tile.width=197;tile.height=89;
  const t=tile.getContext('2d');
  let seed=31;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  t.fillStyle=light;t.fillRect(0,0,197,89);
  t.globalCompositeOperation='destination-out';
  for(let i=0;i<3400;i++){
   t.globalAlpha=random()*grain;
   t.fillRect(random()*197,random()*89,1+random()*5,1+random()*1.7)
  }
  const pigment=g.createPattern(tile,'repeat');
  g.save();g.lineJoin='round';g.lineCap='butt';
  function stroke(offset,size,color,alpha,blend='source-over'){
   g.save();g.translate(0,offset);g.globalCompositeOperation=blend;
   g.strokeStyle=color;g.lineWidth=size;g.globalAlpha=alpha;g.stroke(path);g.restore()
  }
  if(current==='water'){
   // Refracted light over a shallow channel in the sea bed.
   stroke(0,9,dark,.31,'multiply');stroke(1,5,pigment,.52,'screen');
   stroke(-1,1.9,light,.36,'screen')
  }else if(current==='rubber'||current==='grass'){
   // Worn court paint. Keep the seams and grass visible through it.
   stroke(0,width,pigment,current==='grass'?.85:.66,'screen');
   stroke(0,width,light,.23,'overlay')
  }else{
   stroke(0,width+1,dark,.32,'multiply');
   stroke(-1.1,width*.62,dark,current==='sand'?.57:.39,'multiply');
   stroke(1.7,width*.62,pigment,current==='ice'?.6:.8,'screen');
   stroke(.8,1.1,pigment,.28)
  }
  g.restore()
 }
 function background(ctx,w,h,base){
  if(!plate||plate.width!==ctx.canvas.width||plate.height!==ctx.canvas.height||
    plate.logicalWidth!==w||plate.logicalHeight!==h){
   plate=document.createElement('canvas');
   plate.width=ctx.canvas.width;plate.height=ctx.canvas.height;
   plate.logicalWidth=w;plate.logicalHeight=h;
   const g=plate.getContext('2d',{alpha:false});
   g.scale(plate.width/w,plate.height/h);
   g.imageSmoothingQuality='high';
   if(current==='grass')grass(g,w,h,base);else landscape(g,w,h);
   markings(g,w)
  }
  ctx.save();ctx.resetTransform();ctx.drawImage(plate,0,0);ctx.restore()
 }
 // Pořadí polí atlasu: Merkur, Venuše, Země, Mars, Jupiter, Saturn, Uran, Neptun.
 // Úhlové velikosti jsou upravené pro čitelnost na telefonu. Jeden oběh trvá 32 s.
 const sizes=[102,137,156,111,200,226,147,143];
 function procession(g,w,t,ball,shaped,weather,pan){
  const cell=planets.naturalWidth/4;
  const step=t/4+3.05;
  // Skóre zůstává na mobilu u horního okraje, i když se hřiště posune.
  const high=shaped?309:Math.min(309,Math.max(weather?235:194,194+pan));
  for(let i=0;i<8;i++){
   const u=((step-i+8)%8)/3.45;
   if(u>=1)continue;
   const front=Math.sin(Math.PI*u);
   const x=w*(1.12*u-.06);
   const y=high+Math.max(17,269-high)*(1-front);
   const size=sizes[i]*(.78+.22*front)*(shaped ? .91 : 1);
   // Při průletu míče ztlumíme vzdálenou planetu, nikdy samotný míč.
   const d=Math.hypot(x-ball.x,y-ball.y);
   const clear=Math.max(.22,Math.min(1,(d-.36*size)/56));
   const fade=Math.min(1,u*10,(1-u)*10);
   g.globalAlpha=fade*clear*(.75+.23*front);
   g.drawImage(planets,(i%4)*cell,Math.floor(i/4)*cell,cell,cell,
      x-size/2,y-size/2,size,size)
  }
  g.globalAlpha=1
 }
 function bubbles(g,w,t){
  g.lineWidth=1.5;g.strokeStyle='#c2fbff78';
  for(let i=0;i<39;i++){
   const x=(i*371.67)%w+6*Math.sin(t+i),y=536-(i*137+t*(26+i%23))%560;
   const r=2+i%8;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();
   g.beginPath();g.arc(x,y,r*.69,3.8,4.7);g.stroke()
  }
 }
 // Drobné částice sledují balistickou dráhu od místa dopadu.
 // Nepoužívají náhodná čísla ze hry a nemají vliv na pohyb hráčů ani míče.
 const material={
  moon:[735,'#e1e9fa','#9caac3'],sand:[1710,'#ffecb3','#e5a84e'],
  mud:[1710,'#452116','#ae7348']
 };
 const impacts=[];
 function reset(){impacts.length=0}
 function land(u,t,speed){
  if(material[current]&&speed>185)
   impacts.push({u,t,force:Math.min(1,speed/530)})
 }
 function particles(g,w,t){
  const [gravity,light,dark]=material[current];
  for(let j=impacts.length-1;j>=0;j--){
   const hit=impacts[j],dt=t-hit.t;
   if(dt>=.7||dt<0){impacts.splice(j,1);continue}
   for(let i=0;i<16;i++){
    const lift=(90+(i*83)%130)*hit.force;
    const height=dt*(lift-.5*gravity*dt);
    if(height<=0)continue;
    const dir=i%2?1:-1;
    const x=hit.u*w+dir*(6+i%6+dt*(58+(i*47)%120)*hit.force);
    g.globalAlpha=.78*(1-dt*gravity/(2*lift));
    g.fillStyle=i%3?light:dark;
    g.beginPath();g.arc(x,600-height,1.3+(i%4)*.68,0,Math.PI*2);g.fill()
   }
  }
  g.globalAlpha=1
 }
 function paint(ctx,w,h,base,t,ball,shaped,weather,pan=0){
  background(ctx,w,h,base);
  if(current==='moon')procession(ctx,w,t,ball,shaped,weather,pan);
  if(current==='water'){ocean(ctx,w,t);bubbles(ctx,w,t)}
  if(impacts.length)particles(ctx,w,t)
 }
 return {select,prepare,paint,land,reset}
})();
