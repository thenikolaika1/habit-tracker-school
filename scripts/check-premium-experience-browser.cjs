/* v67 integration: actual state, no fabricated calendar percentages.
 * BEFORE_ROOT=/path/to/v66 CHROMIUM_PATH=/path/to/chromium
 * SCREENSHOT_DIR=/tmp/shots optional; GIF_FRAMES=/tmp/frames optional. */
const assert=require("node:assert/strict"),{chromium}=require("playwright"),{createServer}=require("node:http"),{resolve,extname,join}=require("node:path"),{readFile,mkdir}=require("node:fs/promises");
const root=resolve(__dirname,".."),before=process.env.BEFORE_ROOT,out=process.env.SCREENSHOT_DIR,frames=process.env.GIF_FRAMES;
const key="habit-tracker-school:v1",mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg"};
const server=createServer(async(req,res)=>{try{const [,version,...parts]=new URL(req.url,"http://localhost").pathname.split("/");const dir=version==="before"?before:root,p=resolve(dir,parts.join("/")||"index.html");if(!p.startsWith(dir+"/"))throw Error();res.writeHead(200,{"Content-Type":mime[extname(p)]||"application/octet-stream","Cache-Control":"no-store"}).end(await readFile(p));}catch{res.writeHead(404).end();}});
const day=n=>"2026-12-"+String(n).padStart(2,"0");
const habits=[["read","Чтение","📚","numeric",15,"стр","value"],["water","Вода","💧","boolean",1,"раз","count"],["meditate","Медитация","🌱","numeric",2,"раз","count"],["walk","Прогулка","🏃","boolean",1,"раз","count"]].map(([id,name,icon,type,target,unit,goalKind])=>({id,name,icon,type,target,unit,goalKind,color:"#39733e",createdAt:day(3)+"T12:00:00Z"}));
const entries=Object.fromEntries(habits.map((h,i)=>[h.id,Object.fromEntries([4,5,6,7,26].filter(n=>(n===26?i<2:i<n-3)).map(n=>[day(n),h.type==="boolean"?true:h.target]))]));
const flexHabits=[["flex_weekcount","Тренировки","week","count",5,"раз","💪"],["flex_weekvalue","Английский","week","value",120,"мин","📚"],["flex_monthcount","Плавание","month","count",12,"раз","💧"],["flex_monthvalue","Книги","month","value",300,"стр","📚"]].map(([id,name,period,kind,target,unit,icon])=>({id,name,icon,color:"#39733e",createdAt:day(14)+"T12:00:00Z",revisions:[{effectiveOn:day(14),period,kind,target:id==="flex_weekcount"?3:target,unit}],completionBreaks:[],deletionGaps:[],...(id==="flex_weekcount"?{targetChanges:[{date:day(24),from:3,to:5}]}:{})}));
const flexEntries={"flex_weekcount":{[day(23)]:2},"flex_weekvalue":{[day(23)]:85},"flex_monthcount":{[day(22)]:5},"flex_monthvalue":{[day(22)]:180}};
const summit=month=>({month,conqueredOn:month+(month.endsWith("06")?"-30":"-30"),percent:100,marks:60,perfect:30,points:600,bestCounted:30,bestAny:30});
const fixture={schemaVersion:7,habits,entries,flexHabits,flexEntries,meta:{firstAscentStart:day(3),onboardingCompleted:true,settings:{theme:"light"},globalPauses:[{startedOn:day(8),resumedOn:day(10)}],summits:{"2026-06":summit("2026-06"),"2026-09":summit("2026-09")}}};
async function setup(browser,base,theme,width=390,reduce="reduce",height=width>=768?900:844){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,isMobile:width<768,hasTouch:width<768,timezoneId:"UTC",reducedMotion:reduce,serviceWorkers:"block"});
 const p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message));await p.clock.setFixedTime(new Date(day(26)+"T12:00:00Z"));
 await p.addInitScript(({key,fixture,theme})=>{if(!localStorage.getItem(key)){fixture.meta.settings.theme=theme;localStorage.setItem(key,JSON.stringify(fixture));}},{key,fixture,theme});
 p.setDefaultTimeout(15000);await p.goto(base+"#/progress");await p.locator(".immersive-mountain").waitFor();await p.locator(".app-toast.is-visible").waitFor({state:"hidden"});return {p,ctx,errors};
}
const state=p=>p.evaluate(async()=>{const {getAppStats}=await import("./js/state/derive.js");const {loadState}=await import("./js/state/storage.js");const s=loadState();return {stats:getAppStats().stats,habits:s.habits,entries:s.entries,flexHabits:s.flexHabits,flexEntries:s.flexEntries,meta:s.meta};});
async function shot(p,name,selector){if(!out)return;await mkdir(out,{recursive:true});const locator=selector?p.locator(selector).first():null;if(locator)await locator.scrollIntoViewIfNeeded();await (locator||p).screenshot({path:join(out,name+".png"),animations:"disabled",scale:"css"});}
async function top(p){await p.locator("#view-container").evaluate(el=>el.scrollTop=0);}
async function tab(p,hash){await p.locator('.tab-item[href="#/'+hash+'"]').click();await p.locator('.tab-item[href="#/'+hash+'"][aria-current="page"]').waitFor();await p.locator({habits:"#add-habit-fab",challenges:".challenge-list",achievements:"#summit-collection",settings:"#theme-picker",progress:".immersive-hero"}[hash]).waitFor();await top(p);}
async function checkStates(p){
 const cell=n=>p.locator('.calendar-day[data-date-key="'+day(n)+'"]');
 for(const [n,cls] of [[1,"is-neutral"],[3,"is-empty"],[4,"is-partial"],[5,"is-partial"],[6,"is-counted"],[7,"is-perfect"],[9,"is-paused"],[26,"is-today"],[29,"is-future"]])assert.ok((await cell(n).getAttribute("class")).includes(cls),n+" "+cls);
 for(const [n,pct] of [[3,0],[4,.25],[5,.5],[6,.75],[7,1]]){
  const parts=(await cell(n).locator(".calendar-day-ring-progress").getAttribute("stroke-dasharray")).split(" ").map(Number);
  assert.ok(Math.abs(parts[0]/parts[1]-pct)<.0002,n+" "+parts);
 }
 assert.equal(await cell(27).locator(".calendar-deadline").textContent(),"Н");
 assert.equal(await cell(31).locator(".calendar-deadline").textContent(),"М");
 await cell(6).click();assert.equal(await cell(6).getAttribute("aria-pressed"),"true");assert.equal(await p.locator(".day-report").getAttribute("data-date-key"),day(6));await p.getByText("Зачтённый день",{exact:true}).last().waitFor();await p.locator(".modal-close").click();
 await cell(26).click();await p.locator(".modal-close").click();
 await p.locator(".progress-month-nav-btn[data-dir='prev']").click();assert.ok(await p.locator(".calendar-day.is-closed").count());await p.getByText("Закрытый месяц · только просмотр").waitFor();
 await p.locator(".progress-month-nav-btn[data-dir='next']").click();assert.equal(await p.locator(".calendar-day.is-closed").count(),0);
}
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+server.address().port,browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
 for(const theme of ["light","dark"]){
   const a=await setup(browser,base+"/after/",theme,390,"reduce",1350);
   if(before){const b=await setup(browser,base+"/before/",theme,390,"reduce",1350);
    for(const hour of [6,12,18,23]){
     for(const {p} of [a,b]){await p.clock.setFixedTime(new Date(day(26)+"T"+String(hour).padStart(2,"0")+":00:00Z"));await p.evaluate(async()=> (await import("./js/mountainSvg.js")).syncLivingWorld());}
     const [afterImage,beforeImage]=await Promise.all([a.p.locator(".immersive-hero").screenshot({animations:"disabled",mask:[a.p.locator(".stat-pill:last-child .immersive-stat-icon")],maskColor:"#ff00ff"}),b.p.locator(".immersive-hero").screenshot({animations:"disabled",mask:[b.p.locator(".stat-pill:last-child .immersive-stat-icon")],maskColor:"#ff00ff"})]);
     assert.ok(afterImage.equals(beforeImage),"approved hero changed "+theme+" "+hour);
    }
    assert.deepEqual(await state(a.p),await state(b.p),"C+ and stored state");
    await shot(b.p,"before-"+theme+"-calendar","#progress-calendar-section");
    for(const hash of ["habits","challenges","achievements","settings"]){await tab(b.p,hash);await shot(b.p,"before-"+theme+"-"+hash);if(hash==="habits")await shot(b.p,"before-"+theme+"-flex",".smart-card[data-flex-id]");if(hash==="achievements")await shot(b.p,"before-"+theme+"-collection","#summit-collection");}
    await tab(b.p,"habits");await b.p.locator("#add-habit-fab").click();await shot(b.p,"before-"+theme+"-form",".modal-sheet");assert.deepEqual(b.errors,[]);await b.ctx.close();
   }
   await checkStates(a.p);await shot(a.p,"after-"+theme+"-calendar","#progress-calendar-section");
   await a.p.locator('.calendar-day[data-date-key="'+day(6)+'"]').click();await shot(a.p,"after-"+theme+"-day-detail",".modal-sheet");await a.p.locator(".modal-close").click();
   for(const hash of ["habits","challenges","achievements","settings"]){await tab(a.p,hash);await shot(a.p,"after-"+theme+"-"+hash);
    if(hash==="habits")await shot(a.p,"after-"+theme+"-flex",".smart-card[data-flex-id]");
    if(hash==="challenges"){await a.p.locator(".challenge-card").first().click();await a.p.locator(".modal-close").waitFor();await a.p.locator(".modal-close").click();}
    if(hash==="achievements"){await shot(a.p,"after-"+theme+"-collection","#summit-collection");assert.equal(await a.p.locator(".collection-medal").count(),12);assert.equal(await a.p.locator(".collection-medal.is-earned").count(),2);await a.p.locator(".collection-medal.is-earned").first().click();await shot(a.p,"after-"+theme+"-medal",".modal-sheet");await a.p.locator(".modal-close").click();await a.p.locator(".collection-medal.is-unearned").first().click();await a.p.locator(".summit-medal-holder").waitFor();await a.p.locator(".modal-close").click();}
   }
   await tab(a.p,"habits");await a.p.locator("#add-habit-fab").click();await shot(a.p,"after-"+theme+"-form",".modal-sheet");await a.p.locator(".modal-close").click();
   assert.deepEqual(a.errors,[]);await a.ctx.close();console.log("PASS "+theme+": 4 hero screenshots byte-identical except explicitly masked new flame, exact ratios and states, deadlines, selected/closed month, medals and challenge details");
 }
 for(const theme of ["light","dark"])for(const width of [320,375,390,430,768,1280]){
  const {p,ctx,errors}=await setup(browser,base+"/after/",theme,width);
  await checkStates(p);
  const bounds=await p.evaluate(()=>{const root=document.querySelector("#view-container"),grid=document.querySelector(".calendar-grid"),r=grid.getBoundingClientRect();return {fits:root.scrollWidth<=root.clientWidth+1,cell:[...grid.querySelectorAll("button")].every(b=>{const x=b.getBoundingClientRect();return x.left>=r.left-.5&&x.right<=r.right+.5&&x.width>=32&&x.height>=32;})};});
  assert.ok(bounds.fits&&bounds.cell,JSON.stringify(bounds));
  if(width===1280||width===390){await top(p);await shot(p,"after-"+theme+"-"+width+"-home");await tab(p,"habits");await shot(p,"after-"+theme+"-"+width+"-habits");}
  assert.deepEqual(errors,[]);await ctx.close();console.log("PASS layout "+theme+" "+width);
 }
 if(frames){
  await mkdir(frames,{recursive:true});const {p,ctx}=await setup(browser,base+"/after/","light",390,"no-preference",1500);
  // Real daily toggle handler; save the affected calendar area at 12 fps.
  await p.locator("#progress-calendar-section").scrollIntoViewIfNeeded();const box=await p.locator("#progress-calendar-section").boundingBox();let n=0;
  async function capture(){await p.screenshot({path:join(frames,String(n++).padStart(3,"0")+".png"),clip:{x:Math.max(0,box.x),y:Math.max(0,box.y),width:box.width,height:Math.min(box.height,1500-box.y)},scale:"css",animations:"allow"});}
  for(let j=0;j<8;j++)await capture();
  for(const id of ["walk","walk","walk"]){await p.locator(`.today-item[data-habit-id="${id}"] button`).evaluate(b=>b.click());for(let j=0;j<12;j++){await capture();await p.waitForTimeout(32);}}
  for(let j=0;j<8;j++)await capture();await ctx.close();console.log("PASS actual calendar motion frames",n);
 }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
