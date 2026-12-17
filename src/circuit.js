// A circuit is a time-ordered list of operations on numbered tracks.  Each
// live track carries exactly one tensor index (two for a doubled quantum wire).
// The editor's diagram and history are never modified during extraction.
function circuitBox(op,q,opts={}){
 const [,ins,outs]=boxTypes[op]
 return {t:'b',op,ins,outs,a:0,q:!!q,tr:false,conj:false,basis:'g',kind:'free',title:'A',result:0,...opts}
}
function circuitCopy(source){
 const d=clone(source)
 if(!d.n.some(n=>n.bundle))return d
 const old={g,sel,uid,morph,active,variant}
 try{
  g=d;sel=[];morph={};uid=Math.max(uid,...d.e.concat(d.n).map(n=>n.i))
  let n,steps=0
  while((n=d.n.find(n=>n.bundle))){
   if(++steps>300||d.n.length>500)throw Error('部分図が大きすぎます。個別に開いて簡約してください。')
   expandBundle(n)
  }
  return d
 }finally{({g,sel,uid,morph,active,variant}=old)}
}
function circuitBoundary(d){
 const inputs=[],outputs=[]
 for(const n of d.n.filter(n=>n.t==='p')){
  const e=incident(n.i,d)[0],m=node(other(e,n.i),d)
  const out=e.k==='cup'?true:e.k==='cap'?false:box(m)?portSide(m,portAt(e,m.i)):
   n.y!==m.y?n.y<m.y:m.t==='p'?n.x>m.x||n.x===m.x&&n.i>m.i:n.x>m.x
  ;(out?outputs:inputs).push(n.i)
 }
 const byX=(a,b)=>node(a,d).x-node(b,d).x||node(a,d).y-node(b,d).y||a-b
 return {inputs:inputs.sort(byX),outputs:outputs.sort(byX)}
}
// Fold only exact local identities. Preserve external edge ids so the
// boundary of the simplified graph still refers to the original ports.
function simplifyCircuit(d){
 const scale=x=>{d.s[0]*=x}
 const deg=n=>incident(n.i,d).length
 const adj=n=>incident(n.i,d).map(e=>node(other(e,n.i),d))
 const group=(ns,op,pairs,opts={})=>{
  const ids=ns.map(n=>n.i),id=ids[0],p=bounds(ns)
  const box=circuitBox(op,false,{...opts,i:id,x:p.cx,y:p.cy})
  const external=pairs.map(n=>incident(n.i,d).filter(e=>!ids.includes(other(e,n.i))).sort((a,b)=>{
   const m=node(other(a,n.i),d),k=node(other(b,n.i),d)
   return k.y-m.y||m.x-k.x||a.i-b.i
  }))
  if(external.some(es=>es.length!==2))return false
  d.e=d.e.filter(e=>!ids.includes(e.u)||!ids.includes(e.v))
  external.forEach((es,i)=>es.forEach((e,j)=>mapEnd(e,pairs[i].i,id,j*pairs.length+i)))
  d.n=d.n.filter(n=>!ids.includes(n.i));d.n.push(box)
  scale(2**((1-pairs.length)/2))
  return true
 }
 // Recognise parity phase gadgets before fusing their green endpoints.
 for(const r of [...d.n])if(r.t==='r'&&phaseZero(r)&&node(r.i,d)&&deg(r)>=3){
  const ns=adj(r),leaf=ns.filter(n=>n.t==='g'&&deg(n)===1),legs=ns.filter(n=>n.t==='g'&&phaseZero(n)&&deg(n)===3).sort((a,b)=>a.x-b.x)
  if(leaf.length===1&&legs.length+1===ns.length&&new Set(legs).size===legs.length)
   group([r,leaf[0],...legs],'custom',legs,{ins:legs.length,outs:legs.length,gadget:true,a:leaf[0].a,sym:leaf[0].sym})
 }
 function recognise(){
  const tri=n=>n.t==='g'&&phaseZero(n)&&deg(n)===3
  for(const m of [...d.n])if(m.t==='h'&&node(m.i,d)){
   const ns=adj(m).sort((a,b)=>a.x-b.x)
   if(ns[0]!==ns[1]&&ns.every(tri))group([m,...ns],'custom',ns,{ins:2,outs:2,cz:true})
  }
  const candidates=[]
  for(const n of d.n.filter(tri))for(const m of adj(n)){
   if(m.t!=='r'||!phaseZero(m)||deg(m)!==3)continue
   const cost=Math.abs(n.y-m.y)/Math.max(1,Math.abs(n.x-m.x))
   if(cost<1.1)candidates.push({n,m,cost})
  }
  for(const {n,m} of candidates.sort((a,b)=>a.cost-b.cost)){
   if(node(n.i,d)===n&&node(m.i,d)===m)group([n,m],'CNOT',[n,m])
  }
 }
 recognise()
 // Same-colour fusion and opposite-colour double-edge removal, including
 // the factors from the normalized Hadamard convention used by Spider Lab.
 for(;;){
  const e=d.e.find(e=>spider(node(e.u,d))&&node(e.u,d).t===node(e.v,d).t)
  if(!e)break
  const a=node(e.u,d),b=node(e.v,d)
  a.a=phaseSum([a.a,b.a]);a.sym=combineSym([a,b])
  a.x=(a.x+b.x)/2;a.y=(a.y+b.y)/2
  for(const f of incident(b.i,d))replace(f,b.i,a.i)
  d.e=d.e.filter(f=>f.u!==f.v);d.n=d.n.filter(n=>n!==b)
 }
 const pairs=new Map(),del=new Set()
 for(const e of d.e)if(spider(node(e.u,d))&&spider(node(e.v,d))){
  const k=[e.u,e.v].sort().join(',')
  if(pairs.has(k)){del.add(e);del.add(pairs.get(k));pairs.delete(k);scale(.5)}
  else pairs.set(k,e)
 }
 d.e=d.e.filter(e=>!del.has(e));recognise()
}
function circuitPorts(n,output){
 return Array.from({length:arity(n)},(_,i)=>i).filter(p=>portSide(n,p)===output)
}
function circuitBuilder(src,boundary,decomposeMatrices=true){
 const c={name:src.name,ops:[],tracks:[],s:[...src.s],...boundary,bridges:0}
 function scale(m,a=0){c.s=[c.s[0]*m,phaseSum([c.s[1],a])]}
 function track(q,input){
  return c.tracks.push({q:!!q,input,live:true})-1
 }
 const start=boundary.inputs.map(id=>track(incident(id,src)[0].q,id))
 function emit(n,ins=[]){
  const ip=circuitPorts(n,false),op=circuitPorts(n,true)
  if(ip.length!==ins.length||new Set(ins).size!==ins.length||ins.some((t,j)=>!c.tracks[t]?.live||c.tracks[t].q!==portQ(n,ip[j])))throw Error('回路の入力端子の線種または本数が一致しません。')
  const available=new Set(ins)
  const outs=op.map(p=>{
   const q=portQ(n,p),i=ins.find(j=>available.has(j)&&c.tracks[j].q===q)
   if(i===undefined)return track(q)
   available.delete(i);return i
  })
  for(const i of available)c.tracks[i].live=false
  c.ops.push({n,ins,outs,lanes:[...new Set(ins.concat(outs))]})
  if(c.ops.length>1800||c.tracks.length>256)throw Error('回路が大きすぎます。部分図を先に簡約してください。')
  return outs
 }
 const gate=(name,...ts)=>emit(circuitBox(name,c.tracks[ts[0]].q),ts)
 const ket=(op,q)=>emit(circuitBox(op,q))[0]
 const bra=(op,t)=>{
  const q=c.tracks[t].q
  if(q)emit(circuitBox('outcome',true,{basis:['plus','minus'].includes(op)?'r':'g',result:+['minus','one'].includes(op)}),[t])
  else emit(circuitBox(op,false,{tr:true}),[t])
 }
 function phase(t,n,basis='g'){
  const q=c.tracks[t].q
  if(phaseZero(n))return
  if(!hasSym(n)&&n.a===1){gate(basis==='g'?'Z':'X',t);return}
  if(basis==='g'&&!hasSym(n)&&[.5,1.5].includes(n.a)){emit(circuitBox('S',q,{conj:n.a===1.5}),[t]);return}
  emit(circuitBox('SP',q,{basis,a:n.a,sym:n.sym}),[t])
 }
 function zx(q,basis,n,ins,count){
  const x=basis==='r',m=ins.length,f=q?2:Math.SQRT2
  // Special cases keep preparations and effects readable.
  if(m+count===1&&!hasSym(n)&&[0,1].includes(n.a)){
   const state=(x?['zero','one']:['plus','minus'])[n.a]
   scale(f)
   if(!m)return [ket(state,q)]
   bra(state,ins[0]);return []
  }
  if(m===1&&count===1){phase(ins[0],n,basis);return ins}
  if(x)ins.forEach(t=>gate('H',t))
  let t=ins[0]
  if(!m){scale(f);t=ket('plus',q)}
  for(const s of ins.slice(1)){gate('CNOT',t,s);bra('zero',s)}
  phase(t,n)
  if(!count){scale(f);bra('plus',t);return []}
  const out=[t]
  while(out.length<count){const i=ket('zero',q);gate('CNOT',t,i);out.push(i)}
  if(x)out.forEach(i=>gate('H',i))
  return out
 }
 function bell(q){return zx(q,'g',{a:0},[],2)}
 function cap(a,b){zx(c.tracks[a].q,'g',{a:0},[a,b],0)}
 function process(n,ins,count){
  if(spider(n))return zx(false,n.t,n,ins,count)
  if(n.t==='h'){
   if(!ins.length){const out=bell(false);gate('H',out[1]);return out}
   gate('H',ins[0]);if(count)return ins
   cap(...ins);return []
  }
  if(n.gadget){
   const pivot=ins.at(-1)
   for(const t of ins.slice(0,-1))gate('CNOT',t,pivot)
   phase(pivot,n)
   for(const t of ins.slice(0,-1).reverse())gate('CNOT',t,pivot)
   return ins
  }
  if(n.cz){gate('H',ins[1]);gate('CNOT',...ins);gate('H',ins[1]);return ins}
  if(angled(n))return zx(n.q,n.basis,n.conj?{a:norm(-n.a),sym:negative(n.sym)}:n,ins,count)
  if(n.op==='COPY'&&n.q)return zx(true,'g',n,ins,count)
  if(n.op==='ADD'&&n.q){scale(2);return zx(true,'r',n,ins,count)}
  if(n.op==='noise'&&n.q&&!n.tr){
   const [a,b]=bell(true);emit(circuitBox('discard',true),[b]);return [a]
  }
  if(n.op==='I')return ins
  if(n.op==='outcome2'||n.op==='sum2'){
   return [0,1].flatMap(i=>emit(circuitBox(n.op.slice(0,-1),n.q,{tr:n.tr,basis:n.basis,result:(n.result>>(1-i))&1}),n.tr?[]:[ins[i]]))
  }
  if(decomposeMatrices&&n.op==='custom'&&n.matrix&&n.ins===2&&n.outs===2&&!n.branches&&isIsometry(n)){
   twoQubitSynthesis(n,ins,phase,gate,scale)
   return ins
  }
  if(decomposeMatrices&&n.op==='custom'&&n.matrix&&n.ins===1&&n.outs===1&&!n.branches&&isIsometry(n)){
   const z=singleQubitPhases(n)
   if(!n.q)scale(1,z.global)
   for(const [b,a] of z.steps)phase(ins[0],{a},b)
   return ins
  }
  if(n.op==='R'&&n.tr){gate('H',...ins);gate('Z',...ins);return ins}
  return emit(n,ins)
 }
 function finish(ts){
  if(ts.some(t=>!c.tracks[t]?.live)||new Set(ts).size!==ts.length||c.tracks.filter(t=>t.live).length!==ts.length)throw Error('未接続の回路出力があります。')
  // Sort output wires physically, using SWAP only for like wire types.
  const order=ts.slice().sort((a,b)=>a-b)
  if(order.every((v,j)=>c.tracks[v].q===c.tracks[ts[j]].q)){
   order.forEach((t,j)=>{
    if(ts[j]===t)return
    const k=ts.indexOf(t);gate('SWAP',ts[j],t);ts[k]=ts[j];ts[j]=t
   })
  }
  ts.forEach((t,j)=>{c.tracks[t].output=boundary.outputs[j]})
  return c
 }
 return {c,start,process,finish,bell,cap,scale}
}
// U = exp(iδ) Pz(γ) Px(β) Pz(α). Px denotes H Pz H, not Rx.
function singleQubitPhases(n){
 const m=n.matrix.map(([r,i])=>[r,n.conj?-i:i])
 if(n.tr)[m[1],m[2]]=[m[2],m[1]]
 const mag=i=>Math.hypot(...m[i]),arg=i=>Math.atan2(m[i][1],m[i][0])/pi
 const beta=2*Math.atan2(mag(2),mag(0))/pi
 const delta=mag(0)<1e-13?arg(2)+.5:arg(0)
 const a=mag(2)<1e-13?arg(3)-delta:arg(1)-delta+.5
 const b=mag(2)<1e-13?0:arg(2)-delta+.5
 const clean=v=>Math.abs(v-Math.round(v))<1e-13?norm(Math.round(v)):norm(v)
 return {global:clean(delta-beta/2),steps:[['g',clean(a)],['r',clean(beta)],['g',clean(b)]]}
}
function extractCircuit(source,decomposeMatrices=true){
 if(!source.n.length&&source.s[0]===1&&!source.s[1])throw Error('図式が空です。パーツを置くか、例題を開いてください。')
 if(source.n.length>500||source.e.length>900)throw Error('図式が大きすぎます。先に部分図を簡約してください。')
 const d=circuitCopy(source),boundary=circuitBoundary(d)
 simplifyCircuit(d)
 const build=circuitBuilder(d,boundary,decomposeMatrices)
 const vertices=new Map(d.n.map(n=>[n.i,{n,in:[],out:[]}]))
 const caps=[],cups=[]
 function side(n,e){
  if(n.t==='p')return boundary.inputs.includes(n.i)
  if(box(n))return portSide(n,portAt(e,n.i))
  if(e.k==='cup'||e.k==='cap')return e.k==='cap'
 }
 for(const e of d.e){
  const a=vertices.get(e.u),b=vertices.get(e.v)
  let u=side(a.n,e),v=side(b.n,e)
  if(u===undefined&&v===undefined)u=a.n.y>b.n.y||a.n.y===b.n.y&&a.n.x<b.n.x
  if(u===undefined)u=!v
  if(v===undefined)v=!u
  const x={e,v:a},y={e,v:b}
  x.peer=y;y.peer=x
  a[u?'out':'in'].push(x);b[v?'out':'in'].push(y)
  if(u===v){
   if(u)caps.push([x,y])
   else cups.push([x,y])
  }else (u?x:y).to=u?y:x
 }
 const signal=(p,t)=>{p.t=t;if(p.to)p.to.t=t}
 boundary.inputs.forEach((id,j)=>signal(vertices.get(id).out[0],build.start[j]))
 for(const [x,y] of cups)[x.t,y.t]=build.bell(x.e.q)
 const pending=[...vertices.values()].filter(a=>a.n.t!=='p').sort((a,b)=>b.n.y-a.n.y||a.n.x-b.n.x)
 while(pending.length){
  let index=pending.findIndex(v=>v.in.every(p=>p.t!==undefined))
  if(index<0){
   // An oriented cycle has no first operation. Cut a single index with
   // a Bell state and its matching effect (the snake equation).
   const p=pending[0].in.find(p=>p.t===undefined)
   const [a,b]=build.bell(p.e.q)
   p.t=a;delete p.peer.to;caps.push([p.peer,{t:b}]);build.c.bridges++;continue
  }
  const [v]=pending.splice(index,1),n=v.n
  function sorted(ps){
   return ps.sort((a,b)=>box(n)?portAt(a.e,n.i)-portAt(b.e,n.i):a.peer.v.n.x-b.peer.v.n.x||a.e.i-b.e.i)
  }
  const ins=sorted(v.in).map(p=>p.t),os=sorted(v.out)
  const outs=build.process(n,ins,os.length)
  if(os.length!==outs.length)throw Error('回路と図式の端子数が一致しません。')
  os.forEach((p,i)=>signal(p,outs[i]))
 }
 for(const [a,b] of caps)build.cap(a.t,b.t)
 const c=build.finish(boundary.outputs.map(id=>vertices.get(id).in[0].t))
 if(!c.s.every(Number.isFinite))throw Error('全体の係数が大きすぎます。先に部分図を簡約してください。')
 if(Math.abs(c.s[0]-1)<1e-13)c.s[0]=1
 scheduleCircuit(c)
 return resynthesise(source,c,boundary)
}
function scheduleCircuit(c){
 const busy=c.tracks.map(()=>-1)
 c.depth=0
 for(const o of c.ops){
  const lo=Math.min(...o.lanes),hi=Math.max(...o.lanes)
  o.col=1+Math.max(...busy.slice(lo,hi+1))
  for(let i=lo;i<=hi;i++)busy[i]=o.col
  c.depth=Math.max(c.depth,o.col+1)
 }
}
// Rebuild the circuit solely from its gates and track assignments. This is
// also the independent diagram used for the numerical equivalence check.
function circuitGraph(c,start=0){
 const d=empty(c.name+'（回路）'),tails=new Map(),ports=new Map()
 d.s=c.s.slice()
 let index=start
 const dx=155,dy=126
 function end(id,i,y){
  const p={i:++index,t:'p',a:0,x:i*dx,y};ports.set(id,p.i);d.n.push(p);return p
 }
 function connectTo(t,n,p){
  const a=tails.get(t)
  if(!a)throw Error('回路の接続を確認してください。')
  d.e.push({i:++index,u:a.i,v:n.i,up:a.p,vp:p,k:'',h:90,q:c.tracks[t].q})
  tails.delete(t)
 }
 c.tracks.forEach(({input},t)=>{if(input)tails.set(t,end(input,t,dy))})
 for(const o of c.ops){
  const n={...clone(o.n),i:++index,x:dx*(Math.min(...o.lanes)+Math.max(...o.lanes))/2,y:-dy*o.col}
  const ip=circuitPorts(n,false),op=circuitPorts(n,true)
  if(angled(n))n.phaseGate=true
  if(n.op==='CNOT'&&!n.tr)n.conj=o.ins[0]>o.ins[1]
  d.n.push(n)
  o.ins.forEach((t,j)=>connectTo(t,n,ip[j]))
  o.outs.forEach((t,j)=>tails.set(t,{i:n.i,p:op[j]}))
 }
 const places=c.tracks.flatMap((t,j)=>t.output?[j]:[])
 c.tracks.forEach(({output},t)=>{
  if(output)connectTo(t,end(output,places[c.outputs.indexOf(output)],-c.depth*dy))
 })
 if(tails.size)throw Error('未接続の回路出力があります。')
 assertWiring(d)
 return {d,ports:[...c.inputs,...c.outputs].map(id=>ports.get(id))}
}
function checkCircuit(source,c){
 const {d,ports}=circuitGraph(c)
 const why=reason(source)||reason(d)
 if(why)return {skip:why}
 if(source.n.length>125||d.n.length>155||source.e.length>180||d.e.length>190)return {skip:'大きな図式のため自動検算を省略しました。'}
 try{
  const expected=amplitudes(source,[...c.inputs,...c.outputs]),actual=amplitudes(d,ports)
  const ok=expected.length===actual.length&&expected.every((a,i)=>a.every((x,j)=>Number.isFinite(x)&&Math.abs(x-actual[i][j])<=1e-9*Math.max(1,Math.abs(x))))
  return {ok}
 }catch(err){return {skip:err.message}}
}
// Only offer a program when each operation has a standard instruction.
// Classical inputs, arbitrary blocks and outcome filtering are excluded.
function circuitQasm(c){
 if(c.post||c.custom||!c.s[0]||c.ops.some(o=>hasSym(o.n)))return ''
 const nq=c.tracks.filter(t=>!t.classical).length
 if(!nq||c.tracks.some(t=>t.classical&&t.input))return ''
 const code=['OPENQASM 3.0;','include "stdgates.inc";','qubit['+nq+'] q;']
 const ref=i=>c.tracks[i].label.replace(/([qc])(\d+)/,'$1[$2]')
 if(c.bits)code.push('bit['+c.bits+'] c;')
 c.tracks.forEach((t,j)=>{
  if(t.input)code.push('// Input '+(c.inputs.indexOf(t.input)+1)+' = '+ref(j))
  if(t.output)code.push('// Output '+(c.outputs.indexOf(t.output)+1)+' = '+ref(j))
 })
 if(c.s[0]!==1)code.push('// Diagram scalar magnitude (not a physical instruction): '+c.s[0])
 if(c.s[1])code.push('gphase('+c.s[1]+' * pi);')
 for(const {n,ins,outs,lanes} of c.ops){
  const name=n.op,a=ref(lanes[0]),u=ins.map(ref),v=outs.map(ref)
  const write=op=>code.push(op+';')
  if(['keep','measure'].includes(name)){
   if(n.basis==='r')write('h '+u[0])
   write(v.at(-1)+' = measure '+u[0])
   if(n.basis==='r'&&name==='keep')write('h '+u[0])
  }else if(name==='encode'){
   code.push('if ('+u[0]+' == 1) { x '+v[0]+'; }')
   if(n.basis==='r')write('h '+v[0])
  }else if(isCtrl(n)){
   code.push('if ('+u[0]+' == 1) { '+name.slice(-1).toLowerCase()+' '+u[1]+'; }')
  }else if(name==='discard'||isSum(n)&&!n.tr){
   if(!c.tracks[lanes[0]].classical)write('reset '+a)
  }else if(lanes.some(i=>c.tracks[i].classical))return ''
  else if(kets.includes(name)&&!n.tr){
   if(['one','minus'].includes(name))write('x '+a)
   if(['plus','minus'].includes(name))write('h '+a)
  }else if(['X','Z','H','CNOT','SWAP','S','R'].includes(name)){
   const id=name==='S'&&n.conj?'sdg':name==='CNOT'?'cx':name==='R'?'ry(pi/2)':name.toLowerCase()
   write(id+' '+u.join(', '))
  }else if(angled(n)){
   if(n.basis==='r')write('h '+a)
   write('p('+n.a+' * pi) '+a)
   if(n.basis==='r')write('h '+a)
  }else return ''
 }
 return code.join('\n')+'\n'
}

