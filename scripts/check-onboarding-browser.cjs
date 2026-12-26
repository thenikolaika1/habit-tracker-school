const {chromium,devices}=require("playwright"),assert=require("node:assert/strict");
const {createServer}=require("node:http"),{readFile,mkdir}=require("node:fs/promises"),{resolve,extname,join}=require("node:path");
const root=resolve(__dirname,".."),out=process.env.SCREENSHOT_DIR,key="habit-tracker-school:v1";
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg"};
const server=createServer(async(req,res)=>{try{const file=resolve(root,new URL(req.url,"http://localhost").pathname.slice(1)||"index.html");if(!file.startsWith(root+"/"))throw Error();res.writeHead(200,{"Content-Type":mime[extname(file)]||"application/octet-stream","Cache-Control":"no-store"}).end(await readFile(file));}catch{res.writeHead(404).end();}});
async function tour(page,theme,replay=false){
 const stored=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 const before=await stored();
 const shot=async n=>{if(out){await mkdir(out,{recursive:true});await page.screenshot({path:join(out,"onboarding-"+theme+"-"+n+".png"),scale:"css",animations:"disabled"});}};
 await page.locator("#onboarding-start-btn").waitFor();await shot(1);
 await page.locator("#onboarding-start-btn").click();await shot(2);
 await page.locator("#tour-next").click();await page.locator("#tour-name").fill("Читать 10 минут");await shot(3);
 await page.locator("#tour-next").click();assert.equal(await page.locator("#tour-next").isDisabled(),true);
 await page.locator("#tour-mark").click();await shot(4);
 await page.locator("#tour-next").click();await shot(5);
 await page.locator("#tour-next").click();await shot(6);
 await page.locator("#tour-next").click();await shot(7);
 assert.deepEqual(await stored(),before,"demo must not mutate storage");
 if(replay){assert.equal(await page.locator("#tour-create").count(),0);await page.locator("#tour-finish").click();}
}
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{for(const theme of ["light","dark"]){
  const ctx=await browser.newContext({...devices["iPhone 13"],viewport:{width:theme==="light"?320:390,height:844},timezoneId:"UTC",reducedMotion:"reduce"});
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.clock.setFixedTime(new Date("2026-12-26T12:00:00Z"));
  await page.addInitScript(({key,theme})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({schemaVersion:4,habits:[],entries:{},meta:{onboardingCompleted:false,settings:{theme}}}))},{key,theme});
  await page.goto("http://127.0.0.1:"+server.address().port+"/#/progress");
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
  await tour(page,theme);
  assert.equal(await page.locator("#tour-real-mark").isChecked(),false);
  if(theme==="dark")await page.locator("#tour-real-mark").check();
  await page.locator("#tour-create").click();await page.locator(".living-tour").waitFor({state:"detached"});
  const stored=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  let state=await stored();assert.equal(state.habits.length,1);assert.equal(state.habits[0].name,"Читать 10 минут");
  assert.equal(state.entries[state.habits[0].id]?.["2026-12-26"],theme==="dark"?true:undefined);
  assert.equal(state.meta.onboardingCompleted,true);
  await page.reload();assert.equal(await page.locator(".living-tour").count(),0);
  await page.locator('.tab-item[href="#/settings"]').click();await page.locator("#replay-onboarding-btn").click();state=await stored();await tour(page,"replay-"+theme,true);
  assert.deepEqual(await stored(),state);assert.deepEqual(errors,[]);await ctx.close();
  console.log("PASS onboarding "+theme+": 7 steps, explicit consent, reload, replay unchanged");
 }
 const ctx=await browser.newContext();const page=await ctx.newPage();await page.goto("http://127.0.0.1:"+server.address().port+"/");
 await page.locator("#onboarding-welcome-skip-btn").click();await page.reload();assert.equal(await page.locator(".living-tour").count(),0);
 const state=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);assert.equal(state.habits.length,0);assert.deepEqual(state.entries,{});await ctx.close();console.log("PASS skip creates no fake data");
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
