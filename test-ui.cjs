const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox']}:undefined)
 try{
 const p=await browser.newPage({viewport:{width:1366,height:768},colorScheme:'dark',reducedMotion:'reduce'})
 p.setDefaultTimeout(3500)
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e)})
 await p.route('http://lab.test/',route=>route.fulfill({path:__dirname+'/index.html',contentType:'text/html'}))
 await p.goto('http://lab.test/')
 const get=s=>p.evaluate(s), act=s=>p.locator('[data-action="'+s+'"]:visible').first().click()
 const dark=()=>get("document.documentElement.dataset.theme==='dark'&&getComputedStyle(canvas).backgroundColor==='rgb(17, 21, 33)'&&darkUI")
 const backgrounds=async(label)=>{
  await p.waitForTimeout(200)
  const issues=await get(`[...document.querySelectorAll('body *:not(svg *)')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().width>5&&e.getBoundingClientRect().height>5).filter(e=>{const c=getComputedStyle(e).backgroundColor;return c!=='rgba(0, 0, 0, 0)'&&c.match(/[0-9]+/g)?.slice(0,3).every(v=>+v>200)}).map(e=>e.outerHTML.slice(0,85))`)
  assert.deepEqual(issues,[],label+' '+JSON.stringify(issues))
 }
 assert(await dark());await backgrounds('default')
 await act('theme');await p.reload();assert.equal(await get('document.documentElement.dataset.theme'),'light')
 await act('theme');await p.reload();assert(await dark())
 for(const name of ['help','samples','ops','edit','value','rename']){
  await act(name);await backgrounds(name);await p.keyboard.press('Escape')
 }
 await act('save');await backgrounds('save');await p.keyboard.press('Escape')
 await act('book');await backgrounds('book');await act('lesson:tele')
 await p.selectOption('#lesson select[name=pair]','3')
 assert.equal(await get('g.lesson.opt.pair'),3)
 await act('value')
 assert.match(await p.innerText('dialog'),/対角和.*0.25/)
 await backgrounds('result');await p.keyboard.press('Escape')
 await act('experiment');await act('outcome:'+await get("document.querySelector('[data-action^=\"outcome:\"]').dataset.action.split(':')[1]"))
 await act('book');await act('book:4');await act('lesson:key');await act('experiment')
 await act('experiment:3');await backgrounds('key')
 assert.equal(await p.locator('dialog tbody tr').count(),32)
 await p.keyboard.press('Escape')
 await act('book');await act('book:5');await act('lesson:ghz');await act('experiment')
 assert.match(await p.innerText('dialog'),/0 ⊕ 1 ⊕ 1 ⊕ 1 = 1/)
 await act('lesson:cakes')
 await get("openLesson('crack');edit()");await backgrounds('matrix')
 await p.fill('textarea','1 0\n0 i');await p.click('button[type=submit]')
 assert.deepEqual(await get('selectedBox().matrix.at(-1)'),[0,1])
 await get("openLesson('group')")
 await act('ops');await act('run:fold');assert(await get('!!selectedBox().bundle'))
 await act('ops');await act('run:open');assert.equal(await get('g.n.filter(spider).length'),2)
 const ids=await get('book.map(b=>b[2])')
 for(const id of ids){
  const err=await get(`(()=>{openLesson('${id}');const error=validate(g).lesson.id!=='${id}';showValue();const title=modal.querySelector('h2').textContent;modal.close();return error||title!=='図式の検算'?g.name+' '+title:null})()`)
  assert(!err,err)
 }
 for(const width of [1440,1280,1221,1150,1024,981,900,768,711,630,501,430,390,360,320]){
  await p.setViewportSize({width,height:width<710?760:720})
  await get("openLesson('tele');render()")
  const layout=await get(`(()=>{const right=s=>$(s).getBoundingClientRect().right;return {width:innerWidth,header:$('header').scrollWidth,tools:right('#tools')+1,save:right('[data-action=save]'),parts:$('#parts').getBoundingClientRect().bottom,scalar:$('#scalar').getBoundingClientRect().top}})()`)
  if(layout.header>width+1||layout.save>width||layout.parts>layout.scalar)console.log('layout',layout)
  assert(layout.save<=width&&layout.parts<=layout.scalar,JSON.stringify(layout))
  if(width===390||width===360){
   await act('guide');await p.selectOption('#lesson select[name=pair]','2');await backgrounds('mobile')
   await act('guide');await act('theme');await act('theme');assert(await dark())
   await act('book');await act('book:4');await act('lesson:key');await act('guide');await act('experiment')
   assert.equal(await p.locator('dialog tbody tr').count(),32);await p.keyboard.press('Escape')
  }
 }
 assert.deepEqual(errors,[])
 console.log('Browser checks passed for '+ids.length+' lessons, 15 viewport widths, themes, dialogs, experiments, matrices, grouping and persistence.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