// Eliminate rows in Gray order. Each Givens rotation acts on two basis
// words differing in just one bit, hence is a singly-controlled U(2).
function twoQubitSynthesis(n,ins,phase,gate,scale){
 const [u,v]=ins
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1]]
 const mul=([x,y],[s,t])=>[x*s-y*t,x*t+y*s]
 const bar=([x,y])=>[x,-y],neg=([x,y])=>[-x,-y]
 const arg=z=>Math.atan2(z[1],z[0])/pi
 const P=(t,a,b='g')=>{
  const r=norm(a)
  if(r>1e-13&&2-r>1e-13)phase(t,{a:r},b)
 }
 const global=a=>{if(!n.q)scale(1,a)}
 const cp=(c,t,a)=>{
  if(Math.abs(a)<1e-13)return
  P(c,a/2);P(t,a/2);gate('CNOT',c,t);P(t,-a/2);gate('CNOT',c,t)
 }
 function control(c,t,m){
  const z=singleQubitPhases({matrix:m})
  const [[,a],[,b],[,d]]=z.steps
  if(!b){P(c,z.global);cp(c,t,a+d);return}
  // Euler decomposition of the controlled gate using exactly two CX.
  // The sum of the target's phase-gate angles is zero.
  P(c,z.global+(a+b+d)/2)
  P(t,(a-d+1)/2)
  gate('CNOT',c,t)
  P(t,(-1-a-d)/2);P(t,-b/2,'r');P(t,.5)
  gate('CNOT',c,t)
  P(t,-.5);P(t,b/2,'r');P(t,d)
 }
 const m=Array.from({length:4},(_,i)=>Array.from({length:4},(_,j)=>{
  const z=n.matrix[n.tr?4*j+i:4*i+j]
  return n.conj?bar(z):z
 }))
 const words=[0,1,3,2],rotations=[]
 for(let col=0;col<3;col++)for(let r=3;r>col;r--){
  const i=words[r-1],k=words[r],j=words[col]
  if(Math.hypot(...m[k][j])<1e-13)continue
  const h=Math.hypot(...m[i][j],...m[k][j])
  const a=m[i][j].map(x=>x/h),b=m[k][j].map(x=>x/h)
  const A=m[i],B=m[k]
  m[i]=A.map((x,l)=>add(mul(bar(a),x),mul(bar(b),B[l])))
  m[k]=A.map((x,l)=>add(mul(neg(b),x),mul(a,B[l])))
  rotations.push({i,k,mat:[a,neg(bar(b)),b,bar(a)]})
 }
 const [a,b,d,e]=m.map((row,i)=>arg(row[i]))
 global(a);P(u,d-a);P(v,b-a);cp(u,v,e-d-b+a)
 for(const {i,k,mat} of rotations.reverse()){
  const target=i^k,mask=target===1?2:1,t=target===1?v:u,c=target===1?u:v
  if(!(i&mask))gate('X',c)
  control(c,t,i&target?mat.slice().reverse():mat)
  if(!(i&mask))gate('X',c)
 }
}
// A ZX diagram may appear to require a projection in one particular
// orientation even though the complete map is proportional to a unitary.
function resynthesise(source,c,boundary){
 const k=c.inputs.length
 if(![1,2].includes(k)||c.outputs.length!==k||source.e.some(e=>e.q)||reason(source)||source.n.length>80||
    source.n.some(n=>box(n)&&!gates.includes(n.op)&&!angled(n))||
    !c.ops.some(o=>kets.includes(o.n.op)&&o.n.tr))return c
 try{
  const m=amplitudes(source,[...c.outputs,...c.inputs]),dim=2**k
  const magnitude=Math.hypot(...m.filter((_,j)=>j%dim===0).flat())
  if(!(magnitude>1e-10))return c
  const op=circuitBox('custom',false,{ins:k,outs:k,matrix:m.map(z=>z.map(t=>t/magnitude))})
  if(!isIsometry(op))return c
  const b=circuitBuilder({...source,s:[magnitude,0]},boundary)
  const out=b.finish(b.process(op,b.start,k))
  scheduleCircuit(out)
  if(checkCircuit(source,out).ok){out.resynthesised=true;return out}
 }catch{}
 return c
}
