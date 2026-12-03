const $=s=>document.querySelector(s);
const COLORS=[['Red','#e63946'],['Orange','#f4802a'],['Yellow','#f7c948'],['Light Pink','#f8bbd0'],['Green','#4caf50'],['Pink','#f06292'],['Purple','#8e44ad'],['Blue','#3f7be0'],['White','#ffffff'],['Lavender','#c3a6f0']];
const MIN=500,API='/api/flowers',IMG='/api/image?id=',POLL=45e3;
const cv=$('#cv'),ctx=cv.getContext('2d',{willReadFrequently:true}),gd=$('#gd'),g=gd.getContext('2d');
cv.width=cv.height=gd.width=gd.height=480;
const comp=document.createElement('canvas');comp.width=comp.height=480;const cc=comp.getContext('2d',{willReadFrequently:true});
let tool='brush',color='#e63946',size=14,mode='outline',oi=0,drawing=false,last=null,flowers=[];
const rnd=(a,b)=>a+Math.random()*(b-a);
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),2400)}

/* interactive title letters */
function buildTitle(){$('#title').innerHTML=[...'Bloom Together'].map((c,i)=>c===' '?'<span class="sp"></span>':`<span class="ch${i>5?' hl':''}" style="--i:${i}" aria-hidden="true">${c}</span>`).join('')}
buildTitle();
/* button ripple */
document.addEventListener('pointerdown',e=>{const b=e.target.closest('.cta,.btn');if(!b||b.disabled)return;const r=b.getBoundingClientRect(),s=document.createElement('span');
 s.className='rip';s.style.left=e.clientX-r.left+'px';s.style.top=e.clientY-r.top+'px';b.append(s);setTimeout(()=>s.remove(),600)});

/* pages: welcome -> draw -> garden */
const PAGES={welcome:'#pw',draw:'#pd',garden:'#pg'};let gustDone=false;
function show(p){Object.keys(PAGES).forEach(k=>$(PAGES[k]).hidden=k!==p);scrollTo(0,0);buildTitle();if(p==='garden'&&!gustDone){gustDone=true;setTimeout(gust,2500)}}
function go(p){show(p);if(location.hash!=='#'+p)location.hash=p}
const cur=()=>{const h=location.hash.slice(1);return PAGES[h]?h:'welcome'};
addEventListener('hashchange',()=>show(cur()));
$('#w2d').onclick=()=>go('draw');
$('#w2g').onclick=$('#d2g').onclick=()=>go('garden');
$('#d2w').onclick=()=>go('welcome');
$('#g2d').onclick=()=>go('draw');

/* outlines */
function pet(n,len,wid,r0){for(let i=0;i<n;i++){g.save();g.translate(240,240);g.rotate(i*6.283/n);g.beginPath();g.ellipse(0,-(r0+len/2),wid/2,len/2,0,0,6.283);g.stroke();g.restore()}}
function ring(r,x=240,y=240){g.beginPath();g.arc(x,y,r,0,6.283);g.stroke()}
function pp(n,len,wid,off){for(let i=0;i<n;i++){g.save();g.translate(240,240);g.rotate(off+i*6.283/n);g.beginPath();g.moveTo(0,-14);g.quadraticCurveTo(wid,-len*.55,0,-len);g.quadraticCurveTo(-wid,-len*.55,0,-14);g.stroke();g.restore()}}
const OUTS=[['Daisy',()=>{pet(12,150,48,36);ring(38)}],['Bloom',()=>{pet(5,165,110,30);ring(36)}],['Sunflower',()=>{pet(20,105,34,68);ring(68);ring(48)}],
 ['Tulip',()=>{g.beginPath();g.moveTo(150,330);g.bezierCurveTo(115,230,125,130,165,90);g.lineTo(212,175);g.lineTo(240,70);g.lineTo(268,175);g.lineTo(315,90);g.bezierCurveTo(355,130,365,230,330,330);g.bezierCurveTo(300,385,180,385,150,330);g.stroke();
  g.beginPath();g.moveTo(212,175);g.quadraticCurveTo(200,260,225,372);g.moveTo(268,175);g.quadraticCurveTo(280,260,255,372);g.stroke()}],
 ['Cosmos',()=>{for(let i=0;i<8;i++){g.save();g.translate(240,240);g.rotate(i*.785);g.beginPath();g.moveTo(0,-20);g.bezierCurveTo(-55,-60,-52,-140,-34,-168);g.lineTo(-17,-158);g.lineTo(0,-172);g.lineTo(17,-158);g.lineTo(34,-168);g.bezierCurveTo(52,-140,55,-60,0,-20);g.stroke();g.restore()}ring(22)}],
 ['Cherry Blossom',()=>{for(let i=0;i<5;i++){g.save();g.translate(240,240);g.rotate(i*1.2566);g.beginPath();g.moveTo(0,-18);g.bezierCurveTo(-62,-50,-70,-135,-24,-158);g.lineTo(0,-138);g.lineTo(24,-158);g.bezierCurveTo(70,-135,62,-50,0,-18);g.stroke();g.restore()}ring(12);for(let i=0;i<8;i++){const a=i*.785,x=240+Math.sin(a)*48,y=240-Math.cos(a)*48;g.beginPath();g.moveTo(240+Math.sin(a)*12,240-Math.cos(a)*12);g.lineTo(x,y);g.stroke();ring(4,x,y)}}],
];
function outline(){g.clearRect(0,0,480,480);if(mode!=='outline')return;g.strokeStyle='#123F1Bdd';g.lineWidth=4;g.lineJoin=g.lineCap='round';OUTS[oi][1]()}
OUTS.forEach(([n],i)=>{const b=document.createElement('button');b.className='btn sm'+(i===0?' on':'');b.textContent=n;b.onclick=()=>{oi=i;document.querySelectorAll('#outs .btn').forEach(x=>x.classList.toggle('on',x===b));outline();updatePreview()};$('#outs').append(b)});
document.querySelectorAll('#modes .btn').forEach(b=>b.onclick=()=>{mode=b.dataset.m;document.querySelectorAll('#modes .btn').forEach(x=>x.classList.toggle('on',x===b));$('#outwrap').hidden=mode!=='outline';outline();updatePreview()});
outline();

