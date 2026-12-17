// Sum internal binary indices one at a time, eliminating the narrowest
// neighbourhood first. Keep the original port order even on bare wires.
function contract(d,ports){
 let counter=0
 const indices=new Map(d.e.map(e=>[e.i,e.q?[counter++,counter++]:[counter++]]))
 const outside=ports.flatMap(i=>indices.get(incident(i,d)[0].i))
 const todo=new Set(Array.from({length:counter},(_,i)=>i).filter(i=>!outside.includes(i)))
 const C=[d.s[0]*Math.cos(pi*d.s[1]),d.s[0]*Math.sin(pi*d.s[1])]
 const allocate=k=>{
  if(k>19)throw Error('途中のテンソルが大きすぎます。図を部分的に簡約してから検算してください。')
  return new Float64Array(2**(k+1))
 }
 let factors=d.n.filter(n=>n.t!=='p').map(n=>{
  const es=box(n)?sockets(n,d):incident(n.i,d)
  const legs=es.map(e=>indices.get(e.i)),vars=legs.flat(),data=allocate(vars.length)
  const k=legs.length,x=Math.cos(pi*n.a),y=Math.sin(pi*n.a)
  for(let mask=0;mask<2**vars.length;mask++){
   if(box(n)){
    let j=0
    const z=boxEntry(n,legs.map(p=>p.map(()=>mask>>j++&1)))
    data[2*mask]=z[0];data[2*mask+1]=z[1]
   }else{
    let ones=0
    for(let u=mask;u;u&=u-1)ones++
    if(n.t==='h')data[2*mask]=ones===2?-root:root
    else if(n.t==='g'){
     data[2*mask]=Number(ones===0)+(ones===k?x:0)
     data[2*mask+1]=ones===k?y:0
    }else {
     const s=ones%2?-1:1,f=2**(-k/2)
     data[2*mask]=(1+s*x)*f;data[2*mask+1]=s*y*f
    }
   }
  }
  return {vars,data}
 })
 let work=0
 while(todo.size){
  let chosen,fs,union
  for(const id of todo){
   const found=factors.filter(f=>f.vars.includes(id))
   const us=[...new Set(found.flatMap(f=>f.vars))]
   if(!union||us.length<union.length){chosen=id;fs=found;union=us}
  }
  todo.delete(chosen)
  if(!fs.length){C[0]*=2;C[1]*=2;continue}
  const vars=union.filter(i=>i!==chosen),data=allocate(vars.length)
  const maps=fs.map(f=>f.vars.map(i=>i===chosen?1:2<<vars.indexOf(i)))
  work+=2**union.length*fs.length
  if(work>30000000)throw Error('計算量が多いため、先に図を簡約してください。')
  for(let m=0;m<2**union.length;m++){
   let a=1,b=0
   for(let j=0;j<fs.length;j++){
    const map=maps[j],table=fs[j].data
    let idx=0
    for(let i=0;i<map.length;i++)if(m&map[i])idx|=2<<i
    const r=table[idx],s=table[idx+1],z=a*r-b*s
    b=a*s+b*r;a=z
   }
   data[m&~1]+=a;data[(m&~1)+1]+=b
  }
  factors=factors.filter(f=>!fs.includes(f));factors.push({vars,data})
 }
 const ordered=outside.slice().reverse()
 return Array.from({length:2**ordered.length},(_,row)=>{
  const bits=new Map()
  for(let j=0;j<ordered.length;j++){
   const key=ordered[j],value=(row>>j)&1
   if(bits.has(key)&&bits.get(key)!==value)return [0,0]
   bits.set(key,value)
  }
  let [a,b]=C
  for(const {vars,data} of factors){
   const idx=vars.reduce((m,i,j)=>m|(bits.get(i)<<(j+1)),0)
   const z=a*data[idx]-b*data[idx+1];b=a*data[idx+1]+b*data[idx];a=z
  }
  return [a,b]
 })
}
