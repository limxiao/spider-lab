const advanced={
 SP:['量子スパイダー',1,1],COPY:['コピー',1,2],ADD:['加算 XOR',2,1],keep:['非破壊測定',1,2],
 dephase:['位相消去',1,1],ctrlX:['古典制御 X',2,1],ctrlZ:['古典制御 Z',2,1]
}
Object.assign(boxTypes,advanced)
const isCtrl=n=>n.op==='ctrlX'||n.op==='ctrlZ'
const processBox=n=>isCtrl(n)||n.op==='keep'||n.op==='dephase'
const angled=n=>n.op==='SP'
function spiderEntry(n,b){
 const a=(n.conj?-1:1)*n.a*pi,x=Math.cos(a),y=Math.sin(a)
 const ones=b.reduce((u,v)=>u+v,0),k=b.length
 if(n.basis==='g')return [Number(ones===0)+Number(ones===k)*x,Number(ones===k)*y]
 const s=ones%2?-1:1,r=2**(-k/2)
 return [(1+s*x)*r,s*y*r]
}
function specialEntry(n,b){
 const [u,v,w]=b
 if(isCtrl(n)){
  const bit=u[0]
  if(n.op==='ctrlX')return [+(v[0]===(bit^w[0])&&v[1]===(bit^w[1])),0]
  return [v[0]===w[0]&&v[1]===w[1]?(-1)**(bit*(v[0]+v[1])):0,0]
 }
 const proj=(i,t)=>ket(n.basis,i,t[0])*ket(n.basis,i,t[1])
 if(n.op==='keep')return [proj(w[0],u)*proj(w[0],v),0]
 return [proj(0,u)*proj(0,v)+proj(1,u)*proj(1,v),0]
}
function expandMeasurement(n){
 const es=sockets(n),x=n.x,y=n.y,k=n.op==='keep'
 const m=makeBox('measure',x,y+85,{basis:n.basis},false)
 const a=makeBox('encode',x,y-85,{basis:n.basis},false)
 mapEnd(es[0],n.i,m.i,0);mapEnd(es[1],n.i,a.i,1)
 if(k){
  const c=add('g',x+65,y)
  wire(m.i,c,1);wire(c,a.i,undefined,0);mapEnd(es[2],n.i,c);morph[c]=n.i
 }else attach(m,1,a,0)
 morph[m.i]=morph[a.i]=n.i;sel=[m.i,a.i]
 remove(n.i)
}
function unfoldControl(n,pairs){
 const e=sockets(n)[0],y=n.y
 const c=add('g',n.x-130,y),legs=[]
 mapEnd(e,n.i,c)
 for(const sign of [-1,1]){
  const id=add(n.op==='ctrlX'?'r':'g',n.x+sign*50,y)
  const edge=wire(c,id)
  if(n.op==='ctrlZ')insert(edge,['h'],[],{x:n.x-65,y:y+sign*54})
  legs.push([id]);morph[id]=n.i
 }
 mult(2);pairs[n.i]=()=>legs
}
function phaseGadget(x,y,phase=.5){
 const a=add('g',x-134,y),b=add('g',x+134,y),c=add('r',x,y),d=add('g',x,y+110,phase)
 for(const i of [a,b]){leg(i,node(i).x,y-160);leg(i,node(i).x,y+160);join(i,c)}
 join(c,d);mult(Math.SQRT2);sel=[d]
}
function allTurns(n){
 const es=sockets(n),down=outer(n,false),up=outer(n,true)
 const ok=(ts,k)=>ts.length&&ts.every(e=>e.k===k)
 if(!es.length||es.some(e=>e.k==='snake'))return null
 const top=ok(up,'cap'),bottom=ok(down,'cup')
 if(!top&&!bottom)return null
 if(es.some(e=>e.k&&e.k!=='tilt'&&!(top&&up.includes(e))&&!(bottom&&down.includes(e))))return null
 return {top,bottom,up,down}
}
function slideAcross(n){
 const {top,bottom,up,down}=allTurns(n)
 const turns=top?up:down,flat=top?down:up
 const otherPos=e=>{
  const m=node(other(e,n.i));return box(m)?socket(m,portAt(e,m.i)):m
 }
 const dest=bounds(turns.map(otherPos))
 const span=Math.max(...turns.map(e=>e.h))
 morph.arc={id:n.i,dy:(top?-1:1)*span*.82}
 n.x=dest.cx
 if(!flat.length)n.y=dest.cy+(top?-132:132)
 else if(top&&bottom)n.x=bounds([...up,...down].map(otherPos)).cx
 n.tr=!n.tr
 for(const e of turns)e.k=''
 for(const [i,e] of flat.entries()){
  e.k=top&&bottom?'':top?'cap':'cup'
  e.h=span+30*(top?i:flat.length-1-i)
 }
 if(mixed(n)||n.op==='discard'||n.op==='noise'){
  if(mixed(n)){
   sockets(n).forEach(e=>setPort(e,n.i,1-portAt(e,n.i)))
   n.op=n.op==='encode'?'measure':'encode'
  }else{
   n.op=n.op==='discard'?'noise':'discard';[n.ins,n.outs]=[n.outs,n.ins]
  }
  n.tr=false
 }
}
function nested(n,out){
 const es=outer(n,out).sort((a,b)=>socket(n,portAt(a,n.i)).x-socket(n,portAt(b,n.i)).x)
 if(!es.length||es.some(e=>node(other(e,n.i)).t!=='p'))throw Error('対象側をすべて自由端にしてください。')
 for(const [j,e] of es.entries()){
  const p=node(other(e,n.i))
  p.x=n.x+boxWidth(n)/2+95+(es.length-j-1)*65
  p.y=n.y+(out?150:-150);e.k=out?'cap':'cup';e.h=68+(es.length-j-1)*45
 }
 sel=[n.i];active='slide';variant=0
}
function toggleLoop(id){
 const n=node(id)
 if(!spider(n))return
 const q=add(n.t,n.x+135,n.y)
 join(id,q);join(id,q);sel=[q];active='plain';variant=0
}
// Matrix rows are outputs, columns are inputs, with binary lexicographic indices.
function realNumber(s){
 if(s==='-'||s==='+')return s==='-'?-1:1
 const m=s.match(/^([+-]?)(?:(\d*\.?\d+(?:e[+-]?\d+)?)|(?:√2|sqrt\(2\)))(?:\/(\d*\.?\d+|√2|sqrt\(2\)))?$/)
 if(!m)throw Error('実数、分数または複素数で入力してください。例　1/√2、−i、0.5+0.5i')
 const v=(m[1]==='-'?-1:1)*(m[2]?+m[2]:Math.SQRT2)/(m[3]?/[√s]/.test(m[3])?Math.SQRT2:+m[3]:1)
 if(!Number.isFinite(v))throw Error('行列に無効な値があります。')
 return v
}
function complexNumber(txt){
 const s=txt.normalize('NFKC').toLowerCase().replaceAll('−','-')
 if(!s.includes('i'))return [realNumber(s),0]
 const v=s.replace(/^([+-]?)i\//,(_,sign)=>sign+'1/').replace('i/','/')
 if(s.includes('i/'))return [0,realNumber(v)]
 if(!s.endsWith('i'))throw Error('虚数単位 i を最後に書きます。')
 const t=s.slice(0,-1)
 const k=t.slice(1).search(/(?<!e)[+-]/)+1
 return k?[realNumber(t.slice(0,k)),realNumber(t.slice(k))]:[0,t?realNumber(t):1]
}
function readMatrix(s,n){
 if(!s.trim())return undefined
 const rows=s.trim().split(/[;\n]+/).map(row=>row.trim().split(/[,、\s]+/))
 if(rows.length!==2**n.outs||rows.some(row=>row.length!==2**n.ins))throw Error('この端子数では '+2**n.outs+' 行 × '+2**n.ins+' 列が必要です。')
 return rows.flat().map(complexNumber)
}
function matrixText(n){
 if(n.branches)return n.branches.map(matrix=>matrixText({...n,matrix,branches:undefined})).join('\n\n')
 if(!n.matrix)return ''
 const width=2**n.ins
 return n.matrix.map(([r,i],j)=>((j&&j%width===0)?'\n':j?' ':'')+(i===0?String(r):r+(i>=0?'+':'')+i+'i')).join('')
}
function isIsometry(n){
 const w=2**n.ins
 for(let i=0;i<w;i++)for(let j=0;j<w;j++){
  let a=0,b=0
  for(const mat of n.branches||[n.matrix])for(let r=0;r<2**n.outs;r++){
   const [x,y]=mat[w*r+i],[z,t]=mat[w*r+j]
   a+=x*z+y*t;b+=x*t-y*z
  }
  if(Math.hypot(a-Number(i===j),b)>1e-8)return false
 }
 return true
}
function isStochastic(n){
 const sums=Array(2**n.ins).fill(0)
 for(const [i,[x,y]] of n.matrix.entries()){
  if(y||x<0)return false
  sums[i%sums.length]+=x
 }
 return sums.every(x=>Math.abs(x-1)<1e-9)
}
function productFactors(n){
 if(!n.matrix||n.branches||!n.ins||!n.outs||n.tr)throw Error('転置していない、入力と出力を持つ行列を選択してください。')
 const w=2**n.ins,m=n.matrix
 let j=0
 for(let i=1;i<m.length;i++)if(Math.hypot(...m[i])>Math.hypot(...m[j]))j=i
 const row=m.slice(j-j%w,j-j%w+w),[x,y]=m[j],d=x*x+y*y
 const column=m.filter((_,i)=>i%w===j%w).map(([a,b])=>d?[(x*a+y*b)/d,(x*b-y*a)/d]:[0,0])
 if(!m.every(([r,s],i)=>{
  const [a,b]=row[i%w],[c,t]=column[Math.floor(i/w)]
  return Math.hypot(r-a*c+b*t,s-a*t-b*c)<1e-9
 }))throw Error('入出力が独立ではありません。行列の階数が 2 以上です。')
 return [row,column]
}
function crack(n){
 const [row,col]=productFactors(n)
 const opts={q:n.q,conj:n.conj}
 const test=makeBox('custom',n.x,n.y+64,{...opts,ins:n.ins,outs:0,title:'テスト',matrix:row},false)
 const state=makeBox('custom',n.x,n.y-64,{...opts,ins:0,outs:n.outs,title:'状態',matrix:col},false)
 for(const [p,e] of sockets(n).entries())mapEnd(e,n.i,p<n.ins?test.i:state.i,p<n.ins?p:p-n.ins)
 remove(n.i);sel=[test.i,state.i];morph[test.i]=morph[state.i]=n.i
}
function setMatrices(n,text){
 const matrices=text.trim()?text.trim().split(/\n\s*\n/).map(s=>readMatrix(s,n)):[]
 if(matrices.length>1&&(!n.q||matrices.length>16))throw Error('複数行列は二重線用です。最大16個まで入力できます。')
 n.matrix=matrices[0]
 n.branches=matrices.length>1?matrices:undefined
 if(n.branches&&['iso','unitary'].includes(n.kind))throw Error('複数の結果には「一般」か「Sure-box」を選択してください。')
}
function matrixBranches(n,bits){
 let r=0,i=0
 for(const matrix of n.branches){
  const z=boxEntry({...n,branches:undefined,matrix},bits)
  r+=z[0];i+=z[1]
 }
 return [r,i]
}
function leakBranch(n){
 if(!n.branches||n.tr)throw Error('転置していない複数行列のボックスを選択してください。')
 const width=2**n.ins,count=2**n.outs,extra=Math.ceil(Math.log2(n.branches.length))
 if(n.outs+extra>4)throw Error('環境用に出力端子が必要です。合計4本まで展開できます。')
 const matrix=[]
 for(let j=0;j<count;j++)for(let k=0;k<2**extra;k++)for(let h=0;h<width;h++)matrix.push(n.branches[k]?.[j*width+h]||[0,0])
 const first=arity(n);n.outs+=extra;n.matrix=matrix;delete n.branches
 for(let p=first;p<arity(n);p++){
  const d=makeBox('discard',socket(n,p).x+110,n.y-125,{},false)
  attach(n,p,d,0);morph[d.i]=n.i
 }
 sel=[n.i]
}
function eraseEnvironment(n){
 if(n.tr||!n.q||n.branches||!n.matrix)throw Error('入力行列を持ち、出力の一部が破棄された量子ボックスを選択してください。')
 const es=outer(n,true),discarded=es.map(e=>node(other(e,n.i)).op==='discard')
 const count=discarded.filter(Boolean).length
 if(!count||!n.ins&&count===n.outs)throw Error('環境として取り込む破棄端子がありません。')
 const width=2**n.ins,branches=Array.from({length:2**count},()=>[])
 for(let r=0;r<2**n.outs;r++){
  let key=0
  for(let j=0;j<n.outs;j++)if(discarded[j])key=2*key+((r>>(n.outs-1-j))&1)
  branches[key].push(...n.matrix.slice(width*r,width*(r+1)))
 }
 let p=n.ins
 es.forEach((e,j)=>{if(discarded[j])remove(other(e,n.i));else setPort(e,n.i,p++)})
 n.outs-=count;n.branches=branches;n.matrix=branches[0];n.kind=isIsometry(n)?'sure':'free'
}
function markIsometry(n){
 if(!n.q||n.tr||n.branches||n.bundle||n.op!=='custom'||n.matrix&&!isIsometry(n)||!n.matrix&&n.kind!=='sure'||n.ins>n.outs)throw Error('単一の行列または非漏出を仮定した量子 Sure-box を選んでください。')
 n.kind=n.ins===n.outs?'unitary':'iso'
}
