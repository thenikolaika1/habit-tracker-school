/* Actual UI tests (isolated fixture); CHROMIUM_PATH, BEFORE_ROOT and SCREENSHOT_DIR optional. */
const assert=require("node:assert/strict");
const {createServer}=require("node:http"),{readFile,mkdir}=require("node:fs/promises"),{resolve,extname,join}=require("node:path");
const {chromium}=require("playwright");
const root=resolve(__dirname,".."),before=process.env.BEFORE_ROOT,out=process.env.SCREENSHOT_DIR;
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp"};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,"http://localhost"),[,version,...parts]=u.pathname.split("/"),dir=version==="before"?before:root;if(!dir)throw Error();const p=resolve(dir,parts.join("/")||"index.html");if(!p.startsWith(dir+"/"))throw Error();res.writeHead(200,{"Content-Type":mime[extname(p)]||"application/octet-stream","Cache-Control":"no-store"}).end(await readFile(p));}catch{res.writeHead(404).end();}});
const key="habit-tracker-school:v1",data={schemaVersion:5,habits:[
 {id:"read",name:"Чтение",type:"numeric",target:10,unit:"стр",createdAt:"2026-12-01T12:00:00Z",icon:"📚",color:"#39733e"},
 {id:"walk",name:"Прогулка",type:"boolean",createdAt:"2026-12-01T12:00:00Z",icon:"🌿",color:"#658550"}],entries:{read:{"2026-12-01":10,"2026-12-02":12,"2027-01-01":15},walk:{"2026-12-01":true,"2027-01-01":true}},meta:{firstAscentStart:"2026-12-01",onboardingCompleted:true,settings:{theme:"light"},globalPauses:[]}};
