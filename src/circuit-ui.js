let shownCircuit
function circuitFactor(c){
 const [r,a]=c.s
 return (+r.toPrecision(7))+(r&&a?' · exp(i·'+fmt(a)+')':'')
}
function circuitInfo(n){
 const op=n.op,k=kets.indexOf(op),b=n.basis==='r'?'X':'Z'
 if(k>=0){
  const v=['0','1','+','−'][k]
  return n.tr?['⟨'+v+'|','射影','測定で指定した状態が得られた枝を取り出します。','post']:['|'+v+'⟩','状態の準備','この線を |'+v+'⟩ から開始します。','init']
 }
 if(angled(n)){
  const a=phaseText(n)
  return ['P'+(b==='X'?'ₓ':'')+'('+a+')',b+' 位相ゲート',b==='Z'?'|1⟩ 成分だけに位相 '+a+' を加えます。':'H → P('+a+') → H の順で作用させます。',b==='Z'?'phase':'xphase']
 }
 if(isOutcome(n)){
  return n.tr?['|'+b+n.result+'⟩','指定した結果の準備','測定の効果を転置した状態を準備します。','init']:
   [(n.q?b:'')+' = '+n.result,'測定結果の選別',(n.q?b+' 基底で測定し、':'')+'結果が '+n.result+' の枝だけを残します。','post']
 }
 if(isSum(n))return [n.tr?'Σᵀ':'Σ','測定結果の和','測定結果の重みを足し合わせます。','measure']
 if(op==='custom'){
  const title=n.title+(n.tr&&n.conj?'†':n.tr?'ᵀ':n.conj?'*':'')
  return [title,'一般のボックス',n.matrix?'入力した行列を持つ演算として残しています。':'行列が未定義のため、名前付きの演算として残しています。','custom']
 }
 const map={
  H:['H','アダマール','Z 基底と X 基底を入れ替えます。'],
  X:['X','ビット反転','|0⟩ と |1⟩ を入れ替えます。','xphase'],
  Z:['Z','位相反転','|1⟩ に位相 '+fmt(1)+' を加えます。','phase'],
  S:[n.conj?'S†':'S','位相ゲート','|1⟩ に位相 '+fmt(n.conj?1.5:.5)+' を加えます。','phase'],
  R:['Ry('+fmt(.5)+')','Y 軸回転','Y 軸の周りに '+fmt(.5)+' 回転します。'],
  CNOT:['CX','制御 NOT','● が 1 のとき、⊕ のビットを反転します。'],
  SWAP:['SWAP','入れ替え','2本の線の状態を交換します。'],
  measure:['M'+b,'測定',b+' 基底で測定し、結果を古典ビットに記録します。','measure'],
  encode:['E'+b,'符号化','古典ビットから '+b+' 基底の状態を準備します。','init'],
  keep:['M'+b+'⁺','非破壊測定',b+' 基底で測定し、測定後の量子状態と古典ビットを残します。','measure'],
  dephase:['Δ'+b,'位相消去',b+' 基底で測定し、結果を読み捨てます。','measure'],
  ctrlX:['X','古典制御 X','測定結果が 1 のときに X を作用させます。','xphase'],
  ctrlZ:['Z','古典制御 Z','測定結果が 1 のときに Z を作用させます。','phase'],
  discard:['捨','破棄','この線の情報を捨てます。','measure'],
  noise:['混','ノイズ','正規化前のノイズを準備します。','init'],
  COPY:[n.tr?'COPYᵀ':'COPY','コピー','計算基底の値を複製する写像'+(n.tr?'の転置':'')+'です。','custom'],
  ADD:[n.tr?'XORᵀ':'XOR','排他的論理和','2つのビットの排他的論理和をとる写像'+(n.tr?'の転置':'')+'です。','custom']
 }
 return map[op]||[op,op,'図中の演算を適用します。']
}
function prepareCircuitUI(c){
 const classical=new Set()
 for(const o of c.ops){
  const n=o.n
  if(mixed(n)||isCtrl(n)||['keep','COPY','ADD'].includes(n.op))for(const t of o.lanes)if(!c.tracks[t].q)classical.add(t)
  o.info=circuitInfo(n)
 }
 let q=0,b=0
 for(const [i,t] of c.tracks.entries()){
  t.classical=classical.has(i)
  t.label=t.classical?'c'+b++:'q'+q++
  t.first=0;t.last=c.depth+1
 }
 for(const o of c.ops){
  o.ins.filter(t=>!o.outs.includes(t)).forEach(i=>c.tracks[i].last=o.col+1)
  o.outs.filter(t=>!o.ins.includes(t)).forEach(i=>c.tracks[i].first=o.col+1)
 }
 c.post=c.ops.filter(o=>o.info[3]==='post').length
 c.custom=c.ops.filter(o=>o.n.op==='custom').length
 c.scaled=c.s[0]!==1||!!c.s[1]
 c.bits=b
 c.order=c.ops.slice().sort((x,y)=>x.col-y.col||Math.min(...x.lanes)-Math.min(...y.lanes))
}
function circuitSVG(c,exporting=false){
 const dark=darkUI,panel=dark?'#151a27':'#f8f9fd',fg=dark?'#dee5fb':'#343951',sub=dark?'#abb5d0':'#596380'
 const accent=dark?'#baabff':'#6943de',wireColor=dark?'#8c9ab9':'#77829f'
 const w=Math.max(360,212+c.depth*106),h=Math.max(128,60+c.tracks.length*66)
 const y=t=>58+66*t,x=col=>88+(w-158)*col/(c.depth+1)
 const tx=(a,b,s,size=13,color=fg)=>label(a,b,esc(s),size,color)
 const gateColors=dark?{
  default:['#39305f','#a590ff','#ede7ff'],phase:['#144539','#54d8ae','#a6f5d2'],xphase:['#4a283d','#f28b9d','#ffd4dd'],measure:['#253e60','#80b4ff','#c5dfff'],post:['#563722','#eead60','#ffe0b7'],init:['#213c50','#72c1dc','#c4edff'],custom:['#373b50','#a3accb','#f3f2ff']
 }:{
  default:['#ede7ff','#8b70ef','#5235bd'],phase:['#d0f9e8','#43bd91','#13553b'],xphase:['#ffe3e5','#eb8798','#a2354d'],measure:['#dcecfe','#7cacf1','#295fa5'],post:['#ffeed1','#e7a958','#7b471c'],init:['#e0f4ff','#76b6d5','#205e7f'],custom:['#e8ebf5','#adb7d1','#383d59']
 }
 let lines='',gates='',marks=''
 for(let col=1;col<=c.depth;col++){
  marks+=tx(x(col),19,String(col).padStart(2,'0'),11,sub)
 }
 for(const [i,t] of c.tracks.entries()){
  const a=x(t.first),b=x(t.last),v=y(i)
  lines+=tx(57,v,t.label,14,fg)
  if(t.input)lines+=tx(21,v,'入'+(c.inputs.indexOf(t.input)+1),11,sub)
  if(t.output)lines+=tx(w-30,v,'出'+(c.outputs.indexOf(t.output)+1),12,sub)
  for(const r of t.classical?[-2.1,2.1]:[0])lines+=path('M'+a+' '+(v+r)+'H'+b,t.classical?1.3:1.9,wireColor)
  if(t.output)lines+=path('M'+(b-6)+' '+(v-5)+'l6 5 -6 5',1.8,wireColor)
 }
 if(!c.tracks.length)lines+=tx(w/2,h/2,'スカラー  '+circuitFactor(c),16)
 for(const [j,o] of c.order.entries()){
  const {ins,outs,lanes,n,info}=o,u=x(o.col+1),v=lanes.map(y),top=Math.min(...v),bottom=Math.max(...v)
  const [title,caption,,family]=info
  let body=''
  const drawGate=(cy,title,f=family)=>{
   const [fill,stroke,color]=gateColors[f]||gateColors.default
   const gw=clamp(19+title.length*9.6,44,94)
   return '<rect x="'+(u-gw/2)+'" y="'+(cy-20)+'" width="'+gw+'" height="40" rx="9" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.6"/>'+tx(u,cy,title,Math.min(16,(gw-9)/(title.length*.68||1)),color)
  }
  const dot=(v,r=5)=>circle(u,v,r,accent,accent,1)
  if(lanes.length>1){
   body+=path('M'+u+' '+top+'V'+bottom,6,panel)
   body+=path('M'+u+' '+top+'V'+bottom,2.3,accent)
  }
  if(n.op==='CNOT'){
   const t=y(ins[1])
   body+=dot(y(ins[0]),6)+circle(u,t,15,panel,accent,2.4)+path('M'+(u-9)+' '+t+'h18M'+u+' '+(t-9)+'v18',2.2,accent)
  }else if(n.op==='SWAP'){
   for(const t of v)body+=path('M'+(u-8)+' '+(t-8)+'l16 16m0 -16l-16 16',2.7,accent)
  }else if(isCtrl(n)){
   body+=dot(y(ins[0]))+drawGate(y(ins[1]),title)
  }else if(mixed(n)||n.op==='keep'){
   const qt=lanes.find(i=>c.tracks[i].q),bt=lanes.find(i=>i!==qt)
   body+=drawGate(y(qt),title)+circle(u,y(bt),5,panel,accent,2)
  }else{
   for(const t of v.slice(1))body+=dot(t,4)
   body+=drawGate(v[0],title)
  }
  const attr=exporting?'':' data-action="cstep:'+j+'" aria-label="'+esc(caption)+'"'
  gates+='<g'+attr+'><title>'+esc(caption)+'</title><rect class="gateHalo" x="'+(u-49)+'" y="'+(top-27)+'" width="98" height="'+(bottom-top+54)+'" rx="12" fill="'+accent+'" fill-opacity="0"/>'+body+'</g>'
 }
 const pad=exporting?52:0
 const title=c.name+'　× '+circuitFactor(c)
 const header=exporting?tx(w/2,25,title,Math.min(15,(w-20)/title.length)):''
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+(h+pad)+'" width="'+w+'" height="'+(h+pad)+'" font-family="Arial, sans-serif" aria-label="量子回路図"><rect width="100%" height="100%" fill="'+panel+'"/>'+header+'<g transform="translate(0 '+pad+')">'+marks+lines+gates+'</g></svg>'
}
function circuitSource(c){
 if(!g.n.length)return ''
 const pts=g.n.flatMap(n=>box(n)?[{x:n.x-boxWidth(n)/2,y:n.y},{x:n.x+boxWidth(n)/2,y:n.y}]:[n])
 const b=bounds(pts.concat(g.e.flatMap(e=>[.25,.5,.75].map(t=>edgePoint(e,t)))))
 const wires=g.e.map(e=>wireArt(dpath(controls(e)),e)).join('')
 const art=g.n.map(n=>{
  if(n.t==='p'){
   const input=c.inputs.includes(n.i),idx=(input?c.inputs:c.outputs).indexOf(n.i)+1
   return circle(n.x,n.y,22,paper,purple,3)+label(n.x,n.y,(input?'入':'出')+idx,16,ink)
  }
  return '<g transform="translate('+n.x+' '+n.y+')">'+drawNode(n)+'</g>'
 }).join('')
 return '<svg viewBox="'+[b.x-53,b.y-53,b.w+106,b.h+106].join(' ')+'">'+wires+art+'</svg>'
}
function openCircuit(){
 try{
  let c=extractCircuit(g)
  c.check=checkCircuit(g,c)
  if(c.check.ok===false&&g.n.some(n=>n.op==='custom')){
   c=extractCircuit(g,false)
   c.check=checkCircuit(g,c)
  }
  if(c.check.ok===false)throw Error('検算で値の違いを検出したため、回路を確定できませんでした。端点や結線を確認してください。')
  c.step=-1;shownCircuit=c;showCircuit(c)
 }catch(e){dialog('量子回路への変換','<p>'+esc(e.message)+'</p>')}
}
function showCircuit(c){
 prepareCircuitUI(c)
 const badge=c.check.ok?'<span class="cOk">'+icon('CheckCircle2',16)+'検算一致</span>':'<span class="cSkip">'+icon('Info',16)+'数値検算なし</span>'
 const buttons='<div class="segment"><button class="'+(degrees?'':'on')+'" data-action="cunit:rad">rad</button><button class="'+(degrees?'on':'')+'" data-action="cunit:deg">°</button></div>'
 const info=[]
 if(c.scaled)info.push('元の図式の値は、回路の値に <strong>'+esc(circuitFactor(c))+'</strong> を掛けたものです。')
 if(c.post)info.push('オレンジの '+c.post+' 箇所で指定した結果を選びます。常に成功する回路ではありません。')
 if(c.bits)info.push('回路の二重線 c は古典ビットです。')
 if(c.resynthesised)info.push('図全体が係数を除いてユニタリだったため、射影を使わずに分解しました。')
 if(c.bridges)info.push('閉路はベル対と射影で開いています。')
 if(c.custom)info.push('一般のボックスは名前付きの演算として残しています。物理的に実行可能とは限りません。')
 if(c.check.skip)info.push(esc(c.check.skip))
 const metrics='<div class="cMetrics"><span>入力 <b>'+c.inputs.length+'</b></span><span>出力 <b>'+c.outputs.length+'</b></span><span>操作 <b>'+c.ops.length+'</b></span>'+badge+'</div>'
 const note=info.length?'<p class="cNote">'+info.join(' ')+'</p>':''
 const source='<section class="cOrigin"><h3>元の図式</h3><div>'+circuitSource(c)+'</div></section>'
 const controls='<div class="cSteps">'+btn('cprev','ChevronLeft','前の操作','',false,17)+'<button data-action="cstep:-1" id="cStepLabel">全体</button>'+btn('cnext','ChevronRight','次の操作','',false,17)+'</div>'
 const zoomButtons='<div class="cZoom">'+btn('czoom:minus','Minus','回路を縮小','',false,15)+btn('czoom:fit','Maximize','回路全体を表示','',false,14)+btn('czoom:plus','Plus','回路を拡大','',false,15)+'</div>'
 const scroll='<section class="cResult"><h3>量子回路 '+icon('ArrowRight',16)+'<span>時間の向き</span>'+zoomButtons+'</h3><div id="cScroll">'+circuitSVG(c)+'</div></section>'
 const qasm=circuitQasm(c)
 const footer='<div class="cFoot"><button class="cSave" data-action="csvg">'+icon('Download',16)+'SVG 保存</button>'+(qasm?'<button class="cSave" data-action="cqasm">'+icon('FileDown',16)+'OpenQASM</button>':'')+'<div class="space"></div><button class="primary" data-action="capply">'+icon('Pencil',16)+'回路を編集</button></div>'
 dialog('量子回路','<div class="circuitPanel"><div class="cTitle"><strong>'+esc(c.name)+'</strong>'+buttons+'</div>'+metrics+'<div class="cGrid">'+source+scroll+'</div><div class="cDetail">'+(c.ops.length?controls:'')+'<div id="cDescription"></div></div>'+note+footer+'</div>')
 modal.scrollTop=0;sizeCircuit();showCircuitStep(c.step)
}
function sizeCircuit(mode){
 const sc=$('#cScroll'),svg=$('#cScroll svg')
 if(!sc||!svg||!modal.open)return
 const c=shownCircuit,{width:w,height:h}=svg.viewBox.baseVal
 const fit=Math.min((sc.clientWidth-10)/w,Math.max(160,Math.min(innerHeight*.45,innerHeight-439))/h)
 if(!mode)c.zoom=clamp(fit,.6,1.15)
 if(mode==='fit')c.zoom=Math.min(fit,1.8)
 if(mode==='plus')c.zoom=Math.min(2.8,c.zoom*1.24)
 if(mode==='minus')c.zoom=Math.max(.05,c.zoom/1.24)
 svg.style.width=(c.zoom*w)+'px';svg.style.height=(c.zoom*h)+'px'
 if(!mode||mode==='fit'){sc.scrollTop=0;sc.scrollLeft=0}
}
window.addEventListener('resize',()=>sizeCircuit())
function showCircuitStep(value){
 const c=shownCircuit
 const j=c.step=clamp(value,-1,c.ops.length-1),o=c.order[j]
 const desc=$('#cDescription')
 for(const el of modal.querySelectorAll('[data-action^="cstep:"]:not(button)'))el.classList.toggle('highlight',el.dataset.action==='cstep:'+j)
 if(c.ops.length){
  $('#cStepLabel').textContent=o?(j+1)+' / '+c.ops.length:'全体'
  modal.querySelector('[data-action=cprev]').disabled=j<0
  modal.querySelector('[data-action=cnext]').disabled=j===c.ops.length-1
 }
 if(!o){
  desc.textContent=c.ops.length?'左から右に読みます。ゲートを選ぶと、ここに働きを表示します。':c.tracks.length?'何も作用させず、入力をそのまま出力します。':'自由な端点のない図です。'
  return
 }
 const route=ids=>ids.map(i=>c.tracks[i].label).join(', ')||'∅'
 desc.innerHTML='<strong>'+esc(o.info[1])+'</strong><span>'+route(o.ins)+' → '+route(o.outs)+'</span><div>'+esc(o.info[2])+'</div>'
 const mark=$('#cScroll .highlight')
 if(mark)mark.scrollIntoView({block:'nearest',inline:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
function circuitAction(a,arg){
 const c=shownCircuit
 switch(a){
 case 'circuit':openCircuit();return
 case 'cunit':degrees=arg==='deg';saveLocal();render();showCircuit(c);break
 case 'cstep':showCircuitStep(+arg);break
 case 'czoom':sizeCircuit(arg);return
 case 'cprev':case 'cnext':showCircuitStep(c.step+(a==='cprev'?-1:1));break
 case 'csvg':download(circuitSVG(c,true),'image/svg+xml','circuit.svg');break
 case 'cqasm':download(circuitQasm(c),'text/plain','qasm');break
 case 'capply':{
  modal.close()
  change('回路に変換',()=>{
   const {d}=circuitGraph(c,uid)
   validate(d);g=d;sel=[];tool='select';active='decompose';variant=0
   boxPalette=true;advancedPalette=false;main.classList.remove('left','right','guide');fit(1)
  },true)
  break
 }
 }
}
