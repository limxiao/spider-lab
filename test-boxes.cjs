const fs=require('node:fs'),assert=require('node:assert/strict')
const src=['model','boxes','operations','contract','groups','lessons','rules','transforms','view','value'].map(f=>fs.readFileSync(__dirname+'/src/'+f+'.js','utf8')).join('\n')
const setup='const document={querySelector(){}};let pre;const priorNode=i=>node(i,pre.g);function change(name,fn){pre={g:clone(g)};fn();assertWiring(g)}'
function test(){
 let count=0
 function verify(label){
  if(!target())throw Error(label+' no target '+active+' '+JSON.stringify(sel))
  validate(g)
  const ports=endpoints(),vals=amplitudes(g,ports)
  const unpacking=active==='unpack',old=g
  const oldQ=ports.map(i=>!!incident(i)[0].q)
  doRule()
  validate(g)
  const list=unpacking?ports.flatMap((i,j)=>oldQ[j]?[Number(Object.keys(morph).find(k=>morph[k]===i)),i]:[i]):ports
  assert(same(list,endpoints()),label+' boundary mismatch')
  const result=amplitudes(g,list)
  const err=Math.max(...vals.flat().map((v,i)=>Math.abs(v-result.flat()[i])))
  assert(err<1e-11,label+' error '+err)
  count++
 }
 for(let j=20;j<examples.length;j++){
  sample(j)
  if(j===32){assert.equal(phaseText(node(sel[0])),'α+π/2');doRule();assert.equal(phaseText(node(sel[0])),'π/2');continue}
  if(j===33){doRule();assert(g.n.filter(n=>n.op==='discard').length===2);continue}
  verify(examples[j][0])
 }
 sample(23)
 const id=sel[0]
 const keep=node(sel[2])
 keep.op='outcome'
 assert(!traceSequence(node(id)))
 for(const op of [...gates,...kets])for(const tr of [true,false])for(const conj of [true,false]){
  g=empty(op);active='decompose';variant=0
  sel=[makeBox(op,0,0,{tr,conj,q:false}).i];verify(op+' '+tr+conj)
  g=empty(op);active='unpack';sel=[makeBox(op,0,0,{tr,conj,q:true}).i];verify('q '+op+' '+tr+conj)
 }
 for(const op of ['measure','encode','sum','sum2','discard','noise','outcome','outcome2'])for(const basis of ['r','g']){
  g=empty(op);active='unpack';variant=0
  sel=[makeBox(op,0,0,{basis,result:op.endsWith('2')?2:1}).i];verify('q '+op+basis)
 }
 for(const v of [0,1,2]){sample(21);if(v===1){sel=[sockets(g.n[0])[1].i];variant=1}
  verify('bend');verify('unbend')
 }
 for(const op of ['X','S','R','H','CNOT','SWAP']){
  g=empty(op);active='cancel';variant=0
  const n=makeBox(op,0,90,{},false),m=makeBox(op,0,-90,{tr:true,conj:true},false)
  sel=[n.i,m.i]
  for(let i=0;i<n.ins;i++){addTail(n,i);addTail(m,i);attach(n,i+n.ins,m,i+n.ins)}
  verify('cancellation '+op)
 }
 assert.equal(phaseText(parseExpr('2α+β−α−β+π/2')),'α+π/2')
 console.log(count+' extended comparisons passed')
}
new Function('assert',setup+'\n'+src+'\n('+test.toString()+')()')(assert)
