const fs=require('node:fs'),assert=require('node:assert/strict')
const src=['model','boxes','operations','contract','groups','lessons','rules','transforms','view','value','experiment'].map(f=>fs.readFileSync(__dirname+'/src/'+f+'.js','utf8')).join('\n')
const setup='const document={querySelector(){}};let pre;const priorNode=i=>node(i,pre.g);function change(name,fn){pre={g:clone(g)};fn();assertWiring(g)}'
function test(){
 let count=0
 const close=(a,b,msg)=>{assert(a.length===b.length&&a.flat().every((v,j)=>Math.abs(v-b.flat()[j])<1e-8),msg+' '+JSON.stringify(a)+' != '+JSON.stringify(b));count++}
 function compare(fn,id,unfold=false){
  const before=clone(g),ps=endpoints(),values=contract(g,ps)
  morph={};pre={g:before};fn();validate(g)
  const list=unfold?ps.flatMap(i=>incident(i,before)[0].q?[Number(Object.keys(morph).find(k=>morph[k]===i)),i]:[i]):ps
  assert(same(list,endpoints()),id+' wrong ports')
  close(values,contract(g,list),id)
 }
 for(const [s,title,id] of book){
  buildLesson(id);validate(g)
  const v=contract(g,endpoints())
  assert(v.every(z=>z.every(Number.isFinite)),id)
  if(target())compare(()=>doRule({phase:0,legs:[],count:1}),id,active==='unpack')
  buildLesson(id)
  if(g.e.some(e=>e.q))compare(unpack,'expand '+id,true)
 }
 const real=()=>contract(g,endpoints()).map(([x,y])=>x)
 for(let input=0;input<5;input++){
  const [a,b]=[[root,root],[1,0],[0,1],[root,-root],[root,root]][input]
  const state=[[a*a,0],[input===4?0:a*b,input===4?.5:0],[input===4?0:a*b,input===4?-.5:0],[b*b,0]]
  buildLesson('phone',{input})
  close(contract(g,endpoints()),state,'phone')
  buildLesson('silent',{input})
  close(real(),[.5,0,0,.5],'no phone')
  for(let pair=0;pair<4;pair++){
   buildLesson('tele',{pair,input});close(contract(g,endpoints()),state.map(x=>x.map(v=>v/4)),'teleport')
  }
 }
 for(let pair=0;pair<4;pair++){
  buildLesson('success',{pair});close(real(),[.25],'success')
  buildLesson('circuit',{pair});close(real(),[pair===0?1:0],'circuit')
  buildLesson('add',{bits:pair});close(real(),[1,2].includes(pair)?[0,1]:[1,0],'XOR')
  buildLesson('ghz',{angles:pair});close(real(),Array.from({length:8},(_,j)=>((j^(j>>1)^(j>>2))&1)===(pair?1:0)?.25:0),'GHZ')
 }
 for(let bit=0;bit<2;bit++){
  for(let phase=0;phase<5;phase++){
   buildLesson('mbqc',{phase,bit});const t=phaseOptions[phase]*pi
   close(contract(g,endpoints()),[[.25,0],[Math.cos(t)/4,Math.sin(t)/4],[Math.cos(t)/4,-Math.sin(t)/4],[.25,0]],'MBQC')
  }
  for(let sender=0;sender<2;sender++)for(let receiver=0;receiver<2;receiver++)for(let spy=0;spy<3;spy++){
   buildLesson('key',{bit,sender,receiver,spy})
   close(real(),sender!==receiver||spy&&spy!==2-sender?[.5,.5]:[1-bit,bit],'key')
  }
  buildLesson('motion',{bit});close(real(),[.5],'motion')
  buildLesson('leak',{basis:bit});compare(()=>makeLeak(selectedBox()),'environment')
  buildLesson('cakes',{world:bit});close(real(),bit?[0,1]:[1,0],'cakes')
 }
 buildLesson('group');const cut=cutSelection();savedCut=clone(cut.spec)
 compare(()=>groupSelection(cut,'A'),'fold')
 compare(()=>expandBundle(selectedBox()),'expand')
 compare(()=>fuse(sel),'fuse')
 compare(()=>equivalentCut(cutSelection()),'replace')
 buildLesson('crack');compare(()=>crack(selectedBox()),'crack')
 buildLesson('colors');compare(pushNetwork,'colors')
 buildLesson('phase',{basis:1});compare(angleErase,'phase erase')
 buildLesson('norm');normalizeDiagram();close([probability(g,endpoints())],[1],'trace')
 buildLesson('disturb');close(real(),[.25,0,.25,0,.25,0,.25,0],'disturb')
 for(const bit of [0,1]){
  for(const basis of [0,1]){
   buildLesson('effect',{bit,basis})
   compare(()=>measurementTest(selectedBox()),'measure effect')
   compare(()=>measurementTest(selectedBox()),'combine effect')
  }
  buildLesson('bell',{bit})
  compare(()=>measurementTest(g.n.find(isSum)),'sum')
  compare(()=>measurementTest(g.n.find(isSum)),'combine sum')
 }
 buildLesson('dropcopy');compare(()=>classicalCopy(selectedBox()),'classical identity')
 buildLesson('noise');compare(()=>noiseCup(selectedBox()),'leaky noise')
 buildLesson('clone');close(marginalErrors(selectedBox()),[1,1],'copy fails')
 buildLesson('key',{spy:1});sel=[g.n.find(n=>n.op==='keep').i]
 compare(()=>groupSelection(cutSelection(),'non-destructive'),'mixed fold')
 compare(()=>expandBundle(selectedBox()),'mixed open')
 for(const id of Object.keys(experiments).filter(id=>!['ghz','key','clone'].includes(id))){
  buildLesson(id)
  const before=clone(g)
  const rows=outcomeProbabilities(id,g.lesson.opt)
  assert.deepEqual(before,g)
  close([rows.reduce((s,[,p])=>s+p,0)],[1],'normalized '+id)
 }
 g=empty('kraus')
 let n=makeBox('custom',0,0,{q:true})
 setMatrices(n,'1 0\n0 0\n\n0 0\n0 i')
 assert(isIsometry(n))
 close(real(),Array.from({length:16},(_,i)=>i===0||i===15?1:0),'kraus')
 compare(()=>leakBranch(n),'open environment')
 compare(()=>markIsometry(n),'isometry')
 compare(()=>eraseEnvironment(n),'close environment')
 compare(()=>unpack(),'unfold channel',true)
 g=empty('flip')
 const m=makeBox('custom',0,60,{ins:1,outs:2},false)
 setMatrices(m,'1 0\n0 0\n0 -i\n0 0')
 markIsometry(m);assert.equal(m.kind,'iso')
 close(marginalErrors(m),[Math.SQRT2,1],'first output S dagger')
 const adj=makeBox('custom',0,-60,{ins:1,outs:2,conj:true,tr:true,matrix:m.matrix,kind:'iso'},false)
 addTail(m,0);addTail(adj,0);attach(m,1,adj,1);attach(m,2,adj,2)
 assert(inversePair(m));compare(()=>undoPair(m,adj),'custom isometry')
 close(complexNumber('-i/2'),[0,-.5],'complex fraction')
 close(complexNumber('1/√2+1/√2i'),[root,root],'complex root')
 const expr=parseExpr('(α+β)/3 + 2*(θ-π/4)')
 close([expr.a,...expr.sym],[1.5,1/3,1/3,0,2,0],'phase')
 assert.equal(phaseText(expr),'α/3+β/3+2θ+3π/2')
 assert.throws(()=>parseExpr('θφ'))
 assert.equal(phaseText(parseExpr('360°'),true),'')
 assert.equal(phaseText({...parseExpr('2π'),zero:true},true),'0')
 g=empty('long')
 let prev=add('p',0,0)
 for(let i=0;i<40;i++){const h=add('h',0,80*i+80);join(prev,h);prev=h}
 leg(prev,0,3400);close(real(),[1,0,0,1],'40 Hadamards')
 for(const [side,p] of [2,4,2,1,1].entries()){
  buildLesson('balance',{side});close(real(),[p],'copy factors')
 }
 for(let phase=0;phase<5;phase++){
  buildLesson('hidden',{phase});const v=contract(g,endpoints())
  compare(()=>fuse(sel),'hidden fusion')
  compare(()=>split(sel[0],0,idsOf(incident(sel[0]).filter(e=>node(other(e,sel[0])).t==='p')),1),'split left')
  const z=g.n.find(n=>n.t==='g'&&degree(n.i)===2)
  compare(()=>split(z.i,0,[],1),'move phase')
  compare(()=>square(matches('square',0)[0]),'hidden square')
  buildLesson('gadget',{phase});close(v,contract(g,endpoints()),'parity phase')
 }
 buildLesson('four')
 close(real(),Array.from({length:16},(_,j)=>[1,2,13,14].includes(j)?.5:0),'4 qubit circuit')
 for(let input=0;input<5;input++)for(let bit=0;bit<2;bit++){
  buildLesson('mbqc',{bit,input,phase:4});const v=contract(g,endpoints())
  buildLesson('phone',{input});close(v,contract(g,endpoints()).map(row=>row.map(r=>r/2)),'state transfer')
 }
 buildLesson('hidden')
 compare(()=>fuse(sel),'left fusion')
 compare(revealSquare,'reveal')
 compare(()=>square(target()),'pop')
 console.log(book.length+' lessons, '+count+' numerical checks passed')
}
new Function('assert',setup+'\n'+src+'\n('+test.toString()+')()')(assert)
