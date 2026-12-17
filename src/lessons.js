// Each lesson builds an editable diagram. Setting changes rebuild the example
// with fixed creation order to keep node identities stable during animation.
const book=[
 ['1.1','部分図の置換','group','位相を持つ2点を「操作」から記録し、融合後の1点に置換を試します。'],
 ['1.2','時間と並列合成','parallel','下から上へ時間が進みます。つながっていない列は横に移動できます。'],
 ['1.3','カップと転置','cup','反対側へ滑らせたボックスには転置記号が付きます。'],
 ['1.4','確率的なテスト','lottery','検算で測定の確率を確認してから、結果を1つ選べます。'],
 ['1.5','複数の脚と転置','nested','2本のカップを同時に渡ります。入出力の順番にも注目してください。'],
 ['1.5','状態・テストの移動','ket','カップを渡るテストは状態になります。'],
 ['1.6','4通りの補正','tele','検算の出力は各枝の密度行列です。対角和がその結果の確率です。'],
 ['1.7','カップの融合','cups','中央の脚を融合してからワイヤー化します。'],
 ['2.1','色変換をまとめて通す','colors','選択した点の外側だけに H が残ります。「操作」から一括色変換を実行します。'],
 ['2.2','ビットの加算','add','丸い端点の 0 と 1 の値を検算します。'],
 ['2.3','ゲートの分解','gate','単線の CNOT を緑と赤のスパイダーに展開します。'],
 ['2.3','4量子ビットの回路','four','3つの CNOT を含む回路です。第3入力の緑をコピーし、同色の点を融合して2組のカップを作ります。'],
 ['2.4','テストによる計算','mbqc','X 基底の結果 1 に Z 補正を加えると、結果 0 と同じ位相になります。'],
 ['2.5','古典信号で転送','phone','2ビットを使って X と Z を制御します。全結果を足した出力を検算できます。'],
 ['3.1','テストの和','bell','変形前に検算を開くと、4通りの内訳を確認できます。'],
 ['3.2','電話のない転送','silent','測定結果を捨てると出力は入力に依存しない完全混合状態になります。'],
 ['3.3','未来からの通信','future','未来の出力をすべて破棄して、現在の入力とのつながりを確認します。'],
 ['3.4','遠隔地からの通信','space','右の過程の出力を捨てると、遠方の入力と左の出力が切り離されます。'],
 ['4.1','二重線と共役','double','二重線を展開し、左右のゲートを単線のスパイダーに分解します。'],
 ['4.2','測定と破棄','trace','測定後に古典ビットを捨てる操作を、量子線の破棄に置き換えます。'],
 ['4.2','テストを測定から作る','effect','「操作」から量子テストを分解すると、測定と古典テストになります。'],
 ['4.2','コピーと破棄','dropcopy','「操作」から古典コピーの片方を捨て、1本のワイヤーに戻します。'],
 ['4.3','位相が消える条件','phase','同色のとき「操作」の「測定で位相を消す」を試します。'],
 ['4.3','環境に漏れる情報','leak','位相消去を「操作」から環境へのコピーと破棄に書き換えます。'],
 ['4.4','異なる基底と不確定性','uncertain','測定の基底を変え、出力ビットの分布を検算します。'],
 ['4.5','測定による擾乱','disturb','最後に残った量子ビットを捨て、左から3回の測定値だけを読みます。'],
 ['4.6','秘密鍵と盗聴','key','送受信で同じ基底を選んだ回だけを残します。途中の測定の影響を検算します。'],
 ['4.7','量子複製の反例','clone','複製の片側を捨て、残りを入力と同じ基底で測定します。'],
 ['4.7','ノイズと環境','noise','「操作」から環境への漏れを示します。カップの片方を破棄するとノイズになります。'],
 ['4.7','切れ目のある写像','crack','「操作」の「入出力を分離」で階数 1 の行列を状態とテストに分けます。'],
 ['5.1','四角形から SWAP','swap','交互に並ぶ3つの CNOT を簡約します。'],
 ['5.1','隠れた四角形','hidden','左の緑2点を融合し、左右の緑を分割すると四角形が現れます。最後に四角形の変形を実行します。'],
 ['5.1','位相ガジェット','gadget','中央の赤い点と位相を持つ緑の点が、2ビットのパリティに位相を与えます。'],
 ['5.2','GHZ と非局所性','ghz','3人の位相と、測定した3ビットの和の偶奇を比べます。'],
 ['5.2','古典的な予測との比較','cakes','各隠れビットが2回現れるため XOR の総和は 0 です。量子の場合は 1 になります。'],
 ['5.3','オイラー角変換','euler','3点の色を交換し、全体の係数を含む値を検算します。'],
 ['6.1','閉じた図と数','scalar','「操作」から図を数に変換します。'],
 ['6.2','カップの正規化','norm','「操作」で状態を正規化し、二重線の係数が 1/2 になることを確認します。'],
 ['6.3','転送の成功確率','success','4つの結果のどれを選んでも、閉じた図の値は 1/4 になります。'],
 ['6.4','コピーの係数','balance','出力を破棄したとき、左辺は 2、補正前の右辺は 4 です。係数を調整して両辺を比べます。'],
 ['6.4','回路の測定確率','circuit','正規化した |+⟩ の対を CNOT に通し、X 基底の結果を検算します。'],
 ['6.5','位置と運動の測定','motion','位置を |+⟩ で指定します。運動を Z 基底で測ると各結果は 1/2 です。']
]
const lessonById=id=>book.find(b=>b[2]===id)
const lessonNames={cup:20,cups:12,gate:30,bell:37,trace:28,swap:19,euler:7,scalar:16}
const settings={
 group:[],effect:['bit','basis'],add:['bits'],tele:['input','pair','fix'],mbqc:['input','phase','bit','fix'],phone:['input'],silent:['input'],double:['phase'],phase:['phase','basis'],
 uncertain:['bit','basis'],disturb:['basis'],key:['bit','sender','receiver','spy'],clone:['input'],ghz:['angles'],cakes:['world'],success:['pair'],circuit:['pair'],motion:['bit','basis'],lottery:['bit'],leak:['basis'],gadget:['phase'],hidden:['phase'],balance:['side']
}
const fields={
 side:['図',['左辺','右辺','右辺 × 1/2','正規化した左辺','正規化した右辺']],input:['入力',['|+⟩','|0⟩','|1⟩','|−⟩','|+i⟩']],pair:['結果',['00','01','10','11']],bits:['入力',['00','01','10','11']],
 fix:['補正',['あり','なし']],bit:['ビット',['0','1']],phase:['位相',['π/2','π/4','π','3π/2','0']],
 basis:['基底',['X','Z']],sender:['送信',['Z','X']],receiver:['受信',['Z','X']],spy:['途中の測定',['なし','X','Z']],
 angles:['位相の組',['0, 0, 0','0, π/2, π/2','π/2, 0, π/2','π/2, π/2, 0']],world:['モデル',['古典','量子']]
}
const phaseOptions=[.5,.25,1,1.5,0]
function buildLesson(id,opt={}){
 const spec=lessonById(id)
 if(!spec)throw Error('例題が見つかりません。')
 let conf=Object.fromEntries((settings[id]||[]).map(k=>[k,Number(opt[k]??(["phase","motion"].includes(id)&&k==="basis"?1:0))||0]))
 const {bit=0,bits=0,pair=0,fix=0,input=0,angles=0,world=0,sender=0,receiver=0,spy=0}=conf
 const basis=conf.basis?'g':'r',a=phaseOptions[conf.phase||0]
 g=empty(spec[1]);sel=[];active='unpack';variant=0
 const B=(op,x,y,opts={})=>makeBox(op,x,y,opts,false)
 const Z=(x,y,ins,outs,a=0,opts={})=>B('SP',x,y,{ins,outs,a,...opts})
 const P=(n,p,len=110)=>addTail(n,p,len)
 const wireUp=(l,h,out=l.ins,inp=0)=>attach(l,out,h,inp)
 const chain=(...ns)=>ns.slice(1).forEach((n,i)=>wireUp(ns[i],n))
 const test=(x,y,v,b='g')=>B('outcome',x,y,{basis:b,result:v})
 const ketAt=(x,y,k=input)=>{
  const n=B(['plus','zero','one','minus','plus'][k],x,y)
  if(k===4){const m=B('S',x,y-96);wireUp(n,m);return m}
  return n
 }
 const pick=(r,...ns)=>{active=r;sel=ns.map(n=>n.i)}
 const discard=(n,p,x,y,q=true)=>{const d=B('discard',x,y,{q});wireUp(n,d,p);return d}
 const one=(x,y,q=false)=>B('one',x,y,{q})
 if(Object.hasOwn(lessonNames,id))sample(lessonNames[id])
 else switch(id){
 case 'group':{
  const a=add('g',0,70,.5),b=add('g',0,-70,.25)
  join(a,b);leg(a,0,196);leg(b,0,-196);sel=[a,b];active='fuse';break
 }
 case 'parallel':{
  for(const [x,op] of [[-120,'S'],[120,'X']]){
   const n=B(op,x,0);P(n,0);P(n,1);pick('unpack',n)
  }break
 }
 case 'nested':{
  const n=B('CNOT',-155,0,{q:false})
  for(let i=0;i<4;i++)P(n,i,168)
  nested(n,false);break
 }
 case 'ket':{
  const n=B('zero',-114,0,{tr:true,q:false})
  wire(n.i,add('p',114,-175),0,undefined,false,'cup',120);pick('slide',n);break
 }
 case 'lottery':{
  const n=B('plus',0,90),m=test(0,-90,bit)
  chain(n,m);pick('unpack',m);break
 }
 case 'tele':case 'success':case 'silent':case 'phone':{
  const live=id==='phone',ignored=id==='silent'
  const src=ketAt(-175,245),ent=Z(95,175,0,2),cx=B('CNOT',-90,45)
  mult(.5);wireUp(src,cx);wireUp(ent,cx,0,1)
  let dest=ent,p=1
  if(live){
   const l=B('measure',-185,-100,{basis:'r'}),r=B('measure',-20,-96)
   wireUp(cx,l,2);wireUp(cx,r,3)
   const x=B('ctrlX',145,-197),z=B('ctrlZ',145,-315)
   wireUp(r,x,1,0);wireUp(ent,x,1,1);wireUp(l,z,1,0);wireUp(x,z,2,1)
   dest=z;p=2;pick('unpack',cx)
  }else if(ignored){
   const l=discard(cx,2,-175,-110),r=discard(cx,3,-18,-110)
   pick('trace',cx,l,r)
  }else{
   wireUp(cx,test(-172,-112,pair>>1,'r'),2);wireUp(cx,test(-22,-112,pair&1),3)
   if(!fix&&id==='tele'){
    for(const [op,y] of [[pair&1?'X':'I',-28],[pair>>1?'Z':'I',-142]]){
     const m=B(op,163,y);wireUp(dest,m,p);dest=m;p=1
    }
   }
   pick('unpack',cx)
  }
  if(id==='success')discard(dest,p,160,-110)
  else{const t=node(P(dest,p,104));t.y=live?-441:-274;t.x=180}
  break
 }
 case 'four':{
  const cols=[-210,-70,70,210],states=cols.map((x,j)=>add(j%2?'r':'g',x,214,j===3?1:0))
  const last=states.slice()
  for(let j=0;j<3;j++){
   const y=102-j*110,l=add('g',cols[j],y),r=add('r',cols[j+1],y)
   join(last[j],l);join(last[j+1],r);join(l,r)
   last[j]=l;last[j+1]=r
   if(j===1)sel=[states[2],r]
  }
  last.forEach((i,j)=>leg(i,cols[j],-232))
  mult(Math.SQRT1_2);active='copy';break
 }
 case 'mbqc':{
  const n=B('CNOT',0,40),q=Z(-90,-78,1,1,a)
  wireUp(ketAt(-88,input===4?273:202),n);wireUp(B('zero',88,202),n,0,1)
  wireUp(n,q,2);wireUp(q,test(-90,-210,bit,'r'))
  const z=B(!fix&&bit?'Z':'I',90,-79)
  wireUp(n,z,3);P(z,1);pick('unpack',q);break
 }
 case 'colors':{
  const m=add('g',0,85),n=add('r',0,-85),h=add('h',-120,156)
  join(m,n);join(m,h);leg(h,-120,247);leg(m,118,206);leg(n,-118,-196);leg(n,118,-196)
  sel=[m,n];active='color';break
 }
 case 'add':{
  const m=B('ADD',0,0,{q:false})
  wireUp(B(bits>>1?'one':'zero',-104,148,{q:false}),m)
  wireUp(B(bits&1?'one':'zero',104,148,{q:false}),m,0,1);P(m,2);pick('decompose',m);break
 }
 case 'future':case 'space':{
  const l=B('CNOT',-129,id==='space'?0:112),r=B('CNOT',129,id==='space'?0:-88)
  P(l,0);P(l,2);P(r,1)
  if(id==='space'){
   const n=Z(0,195,0,2);mult(.5);wireUp(n,l,0,1);wireUp(n,r,1,0);P(l,3)
  }else{P(l,1);wireUp(l,r,3)}
  pick('trace',r,discard(r,2,64,r.y-132),discard(r,3,195,r.y-132));break
 }
 case 'double':{
  const z=Z(0,0,1,1,a);P(z,0);P(z,1);pick('unpack',z);break
 }
 case 'effect':{
  const t=test(0,-90,bit,basis);wireUp(B('zero',0,122),t);pick('unpack',t);break
 }
 case 'dropcopy':{
  const c=B('COPY',0,0,{q:false});P(c,0,144);P(c,1,144);discard(c,2,118,-145,false);pick('decompose',c);break
 }
 case 'noise':{
  const n=B('noise',0,84);P(n,0,176);pick('unpack',n);break
 }
 case 'phase':{
  const z=Z(0,85,0,1,a),m=B('measure',0,-60,{basis})
  wireUp(z,m,0);P(m,1);mult(.5);pick('unpack',z);break
 }
 case 'leak':{
  const d=B('dephase',0,0,{basis});P(d,0,175);P(d,1,175);pick('decompose',d);break
 }
 case 'uncertain':{
  const n=B(bit?'one':'zero',0,182,{q:false}),e=B('encode',0,56),m=B('measure',0,-76,{basis})
  chain(n,e,m);P(m,1);pick('channel',e,m);break
 }
 case 'disturb':{
  let last=B('zero',-92,248)
  for(let i=0;i<3;i++){
   const m=B('keep',-92,128-i*136,{basis:i===1?basis:'g'})
   wireUp(last,m);last=m
   const q=node(P(m,2));q.x=210-i*104;q.y=-284
  }
  discard(last,1,-166,-284);pick('decompose',last);break
 }
 case 'key':{
  const n=B(bit?'one':'zero',0,248,{q:false}),e=B('encode',0,122,{basis:sender?'r':'g'}),m=B('measure',0,-132,{basis:receiver?'r':'g'})
  wireUp(n,e)
  if(spy){
   const c=B('keep',0,0,{basis:spy===1?'r':'g'});wireUp(e,c);wireUp(c,m,1);discard(c,2,159,-110,false);pick('decompose',c)
  }else{wireUp(e,m);pick('channel',e,m)}
  P(m,1);break
 }
 case 'clone':{
  const n=ketAt(0,214),c=B('COPY',0,0),m=B('measure',-92,-122,{basis:[1,2].includes(input)?'g':'r'})
  wireUp(n,c);wireUp(c,m,1);discard(c,2,100,-122);P(m,1);pick('unpack',c);break
 }
 case 'crack':{
  const n=B('custom',0,0,{title:'A',q:false,matrix:[[1,0],[0,0],[1,0],[0,0]]})
  P(n,0,166);P(n,1,166);sel=[n.i];active='bend';break
 }
 case 'hidden':{
  const left=add('g',-104,112),l=add('g',-104,-112),r=add('r',96,-112),right=add('r',96,112),z=add('g',96,0,a)
  join(left,l);join(left,right);join(l,r);join(r,z);join(z,right)
  for(const i of [left,l,r,right])leg(i,node(i).x,Math.sign(node(i).y)*240)
  mult(2);sel=[left,l];active='fuse';break
 }
 case 'gadget':phaseGadget(0,0,a);active='split';break
 case 'ghz':{
  const z=Z(0,174,0,3);mult(.5)
  for(let i=0;i<3;i++){
   const x=(i-1)*173,n=Z(x,35,1,1,angles&&angles-1!==i?.5:0)
   const m=B('measure',x,-103,{basis:'r'})
   wireUp(z,n,i);wireUp(n,m);P(m,1,90)
  }
  pick('unpack',z);break
 }
 case 'cakes':{
  const id=add('r',0,-88);leg(id,0,-228)
  if(world){
   for(let i=0;i<4;i++)join(id,add('r',i*111-166,115,i?1:0))
   mult(1/Math.SQRT2);sel=idsOf(g.n.filter(spider));active='fuse'
  }else{
   for(let j=0;j<6;j++){
    const i=add('g',j*78-195,112);join(id,i);join(id,i)
   }
   mult(Math.SQRT1_2);sel=matches('chop',0)[0];active='chop'
  }break
 }
 case 'norm':sel=[wire(add('p',-115,-108),add('p',115,-108),undefined,undefined,true,'cup',216).i];active='unpack';break
 case 'balance':{
  const k=conf.side,left=k===0||k===3
  if(left){
   const p=Z(0,186,0,1,0,{basis:'r'}),c=B('COPY',0,12)
   wireUp(p,c);discard(c,1,-112,-150);discard(c,2,112,-150)
   pick('unpack',c)
  }else for(const x of [-106,106]){
   const p=Z(x,104,0,1,0,{basis:'r'})
   discard(p,0,x,-104);pick('unpack',p)
  }
  mult([1,1,.5,.5,.25][k]);break
 }
 case 'circuit':{
  const c=B('CNOT',0,0)
  for(let i=0;i<2;i++){
   const x=i?96:-96
   wireUp(B('plus',x,153),c,0,i);wireUp(c,test(x,-153,(pair>>(1-i))&1,'r'),2+i)
  }
  pick('unpack',c);break
 }
 case 'motion':{
  const n=B('plus',0,96),m=test(0,-96,bit,basis)
  wireUp(n,m);pick('unpack',m);break
 }
 default:throw Error('操作が見つかりません。')
 }
 g.name=spec[1];g.lesson={id,opt:conf}
}
