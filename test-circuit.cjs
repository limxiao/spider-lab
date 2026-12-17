const fs=require('node:fs'),assert=require('node:assert/strict')
const src=['model','boxes','operations','contract','groups','lessons','rules','transforms','view','value','circuit'].map(f=>fs.readFileSync(__dirname+'/src/'+f+'.js','utf8')).join('\n')
const setup='const document={querySelector(){}}; let pre; const priorNode=i=>node(i,pre.g);'
function test(){
 let count=0
 function run(name,skip=false){
  const before=clone(g)
  const c=extractCircuit(g)
  const result=checkCircuit(g,c)
  if(!result.ok&&!skip)console.log(name,result,c.s,c.ops.map(o=>o.n.op+' '+o.lanes).join('|'))
  assert.deepEqual(before,clone(g));assert(skip?!!result.skip:result.ok,name)
  if(result.ok)count++
  return c
 }
 for(let i=0;i<examples.length;i++){
  sample(i)
  const c=run('sample '+i,[32,33].includes(i))
  if(i===0){assert.equal(c.ops.length,1);assert.deepEqual(c.s,[.25,0]);assert.equal(c.ops[0].n.a,.75)}
 }
 for(const [s,title,id] of book){
  buildLesson(id);run(id)
 }
 // Random complex unitaries from Gram-Schmidt, including transposes and
 // adjoints in both single and doubled representations.
 let seed=12342
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296-.5)
 function unitary(size){
  const rows=[]
  for(let i=0;i<size;i++){
   const v=Array.from({length:size},()=>[rand(),rand()])
   for(const u of rows){
    let r=0,s=0
    for(let j=0;j<size;j++){
     r+=v[j][0]*u[j][0]+v[j][1]*u[j][1]
     s+=v[j][1]*u[j][0]-v[j][0]*u[j][1]
    }
    for(let j=0;j<size;j++){
     v[j][0]-=r*u[j][0]-s*u[j][1]
     v[j][1]-=r*u[j][1]+s*u[j][0]
    }
   }
   const h=Math.hypot(...v.flat());rows.push(v.map(z=>z.map(t=>t/h)))
  }
  return rows.flat()
 }
 for(const k of [1,2])for(const q of [false,true])for(const tr of [false,true])for(const conj of [false,true]){
  g=empty('matrix');makeBox('custom',0,0,{q,ins:k,outs:k,tr,conj,matrix:unitary(2**k)})
  const c=run('unitary '+k+' '+q+' '+tr+' '+conj)
  assert(c.ops.every(o=>o.n.op!=='custom'))
 }
 // Degenerate angles, permutations and diagonal phases.
 for(const perm of [[0,1,2,3],[0,1,3,2],[0,2,1,3],[3,2,0,1]])for(const q of [true,false]){
  g=empty('permutation')
  const matrix=Array.from({length:16},(_,i)=>perm[i>>2]===(i&3)?[1,0]:[0,0])
  makeBox('custom',0,0,{q,matrix,ins:2,outs:2})
  run('permutation')
 }
 for(const k of [1,2]){
  g=empty('nonmonotone')
  for(let j=0;j<k;j++){
   const x=200*j
   const ids=[add('p',x,500),add('h',x,-155),add('h',x,155),add('h',x,-210),add('p',x,-500)]
   for(let u=0;u<4;u++)join(ids[u],ids[u+1])
  }
  const c=run('remove unnecessary projections')
  assert(c.resynthesised&&!c.ops.some(o=>o.n.tr))
 }
 for(const q of [false,true]){
  g=empty('cycle')
  const a=makeBox('H',0,0,{q},false),b=makeBox('Z',0,100,{q},false)
  attach(a,1,b,0);attach(b,1,a,0)
  assert.equal(run('cycle').bridges,1)
  for(const shape of ['cup','cap','snake']){
   g=empty(shape);wire(add('p',0,0),add('p',120,10),undefined,undefined,q,shape)
   const c=run(shape)
   assert.equal(c.inputs.length,shape==='cup'?0:shape==='cap'?2:1)
  }
  for(const basis of ['g','r'])for(const ins of [0,1,2])for(const outs of [0,1,2]){
   if(!ins&&!outs)continue
   g=empty('spider')
   makeBox('SP',0,0,{q,basis,a:.57,ins,outs,conj:true,tr:!!ins})
   run('spider')
  }
 }
 for(let pair=0;pair<4;pair++)for(let input=0;input<5;input++)for(let fix=0;fix<2;fix++){
  buildLesson('tele',{pair,input,fix});run('tele')
 }
 buildLesson('group');morph={};groupSelection(cutSelection(),'A');run('bundle')
 for(let round=0;round<60;round++){
  g=empty('random')
  const arr=Array.from({length:5},(_,i)=>add(rand()>0?'r':'g',i*60,rand()*200,rand()>.3?(rand()+.5):0))
  leg(arr[0],0,350);leg(arr[1],60,350);leg(arr[3],180,-350);leg(arr[4],240,-350)
  for(let i=1;i<arr.length;i++)join(arr[i],arr[i-1])
  for(let i=0;i<3;i++){
   const a=Math.floor((rand()+.5)*5),b=Math.floor((rand()+.5)*5)
   if(a!==b)join(arr[a],arr[b],rand()>.3?'cup':'')
  }
  validate(g);run('random '+round)
 }
 console.log(count,'equivalence checks')
}
new Function('assert',setup+'\n'+src+'\n('+test.toString()+')()')(assert)
