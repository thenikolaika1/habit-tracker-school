/* Dot-local regression, screenshot comparison and frame sampling.
 * CHROMIUM_PATH=/path/to/chromium BEFORE_ROOT=/unpacked/v60 SCREENSHOT_DIR=/tmp/shots node scripts/check-professional-polish-2-browser.cjs
 */
const assert=require("node:assert/strict");
const {readFile,mkdir}=require("node:fs/promises");
const {createServer}=require("node:http");
const {join,extname,resolve}=require("node:path");
const {chromium,devices}=require("playwright");
const root=resolve(__dirname,".."), before=process.env.BEFORE_ROOT && resolve(process.env.BEFORE_ROOT);
const out=process.env.SCREENSHOT_DIR;
const key="habit-tracker-school:v1";
const fixture={schemaVersion:3,meta:{onboardingCompleted:true,settings:{theme:"light"},firstAscentStart:"2026-12-01"},habits:[
 {id:"water",name:"Пить воду",type:"boolean",icon:"💧",color:"#3a7bd5",createdAt:"2026-12-01T12:00:00Z",description:"Стакан воды после пробуждения"},
 {id:"read",name:"Читать",type:"numeric",target:10,unit:"стр",icon:"📚",color:"#7a5cd6",createdAt:"2026-12-01T12:00:00Z"},
 {id:"walk",name:"Прогулка",type:"boolean",icon:"🏃",color:"#2aa7a0",createdAt:"2026-12-01T12:00:00Z"},
 {id:"sleep",name:"Сон 8 часов",type:"boolean",icon:"🛌",color:"#2f9e6e",createdAt:"2026-12-01T12:00:00Z"}
],entries:{water:{},read:{},walk:{},sleep:{}}};
for(let d=1;d<=24;d++){
 const date="2026-12-"+String(d).padStart(2,"0");
 if(d%5!==0)fixture.entries.water[date]=true;
 if(d%3!==0)fixture.entries.read[date]=d%2===0?12:7;
 if(d%4!==0 && d!==24)fixture.entries.walk[date]=true;
 if(d%6!==0)fixture.entries.sleep[date]=true;
}
const mime={".html":"text/html",".css":"text/css",".js":"text/javascript",".json":"application/json",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp"};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,"http://localhost"), [,version,...parts]=url.pathname.split("/");
  const dir=version==="before"?before:version==="after"?root:null;
  if(!dir)return res.writeHead(404).end();
  const path=resolve(dir,parts.join("/")||"index.html");
  if(!path.startsWith(dir+"/"))return res.writeHead(404).end();
  res.writeHead(200,{"Content-Type":mime[extname(path)]||"application/octet-stream","Cache-Control":"no-store"}).end(await readFile(path));
 }catch{res.writeHead(404).end();}
});
async function setup(browser,base,theme,reduce="reduce"){
 const context=await browser.newContext({...devices["iPhone 13"],viewport:{width:390,height:844},timezoneId:"UTC",reducedMotion:reduce,acceptDownloads:true});
 const page=await context.newPage(),errors=[];
 page.on("pageerror",err=>errors.push(err.message));
 await page.clock.setFixedTime(new Date("2026-12-24T12:00:00Z"));
 await page.addInitScript(({key,fixture,theme})=>{
  if(!localStorage.getItem(key)){fixture.meta.settings.theme=theme;localStorage.setItem(key,JSON.stringify(fixture));}
 },{key,fixture,theme});
 await page.goto(base+"#/progress");
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
 return {context,page,errors};
}
async function tab(page,route){
 await page.locator('.tab-item[href="#/'+route+'"]').click();
 await page.waitForFunction(route=>location.hash==="#/"+route,route);
 await page.locator(".view h1").waitFor();
}
async function shot(page,name){
 if(!out)return; await mkdir(out,{recursive:true});await page.screenshot({path:join(out,name+".png"),scale:"css",animations:"disabled"});
}
async function capture(browser,base,version){
 for(const theme of ["light","dark"]){
  const {context,page,errors}=await setup(browser,base,theme);
  await page.locator(".app-toast.is-visible").waitFor({state:"hidden"});
  for(const route of ["challenges","habits","progress","achievements","settings"]){
   await tab(page,route);
   await page.locator("#view-container").evaluate(el=>el.scrollTop=0);
   await page.locator(".app-toast.is-visible").waitFor({state:"hidden"});
   await page.waitForTimeout(100);
   await shot(page,version+"-"+theme+"-"+route);
   if(route==="settings"){await page.locator("#export-data-btn").evaluate(el=>el.scrollIntoView({block:"center"}));await shot(page,version+"-"+theme+"-settings-data");}
   if(route==="progress"){
    await page.locator("#today-section").evaluate(el=>el.scrollIntoView({block:"start"}));
    await shot(page,version+"-"+theme+"-today");
    await page.locator("#progress-calendar-section").evaluate(el=>el.scrollIntoView({block:"start"}));
    await shot(page,version+"-"+theme+"-calendar");
    await page.locator("#progress-habits-summary-section").evaluate(el=>el.scrollIntoView({block:"start"}));
    await shot(page,version+"-"+theme+"-monthly");
   }
   if(route==="habits"&&version==="after"){
    await page.locator('.habit-card[data-habit-id="water"] .habit-expand').click();
    await shot(page,version+"-"+theme+"-expanded");
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  }
  assert.deepEqual(errors,[]);await context.close();
 }
}
async function checkPause(browser,base){
 for(const theme of ["light","dark"]){
  const {context,page,errors}=await setup(browser,base,theme);
  const stored=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const beforeState=await stored();
  await tab(page,"settings");await page.locator("#global-pause-toggle").click();await page.locator("#confirm-cancel").click();
  assert.deepEqual((await stored()).meta.globalPauses,[]);
  await page.locator("#global-pause-toggle").click();await page.locator("#confirm-ok").click();
  assert.equal((await stored()).meta.globalPauses[0].startedOn,"2026-12-24");
  await tab(page,"progress");
  assert.equal(await page.locator('.today-item[data-habit-id="walk"] button').isEnabled(),true);
  await page.clock.setFixedTime(new Date("2026-12-26T12:00:00Z"));await page.reload();
  await page.locator(".pause-banner").waitFor();
  assert.equal(await page.locator('.today-item[data-habit-id="walk"] button').isDisabled(),true);
  assert.equal(await page.locator(".calendar-day.is-paused").count(),2);
  await shot(page,"pause-"+theme+"-progress");
  await tab(page,"habits");await page.locator('.habit-card[data-habit-id="water"] .habit-expand').click();
  await page.locator('.habit-card[data-habit-id="water"] .habit-detail-link').click();
  assert.equal(await page.locator('.day-pill[data-date-key="2026-12-25"]').isDisabled(),true);
  assert.match(await page.locator('.day-pill[data-date-key="2026-12-25"]').innerText(),/Пауза/);
  await tab(page,"settings");await shot(page,"pause-"+theme+"-settings");
  const download=page.waitForEvent("download");await page.locator("#export-data-btn").click();
  const exported=JSON.parse(await readFile(await (await download).path(),"utf8"));
  assert.deepEqual(exported.entries,beforeState.entries);
  assert.equal(exported.meta.globalPauses[0].resumedOn,null);
  await page.locator("#import-file-input").setInputFiles({name:"pause-export.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(exported))});
  await page.locator("#confirm-ok").click();await page.locator("#global-pause-toggle").waitFor();
  await context.setOffline(true);await page.reload();
  await page.locator("#global-pause-toggle").waitFor();
  assert.equal(await page.locator("#global-pause-toggle").innerText(),"Продолжить");
  await page.locator("#global-pause-toggle").click();await page.locator("#confirm-ok").click();
  assert.equal((await stored()).meta.globalPauses[0].resumedOn,"2026-12-26");
  assert.deepEqual((await stored()).entries,beforeState.entries);
  await tab(page,"progress");
  assert.equal(await page.locator(".calendar-day.is-paused").count(),1);
  const check=page.locator('.today-item[data-habit-id="walk"] button');
  const track=await page.locator("#today-bar").elementHandle();
  await check.click();assert.equal(await check.getAttribute("aria-pressed"),"true");
  await check.click();assert.equal(await check.getAttribute("aria-pressed"),"false");
  assert.equal(await track.evaluate(el=>el===document.querySelector("#today-bar")),true);
  const input=page.locator('.today-item[data-habit-id="read"] input');await input.fill("15");await input.press("Enter");
  assert.equal((await stored()).entries.read["2026-12-26"],15);
  assert.deepEqual(errors,[]);await context.close();
  console.log("PASS pause UI "+theme+": confirmation, cancel, midnight, locked days, export/import, offline reload, resume, toggle, numeric");
 }
}
async function sample(browser,base,label){
 const {context,page}=await setup(browser,base,"light","no-preference");
 const runs=[];
 for(let i=0;i<3;i++){
  await tab(page,"habits");await page.waitForTimeout(400);
  const frames=await page.evaluate(()=>new Promise(resolve=>{
   const list=[];let last;
   const frame=now=>{if(last!==undefined)list.push(now-last);last=now;if(list.length<30)requestAnimationFrame(frame);else resolve(list);};
   document.querySelector('.tab-item[href="#/progress"]').click();requestAnimationFrame(frame);
  }));
  runs.push(frames.sort((a,b)=>a-b)[Math.floor(frames.length*.95)]);
 }
 console.log(label+" navigation p95 (3 x 30 frames): "+runs.map(n=>n.toFixed(1)).join(", ")+" ms");
 await context.close();
}
(async()=>{
 await new Promise(done=>server.listen(0,"127.0.0.1",done));
 const url="http://127.0.0.1:"+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  if(before){await capture(browser,url+"/before/","before");await sample(browser,url+"/before/","v60");}
  await capture(browser,url+"/after/","after");await sample(browser,url+"/after/","v61");
  await checkPause(browser,url+"/after/");
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
