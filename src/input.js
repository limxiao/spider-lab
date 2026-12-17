function point(e){
 const r=canvas.getBoundingClientRect()
 return {x:(e.clientX-r.x-view.x)/view.z,y:(e.clientY-r.y-view.y)/view.z}
}
function grid(p,off=false){
 const f=v=>!snap||off?v:Math.round(v/11)*11
 return {x:f(p.x),y:f(p.y)}
}
const nearest=(p,omit=[],radius=34)=>g.n.filter(n=>!fixed(n)&&!omit.includes(n.i)&&dist(p,n)<(n.t==='p'?Math.max(19,14/view.z):radius)).sort((a,b)=>dist(p,a)-dist(p,b))[0]
function edgeAt(p){
 for(const e of g.e)for(let i=1;i<30;i++)if(dist(p,edgePoint(e,i/30))<15)return e
}
function addPart(t,p,on){
 if(t in addOns)return createAdvanced(t,p)
 if(t in extraParts)return addExtra(t,p)
 change('パーツを追加',()=>{
  tool='select';wireStart=null
  let {x,y}=grid(p)
  const e=on||edgeAt(p)
  if(['g','r','h'].includes(t)){
   const end=nearest(p,[])
   if(end?.t==='p'){
    end.t=t;sel=[end.i]
    if(t==='h')leg(end.i,end.x,end.y+(node(neighbors(end.i)[0]).y>=end.y?-110:110))
   }else if(e)insert(e,[t],[],p)
   else {
    const id=add(t,x,y);sel=[id]
    if(t==='h'){leg(id,x,y-110);leg(id,x,y+110)}
   }
  }else if(t==='wire')sel=[join(add('p',x,y-99),add('p',x,y+99))]
  else {
   const yy=y+(t==='cup'?-44:44)
   sel=[join(add('p',x-77,yy),add('p',x+77,yy),t,88)]
  }
  suggest()
 })
 main.classList.remove('left')
}
function freeSpace(t){
 const a=centerArea(),c={x:(a.cx-view.x)/view.z,y:(a.cy-view.y)/view.z}
 for(let r=0;r<9;r++)for(let i=0;i<Math.max(1,8*r);i++){
  const p={x:c.x+r*110*Math.cos(i*pi/(4*r||1)),y:c.y+r*110*Math.sin(i*pi/(4*r||1))}
  if(Math.abs(p.x-c.x)*view.z>a.w/2||Math.abs(p.y-c.y)*view.z>a.h/2)continue
  if(!g.n.some(n=>dist(n,p)<90)&&!edgeAt(p))return p
 }
 return c
}
function erase(ids){
 if(!ids.length)return
 change('削除',()=>{
  // Cutting an H leg creates an open end, keeping H two-legged.
  for(const e of [...g.e])if(ids.includes(e.i)||ids.includes(e.u)||ids.includes(e.v)){
   for(const id of [e.u,e.v]){
    const n=node(id)
    if(fixed(n)&&!ids.includes(id)){
     newEnd(e,id)
    }
   }
   remove(e.i)
  }
  remove(...ids);remove(...idsOf(g.n.filter(n=>n.t==='p'&&!degree(n.i))))
  sel=[]
 },true)
}
function selectedGraph(){
 const ids=new Set(sel.filter(i=>node(i)))
 for(const id of sel){
  const e=edge(id);if(e){ids.add(e.u);ids.add(e.v)}
 }
 for(const id of [...ids])for(const j of neighbors(id))if(node(j).t==='p')ids.add(j)
 return [...ids]
}
function duplicate(double=false){
 if(double&&g.e.some(e=>e.q)){toast('すでに二重線があります。先に単線に展開してください。');return}
 change(double?'二重化':'複製',()=>{
  const ids=double?idsOf(g.n):selectedGraph()
  if(!ids.length)return
  const b=bounds(ids.map(i=>node(i))),map={}
  for(const id of ids){
   const n=node(id),i=add(n.t,double?2*b.x-100-n.x:n.x+88,n.y+(double?0:55),double?-n.a:n.a)
   map[id]=i;morph[i]=id;node(i).zero=n.zero
   node(i).sym=double?negative(n.sym):n.sym?.slice()
   if(box(n))Object.assign(node(i),clone(n),{i,x:node(i).x,y:node(i).y,conj:double?!n.conj:n.conj})
  }
  for(const e of [...g.e]){
   const a=map[e.u],b=map[e.v]
   if(a&&b)wire(a,b,e.up,e.vp,e.q,e.k,e.h)
   else if(a||b){
    const q=node(a?e.v:e.u)
    wire(a||b,add('p',q.x+88,q.y+55),a?e.up:e.vp,undefined,e.q,e.k,e.h)
   }
  }
  if(double){mult(g.s[0],-g.s[1]);fit(1)}
  sel=ids.filter(id=>node(id).t!=='p'||sel.includes(id)).map(id=>map[id])
  if(!sel.length)sel=Object.values(map)
 },true)
}
function flip(axis){
 change(axis==='both'?'180° 回転':'反転',()=>{
  const ids=selectedGraph(),{cx,cy}=bounds(ids.map(i=>node(i)))
  for(const i of ids){
   const n=node(i)
   if(axis!=='v')n.x=2*cx-n.x
   if(axis!=='h')n.y=2*cy-n.y
   if(axis!=='both'&&!box(n)){n.a=norm(-n.a);n.sym=negative(n.sym)}
   if(box(n)){
    if(processBox(n)&&axis!=='h')throw Error('先に測定を分解するか、二重線を展開してください。')
    if(axis!=='h')n.tr=!n.tr
    if(axis!=='both')n.conj=!n.conj
    if(n.tr&&(n.op==='discard'||n.op==='noise'||mixed(n))){
     if(mixed(n)){
      sockets(n).forEach(e=>setPort(e,i,1-portAt(e,i)))
      n.op=n.op==='measure'?'encode':'measure'
     }else{
      n.op=n.op==='noise'?'discard':'noise';[n.ins,n.outs]=[n.outs,n.ins]
     }
     n.tr=false;n.conj=false
    }
   }
  }
  if(axis!=='h')for(const e of g.e)if(ids.includes(e.u)&&ids.includes(e.v))e.k=e.k==='cup'?'cap':e.k==='cap'?'cup':e.k
  if(axis!=='both'&&ids.length===g.n.length)g.s[1]=norm(-g.s[1])
  suggest()
 },true)
}
function wirePoint(start,to,off){
 const dest=nearest(to)
 if(dest)return dest
 const p=grid(to,off)
 if(!off&&snap){
  if(Math.abs(start.x-p.x)<Math.max(25,Math.abs(start.y-p.y)*.28))p.x=start.x
  else if(Math.abs(start.y-p.y)<25)p.y=start.y
 }
 return p
}
function connect(from,to,k=''){
 if(from.i&&from.i===to.i||dist(from,to)<18)return
 change('接続',()=>{
  const a=node(from.i),b=node(to.i)
  if(a?.t==='p'&&b?.t==='p'){
   const ea=incident(a.i)[0],eb=incident(b.i)[0]
   if(!!ea.q!==!!eb.q)throw Error('線の種類が異なります。測定 M または符号化 E を使ってください。')
   if(ea===eb){remove(a.i,b.i);mult(ea.q?4:2);sel=[];return}
   const x=other(ea,a.i),y=other(eb,b.i)
   const turn=[ea.k,eb.k].filter(k=>k==='cup'||k==='cap')
   const shape=turn.length===2&&turn[0]!==turn[1]?'snake':turn[0]||k
   remove(a.i,b.i)
   if(x===y&&box(node(x))){
    const h=node(x),p=portAt(ea,x),q=portAt(eb,x)
    const b=makeBox('I',h.x+boxWidth(h)/2+100,h.y,{q:!!ea.q},false)
    const link=(port,v)=>attach(h,port,b,v,portSide(h,port)?'cap':'cup',84)
    link(p,+portSide(h,p));link(q,1-+portSide(h,p));sel=[b.i]
   }else sel=x===y?[x]:[wire(x,y,portAt(ea,x),portAt(eb,y),ea.q,shape,Math.max(ea.h,eb.h)).i]
   if(x===y&&node(x).t==='h'){remove(x);mult(0);sel=[]}
  }else if(a?.t==='p'||b?.t==='p'){
   const [p,q]=a?.t==='p'?[a,to]:[b,from]
   const e=incident(p.i)[0]
   if(q.i){
    if(other(e,p.i)===q.i){remove(p.i);sel=[q.i]}
    else{replace(e,p.i,q.i);remove(p.i);sel=[e.i]}
   }else{p.x=q.x;p.y=q.y;sel=[e.i]}
  }else {
   const u=a?.i||add('p',from.x,from.y),v=b?.i||add('p',to.x,to.y)
   sel=[join(u,v,k)]
   if(a&&b&&matches('fuse',0).some(s=>same(s,[u,v])))sel=[u,v]
  }
  if(sel.length===1&&edge(sel[0])){
   const linked=edge(sel[0])
   for(const r of ['cancel','channel','trace','slide']){
    const seq=matches(r,0).find(s=>s.includes(linked.u)&&s.includes(linked.v))
    if(seq){sel=seq;active=r;variant=0;return}
   }
  }
  suggest()
 },false)
}
function action(act,button) {
 const [a,arg]=act.split(':')
 if(a!=='cancel'&&!modal.open)modal.classList.remove('big')
 if(!['tool','unit','snap'].includes(a))wireStart=null
 switch(a){
 case 'experiment':case 'outcome':case 'ops':case 'run':case 'book':case 'lesson':case 'dismiss':case 'guide':studyAction(a,arg);break
 case 'circuit':case 'czoom':case 'cprev':case 'cnext':case 'cstep':case 'capply':case 'csvg':case 'cunit':case 'cqasm':circuitAction(a,arg);break
 case 'theme':toggleTheme();break
 case 'palette':advancedPalette=arg==='advanced';boxPalette=arg==='boxes';render();break
 case 'category':{
  const more=arg==='boxes'
  const keys=Object.keys(rules).filter(k=>(k in chapterRules)===more)
  const r=keys.find(k=>matches(k,0).some(arr=>same(arr)))||keys.find(k=>matches(k,0).length)||keys[0]
  choose(r);break
 }
 case 'substitute':modal.close();substitute();break
 case 'library':modal.close();showSamples(arg);break
 case 'cancel':modal.close();break
 case 'preset':{
  const inp=modal.querySelector('[name=angle]');inp.value=fmt(+arg);inp.dispatchEvent(new Event('input'));break
 }
 case 'left':case 'right':main.classList.remove('guide');main.classList.toggle(a);main.classList.remove(a==='left'?'right':'left');break
 case 'samples':showSamples();break
 case 'sample':
  modal.close()
  change('例題',()=>{sample(+arg);advancedPalette=false;boxPalette=+arg>=20;tool='select';fit(1)})
  main.classList.remove('left','right')
  break
 case 'new':
  change('新規作成',()=>{g=empty('無題の図式');sel=[];active=boxPalette?'bend':'fuse';variant=0;tool='select';fit(1)})
  main.classList.remove('left','right');toast('新しい図式を作成しました');break
 case 'rename':dialog('図式の名前',field('名前','name',g.name,'required maxlength="64"'),d=>{g.name=d.get('name').trim()||'無題の図式';saveLocal();render()});modal.querySelector('input').select();break
 case 'save':menu(button,[['json','FileJson','図式を保存（JSON）'],['svg','Image','画像を保存（SVG）'],['load','FolderOpen','図式を開く（JSON）'],['scalar','Sigma','係数を編集'],['double','Layers','図全体を二重化']]);break
 case 'json':download(JSON.stringify({diagram:g,degrees},null,2),'application/json','json');break
 case 'svg':exportSVG();break
 case 'load':$('#file').click();break
 case 'value':showValue();break
 case 'help':help();break
 case 'unit':degrees=arg==='deg';saveLocal();render();break
 case 'snap':snap=!snap;saveLocal();render();break
 case 'tool':setTool(arg);break
 case 'undo':step();break
 case 'redo':step(true);break
 case 'fit':fit();render();break
 case 'actual':zoom(1);break
 case 'plus':zoom(view.z+.1);break
 case 'minus':zoom(view.z-.1);break
 case 'speed':menu(button,[.25,.5,1,1.5,2].map(v=>['rate:'+v,v===speed?'Check':'Gauge',v+'×']));break
 case 'rate':speed=+arg;saveLocal();render();break
 case 'replay':if(past.length){const last=past.at(-1);animate(last.before.g,last.map)}break
 case 'rule':choose(arg);break
 case 'find':choose(active,variant);break
 case 'next':choose(active,variant,true);break
 case 'apply':apply();break
 case 'clear':sel=[];setTool('select');main.classList.remove('left','right');break
 case 'edit':edit();break
 case 'more':menu(button,[['flip:v','FlipVertical2','上下反転'],['flip:h','FlipHorizontal2','左右反転'],['flip:both','RotateCw','180° 回転'],['all','SquareDashedMousePointer','すべて選択'],['double','Layers','図全体を二重化'],['scalar','Sigma','係数を編集']]);break
 case 'all':sel=idsOf(g.n);suggest();render();break
 case 'double':if(g.n.length)duplicate(true);break
 case 'flip':flip(arg);break
 case 'duplicate':duplicate();break
 case 'delete':erase([...sel]);break
 case 'scalar':
  dialog('図全体の係数',field('絶対値','value',g.s[0],'required type="number" step="any" min="0"')+phaseField(g.s[1],'偏角')+'<p>図に掛ける複素数の係数です。確率そのものではありません。第6章の二重化では絶対値の2乗になります。</p>',d=>{
   const a=readAngle(d,g.s[1]);change('係数',()=>{g.s=[+d.get('value'),a]})
  });break
 }
}
$('#file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{
  const data=JSON.parse(await f.text()),doc=validate(data.diagram)
  change('読込',()=>{g=doc;sel=[];boxPalette=g.n.some(box)||g.e.some(e=>e.q);active=boxPalette?'bend':'fuse';variant=0;degrees=!!data.degrees;tool='select';fit(1)})
 }catch{toast('図式ファイルを読み込めませんでした')}
 e.target.value=''
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-action]')
 if(button){
  popup.hidden=true
  action(button.dataset.action,button)
 }else if(e.target===modal)modal.close()
})
document.addEventListener('change',e=>{
 if(e.target.closest('#lesson select'))openLesson(g.lesson.id,{...g.lesson.opt,[e.target.name]:Number(e.target.value)},true)
 if(e.target.id==='rulemode')choose(active,+e.target.value)})
