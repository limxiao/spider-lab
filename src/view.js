const canvas=$('#canvas'),main=$('main')
let darkUI=false,paper='#f8f9fc',ink='#202535',green='#65dfa6',red='#ff7978',purple='#7154eb',yellow='#ffda70'
const colors={g:green,r:red,h:yellow,p:'#fff'}
const icon=(n,s=19)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n]}</svg>`
const circle=(x,y,r,fill,stroke=ink,w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${darkUI&&(fill==="white"||fill==="#fff")?paper:fill}" stroke="${stroke}" stroke-width="${w}"/>`
const path=(d,w=2,stroke=ink,extra='')=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
const label=(x,y,s,size=14,color="#141c2a")=>`<text x="${x}" y="${y}" dy=".355em" font-size="${size}" font-weight="600" text-anchor="middle" stroke="none" fill="${color}">${s}</text>`
function partIcon(t){
 if(t in addOns)return addOnIcon(t)
 if(t in extraParts)return extraIcon(t)
 const p=d=>path(d,2.1)
 const stem=p('M28 4V44')
 const legs=p('M12 5C12 19 28 10 28 24S12 29 12 43 M44 5C44 19 28 10 28 24S44 29 44 43')
 return `<svg viewBox="0 0 56 48" width="52" height="44">${t==='g'||t==='r'?stem+legs+circle(28,24,10.5,colors[t],ink,2.15):
 t==='h'?stem+`<rect x="15" y="11" width="26" height="26" rx="4" stroke="${ink}" stroke-width="2" fill="${yellow}"/>`+label(28,24,'H',17):
 t==='wire'?p('M28 7V41')+circle(28,7,3.6,'white')+circle(28,41,3.6,'white'):
 `<g transform="${t==='cap'?'translate(0 48) scale(1 -1)':''}">`+p('M12 10V22C12 45 44 45 44 22V10')+circle(12,10,3.3,'white')+circle(44,10,3.3,'white')+'</g>'}</svg>`
}
function ruleIcon(r){
 if(r in chapterRules)return chapterIcon(r)
 const p=d=>path(d,1.75),dot=(x,y,t='g',r=5.5)=>circle(x,y,r,colors[t],ink,1.6)
 let s=''
 switch(r){
 case 'fuse':s=p('M6 16H38')+dot(14,16)+dot(30,16);break
 case 'split':s=p('M7 6L22 16 7 26 M22 16H39')+dot(8,6,'g',4.6)+dot(8,26,'g',4.6)+dot(34,16);break
 case 'plain':s=p('M22 2V30')+dot(22,16,'g',6);break
 case 'chop':s=p('M10 16C10 3 34 3 34 16S10 29 10 16 M4 16H10M34 16H40')+dot(10,16)+dot(34,16,'r');break
 case 'copy':s=p('M22 27V16L10 6 M22 16L34 6')+dot(22,18)+dot(10,6,'r',4.4)+dot(34,6,'r',4.4)+dot(22,28,'r',3.2);break
 case 'color':s=p('M4 16H40')+dot(7,16,'g',4.5)+dot(37,16,'r',4.5)+`<rect x="15.5" y="9" width="13" height="14" rx="2" stroke="${ink}" stroke-width="1.5" fill="${yellow}"/>`+label(22,16,'H',10);break
 case 'square':s=p('M12 6H32V26H12Z')+dot(12,6,'g',4.6)+dot(32,6,'r',4.6)+dot(32,26,'g',4.6)+dot(12,26,'r',4.6);break
 case 'euler':s=p('M5 16H39')+dot(7,16,'g',4.9)+dot(22,16,'r',4.9)+dot(37,16,'g',4.9);break
 }
 return `<svg width="42" height="32" viewBox="0 0 44 32">${s}</svg>`
}
function formula(seq) {
 if(seq&&seq.some(i=>hasSym(node(i)))){
  const ns=seq.map(i=>node(i)),result={a:phaseSum(ns.map(n=>n.a)),sym:combineSym(ns)}
  return '<div class="equation">'+ns.map(n=>'('+phaseText(n)+')').join(' + ')+' = '+phaseText(result)+'</div>'
 }
 const t=seq?node(seq[0]).t:'g',a=seq?seq.map(i=>node(i).a):null
 const str=a?a.map(v=>fmt(v)).join(' + '):'α + β'
 const result=a?fmt(phaseSum(a)):'α + β'
 if(seq&&(seq.length!==2||str.length>13||result.length>6))return `<div class="equation">${esc(str)} = ${esc(result)}</div>`
 const dot=(x,r,s,i)=>circle(x,28,r,colors[t],ink,1.9)+
  ((s==='0'||s==='0°')&&!node(seq[i])?.zero?'':label(x,28,s,s.length>4?11:14))
 return `<svg class="formula" viewBox="0 0 224 56">${path('M6 28H93 M157 28H218',2.1)+dot(28,17,a?fmt(a[0]):'α',0)+dot(71,17,a?fmt(a[1]):'β',1)+path('M108 28H134 M127 21L134 28 127 35',2,purple)+dot(187,20,result,0)}</svg>`
}
// Edges consist of two cubic segments. A fixed number of control points
// allows every bend (including a cup or cap) to interpolate continuously.
function curve(p,q,k,h,offset=0){
 const dx=q.x-p.x,dy=q.y-p.y,m=mid(p,q)
 const pt=(x,y)=>({x,y})
 if(k==='cap'||k==='cup'){
  const s=k==='cup'?1:-1,y=(s===1?Math.max(p.y,q.y):Math.min(p.y,q.y))+s*h
  return [p,pt(p.x,p.y+(y-p.y)*.62),pt(p.x,y),pt(m.x,y),pt(q.x,y),pt(q.x,q.y+(y-q.y)*.62),q]
 }
 if(k==='snake'){
  const s=dy<0?-1:1
  return [p,pt(p.x,p.y+s*h*2),pt(m.x,p.y+s*h*2),m,pt(m.x,q.y-s*h*2),pt(q.x,q.y-s*h*2),q]
 }
 let c=mid(p,q,.33),d=mid(p,q,.67)
 if(offset){
  const L=Math.hypot(dx,dy)||1
  const x=dy/L*offset*1.34,y=-dx/L*offset*1.34
  c=pt(p.x+.18*dx+x,p.y+.18*dy+y);d=pt(q.x-.18*dx+x,q.y-.18*dy+y)
 }else if(k!=='tilt'){
  if(Math.abs(dy)>Math.abs(dx)){c=pt(p.x,m.y);d=pt(q.x,m.y)}
  else {c=pt(m.x,p.y);d=pt(m.x,q.y)}
 }
 const v=mid(c,d),b=mid(p,c),f=mid(d,q),l=mid(b,v),r=mid(f,v)
 return [p,b,l,mid(l,r),r,f,q]
}
function controls(e,d=g) {
 const group=between(e.u,e.v,d)
 const p=node(e.u,d),q=node(e.v,d)
 const sign=Math.abs(p.x-q.x)>Math.abs(p.y-q.y)?Math.sign(p.x-q.x):Math.sign(q.y-p.y)
 const offset=(group.indexOf(e)-(group.length-1)/2)*64*sign
 return curve(box(p)?socket(p,e.up):p,box(q)?socket(q,e.vp):q,e.k,e.h,box(p)||box(q)?0:offset)
}
function edgePoint(e,t,d=g){
 let arr=controls(e,d).slice(t<.5?0:3,t<.5?4:7)
 const u=t<.5?t*2:t*2-1
 while(arr.length>1)arr=arr.slice(1).map((p,i)=>mid(arr[i],p,u))
 return arr[0]
}
function dpath(pts){
 const [p,...controls]=pts
 return 'M'+p.x+','+p.y+' C'+controls.map(q=>q.x+','+q.y).join(' ')
}
function drawNode(n){
 const t=n.t
 if(box(n))return drawBox(n)
 if(t==='p')return circle(0,0,6.4,'#fff',ink,2.7)
 if(t==='h')return `<rect x="-23" y="-23" width="46" height="46" rx="6" fill="${yellow}" stroke="${ink}" stroke-width="3"/>`+label(0,0,'H',25)
 const s=phaseText(n,true)
 return circle(0,0,32,colors[t],ink,3.25)+(s?label(0,-.3,s,Math.min(23,94/s.length),'#141c2a'):'')
}
function selectionBox(ids=sel) {
 const arr=ids.map(i=>node(i)).filter(Boolean)
 if(!arr.length)return ''
 const {x,y,w,h}=bounds(arr.flatMap(n=>box(n)?[{x:n.x-boxWidth(n)/2+30,y:n.y},{x:n.x+boxWidth(n)/2-30,y:n.y}]:[n]))
 const pad=arr.every(n=>n.t==='p')?15:48
 return `<rect x="${x-pad}" y="${y-pad}" width="${w+2*pad}" height="${h+2*pad}" rx="${Math.min(22,pad)}" fill="${purple}" fill-opacity=".063" stroke="${purple}" stroke-width="2.25" stroke-dasharray="7 6" stroke-linecap="round" pointer-events="none"/>`
}
function draw(t=1,old=null,map={}) {
 let s='',top=''
 const moving=t<1&&old
 const arc=moving&&map.arc,shift=arc?4*t*(1-t)*arc.dy:0
 if(!moving)s=selectionBox()
 function mapped(n,d){
  const id=map[n.i]
  if(id&&node(id,d))return node(id,d)
  return Object.keys(map).filter(k=>map[k]===n.i).map(i=>node(+i,d)).find(Boolean)||n
 }
 for(const e of moving?[...g.e,...old.e.filter(e=>!edge(e.i))]:g.e){
  const start=moving&&edge(e.i,old),end=moving?edge(e.i):e
  let arr=controls(end||start,end?g:old),alpha=1
  if(moving){
   if(start&&end){
    const src=controls(start,old)
    if(start.u===end.v||start.v===end.u)src.reverse()
    arr=arr.map((p,j)=>mid(src[j],p,t))
   }else{
    const dest=end?old:g,f=end?1-t:t
    const u=node(arr[0].i,dest)||mapped(arr[0],dest),v=node(arr[6].i,dest)||mapped(arr[6],dest)
    arr=arr.map((p,j)=>mid(p,mid(u,v,j/6),f));alpha=1-f
   }
  }
  if(arc&&(arc.id===e.u||arc.id===e.v))arr.forEach((p,j)=>{p.y+=shift*(arc.id===e.u?1-j/6:j/6)})
  const d=dpath(arr),on=sel.includes(e.i)&&!moving
  s+=`<g data-id="${e.i}" class="edge" opacity="${alpha}">${on?path(d,14,darkUI?'#4b4077':'#cfc6ff'):''}${wireArt(d,e,on)}${path(d,20,'transparent','class="hit"')}</g>`
  if(on&&['cup','cap'].includes(e.k))top+=`<g data-handle="${e.i}" style="cursor:ns-resize">${circle(arr[3].x,arr[3].y,8,'#fff',purple,3)}</g>`
 }
 for(const n of moving?[...g.n,...old.n.filter(n=>!node(n.i))]:g.n){
  const a=moving&&node(n.i,old),b=moving?node(n.i):n
  let loc=n,alpha=1,scale=1,body=drawNode(n)
  if(moving){
   loc=mid(a||mapped(n,old),b||mapped(n,g),t)
   if(arc&&arc.id===n.i)loc.y+=shift
   if(!a||!b){alpha=a?1-t:t;scale=.6+.4*alpha}
   else if(a.a!==b.a||a.t!==b.t||a.zero!==b.zero||a.tr!==b.tr||a.conj!==b.conj||a.op!==b.op||a.q!==b.q||a.kind!==b.kind||a.ins!==b.ins||a.outs!==b.outs||a.title!==b.title||a.basis!==b.basis||a.result!==b.result||String(a.sym)!==String(b.sym)){
    body=`<g opacity="${1-t}">${drawNode(a)}</g><g opacity="${t}">${body}</g>`;scale=1+.075*Math.sin(t*pi)
   }
  }
  const hover=drag?.over===n.i||wireStart?.i===n.i
  s+=`<g data-id="${n.i}" class="piece" opacity="${alpha}" transform="translate(${loc.x} ${loc.y}) scale(${scale})">${hover?circle(0,0,n.t==='p'?12:39,darkUI?'#38334d':'#ebe5ff',purple,2):''}${body}${n.t==='p'?circle(0,0,14,'transparent','none'):''}</g>`
 }
 if(drag?.type==='box'){
  const {x,y,w,h}=bounds([drag.start,drag.at])
  top+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${purple}" fill-opacity=".08" stroke="${purple}"/>`
 }
 if(wireStart&&wireStart.at)top+=path(dpath(curve(wireStart,wireStart.at,wireStart.k)),3,purple,'stroke-dasharray="7 6"')
 const {x,y,z}=view
 canvas.innerHTML=`<g transform="translate(${x} ${y}) scale(${z})">${s+top}</g>`
 canvas.style.backgroundSize=22*z+'px '+22*z+'px'
 canvas.style.backgroundPosition=(x-11*z)+'px '+(y-11*z)+'px'
}
function centerArea(){
 const w=main.clientWidth,h=main.clientHeight,left=w>980?236:0,right=w>980?316:0
 return {cx:(w+left-right)/2,cy:h/2+(w<=710?-25:4),w:Math.max(230,w-left-right-36),h:Math.max(140,h-(w<=710?218:172))}
}
function fit(limit=1.45){
 const area=centerArea(),pts=[...g.n,...g.e.flatMap(e=>[.25,.5,.75].map(t=>edgePoint(e,t)))]
 const b=bounds(pts.length?pts:[{x:0,y:0}])
 const z=clamp(Math.min(limit,area.w/(b.w+114),area.h/(b.h+55)),.1,3)
 view={x:area.cx-z*b.cx,y:area.cy-z*b.cy,z}
}
function zoom(z,x=centerArea().cx,y=centerArea().cy){
 z=clamp(z,.1,4)
 view={x:x+(view.x-x)*z/view.z,y:y+(view.y-y)*z/view.z,z}
 draw();$('#percent').textContent=Math.round(z*100)+'%'
}
function animate(old,map={},ms=790){
 cancelAnimationFrame(animation)
 const start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:ms/speed
 function frame(now){
  let f=duration?clamp((now-start)/duration,0,1):1
  draw(f*f*(3-2*f),old,map)
  animation=f<1?requestAnimationFrame(frame):null
 }
 frame(start)
}