/* tools */
COLORS.forEach(([n,c])=>{const b=document.createElement('button');b.className='sw'+(c===color?' on':'');b.style.background=c;b.title=n;b.setAttribute('aria-label',n);
 b.onclick=()=>{color=c;if(tool==='eraser')setTool('brush');document.querySelectorAll('.sw').forEach(x=>x.classList.toggle('on',x===b))};$('#swatches').append(b)});
function setTool(t){tool=t;document.querySelectorAll('.tool').forEach(b=>b.classList.toggle('on',b.dataset.tool===t))}
document.querySelectorAll('.tool').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
$('#size').oninput=e=>size=+e.target.value;
let hist=[],hi=-1;
function bState(){$('#undo').disabled=hi<=0;$('#redo').disabled=hi>=hist.length-1}
function snap(){hist=hist.slice(0,hi+1);hist.push(ctx.getImageData(0,0,480,480));if(hist.length>25)hist.shift();hi=hist.length-1;bState()}
function restore(){ctx.globalCompositeOperation='source-over';ctx.putImageData(hist[hi],0,0);updatePreview();bState()}
function undo(){if(hi>0){hi--;restore()}}
function redo(){if(hi<hist.length-1){hi++;restore()}}
$('#undo').onclick=undo;$('#redo').onclick=redo;
$('#clear').onclick=()=>{ctx.clearRect(0,0,480,480);snap();updatePreview()};
snap();
addEventListener('keydown',e=>{if($('#pd').hidden||!(e.ctrlKey||e.metaKey))return;const k=e.key.toLowerCase();if(k==='z'){e.preventDefault();e.shiftKey?redo():undo()}else if(k==='y'){e.preventDefault();redo()}});

/* drawing */
const pos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*480/r.width,(e.clientY-r.top)*480/r.height]};
function stroke(a,b){ctx.globalCompositeOperation=tool==='eraser'?'destination-out':'source-over';ctx.strokeStyle=color;ctx.lineCap=ctx.lineJoin='round';
 ctx.lineWidth=tool==='pencil'?Math.max(2,size*.3):tool==='eraser'?size*1.6:size*1.2;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0]+.01,b[1]);ctx.stroke()}
cv.addEventListener('pointerdown',e=>{drawing=true;cv.setPointerCapture(e.pointerId);last=pos(e);stroke(last,last)});
cv.addEventListener('pointermove',e=>{if(!drawing)return;const p=pos(e);stroke(last,p);last=p});
['pointerup','pointercancel'].forEach(t=>cv.addEventListener(t,()=>{if(drawing){drawing=false;snap();updatePreview()}}));

