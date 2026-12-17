// A cut is ordered by the side and horizontal location of its boundary.
// Exposed legs are represented by new boundary vertices in the saved graph.
function cutSelection(){
 const ids=sel.filter(i=>node(i)&&node(i).t!=='p')
 if(!ids.length)throw Error('まとめるパーツを選んでください。')
 const nodes=ids.map(i=>node(i)),b=bounds(nodes)
 const boundary=[]
 for(const id of ids)for(const e of incident(id)){
  const j=other(e,id)
  if(ids.includes(j))continue
  const p=node(id),q=node(j),s=box(p)?socket(p,portAt(e,id)):p
  const top=box(p)?portSide(p,portAt(e,id)):e.k==='cup'?false:e.k==='cap'?true:q.y<b.cy
  boundary.push({e,id,top,x:s.x*.35+q.x*.65})
 }
 const ins=boundary.filter(x=>!x.top).length,outs=boundary.length-ins
 if(!boundary.length||Math.max(ins,outs)>4)throw Error('境界の入力・出力を各4本以内、計1本以上にしてください。')
 boundary.sort((a,b)=>a.top-b.top||a.x-b.x||a.e.i-b.e.i)
 const q=!!boundary[0].e.q
 const types=boundary.map(x=>!!x.e.q)
 const graph=empty('部分図')
 graph.n=clone(nodes);graph.e=clone(g.e.filter(e=>ids.includes(e.u)||ids.includes(e.v)))
 const ports=[]
 for(const {e,id,top,x} of boundary){
  const i=++uid
  graph.n.push({t:'p',i,x,y:top?b.y-118:b.y+b.h+118,a:0})
  mapEnd(edge(e.i,graph),other(e,id),i)
  ports.push(i)
 }
 const spec={graph,ports,q,ins,outs,types}
 return {ids,b,boundary,spec}
}
function bundleValues(spec){
 if(reason(spec.graph))return null
 return amplitudes(spec.graph,spec.ports)
}
function groupSelection(cut,title){
 const {ids,b,boundary,spec}=cut
 const tensor=bundleValues(spec)
 const n=makeBox('custom',b.cx,b.cy,{title,bundle:spec,ins:spec.ins,outs:spec.outs,q:spec.q,tensor},false)
 for(let i=0;i<boundary.length;i++){
  const {e,id}=boundary[i];mapEnd(e,id,n.i,i)
 }
 ids.forEach(i=>morph[i]=n.i)
 remove(...ids);sel=[n.i]
}
function expandBundle(n){
 const {graph,ports}=n.bundle
 validate(graph)
 const ns=graph.n.filter(m=>m.t!=='p'),b=bounds(ns),map={}
 for(const src of ns){
  const i=add(src.t,0,0)
  const m=node(i)
  Object.assign(m,clone(src),{i,x:n.x+(n.tr!==n.conj?-1:1)*(src.x-b.cx),y:n.y+(n.tr?-1:1)*(src.y-b.cy)})
  if(box(m)){m.tr=m.tr!==n.tr;m.conj=m.conj!==n.conj}
  else if(n.conj){m.a=norm(-m.a);m.sym=negative(m.sym)}
  map[src.i]=i;morph[i]=n.i
 }
 const es=sockets(n)
 for(const e of graph.e){
  const u=map[e.u],v=map[e.v]
  if(u&&v)wire(u,v,e.up,e.vp,e.q,n.tr?(e.k==='cup'?'cap':e.k==='cap'?'cup':e.k):e.k,e.h)
  else mapEnd(es[ports.indexOf(u?e.v:e.u)],n.i,u||v,u?e.up:e.vp)
 }
 remove(n.i);sel=Object.values(map);suggest()
}
let savedCut
function equivalentCut(cut,assume=false){
 const x=cut.spec,y=savedCut
 if(!y||y.ins!==x.ins||y.outs!==x.outs||y.q!==x.q||JSON.stringify(y.types)!==JSON.stringify(x.types))throw Error('記録した部分図と端子数・線種が異なります。')
 if(assume){
  groupSelection(cut,'仮定')
  const n=selectedBox();n.bundle=clone(savedCut);expandBundle(n)
  return
 }
 const a=bundleValues(x),b=bundleValues(y)
 if(!a||!b)throw Error('置換には文字への代入とボックスの行列が必要です。')
 let ratio
 for(let i=0;i<a.length;i++){
  const [x,y]=b[i],d=x*x+y*y
  if(d>1e-18){
   ratio=[(a[i][0]*x+a[i][1]*y)/d,(a[i][1]*x-a[i][0]*y)/d];break
  }
 }
 const [r,s]=ratio||[1,0]
 if(!a.every(([x,y],j)=>Math.hypot(x-r*b[j][0]+s*b[j][1],y-r*b[j][1]-s*b[j][0])<1e-9)||Math.hypot(r,s)<1e-12)throw Error('定数倍を除いても値が違うため、置換できません。')
 groupSelection(cut,'置換')
 const n=selectedBox()
 n.bundle=clone(savedCut);expandBundle(n)
 mult(Math.hypot(r,s),Math.atan2(s,r)/pi)
}
function multiplyByPower(k){mult(2**(k/2))}
function probability(d,ports){
 const values=amplitudes(d,ports)
 if(!ports.length)return values[0][0]
 if(!d.e.some(e=>e.q))return values.reduce((a,[x,y])=>a+x*x+y*y,0)
 let sum=0
 for(let j=0;j<values.length;j++){
  let r=j,diagonal=true
  for(const i of ports.slice().reverse()){
   if(incident(i,d)[0].q){if((r&3)===1||(r&3)===2)diagonal=false;r>>=2}
   else r>>=1
  }
  if(diagonal)sum+=values[j][0]
 }
 return sum
}
function normalizeDiagram(){
 const why=reason(g)
 if(why)throw Error(why)
 const ps=endpoints()
 if(!ps.length)throw Error('状態またはテストの自由な脚が必要です。')
 const value=probability(g,ps)
 if(!(value>1e-14))throw Error('値が 0 の状態は正規化できません。')
 mult(1/(g.e.some(e=>e.q)?value:Math.sqrt(value)))
}
function reduceNumber(){
 if(endpoints().length||reason(g))throw Error(reason(g)||'すべての端点を閉じてください。')
 const [r,i]=amplitudes(g,[])[0]
 g.s=[Math.hypot(r,i),norm(Math.atan2(i,r)/pi)]
 if(g.s[0]<1e-13)g.s=[0,0]
 g.n=[];g.e=[];sel=[]
}
function discardEnds(){
 const ps=sel.filter(i=>node(i)?.t==='p')
 const ids=ps.length?ps:endpoints()
 if(!ids.length)throw Error('自由な端点がありません。')
 sel=ids.map(i=>{
  const n=node(i),e=incident(i)[0]
  const d=makeBox('discard',n.x,n.y,{q:!!e.q},false)
  mapEnd(e,i,d.i,0);remove(i);morph[d.i]=i;return d.i
 })
 const trace=matches('trace',0).find(seq=>seq.some(i=>sel.includes(i)))
 if(trace){sel=trace;active='trace';variant=0}
 else suggest()
}
function attachBlank(e){
 const a=node(e.u),b=node(e.v)
 const m=edgePoint(e,.5),d=Math.max(1,dist(a,b))
 const p=add('p',m.x+28*(a.x-b.x)/d,m.y+28*(a.y-b.y)/d)
 const q=add('p',2*m.x-node(p).x,2*m.y-node(p).y)
 wire(a.i,p,e.up,undefined,e.q);wire(q,b.i,undefined,e.vp,e.q)
 remove(e.i);sel=[p,q]
}
function pushNetwork(){
 const ids=sel.filter(i=>spider(node(i)))
 if(!ids.length)throw Error('色変換するスパイダーを選択してください。')
 const ends=g.e.filter(e=>ids.includes(e.u)!==ids.includes(e.v))
 for(const i of ids)node(i).t=opposite(node(i).t)
 for(const e of ends){
  if(!edge(e.i))continue
  const i=ids.includes(e.u)?e.u:e.v,j=other(e,i)
  if(node(j).t==='h')splicePath([j])
  else morph[insert(e,['h'])[0]]=i
 }
 sel=ids
}
function angleErase(){
 const n=selectedBox()
 if(!n||!angled(n)||!n.q||!sockets(n).some(e=>{const m=node(other(e,n.i));return (mixed(m)||m.op==='dephase'||m.op==='keep')&&m.basis===n.basis}))throw Error('同色の測定・符号化につながった量子スパイダーを選んでください。')
 n.a=0;delete n.sym
}
function makeLeak(n){
 if(n.op==='noise')return noiseCup(n)
 if(n.op!=='dephase')throw Error('二重線のノイズ、位相消去、または複数行列のボックスを選んでください。')
 const e=sockets(n)[1],c=makeBox('SP',n.x,n.y+58,{basis:n.basis,outs:2},false)
 const d=makeBox('discard',n.x+105,n.y-75,{},false)
 mapEnd(sockets(n)[0],n.i,c.i,0);mapEnd(e,n.i,c.i,1)
 attach(c,2,d,0);remove(n.i);morph[c.i]=n.i;morph[d.i]=n.i;sel=[c.i,d.i]
}
// A sum of effects, or a single effect, factors through a measurement.
// The classical test accepts the same bit string in the same port order.
function measurementTest(n){
 if(n.tr||(!isOutcome(n)&&!isSum(n)))throw Error('転置していないテストかテストの和を選択してください。')
 const es=sockets(n)
 if(n.q){
  const y=n.y
  n.q=false;n.y-=64
  es.forEach((e,p)=>{
   const m=makeBox('measure',n.x+(p-(n.ins-1)/2)*120,y+34,{basis:n.basis},false)
   mapEnd(e,n.i,m.i,0);attach(m,1,n,p);morph[m.i]=n.i
  })
 }else{
  const ms=es.map(e=>node(other(e,n.i)))
  if(ms.some(m=>m.op!=='measure'||m.tr||m.basis!==ms[0].basis))throw Error('すべての入力に同じ基底の測定をつないでください。')
  n.q=true;n.basis=ms[0].basis;n.y+=64
  ms.forEach((m,p)=>{mapEnd(sockets(m)[0],m.i,n.i,p);morph[m.i]=n.i;remove(m.i)})
 }
 sel=[n.i];suggest()
}
function noiseCup(n){
 if(!n.q||n.tr||n.op!=='noise')throw Error('二重線のノイズを選択してください。')
 const p=makeBox('SP',n.x,n.y+54,{ins:0,outs:2},false)
 const d=makeBox('discard',n.x+117,n.y-65,{},false)
 mapEnd(sockets(n)[0],n.i,p.i,0);attach(p,1,d,0)
 remove(n.i);morph[p.i]=morph[d.i]=n.i;sel=[p.i,d.i]
}
function classicalCopy(n){
 if(n.q||n.tr||n.op!=='COPY')throw Error('単線の COPY を選択してください。')
 const [a,b,c]=sockets(n)
 const d=[b,c].find(e=>node(other(e,n.i)).op==='discard')
 if(!d)throw Error('コピーした出力の片方に破棄をつないでください。')
 const i=other(d,n.i),e=through(a,n.i,d===b?c:b,n.i)
 remove(i,n.i);sel=e?[e]:[]
}
// Expose the two three-legged green vertices in a disguised square.
// The phase remains entirely on the dangling leg.
function revealSquare(){
 const left=g.n.find(n=>n.t==='g'&&phaseZero(n)&&degree(n.i)===4&&neighbors(n.i).filter(i=>node(i).t==='p').length===2)
 const pair=left?neighbors(left.i).filter(i=>isTri(i)&&node(i).t==='r'):[]
 const right=pair.length===2&&g.n.find(n=>n.t==='g'&&degree(n.i)===2&&same(neighbors(n.i),pair))
 if(!right)throw Error('先に左の緑2点を融合してください。')
 const {x,y}=left,x2=right.x,y2=right.y
 split(left.i,0,idsOf(incident(left.i).filter(e=>node(other(e,left.i)).t==='p')),1)
 Object.assign(node(sel[1]),{x,y});Object.assign(left,{x:x+74,y})
 split(right.i,0,[],1)
 Object.assign(node(sel[1]),{x:x2+115,y:y2});Object.assign(right,{x:x2,y:y2})
 sel=matches('square',0).find(seq=>seq.includes(left.i)&&seq.includes(right.i))
 if(!sel)throw Error('四角形が見つかりません。')
 active='square';variant=0
}
