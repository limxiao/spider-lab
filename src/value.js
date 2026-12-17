// Each double wire indexes a pair (bra, ket). A doubled linear map has
// entries conjugate(A[bra]) * A[ket]. A measurement returns a single bit.
const root=Math.SQRT1_2
function gateEntry(n,b){
 const [x,y,z,w]=b
 if(n.op==='custom'&&n.matrix){
  const index=b.slice(n.ins).concat(b.slice(0,n.ins)).reduce((s,t)=>s*2+t,0)
  const [re,im]=n.matrix[index];return [re,n.conj?-im:im]
 }
 if(angled(n))return spiderEntry(n,b)
 if(n.op==='COPY')return [+(x===y&&y===z),0]
 if(n.op==='ADD')return [+((x^y)===z),0]
 switch(n.op){
 case 'I':return [+(x===y),0]
 case 'X':return [+(x!==y),0]
 case 'Z':return [x===y?1-2*x:0,0]
 case 'S':return [!x&&!y?1:0,x&&y?(n.conj?-1:1):0]
 case 'H':return [x&&y?-root:root,0]
 case 'R':return [x&&!y?-root:root,0]
 case 'CNOT':return [+(x===z&&(x^y)===w),0]
 case 'SWAP':return [+(x===w&&y===z),0]
 case 'zero':return [1-x,0]
 case 'one':return [x,0]
 case 'plus':return [root,0]
 case 'minus':return [x?-root:root,0]
 }
 throw Error('未定義のボックス')
}
const ket=(basis,v,x)=>basis==='g'?+(v===x):v&&x?-root:root
function boxEntry(n,bits){
 if(n.branches)return matrixBranches(n,bits)
 if(n.bundle){
  const i=bits.flat().reduce((s,x)=>s*2+x,0),[r,v]=n.tensor[i]
  return [r,n.conj?-v:v]
 }
 if(processBox(n))return specialEntry(n,bits)
 const proj=(v,pair)=>ket(n.basis,v,pair[0])*ket(n.basis,v,pair[1])
 if(mixed(n)){
  const c=n.op==='measure'?1:0
  return [proj(bits[c][0],bits[1-c]),0]
 }
 if(isOutcome(n)||isSum(n)||['discard','noise'].includes(n.op)){
  let a=0
  const start=isOutcome(n)?n.result:0,end=isOutcome(n)?start+1:1<<n.ins
  if(n.op==='noise'||n.op==='discard')return [+(!n.q||bits[0][0]===bits[0][1]),0]
  for(let t=start;t<end;t++)a+=bits.reduce((v,p,i)=>{
   const r=(t>>(bits.length-1-i))&1
   return v*(n.q?proj(r,p):+(p[0]===r))
  },1)
  return [a,0]
 }
 const [x,y]=gateEntry(n,bits.map(p=>p[0]))
 if(!n.q)return [x,y]
 const [z,w]=gateEntry(n,bits.map(p=>p[1]))
 return [x*z+y*w,x*w-y*z]
}
function bitWidth(d){return d.e.reduce((s,e)=>s+(e.q?2:1),0)}
function portWidth(d){return endpoints(d).reduce((s,i)=>s+(incident(i,d)[0].q?2:1),0)}
function reason(d){
 if(d.n.some(n=>box(n)&&n.op==='custom'&&!n.matrix&&!n.tensor))return '行列が未入力のボックスがあります。ダブルクリックして行列を入力するか、仮定した性質で変形できます。'
 if(d.n.some(hasSym))return '文字を含む位相があります。値を代入すると数値で検算できます。'
 if(d.n.length>300||portWidth(d)>12)return '検算は単線換算で端点12個・パーツ300個までです。'
 return ''
}
function amplitudes(d,ports){return contract(d,ports)}
function showValue(){
 try{presentValue()}catch(err){dialog('検算','<p>'+esc(err.message)+'</p>')}
}
function presentValue(){

 const ports=endpoints(g),why=reason(g)
 if(why){
  dialog('検算','<p>'+why+'</p>'+(g.n.some(hasSym)?'<button data-action="substitute" class="primary">変数に値を代入</button>':''));return
 }
 const doubled=g.e.some(e=>e.q)
 const values=amplitudes(g,ports)
 const last=past.at(-1),prev=last?.before.g
 const str=x=>Math.abs(x)<1e-12?'0':String(+x.toPrecision(8))
 function complex([x,y]){
  if(str(y)==='0')return str(x)
  if(str(x)==='0')return str(y)+'i'
  return str(x)+(y<0?' − ':' + ')+str(Math.abs(y))+'i'
 }
 let result=''
 let oldPorts=ports
 if(last?.name===chapterRules.unpack[0]){
  const original=endpoints(prev)
  const expanded=original.flatMap(i=>incident(i,prev)[0].q?[+Object.keys(last.map).find(j=>last.map[j]===i),i]:[i])
  if(same(expanded,ports)){ports.splice(0,ports.length,...expanded);oldPorts=original;values.splice(0,values.length,...amplitudes(g,ports))}
 }
 if(prev&&!reason(prev)&&same(oldPorts,endpoints(prev))&&portWidth(g)===portWidth(prev)&&!['例題','読込','新規作成'].includes(last.name)){
  let old
  try{old=amplitudes(prev,oldPorts)}catch{}
  if(old){
  const ok=values.every((v,i)=>v.every((x,j)=>Math.abs(x-old[i][j])<1e-9*Math.max(1,Math.abs(x))))
  result=`<div class="verified ${ok?'':'different'}">${icon(ok?'CheckCircle2':'Info',18)}「${esc(last.name)}」の前後で値が${ok?'一致しました':'変わりました'}</div>`
 }
 }
 if(ports.length===1&&incident(ports[0])[0].q){
  const trace=values[0].map((x,j)=>x+values[3][j])
  result+='<p>密度行列の対角和　<strong>'+complex(trace)+'</strong><br>測定結果を指定した未正規化の出力では、対角和がその結果の確率です。</p>'
 }
 const sums=g.n.filter(isSum)
 if(!ports.length&&sums.length===1){
  const test=sums[0]
  const rows=Array.from({length:1<<test.ins},(_,i)=>{
   const branch=clone(g),n=node(test.i,branch)
   n.op=test.ins===1?'outcome':'outcome2';n.result=i
   const value=amplitudes(branch,[])[0]
   return '<tr><td>'+i.toString(2).padStart(test.ins,'0')+'</td><td>'+complex(value)+'</td></tr>'
  }).join('')
  result+='<h3>結果ごとの内訳</h3><div class="results"><table><thead><tr><th>測定結果</th><th>値</th></tr></thead><tbody>'+rows+'</tbody></table></div><p>正規化された量子状態を測定した場合、各行の値がその結果の確率になります。下の表の A は全結果の和です。</p>'
 }
 if(ports.length){
  const frame=bounds(g.n.concat(g.e.map(e=>edgePoint(e,.5))))
  const fig=g.e.map(e=>wireArt(dpath(controls(e)),e)).join('')+g.n.map(n=>n.t==='p'?circle(n.x,n.y,19,'white',purple,3)+label(n.x,n.y,ports.indexOf(n.i)+1,24,purple):`<g transform="translate(${n.x} ${n.y})">${drawNode(n)}</g>`).join('')
  result+=`<svg class="splitfig verifyfig" viewBox="${frame.x-44} ${frame.y-44} ${frame.w+88} ${frame.h+88}">${fig}</svg><p>端点の番号順に 0 または 1 を割り当て、内部のワイヤーについて和を取ります。全体の係数も含みます。${doubled?"二重線の端点は共役側、元の側の順で2桁です。":""}</p>`
 }else result+='<p>閉じた図の値を全体の係数も含めて求めます。</p>'
 result+=`<div class="results"><table><thead><tr><th>${ports.length?'端点の値':'端点'}</th><th>値 A</th>${doubled?'':'<th>|A|²</th>'}</tr></thead><tbody>${values.map(([x,y],i)=>`<tr><td>${ports.length?i.toString(2).padStart(portWidth(g),'0'):'なし'}</td><td>${complex([x,y])}</td>${doubled?'':'<td>'+str(x*x+y*y)+'</td>'}</tr>`).join('')}</tbody></table></div><p>正規化した純粋状態とテストの内積 A では、|A|² が確率です。すでに二重化した図では、値を重ねて2乗しません。</p><p>計算は浮動小数点で行い、比較には 10⁻⁹ の許容誤差を使います。</p>`
 dialog('図式の検算',result)
}