const fixture=async(browser,base,theme,width,desktop=false)=>{
 const ctx=await browser.newContext({viewport:{width,height:desktop?900:844},deviceScaleFactor:1,isMobile:!desktop,hasTouch:!desktop,timezoneId:"UTC",reducedMotion:"reduce"});
 const p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.clock.setFixedTime(new Date("2027-01-02T12:00:00Z"));
 await p.addInitScript(({key,data,theme})=>{if(!localStorage.getItem(key)){data.meta.settings.theme=theme;localStorage.setItem(key,JSON.stringify(data));}},{key,data,theme});
 await p.goto(base+"#/progress");await p.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));await p.locator(".mountain-svg").waitFor();
 await p.locator(".app-toast.is-visible").waitFor({state:"hidden"});return {ctx,p,errors};
};
async function screenshot(p,name){if(out){await mkdir(out,{recursive:true});await p.screenshot({path:join(out,name+".png"),scale:"css",animations:"disabled"});}}
async function open(p,id){await p.locator(id).click();await p.locator(".date-picker-panel").waitFor();await p.locator(".date-picker-layer.is-open").waitFor();}
async function closed(p){await p.locator(".date-picker-layer").waitFor({state:"detached"});}
async function month(p,m){await p.locator(`.date-picker-cell[data-month="${m}"]`).click();await closed(p);}
async function year(p,y){await p.locator(`.date-picker-cell[data-year="${y}"]`).click();}
async function state(p){return p.evaluate(key=>{const s=JSON.parse(localStorage.getItem(key));return {habits:s.habits,entries:s.entries,settings:s.meta.settings,pauses:s.meta.globalPauses,summits:s.meta.summits};},key);}
async function expected(p,y,m){return p.evaluate(async({y,m})=>{const {loadState}=await import("./js/state/storage.js");const {getHabits}=await import("./js/state/habits.js");const {getEntriesByHabit}=await import("./js/state/derive.js");const {computeMonthStats}=await import("./js/logic/progress.js");const h=getHabits({includeDeleted:true,includeCompleted:true});const s=loadState();const n=computeMonthStats(y,m,h,getEntriesByHabit(h),s.meta.firstAscentStart,s.meta.globalPauses);return {pct:n.progress===1?100:Math.min(99,Math.round(n.progress*100)),points:n.totalMarks*10};},{y,m});}
async function statistics(p,y,m){const n=await expected(p,y,m);assert.equal(await p.locator("#stat-progress-pct").innerText(),n.pct+"%");assert.equal(await p.locator("#stat-points").innerText(),String(n.points));}
async function layout(p,desktop,safe){
 const panel=p.locator(".date-picker-panel"),bounds=await panel.boundingBox(),view=p.viewportSize();
 assert.ok(bounds.x>=-1&&bounds.x+bounds.width<=view.width+1&&bounds.y>=-1&&bounds.y+bounds.height<=view.height+1,JSON.stringify({bounds,view}));
 assert.equal(await panel.locator(".date-picker-cell").count(),12);
 assert.ok((await panel.locator(".date-picker-cell").first().boundingBox()).height>=44);
 assert.equal(await p.locator(".date-picker-layer").evaluate(e=>e.classList.contains("is-sheet")),!desktop);
 if(!desktop)assert.equal(await panel.evaluate(e=>parseFloat(getComputedStyle(e).paddingBottom)),20+safe);
 else {const t=await p.locator("#progress-month-picker").boundingBox();assert.ok(Math.abs(bounds.x+bounds.width-(t.x+t.width))<14);assert.ok(Math.abs(bounds.y-(t.y+t.height))<14||Math.abs(bounds.y+bounds.height-t.y)<14);}
}
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});const url="http://127.0.0.1:"+server.address().port;
 try{
 for(const theme of ["light","dark"]){for(const width of [320,375,390,430,1280]){
  const desktop=width===1280,{ctx,p,errors}=await fixture(browser,url+"/after/",theme,width,desktop);
  const saved=await state(p);assert.equal(await p.getAttribute("html","data-theme"),theme);
  for(const safe of desktop?[0]:[0,34]){
   await p.evaluate(safe=>document.documentElement.style.setProperty("--date-picker-safe-bottom",safe+"px"),safe);
   await open(p,"#progress-month-picker");await layout(p,desktop,safe);
   assert.equal(await p.locator(".date-picker-cell[data-month='0']").innerText(),"Январь");
   assert.equal(await p.locator(".date-picker-cell[data-month='1']").isDisabled(),true);
   assert.ok(await p.locator(".date-picker-cell.is-current.is-selected").count());
   if((width===390&&safe===34)||desktop)await screenshot(p,"after-"+theme+"-"+width+"-progress");
   await p.keyboard.press("Escape");await closed(p);assert.equal(await p.locator("#progress-month-picker").evaluate(e=>e===document.activeElement),true);
  }
  await open(p,"#progress-month-picker");await p.locator(".date-picker-arrow[data-dir='-1']").click();await month(p,11);
  assert.match(await p.locator("#progress-month-picker").innerText(),/Декабрь 2026/);await statistics(p,2026,11);assert.equal(await p.locator("#immersive-days").innerText(),"Месяц завершён");
  if(desktop){await open(p,"#progress-month-picker");await p.keyboard.press("ArrowLeft");await p.keyboard.press("Enter");await closed(p);await statistics(p,2026,10);await open(p,"#progress-month-picker");await month(p,11);}
  await p.locator(".progress-month-nav-btn[data-dir='next']").click();assert.match(await p.locator("#progress-month-picker").innerText(),/Январь 2027/);await statistics(p,2027,0);assert.equal(await p.locator("#immersive-days").innerText(),"До вершины — 29 дней");
  await open(p,"#progress-calendar-picker");await p.locator(".date-picker-year-title").click();await year(p,2026);await month(p,11);await statistics(p,2026,11);
  await open(p,"#progress-calendar-picker");await p.locator(".date-picker-now").click();await closed(p);await statistics(p,2027,0);
  await open(p,"#progress-month-picker");await p.mouse.click(5,5);await closed(p);
  await p.locator('.tab-item[href="#/habits"]').click();await p.locator('.habit-card[data-habit-id="read"] .habit-expand').click();await p.locator('.habit-card[data-habit-id="read"] .habit-detail-link').click();
  await open(p,"#habit-month-picker");if(width===390||desktop)await screenshot(p,"after-"+theme+"-"+width+"-habit");
  await p.locator(".date-picker-arrow[data-dir='-1']").click();await month(p,11);assert.equal(await p.locator(".day-pill:not([disabled])").count(),0);assert.ok(await p.locator(".day-pill.is-done").count()>=2);
  await open(p,"#habit-month-picker");await p.locator(".date-picker-now").click();await closed(p);
  await open(p,"#habit-month-picker");await month(p,1);assert.equal(await p.locator(".day-pill:not([disabled])").count(),0);
  await p.locator('.tab-item[href="#/achievements"]').click();await open(p,"#collection-year");if(width===390||desktop)await screenshot(p,"after-"+theme+"-"+width+"-collection");
  await year(p,2026);await closed(p);assert.equal(await p.locator("#collection-year").innerText(),"2026");assert.equal(await p.locator(".collection-medal").count(),12);
  await open(p,"#collection-year");await p.locator(".date-picker-now").click();await closed(p);assert.equal(await p.locator("#collection-year").innerText(),"2027");
  assert.deepEqual(await state(p),saved);
  assert.equal(await p.locator('input[type="month"],select#collection-year').count(),0);
  if(width===390){await ctx.setOffline(true);await p.reload();await p.locator("#collection-year").waitFor();await open(p,"#collection-year");await year(p,2026);await closed(p);assert.deepEqual(await state(p),saved);}
  assert.deepEqual(errors,[]);await ctx.close();console.log("PASS "+theme+" "+width+": bounds, safe area, month/year, Jan/Dec, statistics, locked dates, data, offline at 390");
 }}
 if(before&&out){for(const theme of ["light","dark"])for(const width of [390,1280]){
  const {ctx,p}=await fixture(browser,url+"/before/",theme,width,width===1280);
  await screenshot(p,"before-"+theme+"-"+width+"-progress");
  // Native browser picker lives outside the page screenshot; keep an honest
  // image of the actual old control (without fabricating an OS popup).
  await p.locator('.tab-item[href="#/habits"]').click();await p.locator('.habit-card[data-habit-id="read"] .habit-expand').click();await p.locator('.habit-card[data-habit-id="read"] .habit-detail-link').click();await p.locator(".calendar-header").scrollIntoViewIfNeeded();await screenshot(p,"before-"+theme+"-"+width+"-habit");
  await p.locator('.tab-item[href="#/achievements"]').click();await p.locator("#collection-year").scrollIntoViewIfNeeded();await screenshot(p,"before-"+theme+"-"+width+"-collection");await ctx.close();
 }}
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
