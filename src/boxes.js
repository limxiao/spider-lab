// A box retains its canonical port numbers under a bend or reflection.
// Inputs precede outputs. tr swaps sides, conj complex-conjugates the tensor.
const box=n=>n?.t==='b'
const fixed=n=>box(n)||n?.t==='h'
const boxTypes={
 custom:['一般のボックス',1,1], I:['恒等 I',1,1],X:['NOT (X)',1,1],Z:['Z',1,1],S:['S',1,1],H:['Hadamard',1,1],R:['Ry(π/2)',1,1],
 CNOT:['CNOT',2,2],SWAP:['SWAP',2,2],
 zero:['|0⟩',0,1],one:['|1⟩',0,1],plus:['|+⟩',0,1],minus:['|−⟩',0,1],
 discard:['破棄',1,0],noise:['ノイズ',0,1],measure:['測定',1,1],encode:['符号化',1,1],
 sum:['テストの和',1,0],sum2:['4通りの和',2,0],outcome:['テスト',1,0],outcome2:['2粒子のテスト',2,0]
}
const kets=['zero','one','plus','minus']
const gates=['I','X','Z','S','H','R','CNOT','SWAP']
const mixed=n=>['measure','encode'].includes(n.op)
const isSum=n=>['sum','sum2'].includes(n.op)
const isOutcome=n=>['outcome','outcome2'].includes(n.op)
const arity=n=>n.ins+n.outs
const portSide=(n,p)=>(p>=n.ins)!==!!n.tr
const portQ=(n,p)=>n.bundle?.types?n.bundle.types[p]:isCtrl(n)?p!==0:n.op==='keep'?p!==2:mixed(n)?(n.op==='measure'?p===0:p===1):!!n.q
const portAt=(e,id)=>e.u===id?e.up:e.vp
function setPort(e,id,p){
 const key=e.u===id?'up':'vp'
 if(p===undefined)delete e[key];else e[key]=p
}
function sockets(n,d=g){
 return incident(n.i,d).sort((a,b)=>portAt(a,n.i)-portAt(b,n.i))
}
const outer=(n,output)=>sockets(n).filter(e=>portSide(n,portAt(e,n.i))===output)
function wire(u,v,up,vp,q=false,k='',h=90){
 const i=join(u,v,k,h),e=edge(i)
 if(!e)throw Error('同じパーツ同士を直接つなぐことはできません。')
 setPort(e,u,up);setPort(e,v,vp);if(q)e.q=true
 return e
}
function boxWidth(n){
 const text=n.op==='custom'?n.title:n.op
 return Math.max(90,Math.max(n.ins,n.outs)*66,Math.min(176,text.length*16+28))
}
function socket(n,p){
 const out=portSide(n,p),size=p>=n.ins?n.outs:n.ins,index=p>=n.ins?p-n.ins:p
 const direction=!!n.tr!==!!n.conj?-1:1
 const x=n.x+(index-(size-1)/2)*65*direction
 return {x,y:angled(n)?n.y:n.y+(out?-26:26),i:n.i}
}
function addTail(n,p,length=104){
 const pos=socket(n,p),id=add('p',pos.x,pos.y+(portSide(n,p)?-length:length))
 wire(n.i,id,p,undefined,portQ(n,p))
 return id
}
function makeBox(op,x,y,opts={},tails=true){
 const [,ins,outs]=boxTypes[op],i=add('b',x,y),n=node(i)
 Object.assign(n,{op,ins,outs,title:'A',kind:'free',q:true,basis:'g',result:0,tr:false,conj:false},opts)
 if(tails)for(let p=0;p<arity(n);p++)addTail(n,p)
 return n
}
function attach(n,p,m,r,k='',h=90){
 if(portQ(n,p)!==portQ(m,r))throw Error('線の種類が異なります。')
 return wire(n.i,m.i,p,r,portQ(n,p),k,h)
}
function isSure(n){
 if(!box(n))return false
 if(n.tr)return n.q&&(gates.includes(n.op)||n.op==='custom'&&n.kind==='unitary')
 if(processBox(n))return true
 if(n.op==='COPY')return true
 if(n.op==='ADD')return !n.q
 if(angled(n))return n.q&&n.ins===1&&n.outs>0
 if(n.matrix)return n.q?isIsometry(n):isStochastic(n)
 if(n.op==='custom')return n.kind==='sure'||n.q&&['iso','unitary'].includes(n.kind)
 return mixed(n)||isSum(n)||n.op==='discard'||n.q&&(gates.includes(n.op)||kets.includes(n.op))||['I','X','SWAP','CNOT','zero','one'].includes(n.op)
}
function validBox(n,d){
 if(!Object.hasOwn(boxTypes,n.op)||typeof n.title!=='string'||n.title.length>16||
 !['free','sure','iso','unitary'].includes(n.kind)||![n.ins,n.outs].every(x=>Number.isInteger(x)&&x>=0&&x<=4)||!arity(n)||
 !['r','g'].includes(n.basis)||![0,1,2,3].includes(n.result)||['tr','conj','q'].some(k=>typeof n[k]!=='boolean'))return false
 if(n.op!=='custom'&&(n.matrix||n.tensor||n.bundle||n.branches)||n.branches&&!n.matrix||n.tensor&&!n.bundle)return false
 if(n.bundle&&(n.matrix||!Array.isArray(n.bundle.ports)||n.bundle.ports.length!==arity(n)||n.bundle.q!==n.q||n.bundle.ins!==n.ins||n.bundle.outs!==n.outs||!Array.isArray(n.bundle.graph?.n)||!Array.isArray(n.bundle.graph?.e)))return false
 if(n.bundle?.types&&(!Array.isArray(n.bundle.types)||n.bundle.types.length!==arity(n)||!n.bundle.types.every(q=>typeof q==='boolean')))return false
 if(n.tensor&&(!Array.isArray(n.tensor)||n.tensor.length!==2**(arity(n)+(n.bundle?.types?n.bundle.types.filter(Boolean).length:n.q?arity(n):0))||!n.tensor.every(z=>Array.isArray(z)&&z.length===2&&z.every(Number.isFinite))))return false
 if(n.matrix&&(!Array.isArray(n.matrix)||n.matrix.length!==2**arity(n)||!n.matrix.every(a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite))))return false
 if(n.branches&&(!n.q||!Array.isArray(n.branches)||n.branches.length<2||n.branches.length>16||!n.branches.every(m=>Array.isArray(m)&&m.length===2**arity(n)&&m.every(z=>Array.isArray(z)&&z.length===2&&z.every(Number.isFinite)))))return false
 if(n.op!=='custom'&&!angled(n)&&(n.ins!==boxTypes[n.op][1]||n.outs!==boxTypes[n.op][2]))return false
 if(processBox(n)&&(!n.q||n.tr))return false
 if(n.kind==='iso'&&n.ins>n.outs||n.kind==='unitary'&&n.ins!==n.outs)return false
 const es=sockets(n,d)
 return es.length===arity(n)&&es.every((e,p)=>portAt(e,n.i)===p&&!!e.q===portQ(n,p))
}
function assertWiring(d){
 for(const n of d.n){
  if(box(n)&&!validBox(n,d))throw Error('ボックスの端子と接続が一致しません。')
  if(n.t==='p'&&incident(n.i,d).length!==1||n.t==='h'&&incident(n.i,d).length!==2)throw Error('端点の数を確認してください。')
 }
 for(const e of d.e){
  if(e.q&&[e.u,e.v].some(id=>!['p','b'].includes(node(id,d).t)))throw Error('量子線は二重線用の端子につなぎます。測定・符号化で単線に変換できます。')
 }
}
function newEnd(e,id){
 const n=node(id),p=portAt(e,id)
 if(box(n))return addTail(n,p)
 return leg(id,n.x,n.y+(node(other(e,id)).y<n.y?-112:112))
}
function endpoints(d=g){
 return idsOf(d.n.filter(n=>n.t==='p').sort((a,b)=>a.y-b.y||a.x-b.x))
}
function selectedBox(){return sel.length===1&&box(node(sel[0]))?node(sel[0]):null}
function mapEnd(e,id,to,p){
 replace(e,id,to);setPort(e,to,p)
}
// Symbolic phases are linear combinations of five angle variables
// and a numeric offset in multiples of π. Zero coefficients are cancelled.
const symbols='αβγθφ'
const hasSym=n=>!!n?.sym?.some(x=>x)
const phaseZero=n=>!n.a&&!hasSym(n)
function combineSym(ns){
 const s=Array.from(symbols,(_,i)=>ns.reduce((sum,n)=>sum+(n.sym?.[i]||0),0))
 return s.some(x=>x)?s:undefined
}
const negative=s=>s?.map(x=>-x)
function phaseText(n,empty=false){
 let s=''
 n.sym?.forEach((v,i)=>{
  if(!v)return
  const a=Math.abs(v)
  let k=a,den=''
  for(let q=2;q<=360&&!Number.isInteger(a);q++)if(Math.round(a*q)/q===a){k=Math.round(a*q);den='/'+q;break}
  s+=(v<0?'−':s?'+':'')+(k===1?'':k)+symbols[i]+den
 })
 if(n.a||!s&&(!empty||n.zero))s+=(s?'+':'')+fmt(n.a)
 return s
}
function parseExpr(txt){
 let s=txt.normalize('NFKC').toLowerCase().replace(/−/g,'-').replace(/[×·]/g,'*').replace(/\s/g,'')
 ;['alpha','beta','gamma','theta','phi','pi'].forEach((word,i)=>s=s.replaceAll(word,(symbols+'π')[i]))
 if(!s||s.length>200)throw Error('位相の長さを確認してください。')
 let pos=0
 const constant=x=>({x})
 const angle=t=>t.v||[t.x/(degrees?180:pi),0,0,0,0,0]
 const scale=(t,k)=>t.v?{v:t.v.map(n=>n*k)}:constant(t.x*k)
 const add=(l,r)=>!l.v&&!r.v?constant(l.x+r.x):{v:angle(l).map((x,i)=>x+angle(r)[i])}
 function atom(){
  const c=s[pos]
  if(c==='+'||c==='-'){pos++;return scale(atom(),c==='-'?-1:1)}
  if(c==='('){pos++;const a=sum();if(s[pos++]!==')')throw Error('括弧が閉じていません。');return a}
  if(c&&symbols.includes(c)){pos++;const v=[0,0,0,0,0,0];v[1+symbols.indexOf(c)]=1;return {v}}
  if(c==='π'){pos++;return {v:[1,0,0,0,0,0]}}
  const m=s.slice(pos).match(/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/)
  if(!m)throw Error('位相の例　(α+β)/2、2θ−π/4、45°')
  pos+=m[0].length
  if(s[pos]==='°'){pos++;return {v:[Number(m[0])/180,0,0,0,0,0]}}
  return constant(Number(m[0]))
 }
 function product(){
  let x=atom()
  while(pos<s.length&&!'+-)'.includes(s[pos])){
   const op=s[pos]
   if(op==='*'||op==='/')pos++
   const b=atom()
   if(op==='/'){
    if(b.v||!b.x)throw Error('割る数には 0 以外の数値を使ってください。')
    x=scale(x,1/b.x)
   }else{
    if(x.v&&b.v)throw Error('記号の積は使えません。線形式を入力してください。')
    x=x.v?scale(x,b.x):scale(b,x.x)
   }
  }
  return x
 }
 function sum(){
  let x=product()
  while(s[pos]==='+'||s[pos]==='-'){const op=s[pos++];x=add(x,scale(product(),op==='+'?1:-1))}
  return x
 }
 const [a,...sym]=angle(sum())
 if(pos!==s.length||![a,...sym].every(x=>Number.isFinite(x)&&Math.abs(x)<1e8))throw Error('記号式の値を確認してください。')
 return {a:norm(a),sym:combineSym([{sym}])}
}
const chapterRules={
 bend:['脚の曲げ伸ばし','1.5','自由な入力端を上へ曲げ、出力として扱います。','出力を下へ曲げる','曲げた脚を戻す'],
 slide:['スライドと転置','1.3','入力側のカップ、または出力側のキャップをすべて渡り、ボックスを転置します。'],
 cancel:['逆変換を相殺','1.5','同じ等長写像の後に随伴をつなぐと、元の線に戻ります。ユニタリなら逆順でも相殺できます。'],
 trace:['出力の破棄','3.1','Sure-box の出力がすべて破棄されたとき、入力を直接破棄できます。'],
 tests:['テストの和','3.1','すべての測定結果をまとめたテストを破棄に置き換えます。','2通りに展開','4通りに展開'],
 channel:['測定と符号化','4.1','符号化の直後に同じ基底で測定すると恒等線に、異なる基底では一様な乱数になります。','単線の破棄を展開'],
 unpack:['二重線の展開','4.1','量子線を共役側と元の側に分け、測定・符号化をスパイダー、破棄をキャップで表します。'],
 decompose:['ゲートを展開','2.3','単線のゲートや状態を分解します。非破壊測定と位相消去は測定と符号化に分けます。']
}
const chapterDescriptions={
 bend:['','自由な出力端を下へ曲げ、入力として扱います。','カップやキャップにした自由な脚を伸ばし、元の向きに戻します。'],
 tests:['','破棄を、測定結果 0 と 1 を足したテストとして表します。','同じ線種の破棄を2個選び、00・01・10・11 のテストの和としてまとめます。'],
 channel:['','古典線の破棄またはノイズを、位相 0 の緑の1本脚に置き換えます。']
}
const chapterExamples=[
 ['カップを滑るボックス','転置して反対側へ移動','slide'],
 ['ボックスを状態に変換','入力を上に曲げる','bend'],
 ['逆変換と相殺','ユニタリと随伴をつなぐ','cancel'],
 ['出力をすべて破棄','CNOT の2出力を破棄','trace'],
 ['測定結果の和','2通りのテストをまとめる','tests'],
 ['4通りのテスト','2粒子の測定結果を合計','tests'],
 ['基底が同じとき','符号化と測定で元に戻る','channel'],
 ['基底が異なるとき','情報が消え、乱数が残る','channel'],
 ['測定と破棄','測定結果を読み捨てる','trace'],
 ['量子線を開く','測定を3本脚に展開','unpack'],
 ['CNOT の内部','制御と標的の2点に分解','decompose'],
 ['Sure-state','状態を破棄して 1 を得る','trace'],
 ['文字式の位相','α と −α を消去する','fuse'],
 ['一般の Sure-box','2入力から3出力の過程','trace'],
 ['測定の確率','|+⟩ で結果 0 を得る確率','unpack'],
 ['キャップを滑るボックス','テスト側で転置する','slide'],
 ['エンコードの展開','赤の基底で古典ビットを符号化','unpack'],
 ['ベル状態の測定','検算で4通りの結果を比べる','tests']
]
function chapterSample(j){
 let n,m
 const B=(op,x,y,opts)=>makeBox(op,x,y,opts,false)
 const keep=(...ns)=>sel=ns.map(n=>n.i)
 if(j===0||j===15){
  n=B('R',-110,0,{q:false})
  const p=j===0?0:1
  addTail(n,1-p,158)
  wire(n.i,add('p',110,p?184:-184),p,undefined,false,p?'cap':'cup',118)
  keep(n)
 }else if(j===1){
  n=makeBox('S',0,0,{q:false});sel=[sockets(n)[0].i]
 }else if(j===2){
  n=B('S',0,78);m=B('S',0,-78,{tr:true,conj:true})
  addTail(n,0);addTail(m,0);attach(n,1,m,1);keep(n,m)
 }else if([3,8,11,13].includes(j)){
  const a=j===13?{ins:2,outs:3,kind:'sure',title:'B'}:{}
  n=B(j===3?'CNOT':j===8?'measure':j===11?'zero':'custom',0,30,a)
  const arr=[n]
  for(let p=0;p<arity(n);p++)if(p<n.ins)addTail(n,p,140)
  else{
   m=B('discard',(p-n.ins-(n.outs-1)/2)*126,-129,{q:portQ(n,p)})
   attach(n,p,m,0);arr.push(m)
  }
  keep(...arr)
 }else if(j===4||j===5){
  n=B(j===4?'sum':'sum2',0,-60)
  for(let p=0;p<n.ins;p++)addTail(n,p,196)
  keep(n)
 }else if(j===6||j===7){
  n=B('encode',0,78);m=B('measure',0,-78,{basis:j===6?'g':'r'})
  attach(n,1,m,0);addTail(n,0);addTail(m,1);keep(n,m)
 }else if(j===9||j===16){
  n=makeBox(j===9?'measure':'encode',0,0,{basis:j===9?'g':'r'})
  keep(n)
 }else if(j===10){
  n=makeBox('CNOT',0,0,{q:false});keep(n)
 }else if(j===12){
  const a=add('g',0,-74,.5),b=add('g',0,74)
  node(a).sym=[1,0,0,0,0];node(b).sym=[-1,0,0,0,0]
  leg(a,0,-212);leg(b,0,212);join(a,b);sel=[a,b]
 }else if(j===17){
  const left=B('plus',-88,175),right=B('zero',88,175)
  const c=B('CNOT',0,0),s=B('sum2',0,-175)
  attach(left,0,c,0);attach(right,0,c,1)
  attach(c,2,s,0);attach(c,3,s,1);keep(s)
 }else if(j===14){
  n=B('plus',0,87);m=B('outcome',0,-87)
  attach(n,0,m,0);keep(n)
 }
}
