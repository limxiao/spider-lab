// Compare every matrix entry before and after a rewrite. Each wire carries a
// binary index and p indices stay in node order, independent of the layout.
const fs = require('node:fs'), assert = require('node:assert/strict')
const src=['model','boxes','operations','contract','groups','lessons','rules','transforms','view'].map(name=>fs.readFileSync(__dirname+'/src/'+name+'.js','utf8')).join('\n')
const setup='const document={querySelector(){}}; let pre; const priorNode=id=>node(id,pre.g); function change(name, f){pre={g:clone(g)};f()}'
function test(){
 const mul=([a,b],[c,d])=>[a*c-b*d,a*d+b*c]
 const cis=a=>[Math.cos(a*pi),Math.sin(a*pi)]
 function tensor(d){
  const size=2**d.n.filter(n=>n.t==='p').length
  const out=Array.from({length:size},()=>[0,0])
  const indices=d.n.map(n=>incident(n.i,d).map(e=>d.e.indexOf(e)))
  for(let mask=0;mask<2**d.e.length;mask++){
   let value=mul([d.s[0],0],cis(d.s[1])),port=0
   d.n.forEach((n,i)=>{
    const k=indices[i].length,m=indices[i].reduce((s,j)=>s+((mask>>j)&1),0)
    const [x,y]=cis(n.a)
    if(n.t==='p')port=2*port+m
    if(n.t==='g')value=mul(value,[+(m===0)+(m===k?x:0),m===k?y:0])
    if(n.t==='r'){
     const sign=(-1)**m
     value=mul(value,[(1+sign*x)*2**(-k/2),sign*y*2**(-k/2)])
    }
    if(n.t==='h')value=mul(value,[(m===2?-1:1)*Math.SQRT1_2,0])
   })
   out[port][0]+=value[0];out[port][1]+=value[1]
  }
  return out.flat()
 }
 let count=0
 function verify(opts){
  const label=g.name+' / '+active+' '+variant
  assert(target(),label)
  const a=tensor(g)
  doRule(opts)
  validate(g)
  const b=tensor(g)
  assert.equal(a.length,b.length,label)
  const err=Math.max(...a.map((x,i)=>Math.abs(x-b[i])))
  assert(err<1e-11,label+' error='+err)
  count++
 }
 for(let i=0;i<20;i++){
  sample(i)
  verify({phase:.25,legs:idsOf(incident(sel[0])).slice(0,3),count:2})
  if([1,2,4,5,6,7,9,10,12,14,15].includes(i))verify()
 }
 sample(0)
 for(let i=0;i<5;i++)verify()
 sample(3);active='chop';variant=1;verify()
 sample(8);variant=2;verify({color:'r'})
 sample(8);active='color';variant=2;verify();variant=1;active='color';verify()
 for(const v of [0,.5,1,1.5,.01,1.9]){
  sample(16);node(sel[0]).a=v;verify()
 }
 for(let i=0;i<=100;i++){
  sample(7)
  sel.forEach((j,k)=>node(j).a=norm(i*(k+1)*Math.SQRT2))
  if(i%2===0)sel.forEach(j=>node(j).t=opposite(node(j).t))
  verify()
 }
 for(const v of [0,.25,.5,.75,1,1.5,1.75]){
  for(degrees of [true,false])assert.equal(parsePhase(fmt(v)),v)
 }
 assert.equal(phaseSum(Array(6).fill(1/3)),0)
 assert.equal(phaseSum([1e-14]),1e-14)
 for(const x of ['-2pi','4π','720°','0','0°'])assert.equal(parsePhase(x),0)
 console.log(count+' tensor comparisons and phase round trips passed')
}
new Function('assert',setup+'\n'+src+'\n('+test.toString()+')()')(assert)
