// Browser integration for the actual standalone HTML (no server needed).
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox']}:undefined)
 try{
 const p=await browser.newPage({viewport:{width:1280,height:800},colorScheme:'dark',reducedMotion:'reduce'})
 p.setDefaultTimeout(4200)
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e)})
 await p.route('http://lab.test/',r=>r.fulfill({path:__dirname+'/index.html',contentType:'text/html'}))
 await p.goto('http://lab.test/')
 const get=s=>p.evaluate(s),act=s=>p.locator('[data-action="'+s+'"]:visible').first().click()
 const start=await get('snapshot()')
 await act('circuit')
 assert.equal(await get('shownCircuit.tracks.length'),3)
 assert.match(await p.innerText('#cScroll'),/3π\/4/)
 await act('cunit:deg')
 assert.match(await p.innerText('#cScroll'),/135°/)
 await act('cnext');assert.match(await p.innerText('#cDescription'),/135°/)
 await act('cprev');await act('cstep:0')
 assert.equal(await p.locator('.highlight').count(),1)
 for(const a of ['csvg','cqasm']){
  const [out]=await Promise.all([p.waitForEvent('download'),act(a)])
  const content=require('node:fs').readFileSync(await out.path(),'utf8')
  assert.match(content,a==='csvg'?/135°/:/OPENQASM 3.0;[\s\S]*p\(0.75 \* pi\) q\[1\]/)
 }
 await act('cancel')
 assert.deepEqual(await get('snapshot()'),start)
 assert(await get('degrees'))
 await act('circuit');await act('capply');await get('validate(g)')
 assert.equal(await get('g.n.filter(box).length'),1)
 assert.match(await p.textContent('#canvas'),/135°/)
 await act('undo');assert.deepEqual(await get('snapshot()'),start)
 await act('redo');await p.reload();assert.equal(await get('g.n.filter(box).length'),1)
 await act('theme');await act('book');await act('book:2');await act('lesson:phone')
 await act('circuit');assert.equal(await p.locator('.cOk').count(),1)
 assert.match(await p.innerText('#cScroll'),/c1/)
 assert(await get("document.querySelector('#cScroll').scrollWidth<=document.querySelector('#cScroll').clientWidth+2"))
 for(const w of [390,320,768,1100,1440]){
  await p.setViewportSize({width:w,height:805})
  await act('czoom:plus');await act('czoom:fit')
  assert(await get("document.querySelector('#cScroll').scrollWidth<=document.querySelector('#cScroll').clientWidth+2"))
  assert(await get("modal.scrollWidth<=modal.clientWidth+2"))
 }
 await act('cancel')
 const totals=await get(`(()=>{
  let success=0,skip=0
  for(let i=0;i<examples.length+book.length;i++){
   modal.close()
   if(i<examples.length)action('sample:'+i)
   else openLesson(book[i-examples.length][2])
   const orig=JSON.stringify(snapshot())
   action('circuit')
   if(!modal.querySelector('.circuitPanel'))throw Error(g.name+' '+modal.innerText)
   if(modal.querySelector('.cOk'))success++;else skip++
   if(JSON.stringify(snapshot())!==orig)throw Error('mutated '+g.name)
   action('capply')
   validate(g)
   action('undo')
   if(JSON.stringify(snapshot())!==orig)throw Error('undo '+g.name)
  }
  return [success,skip]
 })()`)
 assert.deepEqual(totals,[78,2])
 await act('new');await act('circuit');assert.match(await p.innerText('dialog'),/空です/)
 assert.deepEqual(errors,[])
 console.log('Circuit UI passed:',totals,'verified / skipped, exports, units, undo, redo and reload.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
