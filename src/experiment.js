// Numerical experiments use a fresh graph per condition. Never overwrite an
// edited lesson, the selection, the history, or its next available id.
function lessonValues(id,opt){
 const prior={g,sel,uid,active,variant,morph}
 try{
  morph={}
  buildLesson(id,opt)
  return amplitudes(g,endpoints())
 }finally{({g,sel,uid,active,variant,morph}=prior)}
}
const experiments={clone:'両出力を検査',key:'鍵を作る実験',ghz:'4条件を比較',tele:'結果を抽選',lottery:'結果を抽選',success:'結果を抽選',motion:'結果を抽選',circuit:'結果を抽選',mbqc:'結果を抽選'}
function probabilityTable(head,rows){
 const th=head.map(x=>'<th>'+x+'</th>').join('')
 const tr=rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')
 return '<div class="results"><table><thead><tr>'+th+'</tr></thead><tbody>'+tr+'</tbody></table></div>'
}
const percent=x=>+(100*x).toFixed(5)+'%'
function ghzStudy(){
 const rows=[],answers=[]
 for(let j=0;j<4;j++){
  const v=lessonValues('ghz',{angles:j})
  const odd=v.reduce((r,[x],k)=>r+(k===1||k===2||k===4||k===7?x:0),0)
  const a=[0,1,2].map(i=>fmt(j&&j-1!==i?.5:0)).join('、')
  answers.push(Math.round(odd))
  rows.push([a,percent(1-odd),percent(odd),answers[j]])
 }
 dialog('GHZ の4条件','<p>各行の位相を3人に割り当て、8通りの測定結果からパリティの分布を求めます。</p>'+probabilityTable(['位相','偶数','奇数','XOR'],rows)+'<h3>'+answers.join(' ⊕ ')+' = '+answers.reduce((x,y)=>x^y)+'</h3><p>各人がそれぞれの位相に対する答えをあらかじめ決めていたら、6つの答えがどれも2回ずつ現れます。そのとき4行の XOR は必ず 0 になり、表とは一致しません。</p><button data-action="lesson:cakes" class="primary">古典的な予測の図を開く</button>')
}
function keyStudy(mode){
 const label=['なし','X','Z','ランダム'][mode]
 const randomBit=()=>Math.random()<.5?0:1
 const runs=[],cache=new Map()
 for(let i=0;i<32;i++){
  const bit=randomBit(),sender=randomBit(),receiver=randomBit(),spy=mode===3?randomBit()+1:mode
  const key=[bit,sender,receiver,spy].join('')
  if(!cache.has(key))cache.set(key,lessonValues('key',{bit,sender,receiver,spy})[1][0])
  const r=Number(Math.random()<cache.get(key)),same=sender===receiver
  runs.push({bit,sender,receiver,spy,r,same,check:false})
 }
 const matched=runs.filter(r=>r.same),n=Math.floor(matched.length/2)
 const pool=matched.slice()
 for(let i=0;i<n;i++)pool.splice(Math.floor(Math.random()*pool.length),1)[0].check=true
 const rest=matched.filter(r=>!r.check),errors=matched.filter(r=>r.check&&r.bit!==r.r).length
 const basis=b=>b?'X':'Z'
 const rows=runs.map(({bit,sender,receiver,spy,r,same,check},i)=>[i+1,basis(sender)+' '+bit,spy?['','X','Z'][spy]:'—',basis(receiver)+' '+r,!same?'除外':!check?'候補':bit===r?'照合 ○':'照合 ×'])
 const result=errors?'不一致を検出したため、候補を破棄します。':n?'今回は不一致を検出しませんでした。盗聴がなかったとは断定できません。':'照合するビットが足りません。もう一度試してください。'
 dialog('秘密鍵を共有する実験','<p>送信ビットと送受信の基底を毎回抽選し、各条件の図から求めた確率で受信結果を決めます。基底が一致した回のうち、無作為に選んだ約半数を公開して照合します。</p><div class="tabs chapters">'+['なし','X','Z','ランダム'].map((t,i)=>'<button data-action="experiment:'+i+'" class="'+(i===mode?'on':'')+'">'+(i?'盗聴 '+t:'盗聴なし')+'</button>').join('')+'</div><h3>32 回中 '+matched.length+' 回で基底が一致</h3><p>途中の測定　'+label+'　／　照合 '+n+' 回　／　不一致 '+errors+' 回</p>'+probabilityTable(['回','送信','盗聴','受信','扱い'],rows)+'<p>送信側の候補　<code>'+rest.map(r=>r.bit).join('')+'</code><br>受信側の候補　<code>'+rest.map(r=>r.r).join('')+'</code></p><p>'+result+' 学習用のシミュレーションです。実際の通信には使えません。</p><button data-action="experiment:'+mode+'" class="primary">もう一度 32 回試す</button>')
 modal.classList.add('big')
}
function outcomeProbabilities(id,opt){
 const field='pair' in opt?'pair':'bit'
 return fields[field][1].map((text,i)=>{
  const v=lessonValues(id,{...opt,[field]:i})
  return [text,v[0][0]+(v[3]?.[0]||0)]
 })
}
function experiment(arg){
 const {id,opt}=g.lesson
 if(id==='clone'){checkCopier();return}
 if(id==='key')keyStudy(arg===undefined?opt.spy:Number(arg))
 else if(id==='ghz')ghzStudy()
 else{
  const rows=outcomeProbabilities(id,opt)
  let r=Math.random(),j=0
  while(j<rows.length-1&&(r-=rows[j][1])>=0)j++
  const field='pair' in opt?'pair':'bit'
  dialog('測定結果の抽選','<p>例題の条件から各結果の確率を求め、その分布に従って抽選します。編集した図を検証する場合は「検算」を使います。</p>'+probabilityTable(['結果','確率'],rows.map(([b,v])=>[b,percent(v)]))+'<h3>測定結果　'+rows[j][0]+'</h3><p>結果を反映すると例題を組み直します。</p><div class="row"><button class="secondary" style="width:auto" data-action="experiment">再抽選</button><button class="primary" data-action="outcome:'+j+'">結果を図に反映</button></div>')
 }
 modal.scrollTop=0
}
// Test both reduced channels on the four matrix units |ket><bra|.
// A universal qubit copier would have to act as the identity on both.
function marginalErrors(n){
 if(!n?.q||n.tr||n.ins!==1||n.outs!==2||!['COPY','SP','custom'].includes(n.op)||n.op==='custom'&&!n.matrix)throw Error('量子線で入力1・出力2の COPY、スパイダー、または行列付きボックスを1つ選択してください。')
 const pair=i=>[i>>1,i&1]
 return [0,1].map(which=>{
  let max=0
  for(let x=0;x<4;x++)for(let y=0;y<4;y++){
   let r=-(x===y),i=0
   for(const z of [0,3]){
    const [a,b]=boxEntry(n,[pair(x),pair(which?z:y),pair(which?y:z)])
    r+=a;i+=b
   }
   max=Math.max(max,Math.hypot(r,i))
  }
  return max
 })
}
function checkCopier(){
 try{
  const n=selectedBox(),diff=marginalErrors(n)
  dialog('量子複製の条件','<p>片方の出力を捨てたとき、残った出力があらゆる入力に対して元に戻るかを調べます。選択したボックスの作用を密度行列の4つの基底成分で計算します。</p>'+probabilityTable(['残す出力','恒等写像との最大差','判定'],diff.map((v,i)=>[i+1,+v.toPrecision(5),v<1e-9?'一致':'不一致']))+'<p>両側とも一致することが完全な複製の必要条件です。これは指定した写像についての検査です。</p>')
 }catch(e){modal.close();toast(e.message)}
}
