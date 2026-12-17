// Angles are in multiples of π. The diagram is an undirected multigraph.
// p is an open wire end. s is a scalar in polar form [magnitude, phase].
const $=s=>document.querySelector(s), clone=o=>JSON.parse(JSON.stringify(o))
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const clamp=(x,a,b)=>Math.min(b,Math.max(x,a))
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const mid=(p,q,t=.5)=>({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t})
const pi=Math.PI
const norm=x=>{const a=x%2;return a<0?a+2:a||0}
// Keep exact rational multiples through common phase additions, so that
// e.g. six copies of π/3 have no label. Never round a small input to zero.
function phaseSum(angles){
 let total=0,den=1
 const fallback=()=>norm(angles.reduce((a,b)=>a+b,0))
 const gcd=(a,b)=>b?gcd(b,a%b):a
 for(const a of angles){
  let q=1
  while(q<=3600&&Math.round(a*q)/q!==a)q++
  if(q>3600)return fallback()
  const next=den/gcd(den,q)*q
  if(next>1e12)return fallback()
  total=(total*(next/den)+Math.round(a*q)*(next/q))%(2*next)
  den=next
 }
 return norm(total/den)
}
function fmt(a,deg=degrees) {
 a=norm(a)
 if(!a) return deg?'0°':'0'
 const num=x=>String(+x.toPrecision(6))
 if(deg)return (Math.abs(a*180-Math.round(a*180))<1e-10&&a*180>1e-9&&a*180<359.9999999999?Math.round(a*180):num(a*180))+'°'
 for(let i=1;i<=360;i++){
  const k=Math.round(a*i)
  if(k&&k<2*i&&Math.abs(k-a*i)<1e-10) return (k===1?'':k)+'π'+(i===1?'':'/'+i)
 }
 return num(a)+'π'
}
function parsePhase(s) {
 s=s.normalize('NFKC').toLowerCase().replace(/pi/g,'π').replace(/[\s*]/g,'').replace(/−/g,'-')
 const m=s.match(/^([+-]?(?:\d*\.?\d+)?)(π)?(?:\/(\d*\.?\d+))?(°)?$/)
 if(!m||m[2]&&m[4]||!m[2]&&!/\d/.test(m[1]))return NaN
 const n=Number(m[1]==='-'?'-1':(m[1]==='+'||!m[1])?'1':m[1])
 const r=n/(m[3]?Number(m[3]):1)/(m[2]?1:m[4]||degrees?180:pi)
 return Number.isFinite(r)?norm(r):NaN
}
const opposite=t=>t==='g'?'r':'g'
const spider=n=>n&&(n.t==='g'||n.t==='r')
let uid=0, degrees=false, snap=true, speed=1, tool='select',active='fuse',variant=0
let g,sel=[],past=[],future=[],view={x:0,y:0,z:1},drag,wireStart,animation,spaceDown=false
const empty=name=>({name,n:[],e:[],s:[1,0]})
const node=(id,d=g)=>d.n.find(n=>n.i===id)
const edge=(id,d=g)=>d.e.find(e=>e.i===id)
const incident=(id,d=g)=>d.e.filter(e=>e.u===id||e.v===id)
const other=(e,id)=>e.u===id?e.v:e.u
const between=(a,b,d=g)=>incident(a,d).filter(e=>other(e,a)===b)
function add(t,x,y,a=0) {
 const n={i:++uid,t,x,y,a:norm(a)}
 g.n.push(n);return n.i
}
function join(u,v,k='',h=90) {
 if(u===v)return
 g.e.push({i:++uid,u,v,k,h});return uid
}
function leg(id,x,y) {const p=add('p',x,y);join(id,p);return p}
function replace(e,a,b) {if(e.u===a)e.u=b;else if(e.v===a)e.v=b}
function remove(...ids) {
 g.n=g.n.filter(n=>!ids.includes(n.i))
 g.e=g.e.filter(e=>![e.i,e.u,e.v].some(i=>ids.includes(i)))
}
function mult(v,a=0) {
 const r=g.s[0]*v
 g.s=[Math.abs(r-1)<1e-14?1:r,phaseSum([g.s[1],a])]
}
function bounds(arr) {
 const xs=arr.map(p=>p.x),ys=arr.map(p=>p.y)
 const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y
 return {x,y,w,h,cx:x+w/2,cy:y+h/2}
}
const examples=[
 ['スパイダーの融合','同色を融合し、位相を足す','fuse'],
 ['スパイダーの分割','脚と位相を自由に分ける','split'],
 ['ワイヤーと位相','2π になったらワイヤーへ','plain'],
 ['脚の切断','異なる色の間の脚を2本消す','chop'],
 ['状態のコピー','π の状態を複製する','copy'],
 ['色の変換','H を反対側の脚へ通す','color'],
 ['四角形の変形','交互に並ぶ4点を2点にする','square'],
 ['オイラー分解','3つの位相ゲートの色を交換','euler'],
 ['カップとキャップ','曲がったワイヤーを伸ばす','plain',1],
 ['CNOT × 2','同じゲートを2回通す','fuse'],
 ['測定とエンコード','2本の脚をまとめて融合する','fuse'],
 ['位相の消去','共役な位相を測定で打ち消す','fuse'],
 ['カップの融合','2つのカップにキャップをつなぐ','plain',1],
 ['加算と NOT','赤の状態を融合してビット計算','fuse'],
 ['アダマールの分解','H と3つの位相ゲートの関係','color',3],
 ['量子テレポーテーション','カップと CNOT、2つのテスト','fuse'],
 ['閉じた図式','脚のないスパイダーを数にする','plain',3],
 ['量子の不確定性','異なる色でエンコードと測定を行う','chop'],
 ['測定確率','正規化した状態の内積を計算する','copy'],
 ['交互の CNOT','四角形を消して SWAP にする','square']
]
function sample(index) {
 const [name,,rule,v=0]=examples[index]
 g=empty(name);sel=[];active=rule;variant=v
 const G=(x,y,a)=>add('g',x,y,a),R=(x,y,a)=>add('r',x,y,a),P=(x,y)=>add('p',x,y)
 const stem=(id,x=node(id).x)=>{leg(id,x,-210);leg(id,x,210)}
 const chain=(...ids)=>ids.slice(1).forEach((id,i)=>join(ids[i],id))
 let a,b,c,d
 if(index>=20)return chapterSample(index-20)
 switch(index){
 case 0:
  a=G(0,-84,.5);b=G(0,84,.25);c=R(-186,0);d=R(186,0)
  stem(c);stem(d);leg(a,0,-210);leg(b,0,210)
  join(a,c);join(a,d);join(b,c);join(b,d);join(a,b);sel=[a,b];break
 case 1:
  a=G(0,0,.75);for(const x of [-134,0,134])stem(a,x);sel=[a];break
 case 2:
  a=G(0,-74,.5);b=G(0,74,1.5);chain(P(0,-210),a,b,P(0,210));sel=[a,b];active='fuse';break
 case 3:
  a=G(-110,0);b=R(110,0);stem(a);stem(b);join(a,b);join(a,b);sel=[a,b];break
 case 4:
  a=R(0,126,1);b=G(0,0);join(a,b);leg(b,-134,-150);leg(b,134,-150);sel=[a,b];break
 case 5:
  a=R(0,0,.5);b=add('h',0,114);chain(a,b,P(0,210));for(const x of [-156,0,156])leg(a,x,-196);sel=[a];break
 case 6:
 case 9:
  a=G(-110,-78);b=R(110,-78);c=index===6?R(-110,78):G(-110,78);d=index===6?G(110,78):R(110,78)
  chain(a,b,d,c,a);leg(a,-110,-210);leg(b,110,-210);leg(c,-110,210);leg(d,110,210)
  sel=index===6?[a,b,c,d]:[a,c];if(index===9)mult(2);break
 case 7:
  a=R(0,-116,.25);b=G(0,0,.5);c=R(0,116,.75);chain(P(0,-214),a,b,c,P(0,214));sel=[a,b,c];break
 case 8:
  sel=[join(P(-108,170),P(108,-170),'snake',110)];break
 case 10:
  a=G(0,-90);b=G(0,90);join(a,b);join(a,b);leg(a,0,-210);leg(b,0,210);sel=[a,b];break
 case 11:
  a=G(0,-40);b=G(-110,120,1.75);c=G(110,120,.25);leg(a,0,-190);chain(b,a,c);sel=[a,b,c];break
 case 12:
  a=G(-120,60);b=G(120,60);c=G(0,-70);chain(P(-195,-150),a,c,b,P(195,-150));sel=[a,b,c];active='fuse';variant=0;break
 case 13:
  a=R(0,36);b=R(0,-108,1);join(a,b);leg(b,0,-212);join(a,R(-120,176,1));join(a,R(120,176,1));sel=[a,...incident(a).slice(1).map(e=>e.v)];break
 case 14:
  a=add('h',0,0);stem(a);sel=[a];break
 case 15:
  a=G(-155,0);b=R(0,0);join(a,b);leg(a,-155,195);join(a,G(-155,-165));join(b,R(0,-165));join(b,P(155,-165),'cup',175);sel=[a,incident(a)[2].v];break
 case 16:
  a=G(0,0);sel=[a];break
 case 17:
  a=G(0,75);b=R(0,-75);leg(a,0,210);leg(b,0,-210);join(a,b);join(a,b);sel=[a,b];break
 case 18:
  a=R(0,85);b=G(0,-85);join(a,b);sel=[a,b];mult(.5);break
 case 19:{
  a=G(-110,-106);b=R(110,-106);c=R(-110,0);d=G(110,0)
  const u=G(-110,106),v=R(110,106)
  chain(a,b,d,c,a);chain(c,u,v,d)
  leg(a,-110,-210);leg(b,110,-210);leg(u,-110,210);leg(v,110,210)
  sel=[a,b,c,d];mult(2*Math.SQRT2);break
 }
 }
}
function validate(d){
 const nums=x=>Number.isFinite(x)&&Math.abs(x)<1e8
 if(!d||typeof d.name!=='string'||!Array.isArray(d.n)||!Array.isArray(d.e)||d.n.length+d.e.length>5000||!Array.isArray(d.s)||d.s.length!==2||!d.s.every(Number.isFinite)||d.s[0]<0)throw Error('データ形式が不正です')
 if(d.lesson){
  const {id,opt,start}=d.lesson
  const keys=settings[id]||[]
  if(!lessonById(id)||!opt||typeof opt!=='object'||!Number.isInteger(start??0)||(start??0)<0||(start??0)>1e9||
   Object.keys(opt).length!==keys.length||!keys.every(k=>Number.isInteger(opt[k])&&fields[k][1][opt[k]]!==undefined))throw Error('例題の設定が不正です。')
  d.lesson.start=start??0
 }
 const ids=new Set()
 for(const o of [...d.n,...d.e]){
  if(!Number.isSafeInteger(o.i)||o.i<=0||o.i>1e9||ids.has(o.i))throw Error('ID が不正です')
  ids.add(o.i)
 }
 for(const n of d.n){
  if(!['p','g','r','h','b'].includes(n.t)||![n.x,n.y,n.a].every(nums)||n.t==='p'&&incident(n.i,d).length!==1||n.t==='h'&&incident(n.i,d).length!==2)throw Error('パーツが不正です')
  if(n.sym&&(!Array.isArray(n.sym)||n.sym.length!==5||!n.sym.every(nums)))throw Error('記号位相が不正です')
  n.a=norm(n.a)
 }
 for(const e of d.e)if(!node(e.u,d)||!node(e.v,d)||e.u===e.v||!['','cup','cap','tilt','snake'].includes(e.k)||!nums(e.h))throw Error('ワイヤーが不正です')
 assertWiring(d)
 uid=Math.max(uid,...ids)
 return d
}
