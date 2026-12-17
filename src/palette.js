let boxPalette=false
const extraParts={custom:'ボックス',gate:'ゲート',state:'状態',test:'テスト',discard:'破棄',noise:'ノイズ',measure:'測定',encode:'符号化',sum:'結果の和',qwire:'量子線'}
const boxPresets={gate:'X',state:'zero',test:'outcome'}
function tabPair(side,isBox){
 if(side==='palette')return '<div class="tabs">'+[['base','基本'],['boxes','ボックス'],['advanced','応用']].map(([key,l])=>'<button data-action="palette:'+key+'" class="'+(key===(advancedPalette?'advanced':boxPalette?'boxes':'base')?'on':'')+'">'+l+'</button>').join('')+'</div>'
 return `<div class="tabs"><button data-action="${side}:base" class="${isBox?'':'on'}">${side==='palette'?'基本':'スパイダー'}</button><button data-action="${side}:boxes" class="${isBox?'on':''}">ボックス</button></div>`
}
function extraIcon(t){
 const box=(s,c='#ddd7ff',w=34)=>`<rect x="${28-w/2}" y="12" width="${w}" height="24" rx="5" fill="${c}" stroke="${ink}" stroke-width="2"/>`+label(28,24,s,15)
 const discard=path('M10 17H46M16 10H40M23 3H33M25 17V43M31 17V43',2.5)
 const m=path('M28 1V14 M25 31V47 M31 31V47')+circle(28,23,12,green)+label(28,23,'M',14)
 const flip=s=>'<g transform="translate(0 48) scale(1 -1)">'+s+'</g>'
 const s={custom:path('M28 2V46')+box('A'),gate:path('M25 2V46M31 2V46')+box('X','#ffdf93'),discard,noise:flip(discard),
 measure:m,encode:path('M25 1V14 M31 1V14 M28 31V47')+circle(28,23,12,red)+label(28,23,'E',14),
 state:path('M25 1V12M31 1V12')+box('|0⟩','#cdeafc'),test:path('M25 35V47M31 35V47')+box('⟨0|','#cdeafc'),
 sum:path('M25 35V47M31 35V47')+box('0+1','#d8f1fd',42),qwire:path('M25 6V42M31 6V42')+circle(28,6,4,'white')+circle(28,42,4,'white')}[t]
 return '<svg viewBox="0 0 56 48" width="45" height="36">'+s+'</svg>'
}
const chapterActions={bend:'入力を上へ曲げる',slide:'反対側へ移す',cancel:'相殺する',trace:'入力側へ移す',tests:'破棄にまとめる',channel:'測定結果を簡約',unpack:'二重線を開く',decompose:'ゲートを展開'}
function chapterIcon(r){
 return extraIcon(({bend:'state',slide:'custom',cancel:'gate',trace:'discard',tests:'sum',channel:'measure',unpack:'qwire',decompose:'gate'})[r])
}
function wireArt(d,e,on=false){
 const color=on?purple:ink
 return e.q?path(d,9,color)+path(d,3.65,paper):path(d,3.45,color)
}
function drawBox(n){
 if(n.op in advanced)return drawAdvanced(n)
 const w=boxWidth(n),half=w/2
 const border=(inset,fill,stroke=ink)=>`<rect x="${-half+inset}" y="${-27+inset}" width="${w-inset*2}" height="${54-inset*2}" rx="${inset?5:10}" stroke="${stroke}" stroke-width="${inset?1.5:2.8}" fill="${fill}"/>`
 if(n.op==='discard'||n.op==='noise'){
  const dir=(n.op==='discard')!==n.tr?1:-1
  return `<g transform="scale(1 ${dir})"><rect x="-38" y="-25" width="76" height="52" fill="transparent"/>${path((n.q?'M-3.2 0V28 M3.2 0V28':'M0 0V28')+' M-32 0H32 M-21 -10H21 M-10 -20H10',3.9)}</g>`
 }
 if(mixed(n)){
  const m=(n.op==='measure')!==n.tr
  return circle(0,0,30,colors[n.basis],ink,3)+label(0,0,m?'M':'E',23)
 }
 const q=n.q?border(5,'none'):''
 const basis=n.basis==='g'?'Z':'X'
 if(isOutcome(n)||isSum(n)){
  const txt=isSum(n)?n.ins===1?'0 + 1':'Σ 4':n.result.toString(2).padStart(n.ins,'0')
  return border(0,n.basis==='g'?'#d6f7e8':'#ffe2e1')+q+label(0,0,(n.q?basis+'  ':'')+txt,17)
 }
 const suffix=n.conj&&n.tr?'†':n.tr?'ᵀ':n.conj?'*':''
 const plain=n.op==='custom'?n.title:n.op==='R'?(degrees?'Ry(90°)':'Ry(π/2)'):n.op
 let title=plain+suffix
 if(kets.includes(n.op)){
  const v=['0','1','+','−'][kets.indexOf(n.op)]
  title=n.tr?'⟨'+v+'|':'|'+v+'⟩'
 }
 const tag=n.op==='custom'?({free:'',sure:n.tr?'反転':'Sure',unitary:'Unitary',iso:'Isometry'})[n.kind]:''
 const p=border(0,n.op==='custom'?'#e0daff':kets.includes(n.op)?'#d5ecff':'#ffe59d')+q
 return p+label(0,tag?-6:0,esc(title),Math.min(20,(w-20)/Math.max(1,Array.from(title,c=>/[a-zA-Zπ0-9()ᵀ†]/.test(c)?.61:1).reduce((s,x)=>s+x,0))))+(tag?label(0,11,tag,10,'#6552aa'):'')
}
function addExtra(t,pos){
 change('ボックスを追加',()=>{
  tool='select';wireStart=null
  const {x,y}=grid(pos)
  if(t==='qwire'){
   const e=wire(add('p',x,y-99),add('p',x,y+99),undefined,undefined,true)
   sel=[e.i];active='unpack';variant=0;return
  }
  const p=nearest(pos),loose=p?.t==='p'
  const e=loose?incident(p.i)[0]:edgeAt(pos)
  const op=boxPresets[t]||t
  const n=makeBox(op,x,y,{q:['keep','dephase','ctrlX','ctrlZ'].includes(op)?true:e?!!e.q:!['custom','COPY','ADD'].includes(op)},false)
  let used=-1
  if(loose){
   const remote=node(other(e,p.i))
   const up=remote.y<y
   used=Array.from({length:arity(n)},(_,i)=>i).find(i=>portQ(n,i)===!!e.q&&(arity(n)===1||portSide(n,i)===up))
   if(used===undefined)throw Error('入力は下、出力は上です。端点の線種と向きを確認してください。')
   mapEnd(e,p.i,n.i,used);remove(p.i)
   if(arity(n)===1&&portSide(n,0)!==up)n.y=remote.y+(portSide(n,0)?115:-115)
  }else if(e&&arity(n)===2&&!mixed(n)){
   const a=node(e.u),b=node(e.v),lo=a.y>=b.y?a:b,hi=lo===a?b:a
   const hp=portAt(e,hi.i)
   mapEnd(e,hi.i,n.i,0);wire(n.i,hi.i,1,hp,!!e.q)
   used=2
  }
  if(used!==2)for(let i=0;i<arity(n);i++)if(i!==used)addTail(n,i)
  sel=[n.i];active='trace';variant=0;suggest()
  if(!(active in chapterRules)){active='trace';variant=0}
 })
 main.classList.remove('left')
 if(selectedBox()&&['custom','gate','state','test','sum','SP'].includes(t))editBox(selectedBox())
}
function selectField(text,key,options,current){
 return `<label>${text}<select name="${key}">${options.map(([v,s])=>`<option value="${v}" ${String(v)===String(current)?'selected':''}>${s}</option>`).join('')}</select></label>`
}
function editBox(n){
 if(n.bundle){dialog('部分図','<p>選択したパーツをまとめたボックスです。</p><button data-action="run:open" class="primary">内部を開く</button>');return}
 if(n.op in advanced)return editAdvanced(n)
 const isCustom=n.op==='custom',meas=mixed(n),outcome=isOutcome(n)||isSum(n)
 const group=gates.includes(n.op)?gates:kets.includes(n.op)?kets:meas?['measure','encode']:outcome?['outcome','sum','outcome2','sum2']:n.op==='custom'?[]:['discard','noise']
 const sizeOptions=Array.from({length:5},(_,i)=>[i,i+' 本'])
 const inputs=isCustom?field('名前','title',n.title,'required maxlength="10"')+'<div class="row sizes">'+selectField('入力','ins',sizeOptions,n.ins)+selectField('出力','outs',sizeOptions,n.outs)+'</div>'+selectField('仮定する性質','kind',[['free','一般（条件なし）'],['sure','Sure-box'],['iso','等長写像'],['unitary','ユニタリ']],n.kind)+matrixForm(n):selectField('種類','op',group.map(t=>[t,t==='R'&&degrees?'Ry(90°)':boxTypes[t][0]]),n.op)
 let extra=meas||outcome?selectField('基底','basis',[['g','緑（Z）'],['r','赤（X）']],n.basis):''
 if(outcome)extra+='<div id="outcome"></div>'
 if(!meas)extra+=selectField('ワイヤー','q',[[1,'二重線（量子）'],[0,'単線（古典・展開後）']],+n.q)
 else extra+='<p>測定 M は二重線から単線へ、符号化 E は単線から二重線へ変換します。</p>'
 if(isCustom||gates.includes(n.op)||kets.includes(n.op))extra+=check('転置（入力と出力を交換）','tr',n.tr)+check('複素共役','conj',n.conj)
 const before=sockets(n)
 dialog('ボックスを編集',inputs+extra+'<p>接続中に端子数や線種を変える場合は、先にその線を外してください。</p>',d=>{
  const op=d.get('op')||n.op
  const [,ins,outs]=boxTypes[op]
  const update={...n,op,ins,outs,basis:d.get('basis')||n.basis,result:+d.get('result'),q:meas?true:!!+d.get('q')}
  if(isCustom)Object.assign(update,{title:d.get('title').trim()||'A',kind:d.get('kind'),ins:+d.get('ins'),outs:+d.get('outs')})
  if(isCustom||gates.includes(op)||kets.includes(op))Object.assign(update,{tr:d.has('tr'),conj:d.has('conj')})
  if(isCustom){
   setMatrices(update,d.get('matrix'))
   if(update.matrix){
    if(['unitary','iso'].includes(update.kind)&&!isIsometry(update))throw Error('行列の列が正規直交していません。')
    if(update.kind==='sure'&&!(update.q?isIsometry(update):isStochastic(update)))throw Error('この行列は Sure の条件を満たしません。')
   }
  }
  if(!arity(update))throw Error('少なくとも1本の端子を指定してください。')
  if(update.kind==='unitary'&&update.ins!==update.outs)throw Error('ユニタリは入出力の本数が同じです。')
  if(update.kind==='iso'&&update.ins>update.outs)throw Error('等長写像の出力数は入力数以上です。')
  const resize=update.ins!==n.ins||update.outs!==n.outs||before.some((e,i)=>!!e.q!==portQ(update,i))
  const free=before.map(e=>node(other(e,n.i)))
  if(resize&&free.some(p=>p.t!=='p'))throw Error('先に接続を外してください。')
  change('ボックスを編集',()=>{
   const turned=update.tr!==n.tr||update.conj!==n.conj
   Object.assign(n,update)
   if(resize){
    remove(...idsOf(free))
    for(let p=0;p<arity(n);p++)addTail(n,p)
   }else if(turned)free.forEach((p,i)=>{
    if(p.t==='p'){const s=socket(n,i);p.x=s.x;p.y=s.y+(portSide(n,i)?-104:104)}
   })
   suggest()
  },true)
 })
 if(outcome){
  const input=modal.querySelector('[name=op]')
  input.onchange=()=>{
   const two=input.value.endsWith('2'),count=two?4:2
   $('#outcome').innerHTML=input.value.startsWith('outcome')?selectField('選ぶ結果','result',Array.from({length:count},(_,i)=>[i,i.toString(2).padStart(two?2:1,'0')]),n.result):'<p>すべての結果を合計した Sure-test です。1つだけを選ぶには種類を「テスト」に変更します。</p>'
  }
  input.onchange()
 }
}
function substitute(){
 const vars=Array.from(symbols).filter((s,i)=>g.n.some(n=>n.sym?.[i]))
 if(!vars.length){toast('代入する文字がありません');return}
 dialog('変数に値を代入','<p>同じ文字を図全体で置き換えます。空欄の文字は残ります。</p>'+vars.map(c=>field(c+(degrees?'（°）':'（rad）'),c,'','placeholder="例　π/2"')).join(''),d=>{
  const vals=Array.from(symbols,c=>d.get(c)?parsePhase(d.get(c)):null)
  if(vals.some(Number.isNaN))throw Error('数値または π の式を入力してください。')
  change('変数の代入',()=>{
   for(const n of g.n.filter(hasSym)){
    n.a=phaseSum([n.a,...n.sym.map((v,i)=>v*(vals[i]||0))])
    n.sym=n.sym.map((v,i)=>vals[i]===null?v:0)
   }
   suggest()
  },true)
 })
}