let ttTimer
function hideTip(){clearTimeout(ttTimer);$('#tooltip').hidden=true}
document.addEventListener('pointerover',e=>{
 hideTip()
 const b=e.target.closest('[data-tip]')
 if(b&&!drag&&e.pointerType==='mouse')ttTimer=setTimeout(()=>{
  if(!b.isConnected||!b.matches(':hover'))return
  const t=$('#tooltip'),r=b.getBoundingClientRect()
  t.textContent=b.dataset.tip;t.hidden=false
  t.style.left=clamp(r.x+(r.width-t.offsetWidth)/2,6,innerWidth-t.offsetWidth-6)+'px'
  t.style.top=(r.bottom+44>innerHeight?r.top-40:r.bottom+8)+'px'
 },600)
})
document.addEventListener('pointerout',hideTip)
let lastTap={time:0}
document.addEventListener('pointerdown',e=>{
 hideTip()
 if(!popup.contains(e.target))popup.hidden=true
 if(modal.open||drag||e.button>1)return
 const part=e.target.closest('[data-part]')?.dataset.part,p=point(e)
 if(!part&&!canvas.contains(e.target))return
 e.preventDefault()
 cancelAnimationFrame(animation)
 const start={start:p,at:p,x:e.clientX,y:e.clientY,before:snapshot(),id:e.pointerId}
 const id=+e.target.closest('[data-id]')?.dataset.id,handle=+e.target.closest('[data-handle]')?.dataset.handle
 const multi=e.shiftKey||e.ctrlKey||e.metaKey
 if(part){
  const ghost=document.createElement('div')
  ghost.id='ghost';ghost.innerHTML=partIcon(part);document.body.append(ghost)
  drag={...start,type:'part',part,ghost}
 }else if(main.matches('.left,.right,.guide')&&innerWidth<=980){
  main.classList.remove('left','right','guide');return
 }else if(spaceDown||tool==='pan'||e.button===1){
  drag={...start,type:'pan',vx:view.x,vy:view.y};canvas.style.cursor='grabbing'
 }else if(tool==='erase'){if(id)erase([id]);return}
 else if(tool==='wire'){
  if(fixed(node(id))){toast('ボックスの丸い端点に接続してください');return}
  const first=!wireStart
  if(first)wireStart=node(id)?{...node(id)}:grid(p,e.altKey)
  drag={...start,type:'wire',first}
 }else if(handle){drag={...start,type:'height',handle}}
 else if(id){
  const hold=sel.includes(id)
  if(multi)sel=hold?sel.filter(i=>i!==id):[...sel.filter(i=>!!node(i)===!!node(id)),id]
  else if(!hold)sel=[id]
  let moving=sel.filter(i=>node(i))
  if(edge(id))moving=[edge(id).u,edge(id).v].filter(i=>node(i).t==='p')
  if(box(node(id)))moving=[...new Set([...moving,...moving.filter(i=>box(node(i))).flatMap(i=>neighbors(i).filter(j=>node(j).t==='p'))])]
  drag={...start,type:'move',key:id,moving,multi}
  draw()
 }else{
  if(!multi)sel=[]
  drag={...start,type:'box',base:[...sel]};draw()
 }
 if(drag)document.body.setPointerCapture(e.pointerId)
})
document.addEventListener('pointermove',e=>{
 const p=point(e),d=drag
 if(!d){
  if(wireStart){wireStart.at=wirePoint(wireStart,p,e.altKey);draw()}
  return
 }
 if(e.pointerId!==d.id)return
 d.at=p
 if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>4)d.moved=true
 if(!d.moved)return
 const off=e.altKey||!snap
 if(d.type==='part'){
  d.ghost.style.cssText='display:flex;left:'+e.clientX+'px;top:'+e.clientY+'px';return
 }else if(d.type==='pan'){
  view.x=d.vx+e.clientX-d.x;view.y=d.vy+e.clientY-d.y
 }else if(d.type==='wire'){
  wireStart.at=wirePoint(wireStart,p,off);wireStart.k=e.altKey?'tilt':'';d.over=wireStart.at.i
 }else if(d.type==='height'){
  const ed=edge(d.handle),ys=[node(ed.u).y,node(ed.v).y]
  ed.h=clamp(ed.k==='cup'?p.y-Math.max(...ys):Math.min(...ys)-p.y,25,1000)
 }else if(d.type==='move'){
  for(const i of d.moving){
   const orig=node(i,d.before.g),n=node(i)
   const to={x:orig.x+p.x-d.start.x,y:orig.y+p.y-d.start.y}
   Object.assign(n,grid(to,off||d.moving.length>1))
   if(d.moving.length!==1)continue
   const con=incident(i),single=con[0],q=single?node(other(single,i)):null
   if(n.t==='p'){
    const target=nearest(to,[i,q.i])
    d.over=target?.i
    if(target){n.x=target.x;n.y=target.y;continue}
    if(['cup','cap'].includes(single.k)){
     n.y=q.y
     if(Math.abs(n.x-q.x)<55)n.x=q.x+55*(orig.x>q.x?1:-1)
     continue
    }
   }
   if(!off){
    const peers=con.filter(e=>e.k!=='tilt').map(e=>{const m=node(other(e,i));return box(m)?socket(m,portAt(e,m.i)):m})
    const aligned=peers.filter(a=>Math.abs(a.x-to.x)<Math.max(18,Math.abs(a.y-to.y)*.16)).sort((a,b)=>Math.abs(a.x-to.x)-Math.abs(b.x-to.x))[0]
    if(aligned)n.x=aligned.x
    const level=peers.find(a=>Math.abs(a.y-to.y)<14)
    if(level)n.y=level.y
   }
  }
 }
 draw()
})
document.addEventListener('pointerup',e=>{
 const d=drag;if(!d||d.id!==e.pointerId)return
 drag=null;canvas.style.cursor=''
 if(d.type==='part'){
  d.ghost.remove()
  if(d.moved&&e.clientY<canvas.getBoundingClientRect().top)return
  const pos=d.moved?point(e):freeSpace(d.part)
  addPart(d.part,pos);return
 }
 if(d.type==='wire'){
  if(!d.first||d.moved){
   const q=wirePoint(wireStart,point(e),e.altKey),p=wireStart;wireStart=null
   connect(p,q,e.altKey?'tilt':'')
  }
 }else if(d.type==='box'){
  const b=bounds([d.start,d.at])
  if(d.moved)sel=[...new Set([...d.base,...idsOf(g.n.filter(n=>n.x>=b.x&&n.x<=b.x+b.w&&n.y>=b.y&&n.y<=b.y+b.h))])]
  suggest()
 }else if(d.type==='height'||d.type==='move'&&d.moved){
  if(d.over&&node(d.key)?.t==='p'){
   g=d.before.g;connect(node(d.key),node(d.over));return
  }
  suggest()
  if(JSON.stringify(d.before.g)!==JSON.stringify(g))commit(d.before,'移動')
 }else if(d.type==='move'){
  if(!d.multi)sel=[d.key]
  suggest()
  if(lastTap.id===d.key&&Date.now()-lastTap.time<400&&!d.multi){edit();lastTap={time:0}}
  else lastTap={id:d.key,time:Date.now()}
 }
 render()
})
function cancelDrag(){
 if(drag){drag.ghost?.remove();restore(drag.before);drag=null;canvas.style.cursor=''}
 wireStart=null;render()
}
document.addEventListener('pointercancel',cancelDrag)
canvas.addEventListener('wheel',e=>{
 e.preventDefault()
 if(!drag)zoom(view.z*Math.exp(-e.deltaY*.0015),e.clientX,e.clientY-canvas.getBoundingClientRect().y)
},{passive:false})
document.addEventListener('keydown',e=>{
 if(modal.open||e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return
 const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey
 if(k==='escape'){popup.hidden=true;cancelDrag();action('clear');return}
 if(drag)return
 if(k===' '){spaceDown=true;canvas.style.cursor='grab';e.preventDefault();return}
 const a=ctrl?({z:e.shiftKey?'redo':'undo',y:'redo',a:'all',d:'duplicate',s:'json'})[k]:({v:'tool:select',w:'tool:wire',e:'tool:erase',delete:'delete',backspace:'delete',f:'fit','+':'plus','-':'minus'})[k]
 if(a){e.preventDefault();action(a)}
})
document.addEventListener('keyup',e=>{if(e.key===' '){spaceDown=false;canvas.style.cursor=''}})
window.addEventListener('blur',()=>{spaceDown=false;if(drag)cancelDrag()})
window.addEventListener('resize',()=>{popup.hidden=true;fit(1);render()})
document.querySelectorAll('[data-i]').forEach(b=>b.innerHTML=icon(b.dataset.i,+b.dataset.size||19))
try{
 const data=JSON.parse(localStorage.getItem('spiderlab2'))
 if(!data)throw Error()
 validate(data.g);restore(data);snap=data.snap;degrees=data.degrees;speed=data.speed
}catch{sample(0)}
advancedPalette=g.n.some(n=>box(n)&&n.op in advanced);boxPalette=!advancedPalette&&active in chapterRules
fit(1);render()
