const assert=require("node:assert/strict");
const {chromium,devices}=require("playwright");
const {createServer}=require("node:http");
const {readFile,mkdir}=require("node:fs/promises");
const {resolve,extname,join}=require("node:path");
const root=resolve(__dirname,".."), out=process.env.SCREENSHOT_DIR;
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg"};
const server=createServer(async(req,res)=>{
 try{const p=resolve(root,new URL(req.url,"http://localhost").pathname.slice(1)||"index.html");if(!p.startsWith(root+"/"))throw Error();res.writeHead(200,{"Content-Type":mime[extname(p)]||"application/octet-stream","Cache-Control":"no-store"}).end(await readFile(p));}catch{res.writeHead(404).end();}
});
(async()=>{
 await new Promise(done=>server.listen(0,"127.0.0.1",done));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
 for(const theme of ["light","dark"]){
  const ctx=await browser.newContext({...devices["iPhone 13"],timezoneId:"UTC",reducedMotion:"reduce"});
  const page=await ctx.newPage(),errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  await page.clock.setFixedTime(new Date("2026-12-26T06:00:00Z"));
  await page.addInitScript(theme=>{if(!localStorage.getItem("habit-tracker-school:v1"))localStorage.setItem("habit-tracker-school:v1",JSON.stringify({schemaVersion:4,habits:[{id:"read",name:"Чтение",type:"boolean",createdAt:"2026-12-01T12:00:00Z",icon:"📚",color:"#39733e"}],entries:{read:{"2026-12-01":true,"2026-12-02":true}},meta:{firstAscentStart:"2026-12-01",onboardingCompleted:true,settings:{theme}}}))},theme);
  const base="http://127.0.0.1:"+server.address().port+"/";
  for(const [hour,period] of [[6,"morning"],[12,"day"],[18,"evening"],[23,"night"]]){
   await page.clock.setFixedTime(new Date("2026-12-26T"+String(hour).padStart(2,"0")+":00:00Z"));
   await page.goto(base+"#/progress");await page.reload();
   await page.locator(".living-world").waitFor();
   assert.equal(await page.locator(".living-world").getAttribute("data-period"),period);
   assert.equal(await page.getAttribute("html","data-theme"),theme);
   assert.equal(await page.locator(".world-cloud").first().evaluate(el=>getComputedStyle(el).animationName),"none");
   for(const progress of [0,.25,.5,.75,1]){
    await page.evaluate(async v=>{const {setMountainProgress,syncLivingWorld}=await import("./js/mountainSvg.js");setMountainProgress(document.querySelector(".living-world"),v);document.querySelector("#stat-progress-pct").textContent=Math.round(v*100)+"%";syncLivingWorld()},progress);
    assert.equal(await page.locator(".living-world").getAttribute("data-stage"),String(progress*4));
    assert.equal(await page.locator(".mountain-trail-walked").getAttribute("stroke-dasharray"),progress+" 1");
    if(out){await mkdir(out,{recursive:true});await page.locator(".mountain-wrap").screenshot({path:join(out,theme+"-"+period+"-"+progress+".png"),animations:"disabled"});}
   }
  }
  assert.deepEqual(errors,[]);await ctx.close();console.log("PASS "+theme+" 4 periods × 5 stages, marker, theme, reduced motion");
 }
 const ctx=await browser.newContext({viewport:{width:390,height:844}});
 const page=await ctx.newPage();
 await page.addInitScript(()=>{window.haptics=[];Object.defineProperty(navigator,"vibrate",{value:n=>{window.haptics.push(n);return true}});localStorage.setItem("habit-tracker-school:v1",JSON.stringify({habits:[{id:"test",name:"Тест",type:"boolean",createdAt:"2026-12-01T12:00:00Z",icon:"🌱"}],entries:{},meta:{onboardingCompleted:true,firstAscentStart:"2026-12-01"}}));});
 await page.clock.setFixedTime(new Date("2026-12-26T12:00:00Z"));
 await page.goto("http://127.0.0.1:"+server.address().port+"/#/progress");
 await page.locator(".living-world.world-moving").waitFor();
 await page.evaluate(()=>{window.originalMarker=document.querySelector(".route-marker");window.originalBar=document.querySelector("#today-bar");});
 const mark=page.locator('.today-item[data-habit-id="test"] button');
 await mark.click();await mark.click();await mark.click();
 assert.deepEqual(await page.evaluate(()=>window.haptics),[12,12]);
 assert.equal(await page.evaluate(()=>window.originalMarker===document.querySelector(".route-marker")&&window.originalBar===document.querySelector("#today-bar")),true);
 await page.locator(".mountain-wrap").evaluate(el=>el.scrollIntoView({block:"center"}));
 await page.locator(".living-world.world-moving").waitFor();
 await page.locator("#progress-calendar-section").evaluate(e=>e.scrollIntoView({block:"start"}));
 await page.locator(".living-world:not(.world-moving)").waitFor({state:"attached"});
 await page.locator('.tab-item[href="#/habits"]').click();await page.locator(".living-world").waitFor({state:"detached"});
 await ctx.close();console.log("PASS offscreen pause and navigation teardown");
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
