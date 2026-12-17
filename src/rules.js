const rules={
 fuse:['融合','2.1','同じ色のスパイダーをひとつに融合し、位相を足し合わせます。'],
 split:['分割','2.1','位相の和を保ちながら、脚を2つのスパイダーに振り分けます。'],
 plain:['ワイヤー化','2.1','位相が 0 で脚が2本のスパイダーを、1本のワイヤーに置き換えます。','曲線を伸ばす','位相 0 を挿入','数に変換'],
 chop:['脚の切断','2.1','異なる色を結ぶワイヤーは、2本ずつ取り除けます。','2本追加'],
 copy:['コピー','2.2','位相が 0 または π の1本脚を、異なる色の位相 0 の全出力にコピーします。','コピーを戻す'],
 color:['色変換','2.1','色を入れ替え、各脚の H を外すか、ない脚に H を追加します。','H の相殺','H を2つ挿入','H を分解','H にまとめる'],
 square:['四角形の変形','5.1','3本脚で位相 0 の4点を2点にまとめ、外側の脚を反対色につなぎます。','四角形に展開'],
 euler:['位相の色交換','5.3','色が交互に並ぶ3つの位相ゲートの色を交換し、作用が変わらない位相を求めます。']
}
const altDesc={
 plain:['','曲がったワイヤーを伸ばし、自由な端点を縦に揃えます。','ワイヤーの途中に、同じ働きをする2本脚のスパイダーを挿入します。','脚のないスパイダーを係数 1 + exp(iθ) に変換します。'],
 chop:['','選んだ異なる色の2点をワイヤー2本で結びます。'],
 copy:['','同色・同位相の1本脚を2つ以上選ぶと、逆向きにコピーをたどれます。'],
 color:['','連続する2つの H は元のワイヤーと同じです。','ワイヤーに連続した2つの H を挿入します。','H を位相 π/2 の緑・赤・緑の列に分解します。','位相がすべて π/2 またはすべて 3π/2 の交互の列を H にします。'],
 square:['','異なる色の3本脚を2つ選んで、四角形に展開します。']
}
Object.assign(rules,chapterRules)
Object.assign(altDesc,chapterDescriptions)
examples.push(...chapterExamples)
const neighbors=i=>[...new Set(incident(i).map(e=>other(e,i)))]
const degree=i=>incident(i).length
const isPair=(a,b)=>spider(node(b))&&node(a).t!==node(b).t
const isTri=i=>spider(node(i))&&phaseZero(node(i))&&degree(i)===3
const idsOf=arr=>arr.map(n=>n.i)
function connected(ids) {
 let seen=new Set([ids[0]])
 for(let i of seen)for(let j of neighbors(i))if(ids.includes(j))seen.add(j)
 return seen.size===ids.length
}
function matches(rule=active,v=variant) {
 if(rule in chapterRules)return chapterMatches(rule,v)
 const ns=g.n.filter(spider),ids=idsOf(ns),out=[]
 const singles=cond=>ns.filter(n=>cond(n.i,n)).map(n=>[n.i])
 const pairs=cond=>{
  for(const a of ids)for(const b of neighbors(a))if(a<b&&spider(node(b))&&cond(a,b))out.push([a,b])
  return out
 }
 switch(rule){
 case 'fuse':
  if(sel.length>2&&sel.every(i=>spider(node(i))&&node(i).t===node(sel[0]).t)&&connected(sel))out.push([...sel])
  return pairs((a,b)=>!isPair(a,b))
 case 'split':return singles(()=>true)
 case 'plain':
  if(v===3)return singles(i=>degree(i)===0&&!hasSym(node(i)))
  if(v)return g.e.filter(e=>v===2?!e.q:e.k&&e.k!=='tilt').map(e=>[e.i])
  return singles((i,n)=>phaseZero(n)&&degree(i)===2)
 case 'chop':
  if(v)return sel.length===2&&sel.every(i=>spider(node(i)))&&isPair(...sel)?[[...sel]]:[]
  return pairs((a,b)=>isPair(a,b)&&between(a,b).length>=2)
 case 'copy':
  if(v){
   if(sel.length>=2&&sel.every(i=>spider(node(i))&&node(i).t===node(sel[0]).t&&node(i).a===node(sel[0]).a&&!hasSym(node(i))&&[0,1].includes(node(i).a)&&degree(i)===1&&!sel.includes(neighbors(i)[0])))return [[...sel]]
   return []
  }
  for(const a of ids)if(degree(a)===1&&!hasSym(node(a))&&[0,1].includes(node(a).a)){
   const b=neighbors(a)[0]
   if(isPair(a,b)&&phaseZero(node(b)))out.push([a,b])
  }
  return out
 case 'color':
  if(!v)return singles(()=>true)
  if(v===1)return g.e.filter(e=>node(e.u).t==='h'&&node(e.v).t==='h').map(e=>[e.u,e.v])
  if(v===2)return g.e.filter(e=>!e.q).map(e=>[e.i])
  if(v===3)return g.n.filter(n=>n.t==='h').map(n=>[n.i])
  return matches('euler',0).filter(seq=>seq.every(i=>[.5,1.5].includes(node(i).a)&&node(i).a===node(seq[0]).a))
 case 'square':
  if(v)return pairs((a,b)=>isPair(a,b)&&isTri(a)&&isTri(b)&&between(a,b).length===1)
  for(const a of ids.filter(isTri)){
   const adj=neighbors(a).filter(b=>b>a&&isTri(b)&&isPair(a,b))
   for(const b of adj)for(const d of adj)if(b<d)for(const c of neighbors(b)){
    const path=[a,b,c,d]
    if(c>a&&isTri(c)&&isPair(b,c)&&neighbors(d).includes(c)&&path.every(i=>neighbors(i).filter(j=>path.includes(j)).length===2&&incident(i).filter(e=>path.includes(other(e,i))).length===2))out.push(path)
   }
  }return out
 case 'euler':
  for(const b of ids)if(!hasSym(node(b))&&degree(b)===2&&neighbors(b).length===2){
   const [a,c]=neighbors(b)
   if([a,c].every(i=>isPair(b,i)&&degree(i)===2&&!hasSym(node(i)))&&!between(a,c).length)out.push([a,b,c])
  }return out
 }
 return []
}
function same(arr,ids=sel){return arr.length===ids.length&&arr.every(i=>ids.includes(i))}
function target(){return matches().find(seq=>same(seq))}
function bestMatch(list){
 return list.sort((a,b)=>b.filter(i=>sel.includes(i)).length-a.filter(i=>sel.includes(i)).length)[0]
}
function suggest(){
 if(!sel.length||target())return
 for(const [r,v] of [['trace',0],['channel',0],['cancel',0],['slide',0],['tests',0],['tests',2],['tests',1],['decompose',0],['unpack',0],['fuse',0],['chop',0],['plain',0],['square',0],['copy',0],['euler',0],['color',1],['plain',1],['plain',2],['color',3],['plain',3],['color',0],['split',0],['square',1],['chop',1],['copy',1],['bend',0],['bend',1],['bend',2]]){
  if(matches(r,v).some(s=>same(s))){active=r;variant=v;return}
 }
}
function choose(rule,v=0,next=false) {
 active=rule;variant=v
 const list=matches(),index=list.findIndex(s=>same(s))
 const seq=next?list[(index+1)%list.length]:index>=0?list[index]:bestMatch(list)
 if(seq)sel=seq
 render()
}
let morph={}
function fuse(ids) {
 const [a,...rest]=ids,n=node(a)
 const sum=phaseSum(ids.map(i=>node(i).a))
 const {cx,cy}=bounds(ids.map(i=>node(i)))
 Object.assign(n,{sym:combineSym(ids.map(i=>node(i))),a:norm(sum),x:cx,y:cy})
 for(const e of [...g.e]){
  const u=ids.includes(e.u),v=ids.includes(e.v)
  if(u&&v)remove(e.i)
  else if(u)e.u=a
  else if(v)e.v=a
 }
 for(const i of rest)morph[i]=a
 remove(...rest);sel=[a]
}
function split(a,phase,legs,count,sym) {
 const n=node(a),b=add(n.t,n.x,n.y+64,phaseSum([n.a,-phase]))
 node(b).sym=combineSym([n,{sym:negative(sym)}]);n.sym=sym
 n.y-=64;n.a=phase
 for(const e of incident(a))if(legs.includes(e.i))replace(e,a,b)
 for(let i=0;i<count;i++)join(a,b)
 morph[b]=a;sel=[a,b]
}
function straighten(e){
 e.k=''
 let p=node(e.u),q=node(e.v)
 if(p.t==='p')p.x=q.x
 else if(q.t==='p')q.x=p.x
 if(dist(p,q)<50&&p.t==='p')p.y=q.y-120
 else if(dist(p,q)<50&&q.t==='p')q.y=p.y+120
}
function splicePath(ids) {
 const ends=[]
 for(const id of ids)for(const e of incident(id)){
  if(!ids.includes(other(e,id)))ends.push({e,id,out:other(e,id)})
 }
 remove(...ids)
 if(!ends.length){mult(2);sel=[];return}
 const [{out:a,e},{out:b,e:f}]=ends
 const ap=portAt(e,a),bp=portAt(f,b)
 if(a===b){if(node(a).t==='h'){remove(a);mult(0);sel=[]}else sel=[a];return}
 const p=node(a),q=node(b)
 const {cy}=bounds(ids.map(i=>priorNode(i)))
 const dy=cy>Math.max(p.y,q.y)?cy-Math.max(p.y,q.y):cy<Math.min(p.y,q.y)?cy-Math.min(p.y,q.y):0
 const kind=Math.abs(dy)>25&&Math.abs(p.x-q.x)>25?dy>0?'cup':'cap':''
 e.u=a;e.v=b;setPort(e,a,ap);setPort(e,b,bp);e.k=kind;e.h=clamp(Math.abs(dy),40,400);g.e.push(e);sel=[e.i]
}
function insert(e,types,angles=[],at) {
 const {u,v,vp}=e,arr=[u]
 for(let j=0;j<types.length;j++){
  const t=(j+1)/(types.length+1),p=at||edgePoint(e,t)
  arr.push(add(types[j],p.x,p.y,angles[j]||0))
 }
 arr.push(v)
 e.v=arr[1];delete e.vp;e.k=''
 for(let i=2;i<arr.length;i++)wire(arr[i-1],arr[i],undefined,i===arr.length-1?vp:undefined)
 sel=arr.slice(1,-1)
 return sel
}
function copyState(a,b) {
 const n=node(a),p=node(b),edges=incident(b).filter(e=>other(e,b)!==a)
 mult(2**((1-edges.length)/2))
 sel=[]
 for(const e of edges){
  const q=node(other(e,b)),m=mid(p,q,.36)
  const id=add(n.t,m.x,m.y,n.a)
  replace(e,b,id);sel.push(id);morph[id]=b
 }
 remove(a,b)
}
function undoCopy(ids) {
 const {cx,cy}=bounds(ids.map(i=>node(i))),n=node(ids[0]),b=add(opposite(n.t),cx,cy)
 let sign=0
 for(const id of ids){
  const e=incident(id)[0];sign+=cy-node(other(e,id)).y
  replace(e,id,b);morph[id]=b
 }
 const a=add(n.t,cx,cy+(sign>=0?126:-126),n.a)
 join(a,b);remove(...ids);sel=[a,b];mult(2**((ids.length-1)/2))
}
function changeColor(a) {
 const n=node(a);n.t=opposite(n.t)
 for(const e of [...incident(a)]){
  if(!edge(e.i))continue
  const b=other(e,a)
  if(node(b).t==='h')splicePath([b])
  else {const [id]=insert(e,['h']);morph[id]=a}
 }
 sel=[a]
}
function square([a,b,c,d]){
 const p=node(a),q=node(b),{cx,cy}=bounds([a,b,c,d].map(i=>node(i)))
 const ring=[a,b,c,d]
 for(const e of [...g.e]){
  const u=ring.includes(e.u),v=ring.includes(e.v)
  if(u&&v)remove(e.i)
  else if(u||v){
   const i=u?e.u:e.v
   replace(e,i,i===a||i===c?b:a)
  }
 }
 morph[c]=a;morph[d]=b;remove(c,d)
 p.x=cx-80;q.x=cx+80;p.y=q.y=cy
 join(a,b);sel=[a,b];mult(Math.SQRT1_2)
}
function expandSquare([a,b]){
 const p=node(a),q=node(b),{cx,cy}=bounds([p,q])
 remove(between(a,b)[0].i)
 const c=add(p.t,cx+90,cy+72),d=add(q.t,cx-90,cy+72)
 const left=incident(a).sort((u,v)=>node(other(u,a)).y-node(other(v,a)).y)
 const right=incident(b).sort((u,v)=>node(other(u,b)).y-node(other(v,b)).y)
 replace(left[0],a,b);replace(left[1],a,d);replace(right[0],b,a);replace(right[1],b,c)
 p.x=cx-90;q.x=cx+90;p.y=q.y=cy-72
 join(a,b);join(b,c);join(c,d);join(d,a)
 morph[c]=a;morph[d]=b;sel=[a,b,c,d];mult(Math.SQRT2)
}
// Quaternion coordinates of Rz(A) Rx(B) Rz(C) in the alternate Euler basis.
function eulerAngles(angles){
 const [a,b,c]=angles.map(x=>x*pi/2)
 const w=Math.cos(b)*Math.cos(a+c),z=Math.cos(b)*Math.sin(a+c)
 const x=Math.sin(b)*Math.cos(a-c),y=Math.sin(b)*Math.sin(a-c)
 const r=Math.hypot(w,x),s=Math.hypot(z,y)
 const sum=r<1e-14?0:Math.atan2(x,w),diff=s<1e-14?0:Math.atan2(-y,z)
 return [sum+diff,2*Math.atan2(s,r),sum-diff].map(t=>{
  const v=t/pi
  return Math.abs(v*16-Math.round(v*16))<1e-13?Math.round(v*16)/16:v
 })
}
function doRule(options={}) {
 const seq=target()
 if(!seq)return
 const [a,b,c]=seq,n=node(a),v=variant,r=active
 const name=v?rules[r][v+2]:rules[r][0]
 change(name,()=>{
  if(r in chapterRules)return doChapter(seq,r,v)
  switch(r){
  case 'fuse':fuse(seq);break
  case 'split':split(a,options.phase,options.legs,options.count,options.sym);break
  case 'plain':
   if(v===1)straighten(edge(a))
   else if(v===2)insert(edge(a),[options.color||'g'])
   else if(v===3){
    const f=Math.cos(n.a*pi/2);mult(n.a===1?0:2*Math.abs(f),n.a/2+(f<0?1:0));remove(a);sel=[]
   }else splicePath(seq)
   break
  case 'chop':if(v){join(a,b);join(a,b);mult(2)}else{remove(...idsOf(between(a,b).slice(-2)));mult(.5)}break
  case 'copy':if(v)undoCopy(seq);else copyState(a,b);break
  case 'square':if(v)expandSquare(seq);else square(seq);break
  case 'color':
   if(v===1)splicePath(seq)
   else if(v===2)insert(edge(a),['h','h'])
   else if(v===3){
    const edges=incident(a)
    n.t='r';n.a=.5
    const ids=edges.map(e=>{
     const q=node(other(e,a)),p=mid(n,q,Math.max(.5,Math.min(.88,80/dist(n,q))))
     return insert(e,['g'],[.5],p)[0]
    })
    sel=[ids[0],a,ids[1]];mult(1,-.25)
   }else if(v===4){
    mult(1,n.a===.5?.25:-.25)
    for(const i of [a,c]){
     for(const e of incident(i))if(other(e,i)!==b)replace(e,i,b)
     morph[i]=b
    }
    remove(a,c);node(b).t='h';node(b).a=0;sel=[b]
   }else changeColor(a)
   break
  case 'euler':{
   const input=seq.map(i=>node(i).a),output=eulerAngles(input)
   mult(1,input.reduce((s,x,i)=>s+x-output[i],0)/2)
   seq.forEach((id,i)=>{let p=node(id);p.a=norm(output[i]);p.t=opposite(p.t)})
   break
  }
  }
  if(r==='fuse'&&!matches('plain',0).some(s=>same(s))){
   const pair=matches('chop',0).find(s=>s.includes(a))
   if(pair){active='chop';variant=0;sel=pair}
  }else if(r==='chop'&&!v&&!target()){
   const pair=matches('chop',0).find(s=>s.includes(a)||s.includes(b))
   sel=pair||[a,b].filter(i=>degree(i)===2&&phaseZero(node(i))).slice(0,1)
  }
  if(r==='plain'&&!v&&matches('plain',0).length)sel=matches('plain',0)[0]
  if(r==='square'){active='square';variant=1-v}
  if(r==='color'&&v===3)variant=4
  if(r==='fuse'&&!target()&&sel.length===1&&!matches('plain',0).some(s=>same(s))){
   const more=matches('fuse',0)
   if(more.length)sel=bestMatch(more)
  }
  suggest()
 },true)
}
