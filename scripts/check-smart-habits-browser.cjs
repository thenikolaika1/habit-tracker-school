const assert=require("node:assert/strict"),{chromium}=require("playwright"),{createServer}=require("node:http"),{resolve,extname,join}=require("node:path"),{readFile,mkdir}=require("node:fs/promises");
const root=resolve(__dirname,".."),out=process.env.SCREENSHOT_DIR,key="habit-tracker-school:v1";
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp"};
const server=createServer(async(req,res)=>{try{const p=resolve(root,new URL(req.url,"http://localhost").pathname.slice(1)||"index.html");if(!p.startsWith(root+"/"))throw Error();res.writeHead(200,{"Content-Type":mime[extname(p)]||"application/octet-stream","Cache-Control":"no-store"}).end(await readFile(p));}catch{res.writeHead(404).end();}});
const goals=[
 ["День · медитация","day","boolean",2,"раз"],["День · чтение","day","numeric",15,"стр"],
 ["Тренировки","week","boolean",3,"раз"],["Английский","week","numeric",120,"мин"],
 ["Тренировки за месяц","month","boolean",12,"раз"],["Чтение за месяц","month","numeric",300,"стр"]
];
const fixture={schemaVersion:5,habits:[{id:"legacy",name:"Вода",type:"boolean",createdAt:"2026-12-01T12:00:00Z",icon:"💧",color:"#3a7bd5"}],entries:{legacy:{"2026-12-01":true,"2026-12-25":true}},meta:{firstAscentStart:"2026-12-01",onboardingCompleted:true,settings:{theme:"light"}}};
async function shot(p,name){if(out){await mkdir(out,{recursive:true});await p.screenshot({path:join(out,name+".png"),scale:"css",animations:"disabled"});}}
async function setup(browser,base,theme,width,seed=false){
 const desktop=width>600,ctx=await browser.newContext({viewport:{width,height:desktop?900:844},deviceScaleFactor:1,isMobile:!desktop,hasTouch:!desktop,timezoneId:"UTC",reducedMotion:"reduce",acceptDownloads:true});
 const p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message));await p.clock.setFixedTime(new Date("2026-12-26T12:00:00Z"));
 await p.addInitScript(({key,fixture,theme,seed})=>{
  if(localStorage.getItem(key))return;fixture.meta.settings.theme=theme;
  if(seed){fixture.flexHabits=[{id:"flex_test",name:"Английский",createdAt:"2026-12-21T12:00:00Z",icon:"🌱",color:"#39733e",revisions:[{effectiveOn:"2026-12-21",period:"week",kind:"value",target:120,unit:"мин"}],completionBreaks:[],deletionGaps:[]}];fixture.flexEntries={flex_test:{"2026-12-21":45,"2026-12-25":40}};}
  localStorage.setItem(key,JSON.stringify(fixture));
 },{key,fixture,theme,seed});
 await p.goto(base+"#/habits");await p.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));await p.locator("#add-habit-fab").waitFor();
 await p.locator(".app-toast.is-visible").waitFor({state:"hidden"});return {p,ctx,errors};
}
const stored=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const globals=p=>p.evaluate(async()=>{const {getAppStats}=await import("./js/state/derive.js");const {loadState}=await import("./js/state/storage.js");const s=loadState();return {stats:getAppStats().stats,habits:s.habits,entries:s.entries,meta:s.meta};});
async function form(p,[name,period,kind,target,unit],capture){
 await p.locator("#add-habit-fab").click();
 await p.locator("#habit-name").fill(name);await p.locator(`#habit-period [data-value="${period}"]`).click();await p.locator(`#habit-type [data-value="${kind}"]`).click();
 await p.locator("#habit-target").fill(String(target));if(kind==="numeric")await p.locator("#habit-unit-text").fill(unit);
 if(capture){await p.locator(".modal-sheet").evaluate(e=>e.scrollTop=0);await shot(p,capture);}
 await p.locator('#habit-form button[type="submit"]').click();await p.locator("#habit-form").waitFor({state:"detached"});
}
async function log(p,id,value){
 await p.locator(`[data-flex-log="${id}"]`).click();await p.locator("#flex-day-value").fill(String(value));await p.locator('#flex-day-form button[type="submit"]').click();await p.locator("#flex-day-form").waitFor({state:"detached"});
}
async function noOverflow(p){assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH}),base="http://127.0.0.1:"+server.address().port+"/";
 try{for(const theme of ["light","dark"]){
  const {p,ctx,errors}=await setup(browser,base,theme,390);
  await form(p,goals[0],theme+"-daily-count-form");await form(p,goals[1],theme+"-daily-value-form");
  const before=await globals(p);
  for(let i=2;i<goals.length;i++)await form(p,goals[i],theme+"-"+goals[i][1]+"-"+goals[i][2]+"-form");
  let s=await stored(p);assert.equal(s.habits.length,3);assert.equal(s.flexHabits.length,4);
  assert.deepEqual(await globals(p),before);
  const ids=s.flexHabits.map(h=>h.id);
  for(const [i,value] of [[0,2],[1,85],[2,5],[3,180]])await log(p,ids[i],value);
  await p.locator(`[data-flex-id="${ids[0]}"]`).scrollIntoViewIfNeeded();await shot(p,theme+"-habits-flex");
  assert.deepEqual(await globals(p),before);
  await p.locator('.tab-item[href="#/progress"]').click();await p.locator("#smart-flex-section").scrollIntoViewIfNeeded();await shot(p,theme+"-progress-flex");
  assert.equal(await p.locator(".smart-card[data-flex-id]").count(),4);
  await log(p,ids[0],5);assert.match(await p.locator(`[data-flex-id="${ids[0]}"] .smart-period-state`).innerText(),/Цель достигнута/);
  assert.match(await p.locator(`[data-flex-id="${ids[0]}"] .smart-value`).innerText(),/5[\s\S]*100%/);
  await p.locator(`[data-flex-id="${ids[1]}"] a`).click();await p.locator("#habit-month-picker").waitFor();
  await p.locator('.smart-day[data-flex-day="2026-12-26"]').click();await p.locator("#flex-day-value").fill("120");await p.locator('#flex-day-form button[type="submit"]').click();
  assert.match(await p.locator('.smart-day[data-flex-day="2026-12-26"]').innerText(),/120/);
  await p.locator("#habit-month-picker").click();await p.locator(".date-picker-arrow[data-dir='-1']").click();await p.locator(".date-picker-cell[data-month='11']").click();await p.locator(".date-picker-layer").waitFor({state:"detached"});
  assert.equal(await p.locator(".smart-day:not([disabled])").count(),0);
  await p.locator("#habit-month-picker").click();await p.locator(".date-picker-now").click();await p.locator(".date-picker-layer").waitFor({state:"detached"});
  await p.locator(".smart-period-history").scrollIntoViewIfNeeded();await shot(p,theme+"-flex-calendar");
  await p.locator('.tab-item[href="#/habits"]').click();await p.locator(`[data-flex-edit="${ids[1]}"]`).click();await p.locator("#habit-target").fill("180");await p.locator('#habit-form button[type="submit"]').click();await p.locator("#habit-form").waitFor({state:"detached"});
  s=await stored(p);assert.equal(s.flexHabits[1].revisions[0].target,120);assert.equal(s.flexHabits[1].revisions[1].target,180);
  await p.locator(`[data-flex-edit="${ids[2]}"]`).click();await p.locator("#habit-complete").click();await p.locator("#confirm-ok").click();
  const completed=p.locator(".completed-habits");if(!await completed.evaluate(e=>e.open))await completed.locator("summary").click();
  await completed.locator("[data-resume-habit]").click();
  assert.deepEqual(await globals(p),before);
  await p.locator('.tab-item[href="#/settings"]').click();
  const downloading=p.waitForEvent("download");await p.locator("#export-data-btn").click();const exported=JSON.parse(await readFile(await (await downloading).path(),"utf8"));
  assert.equal(exported.flexHabits.length,4);assert.equal(exported.flexEntries[ids[0]]["2026-12-26"],5);
  await p.locator("#import-file-input").setInputFiles({name:"smart.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(exported))});
  await p.locator("#confirm-ok").click();await p.locator("#theme-picker").waitFor();await p.locator('.tab-item[href="#/progress"]').click();
  assert.equal(await p.locator(".smart-card[data-flex-id]").count(),4);
  await ctx.setOffline(true);await p.reload();await p.locator("#smart-flex-section .smart-card").first().waitFor();await log(p,ids[3],305);
  assert.equal((await stored(p)).flexEntries[ids[3]]["2026-12-26"],305);
  assert.deepEqual(await globals(p),before);await noOverflow(p);assert.deepEqual(errors,[]);await ctx.close();
  console.log("PASS "+theme+": six goal variants, edit, overage, global invariance, calendar lock, revisions, completion/resume, export/import, offline");
 }
 for(const theme of ["light","dark"])for(const width of [320,375,390,430,1280]){
  const {p,ctx,errors}=await setup(browser,base,theme,width,true);await noOverflow(p);await p.locator("#add-habit-fab").click();await p.locator("#habit-period [data-value='week']").click();await p.locator("#habit-type [data-value='numeric']").click();await noOverflow(p);await p.locator(".modal-close").click();await p.locator('.tab-item[href="#/progress"]').click();await p.locator("#smart-flex-section").scrollIntoViewIfNeeded();await noOverflow(p);
  if(width===1280||width===390)await shot(p,theme+"-"+width+"-layout");
  assert.deepEqual(errors,[]);await ctx.close();
  console.log("PASS layout "+theme+" "+width);
 }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