/* verify + export */
function inkCount(){const d=ctx.getImageData(0,0,480,480).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>20)n++;return n}
function exportHead(){
 cc.clearRect(0,0,480,480);cc.drawImage(cv,0,0);if(mode==='outline')cc.drawImage(gd,0,0);
 const d=cc.getImageData(0,0,480,480).data;let x0=480,y0=480,x1=-1,y1=-1;
 for(let y=0;y<480;y++)for(let x=0;x<480;x++)if(d[(y*480+x)*4+3]>20){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 if(x1<0)return null;
 const w=x1-x0+1,h=y1-y0+1,s=Math.max(w,h)+16,o=document.createElement('canvas'),m=Math.min(240,s);o.width=o.height=m;
 o.getContext('2d').drawImage(comp,x0,y0,w,h,(m-w*m/s)/2,(m-h*m/s)/2,w*m/s,h*m/s);return o.toDataURL('image/png')}
function updatePreview(){$('#plant').disabled=inkCount()<MIN}

/* garden */
const plants=$('#plants'),garden=$('#garden');
const HINT_EMPTY=$('#hint').textContent;
let gState='loading';
function updateCount(){
 $('#count').textContent=gState==='loading'?'…':flowers.length;
 const h=$('#hint');
 if(gState==='loading'){h.textContent='Gathering the garden… 🌱';h.hidden=false}
 else if(gState==='error'&&!flowers.length){h.textContent='The garden can’t be reached right now. Trying again… 🌧️';h.hidden=false}
 else{h.textContent=HINT_EMPTY;h.hidden=flowers.length>0}}
const srcOf=f=>IMG+encodeURIComponent(f.id);
async function api(opts){
 const r=await fetch(API,{cache:'no-store',...opts});let d=null;try{d=await r.json()}catch(e){}
 if(!r.ok){const e=new Error(d&&d.error||'Request failed');e.status=r.status;throw e}return d}
function spot(){let best=null,bd=-1;
 for(let i=0;i<300;i++){const r=Math.sqrt(Math.random())*.33,a=Math.random()*6.283,x=.5+r*Math.cos(a),y=.57+r*Math.sin(a),need=.13-i/300*.09;let md=9;
  for(const f of flowers)md=Math.min(md,Math.hypot(f.x-x,f.y-y));
  if(md>bd){bd=md;best={x,y}}if(md>=need)return{x,y}}
 return best}
function render(f,delay){
 const el=document.createElement('div');el.className='fl';el.dataset.id=f.id;
 el.style.cssText=`left:${f.x*100}%;top:${f.y*100}%;z-index:${Math.round(f.y*1000)};--k:${f.k};--sd:${f.sd}s;--dl:${delay}s;animation-delay:-${(f.sd*Math.random()).toFixed(2)}s`;
 el.innerHTML='<i class="mound"></i><i class="stem"></i><i class="leaf l"></i><i class="leaf r"></i>';
 const h=new Image();h.className='head';h.src=srcOf(f);h.alt='Flower';h.draggable=false;h.tabIndex=0;
 h.onclick=()=>details(f);h.onkeydown=e=>{if(e.key==='Enter')details(f)};el.append(h);plants.append(el)}
let planting=false;
async function plant(){
 if(planting)return;
 if(inkCount()<MIN){toast('Draw your flower first');return}
 const image=exportHead(),p=spot();
 if(!image){toast('Draw your flower first');return}
 const btn=$('#plant'),label=btn.textContent;
 planting=true;btn.disabled=true;btn.textContent='Planting… 🌱';
 try{
  const body={image,x:+p.x.toFixed(4),y:+p.y.toFixed(4),k:+rnd(11,16).toFixed(1),sd:+rnd(3.2,5.6).toFixed(1),kind:mode==='outline'?'outline':'own'};
  const d=await api({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const f=d.flower;
  if(!flowers.some(x=>x.id===f.id)){flowers.push(f);render(f,0)}
  gState='ready';updateCount();
  ctx.clearRect(0,0,480,480);snap();
  toast(d.duplicate?'That flower is already in the garden 🌸':'Flower planted 🌸');go('garden')
 }catch(e){
  toast(e.status?e.message:'Couldn’t plant your flower. Check your connection and try again.')
 }finally{planting=false;btn.textContent=label;updatePreview()}}
$('#plant').onclick=plant;

/* details */
const dlg=$('#dlg');
function details(f){dlg.innerHTML='<img alt="Flower">';dlg.querySelector('img').src=srcOf(f);dlg.onclick=()=>dlg.close();dlg.showModal()}

/* wind (once) */
let gt;function gust(){garden.classList.add('gust');clearTimeout(gt);gt=setTimeout(()=>garden.classList.remove('gust'),5000);
 for(let i=0;i<6;i++){const s=document.createElement('div');s.className='streak';s.style.cssText=`top:${rnd(15,85)}%;left:0;animation-delay:${i*.25}s`;garden.append(s);setTimeout(()=>s.remove(),3000)}}

/* grass + cotton grass */
const GP=[['#2f5a1f','#90AD2E'],['#3b6a24','#a9c24a'],['#245018','#7f9c26'],['#4a7a2c','#bdd3a7'],['#1d4a1c','#8fb04a']];
const tuft=(st,h,i)=>{const p=GP[i%5];return `<i class="tuft" style="${st};--h:${h};--sd:${rnd(2.5,5).toFixed(1)}s;--c1:${p[0]};--c2:${p[1]};animation-delay:-${rnd(0,4).toFixed(1)}s"><b></b></i>`};
(function(){let h='';
 for(let i=0;i<180;i++){const r=Math.sqrt(Math.random())*.4,a=Math.random()*6.283,x=.5+r*Math.cos(a),y=.56+r*Math.sin(a);h+=tuft(`left:${x*100}%;top:${y*100}%;z-index:${Math.round(y*1000)+(i%3?-5:5)}`,rnd(2.4,5.2).toFixed(1)+'cqw',i)}
 const dc=['#fff','#ffe9a8','#e8dcff'];
 for(let i=0;i<26;i++){const r=Math.sqrt(Math.random())*.38,a=Math.random()*6.283,x=.5+r*Math.cos(a),y=.56+r*Math.sin(a);h+=`<i class="dot" style="left:${x*100}%;top:${y*100}%;background:${dc[i%3]};z-index:${Math.round(y*1000)-8}"></i>`}
 garden.querySelector('.island').insertAdjacentHTML('afterend',h);
})();

/* map-style 360 drag */
let spin=0,tilt=0,vel=0,vt=0,dragX=null,dragY=0,raf=0;
const setSpin=v=>{spin=v;garden.style.setProperty('--spin',v+'deg')};
const setTilt=v=>{tilt=Math.max(10,Math.min(80,v));garden.style.setProperty('--tilt',tilt+'deg')};
garden.classList.add('d3');requestAnimationFrame(()=>requestAnimationFrame(()=>setTilt(52)));
function coast(){if(dragX!==null)return;if(Math.abs(vel)<.02&&Math.abs(vt)<.02){vel=vt=0;garden.classList.remove('drag');return}setSpin(spin+vel);setTilt(tilt+vt);vel*=.95;vt*=.95;raf=requestAnimationFrame(coast)}
garden.addEventListener('pointerdown',e=>{if(e.target.classList.contains('head'))return;cancelAnimationFrame(raf);dragX=e.clientX;dragY=e.clientY;vel=vt=0;garden.classList.add('drag');garden.setPointerCapture(e.pointerId)});
garden.addEventListener('pointermove',e=>{if(dragX===null)return;vel=(e.clientX-dragX)*.5;vt=(dragY-e.clientY)*.3;setSpin(spin+vel);setTilt(tilt+vt);dragX=e.clientX;dragY=e.clientY});
['pointerup','pointercancel'].forEach(t=>garden.addEventListener(t,()=>{if(dragX===null)return;dragX=null;coast()}));

/* load + stay in sync with the shared garden */
let syncing=false,retry;
async function sync(first){
 if(syncing)return;syncing=true;
 try{
  const d=await api();
  const ids=new Set(d.flowers.map(f=>f.id));
  flowers.filter(f=>!ids.has(f.id)).forEach(f=>plants.querySelector(`[data-id="${f.id}"]`)?.remove());
  flowers=flowers.filter(f=>ids.has(f.id));
  const have=new Set(flowers.map(f=>f.id));
  d.flowers.filter(f=>!have.has(f.id)).forEach((f,i)=>{flowers.push(f);render(f,first?Math.min(i*.25,3):0)});
  gState='ready';clearTimeout(retry);
 }catch(e){
  gState='error';clearTimeout(retry);retry=setTimeout(()=>sync(first&&!flowers.length),5e3);
 }finally{syncing=false;updateCount()}}
updateCount();updatePreview();show(cur());
sync(true);setInterval(()=>{if(!document.hidden)sync(false)},POLL);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync(false)});
