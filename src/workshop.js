let advancedPalette=false
const addOns={SP:'スパイダー',COPY:'COPY',ADD:'ADD',keep:'非破壊測定',dephase:'位相消去',ctrlX:'制御 X',ctrlZ:'制御 Z',gadget:'位相ガジェット'}
function addOnIcon(t){
 const s={SP:'Zθ',COPY:'COPY',ADD:'⊕',keep:'M+',dephase:'Δ',ctrlX:'cX',ctrlZ:'cZ',gadget:'Φ'}[t]
 const spider=t==='SP'||t==='ADD'||t==='COPY'
 const below= t==='ADD'||t.startsWith('ctrl')?'M9 40L23 22 37 40':'M23 40V23'
 const above=['COPY','keep'].includes(t)?'M9 2L23 20 37 2':'M23 2V20'
 return '<svg width="46" height="40" viewBox="0 0 46 42">'+path(above+below,2)+(spider?circle(23,21,13,t==='ADD'?red:green):'<rect x="6" y="9" width="34" height="24" rx="5" stroke-width="2" stroke="'+ink+'" fill="#b6cdff"/>')+label(23,21,s,t==='COPY'?8:14)+'</svg>'
}
function editAdvanced(n){
 const sp=angled(n),basis=sp||['keep','dephase'].includes(n.op)
 const sizes=Array.from({length:5},(_,i)=>[i,i+' 本'])
 const ports='<div class="row sizes">'+selectField('入力','ins',sizes,n.ins)+selectField('出力','outs',sizes,n.outs)+'</div>'
 const info={keep:'左の二重線は測定後の粒子、右の単線は測定結果です。',dephase:'指定した基底で測定してから符号化します。',ctrlX:'左の古典ビットが 1 の場合に X を右の量子線に適用します。',ctrlZ:'左の古典ビットが 1 の場合に Z を右の量子線に適用します。',COPY:'計算基底のビットを複製します。量子線では重ね合わせを一般に複製できません。',ADD:'入力した2ビットの排他的論理和をとります。',SP:'二重線の展開で元の側と共役側のスパイダーに分けられます。'}
 dialog(boxTypes[n.op][0],'<p>'+info[n.op]+'</p>'+(sp?phaseField(null,'位相 θ',phaseText(n))+variableHint+check('位相が 0 のときも数値を表示','zero',n.zero)+ports:'')+(basis?selectField('基底','basis',[['g','緑（Z）'],['r','赤（X）']],n.basis):'')+(!processBox(n)?check('量子線（二重線）','q',n.q):''),d=>{
  const next={...n,q:processBox(n)||d.has('q'),basis:d.get('basis')||n.basis}
  if(sp){
   if(d.get('angle')!==phaseText(n))Object.assign(next,parseExpr(d.get('angle')))
   next.ins=+d.get('ins');next.outs=+d.get('outs');next.zero=d.has('zero')
   if(!arity(next))throw Error('脚のないスパイダーは基本パーツで作成できます。')
  }
  const reset=next.q!==n.q||next.ins!==n.ins||next.outs!==n.outs
  if(reset&&neighbors(n.i).some(i=>node(i).t!=='p'))throw Error('端子数と線種は接続を外してから変更してください。')
  change('パーツを編集',()=>{
   if(reset)remove(...neighbors(n.i))
   Object.assign(n,next)
   if(reset)for(let p=0;p<arity(n);p++)addTail(n,p)
   suggest()
  },true)
 })
}
function createAdvanced(t,pos){
 if(t==='gadget'){
  change('位相ガジェットを追加',()=>{phaseGadget(pos.x,pos.y);suggest()})
  main.classList.remove('left');return
 }
 addExtra(t,pos)
}
function drawAdvanced(n){
 if(angled(n)){
  const text=phaseText(n.conj?{...n,a:norm(-n.a),sym:negative(n.sym)}:n,true)
  if(n.phaseGate&&n.ins===1&&n.outs===1){
   const str=(n.basis==='r'?'Pₓ':'P')+(text?'('+text+')':'')
   return '<rect x="-51" y="-26" width="102" height="52" rx="9" stroke="'+ink+'" stroke-width="2.8" fill="'+colors[n.basis]+'"/>'+(n.q?'<rect x="-46" y="-21" width="92" height="42" rx="6" stroke="#203043" stroke-width="1.4" fill="none"/>':'')+label(0,0,str,Math.min(19,134/str.length))
  }
  const w=Math.max(32,Math.max(n.ins,n.outs)*33)
  return '<ellipse cx="0" cy="0" rx="'+w+'" ry="32" stroke="'+ink+'" stroke-width="3" fill="'+colors[n.basis]+'"/>'+(n.q?'<ellipse cx="0" cy="0" rx="'+(w-5)+'" ry="27" fill="none" stroke="#203043" stroke-width="1.6"/>':'')+(text?label(0,0,text,Math.min(22,(w-6)*3/text.length)):'')
 }
 const txt={COPY:'COPY',ADD:'⊕',keep:'M+',dephase:'Δ',ctrlX:'cX',ctrlZ:'cZ'}[n.op]
 const w=boxWidth(n)
 const color=n.op==='ADD'?red:n.op==='COPY'?green:isCtrl(n)?'#a9caff':colors[n.basis]
 return '<rect x="'+(-w/2)+'" y="-27" width="'+w+'" height="54" rx="13" stroke="'+ink+'" stroke-width="3" fill="'+color+'"/>'+label(0,0,txt,21)
}
function matrixForm(n){
 return '<details class="matrix" '+(n.matrix?'open':'')+'><summary>複素行列を入力</summary><p>行は出力、列は入力の順です。要素を空白で、行を改行で区切ります。空欄なら記号として扱います。量子線では行列を空行で区切ると、複数の結果を足し合わせます。</p><textarea name="matrix" autocomplete="off" spellcheck="false" rows="4" placeholder="1  0&#10;0  i">'+esc(matrixText(n))+'</textarea><p>例　1/√2、−i、0.5+0.5i</p></details>'
}
const lessonTools={hidden:'reveal',group:'record',colors:'recolor',phase:'zero',leak:'env',crack:'crack',norm:'normalize',noise:'env',dropcopy:'dropcopy',effect:'separate',scalar:'calculate'}
const routines={
 fold:['選択をボックスにまとめる','選択範囲の外に出る線を端子にします。',()=>groupSelection(cutSelection(),'部分図')],
 open:['内部を開く','まとめたボックスの中を表示します。',()=>{const n=selectedBox();if(!n?.bundle)throw Error('部分図のボックスを選択してください。');expandBundle(n)}],
 record:['選択を記録','置換用の部分図を一時保存します。',()=>{savedCut=cutSelection().spec}],
 paste:['等しい図で置換','対応する端子の値を比べ、必要な係数も補います。',()=>equivalentCut(cutSelection())],
 assume:['等しさを仮定して置換','数値の比較を省略し、記録した図で置換します。等式の正しさは利用者が仮定します。',()=>equivalentCut(cutSelection(),true)],
 inturn:['入力をまとめて曲げる','入力側に入れ子のカップを作ります。',()=>nested(requireBox(),false)],
 outturn:['出力をまとめて曲げる','出力側に入れ子のキャップを作ります。',()=>nested(requireBox(),true)],
 cut:['ワイヤーを外す','選んだ線を2つの自由端に分けます。',()=>{const e=edge(sel[0]);if(!e)throw Error('ワイヤーを選択してください。');attachBlank(e)}],
 loop:['ループを付ける','同色の2本脚を通るループを付けます。',()=>{if(!spider(node(sel[0])))throw Error('スパイダーを選択してください。');toggleLoop(sel[0])}],
 recolor:['一括色変換','選んだ範囲の境界で H を出し入れします。',pushNetwork],
 separate:['量子テストを分解・合成','測定と古典テストの組に分けます。逆向きは古典テストを選びます。',()=>measurementTest(requireBox())],
 dropcopy:['古典コピーの片方を捨てる','一方を破棄した単線の COPY をワイヤーに戻します。',()=>classicalCopy(requireBox())],
 copier:['量子複製の条件を検査','入力1本・出力2本の量子ボックスで、各出力と入力の一致を調べます。'],
 zero:['測定で位相を消す','同色の測定に接した量子スパイダーに適用します。',angleErase],
 isometry:['非漏出の仮定から等長性を示す','単一行列の量子 Sure-box は随伴で取り消せます。',()=>markIsometry(requireBox())],
 absorb:['環境をボックスに含める','行列を持つ量子ボックスと破棄を一つにまとめます。',()=>eraseEnvironment(requireBox())],
 env:['環境への漏れを示す','位相消去・ノイズ・複数行列の環境を破棄として表します。',()=>requireBox().branches?leakBranch(requireBox()):makeLeak(requireBox())],
 crack:['入出力を分離','階数が 1 以下の行列をテストと状態に分けます。',()=>crack(requireBox())],
 reveal:['左右の緑を分割','2つの CNOT の間に位相がある図で、左の緑を融合した後に適用します。',revealSquare],
 discard:['端点を破棄','丸い端点を選択します。未選択なら全端点が対象です。',discardEnds],
 normalize:['状態を正規化','開いた脚をすべて出力とみなし、全体の係数を調整します。',normalizeDiagram],
 calculate:['図を数に変換','閉じた図式の値を計算し、係数だけを残します。',reduceNumber],
 expand:['係数を脚のない点に分ける','値 2 の緑の点を出し、係数を半分にします。',()=>{const p=freeSpace('g');sel=[add('g',p.x,p.y)];mult(.5);active='plain';variant=3}],
 scalar:['係数を編集','絶対値と偏角を入力します。'],
 substitute:['文字に代入','選んだ変数を図全体で置き換えます。']
}
function requireBox(){
 const n=selectedBox()
 if(!n)throw Error('ボックスを1つ選択してください。')
 return n
}
function operationsDialog(){
 const sections={fold:'1.1　図の切り貼り',inturn:'1.5　曲げと接続',recolor:'2〜4　色・位相と測定',reveal:'5　四角形の変形',discard:'6　確率と数'}
 const items=Object.entries(routines).map(([key,[title,note]])=>
 (sections[key]?'<h3>'+sections[key]+'</h3>':'')+'<button data-action="run:'+key+'"><span>'+title+'</span><small>'+note+'</small></button>').join('')
 dialog('図の操作','<div class="catalog">'+items+'</div>')
 modal.classList.add('big');modal.scrollTop=0
}
function runRoutine(key){
 const [name,,fn]=routines[key]
 if(key==='copier'){checkCopier();return}
 if(!fn){modal.close();action(key);return}
 if(key==='record'){
  try{fn();modal.close();toast('部分図を記録しました')}catch(err){toast(err.message);modal.close()}
  return
 }
 modal.close();change(name,fn,true)
 main.classList.remove('left','right')
}
function bookDialog(ch=1){
 const tabs=[1,2,3,4,5,6].map(i=>'<button class="'+(ch===i?'on':'')+'" data-action="book:'+i+'">'+i+'章</button>').join('')
 const items=book.filter(b=>b[0][0]===String(ch)).map(([s,name,key,tip])=>'<button data-action="lesson:'+key+'"><span><em>§ '+s+'</em>'+name+'</span><small>'+tip+'</small></button>').join('')
 const names=['','ワイヤーとボックス','スパイダー','確実な過程','量子と古典','非局所性と変形','確率']
 dialog('教科書の操作','<div class="tabs chapters">'+tabs+'</div><div class="catalog"><h3>'+names[ch]+'</h3>'+items+'</div><p>図を開いて条件を変えたり、パーツを動かして変形を試したりできます。第7章は用語解説です。</p>')
 modal.classList.add('big');modal.scrollTop=0
}
function openLesson(id,params={},rebuild=false){
 modal.close()
 const start=uid
 change(rebuild?'条件変更':'例題',()=>{
  if(rebuild)uid=g.lesson.start
  const origin=uid
  buildLesson(id,params)
  g.lesson.start=origin
  uid=Math.max(uid,start)
  validate(g)
  tool='select';advancedPalette=g.n.some(n=>box(n)&&n.op in advanced);boxPalette=!advancedPalette&&(active in chapterRules)
  fit(1)
 },rebuild)
 main.classList.remove('left','right')
 if(!rebuild)main.classList.remove('guide')
}
function lessonCard(){
 const el=$('#lesson'),data=g.lesson,def=lessonById(data?.id)
 el.hidden=!def
 document.body.classList.toggle('studying',!!def)
 if(!def){el.innerHTML='';main.classList.remove('guide');return}
 const [s,name,id,tip]=def
 const quick=lessonTools[id]
 const prompt=quick?'<button class="experiment" data-action="run:'+quick+'">'+routines[quick][0]+'</button>':''
 const selectors=Object.entries(data.opt).map(([k,v])=>{
  const [l,values]=fields[k]
  const list=values.slice(0,id==="clone"?4:values.length).map((value,i)=>[i,degrees?value.replaceAll('3π/2','270°').replaceAll('π/2','90°').replaceAll('π/4','45°').replaceAll('π','180°'):value])
  return selectField(l,k,list,v)
 }).join('')
 el.innerHTML='<div class="row lessonHead"><button data-action="book:'+s[0]+'">§ '+s+'　'+name+'</button>'+btn('dismiss','X','ガイドを閉じる','',false,15)+'</div><p>'+tip+'</p><div class="lessonSettings">'+selectors+'</div>'+prompt+(experiments[id]?'<button class="experiment" data-action="experiment">'+experiments[id]+'</button>':'')+'<div class="row"><button data-action="ops">操作</button><button data-action="value">検算</button><button data-action="lesson:'+id+'">初期化</button></div>'
}
function studyAction(a,arg){
 switch(a){
 case 'experiment':experiment(arg);break
 case 'outcome':openLesson(g.lesson.id,{...g.lesson.opt,['pair' in g.lesson.opt?'pair':'bit']:+arg},true);break
 case 'ops':operationsDialog();break
 case 'run':runRoutine(arg);break
 case 'book':bookDialog(+arg||Number(g.lesson?.id&&lessonById(g.lesson.id)?.[0][0])||1);break
 case 'lesson':openLesson(arg);break
 case 'dismiss':main.classList.remove('guide');delete g.lesson;saveLocal();render();break
 case 'guide':main.classList.toggle('guide');main.classList.remove('left','right');break
 }
}
