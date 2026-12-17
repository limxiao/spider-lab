const parts={g:'緑スパイダー',r:'赤スパイダー',wire:'ワイヤー',h:'H ボックス',cup:'カップ',cap:'キャップ'}
const btn=(act,ic,tip,cls='',disabled=false,size=19)=>`<button data-action="${act}" aria-label="${tip}" data-tip="${tip}" class="${cls}" ${disabled?'disabled':''}>${icon(ic,size)}</button>`
const popup=$('#popup'),modal=$('#modal')
let noticeTimer,pre
function toast(s){
 clearTimeout(noticeTimer);$('#toast').textContent=s;$('#toast').classList.add('show')
 noticeTimer=setTimeout(()=>$('#toast').classList.remove('show'),2300)
}
function snapshot(){return {g:clone(g),sel:[...sel],active,variant}}
const priorNode=i=>node(i,pre.g)
function saveLocal(){
 try{localStorage.setItem('spiderlab2',JSON.stringify({...snapshot(),degrees,snap,speed}))}catch{}
}
function commit(before,name,animateIt=false,map={}){
 past.push({before,name,map});if(past.length>100)past.shift()
 future=[];saveLocal();render()
 if(animateIt)animate(before.g,map)
}
function change(name,fn,animateIt=false){
 pre=snapshot();morph={}
 try{fn();assertWiring(g)}
 catch(err){
  restore(pre);render()
  if(modal.open)throw err
  toast(err.message);return false
 }
 sel=sel.filter(i=>node(i)||edge(i))
 commit(pre,name,animateIt,morph)
}
function restore(data){
 g=clone(data.g);sel=data.sel;active=data.active;variant=data.variant
}
function step(redo=false){
 const from=redo?future:past,to=redo?past:future
 if(!from.length)return
 const entry=from.pop(),cur=snapshot()
 to.push({...entry,before:cur})
 restore(entry.before);wireStart=null
 if(['新規作成','例題','読込','条件変更','回路に変換'].includes(entry.name))fit(1)
 saveLocal();render();animate(cur.g,entry.map,550)
}
function setTool(t){
 tool=t;wireStart=null;render()
}
function render(){
 cancelAnimationFrame(animation);animation=null
 $('#rename').innerHTML='<span>'+esc(g.name)+'</span>'+icon('Pencil',15)
 $('#tools').innerHTML=[['select','MousePointer2','選択 (V)'],['pan','Hand','移動 (Space)'],['wire','Spline','ワイヤーで接続 (W)'],['erase','Eraser','消しゴム (E)']].map(([t,ic,l])=>btn('tool:'+t,ic,l,t===tool?'selected':'',false,21)).join('')+'<i></i>'+btn('undo','Undo2','元に戻す (Ctrl+Z)','',!past.length,21)+btn('redo','Redo2','やり直す (Ctrl+Shift+Z)','',!future.length,21)
 canvas.dataset.tool=tool
 lessonCard()
 main.style.setProperty('--guideHeight',($('#lesson').offsetHeight+12)+'px')
 const tileScroll=$('#parts .tiles')?.scrollTop||0,oldTab=$('#parts .tabs .on')?.dataset.action
 $('#parts').innerHTML=`<h2>${icon('Shapes',20)}パーツ${btn('left','X','閉じる','close')}</h2>
 ${tabPair('palette',boxPalette)}
 <div class="tiles ${boxPalette||advancedPalette?'expanded':''}">${Object.entries(advancedPalette?addOns:boxPalette?extraParts:parts).map(([t,l])=>`<button data-part="${t}" data-tip="${l}をドラッグして配置">${partIcon(t)}<span class="${l.length>6?'smallcaption':''}">${l}</span></button>`).join('')}</div>
 <div class="settings"><div>位相単位<div class="segment"><button class="${degrees?'':'on'}" data-action="unit:rad" aria-label="すべてラジアンで表示">rad</button><button class="${degrees?'on':''}" data-action="unit:deg" aria-label="すべて度数法で表示">°</button></div></div>
 <div><span data-tip="列とグリッドに吸着。Alt で一時解除">${icon('Magnet',16)}スナップ</span><button class="switch" role="switch" aria-checked="${snap}" aria-label="スナップ" data-action="snap"></button></div></div>`
 if(oldTab===$('#parts .tabs .on')?.dataset.action)$('#parts .tiles').scrollTop=tileScroll
 renderRules()
 $('#zoom').innerHTML=btn('minus','Minus','縮小')+`<button id="percent" data-action="actual" data-tip="100% に戻す">${Math.round(view.z*100)}%</button>`+btn('plus','Plus','拡大')+'<i></i>'+btn('fit','Maximize','全体を表示 (F)', '',false,17)
 $('#playback').innerHTML=btn('replay','RotateCcw','直前の変化を再生','',!past.length)+'<i></i>'+ `<button data-action="speed" data-tip="アニメーション速度">${icon('Gauge',18)}${speed}× ${icon('ChevronDown',14)}</button>`
 const count=sel.length,ctx=$('#context')
 ctx.hidden=!count&&tool==='select'
 const ns=sel.map(i=>node(i)).filter(spider),e=edge(sel[0])
 let message=tool==='wire'?'始点と終点を選択':tool==='erase'?'クリックして削除':tool==='pan'?'ドラッグで移動':''
 ctx.innerHTML=message?`<span>${message}</span>${btn('tool:select','X','終了')}`:
 `<span class="count">${icon('CheckCircle2',17)}${count}個を選択中</span><i></i>`+
 (ns.length||e||selectedBox()?btn('edit','SlidersHorizontal',e?'ワイヤーを調整':selectedBox()?'ボックスを編集':'位相・色を編集'):'')+
 btn('duplicate','Copy','複製 (Ctrl+D)')+btn('more','Ellipsis','その他の操作')+btn('delete','Trash2','削除 (Delete)','danger')+'<i></i>'+btn('clear','X','選択を解除 (Esc)')
 const sc=$('#scalar')
 sc.hidden=g.s[0]===1&&norm(g.s[1])===0
 sc.innerHTML=icon('Sigma',16)+' 係数 '+scalarText()
 draw()
}
function scalarText(){
 const [v,a]=g.s
 return (+v.toPrecision(6))+(a&&v?' e<sup>i('+fmt(a)+')</sup>':'')
}
function renderRules(){
 let seq=target(),list=matches(),r=rules[active],v=variant
 const name=v?r[2+v]:r[0]
 let desc=(v?altDesc[active][v]:r[2])
 if(degrees)desc=desc.replaceAll('3π/2','270°').replaceAll('π/2','90°').replaceAll(' π ',' 180° ').replaceAll(' 0 ',' 0° ')
 let inner=active==='fuse'?formula(seq):''
 if(r.length>3){
  inner+=`<select id="rulemode" aria-label="変形の種類">${[r[0],...r.slice(3)].map((s,i)=>`<option value="${i}" ${i===v?'selected':''}>${s}</option>`).join('')}</select>`
 }
 inner+=`<p>${desc}</p>`
 const more=active in chapterRules
 const example=more?20+chapterExamples.findIndex(x=>x[2]===active):{fuse:0,split:1,plain:2,chop:3,copy:4,color:5,square:6,euler:7}[active]
 if(!seq&&list.length)inner+=`<button data-action="find" class="primary">${icon('Scan',17)}対象を選択</button>`
 else if(!seq)inner+=`<div class="muted">この選択には適用できません</div><button data-action="sample:${example}" class="secondary">${icon('BookOpen',16)}例題で試す</button>`
 else inner+=`<div class="row"><button class="primary" data-action="apply">${icon('Play',16)}${active==='split'?'分割を設定':variant?name:more?chapterActions[active]:name+'を実行'}</button>${list.length>1?btn('next','ArrowRightLeft','次の対象を選択','secondary'):''}</div>`
 const el=$('#rules')
 el.innerHTML=`<h2>${icon('Sparkles',20)}変形ルール${btn('right','X','閉じる','close')}</h2>${tabPair('category',more)}<div class="rulelist">${Object.entries(rules).filter(([k])=>(k in chapterRules)===more).map(([k,[title,chapter]])=>{
 const on=k===active
 return `<section class="${on?'active':''}"><button class="rhead" data-action="rule:${k}" aria-expanded="${on}">${!on?ruleIcon(k):''}${title}${on?`<small>§ ${chapter}</small>`:''}<span class="space"></span>${icon(on?'ChevronUp':'ChevronDown',16)}</button>${on?`<div class="details">${inner}</div>`:''}</section>`
 }).join('')}</div>`
 const act=el.querySelector('.active')
 if(act.offsetTop+act.offsetHeight>el.scrollTop+el.clientHeight)el.scrollTop=act.offsetTop+act.offsetHeight-el.clientHeight+8
 if(act.offsetTop<el.scrollTop)el.scrollTop=Math.max(0,act.offsetTop-70)
}
function menu(anchor,items) {
 const box=anchor.getBoundingClientRect()
 popup.innerHTML=items.map(([act,ic,label])=>`<button data-action="${act}">${icon(ic,17)}${label}</button>`).join('')
 popup.hidden=false
 popup.style.left=clamp(box.right-popup.offsetWidth,10,innerWidth-popup.offsetWidth-10)+'px'
 popup.style.top=(box.bottom+popup.offsetHeight+15>innerHeight?box.top-popup.offsetHeight-9:box.bottom+9)+'px'
}
function dialog(title,content,submit,ok='適用'){
 modal.innerHTML=`<form><div class="heading"><h2>${title}</h2>${btn('cancel','X','閉じる')}</div>${content}<div id="error"></div>${submit?`<div class="row foot"><button type="button" data-action="cancel">キャンセル</button><button type="submit" class="primary">${ok}</button></div>`:''}</form>`
 for(const b of modal.querySelectorAll('button[data-action]'))b.type='button'
 modal.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  if(submit)try{submit(new FormData(e.target));modal.close()}catch(err){$('#error').textContent=err.message}
 }
 modal.showModal()
}
const field=(label,name,value,attrs='')=>`<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`
const check=(label,name,on)=>`<label class="check"><input type="checkbox" name="${name}" ${on?'checked':''}>${label}</label>`
const colorField=(t='g')=>`<label>色<select name="color">${t===''?'<option value="">変更しない</option>':''}<option value="g" ${t==='g'?'selected':''}>緑（Z）</option><option value="r" ${t==='r'?'selected':''}>赤（X）</option></select></label>`
function phaseField(a,label='位相 θ',expr){
 return field(label+(degrees?'（°）':'（rad）'),'angle',expr??(a==null?'':fmt(a)),'autocomplete="off" placeholder="変更しない"')+
 `<div class="presets">${[0,.25,.5,.75,1,1.5,1.75].map(a=>`<button data-action="preset:${a}">${fmt(a)}</button>`).join('')}</div><p>π は pi と入力できます。例　3pi/4、−π/2、90°</p>`
}
function readAngle(d,original){
 const txt=d.get('angle')
 if(original!=null&&txt===fmt(original))return original
 const a=parsePhase(txt)
 if(!Number.isFinite(a))throw Error('位相を数値または π の式で入力してください。')
 return a
}
const variableHint='<p>α、β、γ、θ、φ が使えます。例　(α+β)/2、2α−θ+π/2</p>'
function edit(){
 if(selectedBox())return editBox(selectedBox())
 const e=edge(sel[0]),ns=sel.map(i=>node(i)).filter(spider)
 if(e){
  const p=node(e.u),q=node(e.v),adjust=p.t==='p'||q.t==='p'
  dialog('ワイヤーを調整',(p.t==='p'&&q.t==='p'?check('量子線（二重線）','q',e.q):'')+`<label>形状<select name="kind">${[['','自動（縦揃え）'],['tilt','直線（傾斜可）'],['cup','カップ ∪'],['cap','キャップ ∩'],['snake','蛇行（引き伸ばし用）']].map(([v,s])=>`<option value="${v}" ${e.k===v?'selected':''}>${s}</option>`).join('')}</select></label><div id="dimensions">`+field('幅','width',Math.max(60,Math.round(Math.abs(p.x-q.x))),`type="number" min="60" max="1500" ${adjust?'':'disabled'}`)+field('高さ','height',Math.round(e.h),'type="number" min="25" max="1000"')+`<p>${adjust?'端点で幅、頂点で高さを調整できます。':'接続中の幅は両端のパーツの距離で決まります。'}</p></div>`,d=>{
   const k=d.get('kind')
   if(['cup','cap'].includes(k)&&!adjust&&Math.abs(q.x-p.x)<30)throw Error('左右の間隔をあけてください。')
   change('ワイヤーを調整',()=>{
    if(p.t==='p'&&q.t==='p')e.q=d.has('q')
    e.k=k;e.h=+d.get('height')
    if(k===''&&adjust)straighten(e)
    if(['cup','cap'].includes(k)&&adjust){
     const [x,y]=p.t==='p'?[q,p]:[p,q]
     y.x=x.x+(y.x<x.x?-1:1)*Number(d.get('width'));y.y=x.y
    }
   },true)
  })
  const kind=modal.querySelector('select')
  kind.onchange=()=>$('#dimensions').hidden=!['cup','cap','snake'].includes(kind.value)
  kind.onchange()
 }else if(ns.length){
  const single=ns.length===1
  dialog('スパイダーを編集',phaseField(null,'位相 θ',single?phaseText(ns[0]):'')+variableHint+colorField(single?ns[0].t:'')+check('位相が 0 のときも数値を表示','zero',ns.every(n=>n.zero)),d=>{
   const a=d.get('angle')===''&&!single||single&&d.get('angle')===phaseText(ns[0])?null:parseExpr(d.get('angle'))
   change('位相・色を編集',()=>{
    for(const n of ns){if(a!==null){n.a=a.a;n.sym=a.sym};n.zero=d.has('zero');if(d.get('color'))n.t=d.get('color')}
    suggest()
   },true)
  })
  modal.querySelector('input').select()
 }
}
function apply(){
 const seq=target()
 if(!seq)return
 if(active==='split'){
  const a=seq[0],n=node(a),es=incident(a).sort((a,b)=>edgePoint(a,.5).y-edgePoint(b,.5).y)
  const markers=es.map((e,i)=>{
   const p=edgePoint(e,.5)
   return circle(p.x,p.y,14,'white',purple)+label(p.x,p.y,i+1,16,ink)
  }).join('')
  const {x,y,w,h}=bounds([n,...es.map(e=>edgePoint(e,.5))])
  const fig=`<svg class="splitfig" viewBox="${x-48} ${y-48} ${w+96} ${h+96}">${es.map(e=>path(dpath(controls(e)),3)).join('')}<g transform="translate(${n.x} ${n.y})">${drawNode(n)}</g>${markers}</svg>`
  dialog('スパイダーを分割',phaseField(0,'上の位相')+variableHint+`<p id="rest"></p>`+field('上下をつなぐワイヤーの本数','count',1,'type="number" min="1" max="12" required')+(es.length?fig+'<label>下に移す脚</label><div class="checks">'+es.map((e,i)=>check('脚 '+(i+1),'e'+e.i,i>=Math.floor(es.length/2))).join('')+'</div>':''),d=>{
   const expr=parseExpr(d.get('angle'));doRule({phase:expr.a,sym:expr.sym,legs:idsOf(es).filter(id=>d.has('e'+id)),count:+d.get('count')})
  },'分割を実行')
  const inp=modal.querySelector('input')
  inp.oninput=()=>{try{const a=parseExpr(inp.value);$('#rest').textContent='下の位相　'+phaseText({a:phaseSum([n.a,-a.a]),sym:combineSym([n,{sym:negative(a.sym)}])})}catch{$('#rest').textContent='…'}}
  inp.oninput()
 }else if(active==='plain'&&variant===2)dialog('位相 0 のスパイダーを挿入',colorField(),d=>doRule({color:d.get('color')}),'挿入')
 else doRule()
 if(innerWidth<=980)main.classList.remove('right')
}
function showSamples(group=boxPalette?'boxes':'base'){
 dialog('例題集','<p>選択した例題をキャンバスに開きます。元に戻す操作で前の図に戻れます。</p>'+tabPair('library',group==='boxes')+'<div class="samples">'+examples.map(([n,d,r],i)=>(group==='boxes')!==(i>=20)?'':`<button data-action="sample:${i}">${ruleIcon(r)}<div>${n}<small>${d}</small></div></button>`).join('')+'</div>')
 modal.classList.add('big')
 modal.scrollTop=0
}
function help(){
 dialog('Spider Lab の使い方',`<div class="help"><h3>1　例題で変形する</h3><p>最初の図では中央の緑2つが選択済みです。「融合を実行」で位相を足し、次に「脚の切断」で左右のワイヤーを2本ずつ消してみましょう。ルールの § は教科書の節番号です。</p>
 <h3>2　図を描く</h3><p>パーツをドラッグするか、クリックで追加します。ワイヤー上にスパイダーや H を落とすと途中に挿入できます。接続ツール（W）で始点と終点を順にクリックするか、ドラッグします。丸い端点は別の端点やスパイダーに重ねるとつながります。</p>
 <p>ワイヤーは縦に吸着し、離すと自動で曲がります。Alt で吸着を解除できます。ダブルクリックで傾斜を許可した直線やカップ、キャップに変更できます。端点を左右に動かすと幅、中央のハンドルで高さを調整します。</p>
 <h3>3　選択して編集する</h3><p>クリック、Shift + クリック、または範囲ドラッグで選択。ルールを開くと該当箇所を選択します。複数候補は ⇄ で切り替えます。選択バーの … から反転や量子図式への二重化もできます。上下・左右の反転は位相の符号も反転します。回転は位相を保ちます。</p>
 <p>スパイダーをダブルクリックして位相を編集。位相は 2π 周期で、0 だけを既定で省略します。パーツ欄の rad / ° で図全体の単位を切り替えます。整数・分数の π 表記に合わない数値は丸めて表示します。</p>
 <h3>4　ボックスと量子線</h3><p>左の「ボックス」から配置し、ダブルクリックで種類や端子数を設定します。下が入力、上が出力です。丸い端を同じ線種の端に重ねて接続します。単線は1ビットの添字、二重線は共役側と元の側の2本分です。測定 M と符号化 E の基底は緑が Z、赤が X です。</p><p>一般のボックスでは等長性などを仮定できます。名前が同じで同じ性質を指定したものを同一視します。転置は ᵀ、共役は *、随伴は † です。反転で Sure の性質が保たれるとは限りません。ノイズは破棄を反転した非正規化の状態です。</p><p>「結果の和」で全結果または特定の結果を選べます。テストの和なら右のルールで破棄に変換できます。「二重線の展開」は図全体に作用します。既に展開した単線を再び二重化する場合は範囲を確認してください。</p><p>位相には α・β・γ・θ・φ の線形式を使えます。「検算」で数値を代入できます。</p>
 <h3>5　教科書と応用</h3><p>「教科書」では章別の図を選び、左側の条件から測定結果・基底を変更できます。条件を変えるとその例題を組み直します。元に戻す操作で以前の編集に戻れます。「操作」から選択した図の置換や正規化ができます。一般のボックスには行列を入力できます。暗い環境ではヘッダーの月を押してください。</p>
 <h3>6　係数と再生</h3><p>「検算」では各端点に 0 と 1 を割り当てた値を一覧できます。直前の変形と値が一致するかも確かめられます。端点は単線換算で12個までです。計算が大きくなりすぎる場合は先に図を簡約してください。</p><p>正規化した H と非正規化のスパイダーを使い、変形で生じた係数を左下に表示します。係数を押すと編集できます。閉じた図式は順に簡約して数に変換できます。図は下から上へ読みます。</p>
 <p>Space + ドラッグで移動、ホイールでズーム、F で全体表示。Ctrl / ⌘ + Z で元に戻す、Shift を加えてやり直し。右下で再生速度の変更や直前の変化の再生ができます。保存メニューから図の書き出し・読込ができます。</p><h3>7　量子回路への変換</h3><p>上部の「量子回路」で、選択に関係なく図全体を変換します。原図の入力と出力を左から番号付けし、回路では時間が左から右に進みます。ゲートを選ぶと作用を確認できます。入出力のない補助線、測定結果の選別、係数が必要な場合はそれらも表示されます。回路上の二重線は古典ビットです。</p><p>「回路を編集」で変換結果を縦向きの図として開きます。元に戻すと元の図に戻れます。標準命令で表せる場合は OpenQASM 3 形式を保存できます。全体の係数の絶対値はプログラムのコメントに記録します。</p></div>`) 
}
function download(data,mime,suffix){
 const url=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a')
 a.href=url;a.download=g.name+'.'+suffix;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function exportSVG(){
 const old=sel;sel=[];draw()
 const {x,y,width,height}=canvas.firstElementChild.getBBox()
 download(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x-30} ${y-30} ${width+60} ${height+60}" font-family="Arial,sans-serif">${darkUI?`<rect x="${x-30}" y="${y-30}" width="${width+60}" height="${height+60}" fill="${paper}"/>`:""}${canvas.firstElementChild.innerHTML}${g.s[0]!==1||g.s[1]?label(x+50,y-15,scalarText().replace(/<[^>]*>/g,''),14,ink):''}</svg>`,'image/svg+xml','svg')
 sel=old;draw()
}
