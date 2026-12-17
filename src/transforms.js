function sliding(n){
 return !processBox(n)&&!!allTurns(n)
}
function traceSequence(n){
 if(!isSure(n)||n.op==='discard'||isSum(n))return
 const ds=outer(n,true).map(e=>node(other(e,n.i)))
 if(ds.every(m=>m?.op==='discard'&&!m.tr))return [n.i,...idsOf(ds)]
}
function inversePair(n){
 if(!n.outs||!n.ins||!gates.includes(n.op)&&!(n.op==='custom'&&['unitary','iso'].includes(n.kind)))return
 if(n.branches||n.kind==='iso'&&n.tr||n.matrix&&!isIsometry(n))return
 const outs=outer(n,true)
 const m=node(other(outs[0],n.i))
 if(!box(m)||m.branches||m.op!==n.op||m.ins!==n.ins||m.outs!==n.outs||m.q!==n.q)return
 if(n.op==='custom'&&(m.title!==n.title||m.kind!==n.kind||JSON.stringify(m.matrix)!==JSON.stringify(n.matrix)))return
 const adj=n.tr!==m.tr&&n.conj!==m.conj
 const involution=['I','X','Z','H','SWAP','CNOT'].includes(n.op)&&n.tr===m.tr
 if(!adj&&!involution)return
 const ins=outer(m,false)
 if(outs.every((e,j)=>e===ins[j])&&between(n.i,m.i).length===outs.length)return [n.i,m.i]
}
function chapterMatches(rule,v){
 const bs=g.n.filter(box),out=[]
 const singles=cond=>idsOf(bs.filter(cond)).map(i=>[i])
 switch(rule){
 case 'bend':
  for(const e of g.e){
   const p=bendEnd(e,v)
   if(!p)continue
   const n=node(other(e,p.i))
   if(v===2?['cup','cap'].includes(e.k):(!e.k||e.k==='tilt')&&(box(n)?portSide(n,portAt(e,n.i))===!!v:v?p.y<n.y:p.y>n.y))out.push([e.i])
  }
  return out
 case 'slide':return singles(sliding)
 case 'cancel':return bs.map(inversePair).filter(Boolean)
 case 'trace':return bs.map(traceSequence).filter(Boolean)
 case 'tests':{
  if(!v)return singles(n=>isSum(n)&&!n.tr)
  const ds=bs.filter(n=>n.op==='discard'&&!n.tr)
  if(v===1)return idsOf(ds).map(i=>[i])
  for(let i=0;i<ds.length;i++)for(const b of ds.slice(i+1))if(b.q===ds[i].q&&!between(b.i,ds[i].i).length)out.push([ds[i].i,b.i])
  return out
 }
 case 'channel':
  if(v)return singles(n=>['discard','noise'].includes(n.op)&&!n.q)
  for(const n of bs)if(n.op==='encode'&&!n.tr){
   const m=node(other(sockets(n)[1],n.i))
   if(m.op==='measure'&&!m.tr&&between(n.i,m.i).length===1)out.push([n.i,m.i])
  }
  return out
 case 'unpack':{
  const ids=bs.filter(n=>sockets(n).some(e=>e.q)).map(n=>[n.i])
  return ids.length?ids:g.e.filter(e=>e.q).map(e=>[e.i])
 }
 case 'decompose':return singles(n=>['keep','dephase'].includes(n.op)||!n.q&&(gates.includes(n.op)||kets.includes(n.op)||angled(n)||['ADD','COPY'].includes(n.op)))
 }
 return out
}
function bendEnd(e,v){
 const ends=[node(e.u),node(e.v)].filter(p=>p.t==='p')
 if(ends.length===2&&v!==2)return ends.sort((a,b)=>v?a.y-b.y:b.y-a.y)[0]
 return ends[0]
}
function bendEdge(e,v){
 const p=bendEnd(e,v),n=node(other(e,p.i))
 const s=box(n)?socket(n,portAt(e,n.i)):n
 if(v===2){
  p.x=s.x;p.y=s.y+(e.k==='cup'?145:-145);e.k=''
 }else{
  p.x=n.x+(box(n)?boxWidth(n)/2:40)+110;p.y=n.t==='p'?n.y:n.y+(v?150:-150)
  e.k=v?'cap':'cup';e.h=115
 }
 sel=[e.i];variant=v===2?0:2
}
// Join the external legs without losing the remote socket numbers.
function through(a,i,b,j){
 const x=other(a,i),y=other(b,j)
 if(x===y&&fixed(node(x)))throw Error('閉じたボックスの脚を先に展開してください。')
 remove(b.i)
 if(x===y){remove(a.i);return}
 mapEnd(a,i,y,portAt(b,y))
 if(b.k&&!a.k){a.k=b.k;a.h=b.h}
 else if(a.k&&b.k&&a.k!==b.k)a.k='snake'
 return a.i
}
function undoPair(n,m){
 const ins=outer(n,false),outs=outer(m,true)
 sel=ins.map((e,i)=>through(e,n.i,outs[i],m.i)).filter(Boolean)
 remove(n.i,m.i)
}
function traceOut(n,seq){
 const ins=outer(n,false)
 sel=ins.map(e=>{
  const p=socket(n,portAt(e,n.i)),d=makeBox('discard',p.x,n.y,{q:!!e.q},false)
  mapEnd(e,n.i,d.i,0);morph[d.i]=n.i;return d.i
 })
 remove(...seq)
}
function testSum(seq,v){
 const n=node(seq[0])
 if(!v)traceOut(n,seq)
 else if(v===1)n.op='sum'
 else{
  const ns=seq.map(i=>node(i)).sort((a,b)=>a.x-b.x),p=mid(...ns)
  const s=makeBox('sum2',p.x,p.y,{q:n.q},false)
  ns.forEach((m,j)=>{mapEnd(sockets(m)[0],m.i,s.i,j);morph[m.i]=s.i})
  remove(...seq);sel=[s.i]
 }
 active='tests';variant=v?0:seq.length===1&&sel.length===2?2:1
}
function simplifyChannel(n,m,v){
 if(v){
  const e=sockets(n)[0]
  setPort(e,n.i,undefined);n.t='g';delete n.op;return
 }
 if(n.basis===m.basis){undoPair(n,m);return}
 const a=sockets(n)[0],b=sockets(m)[1]
 remove(sockets(n)[1].i)
 Object.assign(n,{op:'discard',outs:0,q:false})
 Object.assign(m,{op:'noise',ins:0,q:false})
 setPort(b,m.i,0);mult(.5);sel=[n.i,m.i]
}
function decompose(n){
 if(['keep','dephase'].includes(n.op))return expandMeasurement(n)
 const es=sockets(n),id=n.i
 const detach=()=>es.forEach(e=>setPort(e,id,undefined))
 if(angled(n)||['ADD','COPY'].includes(n.op)){
  detach();n.t=angled(n)?n.basis:n.op==='ADD'?'r':'g'
  if(n.conj){n.a=norm(-n.a);n.sym=negative(n.sym)}
  if(n.op==='ADD')mult(Math.SQRT2)
  delete n.op;sel=[id];return
 }
 if(n.op==='I'){splicePath([id]);return}
 if(n.op==='SWAP'){
  sel=[through(es[0],id,es[3],id),through(es[1],id,es[2],id)].filter(Boolean);remove(id);return
 }
 if(n.op==='CNOT'){
  const a=add('g',n.x+(n.tr!==n.conj?64:-64),n.y),b=add('r',2*n.x-node(a).x,n.y)
  es.forEach((e,i)=>mapEnd(e,id,i%2?b:a))
  join(a,b);mult(Math.SQRT2);remove(id);morph[a]=id;morph[b]=id;sel=[a,b];return
 }
 if(n.op==='R'){
  // Ry(π/2) = H Z. Canonical input always sees Z first.
  const z=add('g',n.x,n.y+(n.tr?-45:45),1),h=add('h',n.x,2*n.y-node(z).y)
  mapEnd(es[0],id,z);mapEnd(es[1],id,h);join(h,z);morph[h]=id;morph[z]=id;remove(id);sel=[z,h];return
 }
 detach()
 if(kets.includes(n.op)){
  n.t=['zero','one'].includes(n.op)?'r':'g'
  n.a=['one','minus'].includes(n.op)?1:0;mult(Math.SQRT1_2)
 }else {
  n.t=n.op==='H'?'h':n.op==='X'?'r':'g'
  n.a=n.op==='S'?(n.conj?1.5:.5):n.t==='h'?0:1
 }
 delete n.op;sel=[id]
}
// Unfold the entire doubled network. Pair order is conjugate, original.
// A bridge consumes one pair and one classical bit in the chosen basis.
function unpack(){
 if(g.n.some(n=>n.bundle))throw Error('先に部分図の内部を開いてください。')
 for(const n of [...g.n])if(n.branches)leakBranch(n)
 for(const n of [...g.n])if(['keep','dephase'].includes(n.op))expandMeasurement(n)
 const doubled=g.e.filter(e=>e.q),ids=[...new Set(doubled.flatMap(e=>[e.u,e.v]))],pairs={}
 const marks=[]
 const endpointOffsets=new Map()
 for(const e of doubled){
  for(const i of [e.u,e.v]){
   const n=node(i),q=node(other(e,i))
   if(n.t==='p'&&box(q)&&!mixed(q)&&arity(q)>1){
    const at=portAt(e,q.i)
    const w=boxWidth(q)*.58
    endpointOffsets.set(i,[socket({...q,conj:!q.conj},at).x-w,socket(q,at).x+w])
   }
  }
 }
 for(const i of ids){
  const n=node(i),x=n.x,y=n.y,dx=box(n)?boxWidth(n)*.58:40
  if(n.t==='p'){
   const [left,right]=endpointOffsets.get(i)||[x-dx,x+dx];n.x=right;const q=add('p',left,y);pairs[i]=()=>[[q],[i]];morph[q]=i;continue
  }
  if(isCtrl(n)){unfoldControl(n,pairs);continue}
  if(mixed(n)){
   const c=sockets(n).find(e=>!e.q)
   if(n.basis==='r'){
    const q=node(other(c,i)),h=add('h',x,y+(q.y<y?-74:74))
    mapEnd(c,i,h);join(i,h);morph[h]=i
   }else setPort(c,i,undefined)
   n.t=n.basis;delete n.op;pairs[i]=()=>[[i],[i]];marks.push(i)
  }else if(n.op==='discard'||n.op==='noise'||isSum(n)){
   const list=Array.from({length:arity(n)},(_,j)=>{
    const id=add('g',x+(j-(arity(n)-1)/2)*156,y);morph[id]=i;marks.push(id);return id
   })
   pairs[i]=p=>[[list[p]],[list[p]]]
  }else if(isOutcome(n)){
   const list=Array.from({length:n.ins},(_,j)=>{
    const center=x+(j-(n.ins-1)/2)*184
    const ids=[-42,42].map(off=>add(opposite(n.basis),center+off,y,(n.result>>(n.ins-j-1))&1))
    ids.forEach(id=>{morph[id]=i;marks.push(id)});mult(.5)
    return ids.map(k=>[k])
   })
   pairs[i]=p=>list[p]
  }else{
   if(n.op==='custom'&&n.kind==='sure')n.kind='free'
   const l=add('b',x-dx,y)
   Object.assign(node(l),clone(n),{i:l,x:x-dx,q:false,conj:!n.conj})
   n.x+=dx;n.q=false;pairs[i]=p=>[[l,p],[i,p]];morph[l]=i;marks.push(l,i)
  }
 }
 for(const e of doubled){
  const a=pairs[e.u](e.up),b=pairs[e.v](e.vp)
  remove(e.i)
  if(a[0][0]===a[1][0]&&b[0][0]===b[1][0]&&a[0][0]===b[0][0])continue
  for(let j=0;j<2;j++)wire(a[j][0],b[j][0],a[j][1],b[j][1],false,e.k,e.h)
 }
 remove(...ids.filter(i=>box(node(i))&&!degree(i)))
 sel=marks.filter(i=>node(i)).slice(0,1)
}
function doChapter(seq,r,v){
 const [a,b]=seq,n=node(a),m=node(b)
 switch(r){
 case 'bend':bendEdge(edge(a),v);break
 case 'slide':slideAcross(n);break
 case 'cancel':undoPair(n,m);break
 case 'trace':traceOut(n,seq);break
 case 'tests':testSum(seq,v);break
 case 'channel':simplifyChannel(n,m,v);break
 case 'unpack':unpack();break
 case 'decompose':decompose(n);break
 }
 suggest()
}
