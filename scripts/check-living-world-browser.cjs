/* Immersive Mountain v66: geometry, both themes, four periods, responsive
 * layout and motion/lifecycle. Optional before/after screenshots and GIF frames.
 * BEFORE_ROOT=/path/to/v64 SCREENSHOT_DIR=/tmp/shots GIF_FRAMES=/tmp/frames
 * CHROMIUM_PATH=/path/to/chromium node scripts/check-living-world-browser.cjs
 */
const assert=require("node:assert/strict");
const {chromium}=require("playwright"),{createServer}=require("node:http");
const {readFile,mkdir}=require("node:fs/promises"),{resolve,extname,join}=require("node:path");
const root=resolve(__dirname,".."),before=process.env.BEFORE_ROOT&&resolve(process.env.BEFORE_ROOT),out=process.env.SCREENSHOT_DIR,frames=process.env.GIF_FRAMES;
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg"};
const server=createServer(async(req,res)=>{
 try{
  const [,version,...parts]=new URL(req.url,"http://localhost").pathname.split("/");const dir=version==="before"?before:version==="after"?root:null;
  if(!dir)throw Error();const path=resolve(dir,parts.join("/")||"index.html");
  if(!path.startsWith(dir+"/"))throw Error();res.writeHead(200,{"Content-Type":mime[extname(path)]||"application/octet-stream","Cache-Control":"no-store"}).end(await readFile(path));
 }catch{res.writeHead(404).end();}
});
const fixture={schemaVersion:7,habits:[{id:"read",name:"Чтение",type:"boolean",createdAt:"2026-12-01T12:00:00Z",icon:"📚",color:"#39733e"}],entries:{read:Object.fromEntries(Array.from({length:20},(_,i)=>["2026-12-"+String(i+1).padStart(2,"0"),true]))},meta:{firstAscentStart:"2026-12-01",onboardingCompleted:true,settings:{theme:"light"}}};
const values=[0,.1,.25,.5,.75,.99,1];
const periods=[[6,"morning","Доброе утро!"],[12,"day","Добрый день!"],[18,"evening","Добрый вечер!"],[23,"night","Доброй ночи!"]];
async function setup(browser,base,theme,width=390,reduce="reduce"){
 const context=await browser.newContext({viewport:{width,height:width>=768?900:844},deviceScaleFactor:2,isMobile:width<768,hasTouch:width<768,timezoneId:"UTC",reducedMotion:reduce,serviceWorkers:"block"});
 const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.clock.setFixedTime(new Date("2026-12-26T12:00:00Z"));
 await page.addInitScript(({theme,fixture})=>{if(!localStorage.getItem("habit-tracker-school:v1")){fixture.meta.settings.theme=theme;localStorage.setItem("habit-tracker-school:v1",JSON.stringify(fixture));}window.haptics=[];Object.defineProperty(navigator,"vibrate",{value:n=>{window.haptics.push(n);return true}});},{theme,fixture});
 await page.goto(base+"#/progress");await page.locator(".living-world").waitFor();
 return {page,context,errors};
}
async function screenshot(page,name,full=false){
 if(!out)return;await mkdir(out,{recursive:true});
 await (full?page:page.locator(".mountain-wrap")).screenshot({path:join(out,name+".png"),animations:"disabled"});
}
async function setProgress(page,v){
 await page.evaluate(async v=>{const m=await import("./js/mountainSvg.js");m.setMountainProgress(document.querySelector(".living-world"),v);document.querySelector("#stat-progress-pct").textContent=(v===1?100:Math.min(99,Math.round(v*100)))+"%";m.syncLivingWorld()},v);
}
async function geometry(page,v){
 const r=await page.evaluate(async v=>{
  await new Promise(r=>requestAnimationFrame(r));
  const svg=document.querySelector(".living-world"),path=svg.querySelector(".mountain-trail-walked"),marker=svg.querySelector(".route-marker");
  const p=path.getPointAtLength(path.getTotalLength()*v),m=marker.transform.baseVal.getItem(0).matrix;
  const box=svg.getBoundingClientRect(),dot=marker.querySelector(".marker-ring").getBoundingClientRect(),flag=svg.querySelector(".summit-flag .ridge-flag").getBoundingClientRect();
  const contains=r=>r.left>=box.left-.5&&r.right<=box.right+.5&&r.top>=box.top-.5&&r.bottom<=box.bottom+.5;
  return {error:Math.hypot(p.x-m.e,p.y-m.f),layers:[...svg.querySelectorAll(".mountain-trail-walked,.trail-halo,.trail-edge")].map(e=>parseFloat(e.getAttribute("stroke-dasharray"))),safe:contains(dot)&&contains(flag),bounds:{svg:box.toJSON(),dot:dot.toJSON(),flag:flag.toJSON()},stage:svg.dataset.stage,overflow:document.documentElement.scrollWidth>innerWidth};
 },v);
 assert.ok(r.error<.015,JSON.stringify(r));assert.deepEqual(r.layers,[v,v,v]);assert.equal(r.stage,String(Math.floor(v*4)));assert.equal(r.safe,true,JSON.stringify(r));assert.equal(r.overflow,false,JSON.stringify(r));
}
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try {
  if(before)for(const theme of ["light","dark"]){const {page,context,errors}=await setup(browser,base+"/before/",theme);await screenshot(page,"before-"+theme);await screenshot(page,"before-"+theme+"-full",true);assert.deepEqual(errors,[]);await context.close();}
  for(const theme of ["light","dark"]){
   const {page,context,errors}=await setup(browser,base+"/after/",theme);
   await screenshot(page,"after-"+theme);await screenshot(page,"after-"+theme+"-full",true);
   assert.equal(await page.locator(".immersive-hero .route-marker").count(),1);
   assert.equal(await page.locator(".immersive-hero .marker-core").count(),1);
   assert.equal(await page.locator(".immersive-hero .mountain-progress-caption").count(),0);
   assert.equal(await page.locator("#immersive-days").textContent(),"До вершины — 5 дней");
   const sky=new Set();
   for(const [hour,period,greeting] of periods){
    await page.clock.setFixedTime(new Date("2026-12-26T"+String(hour).padStart(2,"0")+":00:00Z"));
    await page.evaluate(async()=> (await import("./js/mountainSvg.js")).syncLivingWorld());
    assert.equal(await page.locator(".living-world").getAttribute("data-period"),period);assert.equal(await page.getAttribute("html","data-theme"),theme);
    assert.equal(await page.locator(".immersive-greeting").textContent(),greeting);
    sky.add(await page.locator(".living-world").evaluate(e=>getComputedStyle(e).getPropertyValue("--world-sky-top")));
    for(const selector of [".world-cloud",".marker-pulse",".ridge-flag"])assert.equal(await page.locator(selector).first().evaluate(e=>getComputedStyle(e).animationName),"none");
    for(const v of values){await setProgress(page,v);await geometry(page,v);assert.equal(await page.locator(".world-caption").textContent(),["Начало пути","Подножие","Середина маршрута","Рядом с вершиной","Вершина покорена"][Math.floor(v*4)]);if(v===.75||period==="day")await screenshot(page,theme+"-"+period+"-"+Math.round(v*100));}
   }
   assert.equal(sky.size,4);assert.equal(await page.locator("#habit-intelligence").count(),0);assert.deepEqual(errors,[]);await context.close();
   console.log("PASS "+theme+" four periods × seven exact progress values, route and reduced motion");
  }
  for(const theme of ["light","dark"])for(const width of [320,375,390,430,768,1280]){
   const {page,context,errors}=await setup(browser,base+"/after/",theme,width);
   // Include a 34px simulated iPhone bottom safe area on mobile.
   if(width<768)await page.addStyleTag({content:":root{--tabbar-safe-bottom:34px}"});
   for(const v of [0,.5,1]){await setProgress(page,v);await geometry(page,v);}
   if(width===320||width===768||width===1280){await setProgress(page,.75);await screenshot(page,"layout-"+theme+"-"+width,true);}
   const fit=await page.evaluate(()=>{
    const hero=document.querySelector(".immersive-hero"),box=hero.getBoundingClientRect(),copy=hero.querySelector(".immersive-copy").getBoundingClientRect(),stats=hero.querySelector(".stats-row").getBoundingClientRect(),head=hero.querySelector(".ridge-top"),brand=head.querySelector("b").getBoundingClientRect(),picker=head.querySelector("button").getBoundingClientRect();
    return copy.bottom<=stats.top&&brand.right<=picker.left&&stats.left>=box.left&&stats.right<=box.right&&picker.height>=44&&hero.scrollWidth<=hero.clientWidth+1&&[...hero.querySelectorAll(".stat-label")].every(e=>e.scrollWidth<=e.clientWidth+1);
   });assert.equal(fit,true,"hero layout: "+theme+" "+width);
   assert.deepEqual(errors,[]);await context.close();console.log("PASS layout "+theme+" "+width+"px");
  }
  const {page,context,errors}=await setup(browser,base+"/after/","light",390,"no-preference");
  await page.locator(".living-world.world-moving").waitFor();
  await setProgress(page,.1);await page.waitForTimeout(600);await geometry(page,.1);
  await setProgress(page,.9);await page.waitForTimeout(110);
  let mid=await page.locator(".mountain-trail-walked").evaluate(e=>parseFloat(e.getAttribute("stroke-dasharray")));assert.ok(mid>.1&&mid<.9,mid);
  await page.waitForTimeout(500);await geometry(page,.9);
  await setProgress(page,.25);await page.waitForTimeout(110);mid=await page.locator(".mountain-trail-walked").evaluate(e=>parseFloat(e.getAttribute("stroke-dasharray")));assert.ok(mid>.25&&mid<.9,mid);
  await page.waitForTimeout(500);await geometry(page,.25);
  const perf=await page.evaluate(async()=>{
   const m=await import("./js/mountainSvg.js"),svg=document.querySelector(".living-world");m.setMountainProgress(svg,.99);const dt=[];let previous=performance.now();
   for(let i=0;i<60;i++)await new Promise(r=>requestAnimationFrame(now=>{dt.push(now-previous);previous=now;r();}));
   dt.sort((a,b)=>a-b);return {p95:dt[Math.floor(dt.length*.95)],median:dt[Math.floor(dt.length*.5)]};
  });
  assert.ok(perf.p95<100,JSON.stringify(perf));console.log("INFO cloud Chromium RAF sample ms",perf);
  if(frames){
   await mkdir(frames,{recursive:true});await setProgress(page,0);await page.waitForTimeout(600);let n=0;
   async function capture(){await page.evaluate(()=>{const v=parseFloat(document.querySelector(".mountain-trail-walked").getAttribute("stroke-dasharray"));document.querySelector("#stat-progress-pct").textContent=(v===1?100:Math.min(99,Math.round(v*100)))+"%";});await page.locator(".mountain-wrap").screenshot({path:join(frames,String(n++).padStart(3,"0")+".png"),scale:"css",animations:"allow"});}
   for(let i=0;i<5;i++)await capture();
   for(const v of [.1,.25,.5,.75,.99,1]){
    await setProgress(page,v);for(let i=0;i<8;i++){await capture();await page.waitForTimeout(43);}
   }
   for(let i=0;i<10;i++){await capture();await page.waitForTimeout(40);}
  }
  // Real UI mark/unmark should reuse the marker and preserve haptics/data.
  await page.evaluate(()=>{window.originalMarker=document.querySelector(".route-marker");window.originalBar=document.querySelector("#today-bar");});
  const mark=page.locator('.today-item[data-habit-id="read"] button');await mark.click();await mark.click();await mark.click();
  assert.deepEqual(await page.evaluate(()=>window.haptics),[12,12]);
  assert.equal(await page.evaluate(()=>window.originalMarker===document.querySelector(".route-marker")&&window.originalBar===document.querySelector("#today-bar")),true);
  await page.locator(".mountain-wrap").evaluate(e=>e.scrollIntoView({block:"center"}));await page.locator(".living-world.world-moving").waitFor();
  await page.locator("#progress-calendar-section").evaluate(e=>e.scrollIntoView({block:"start"}));await page.locator(".living-world:not(.world-moving)").waitFor({state:"attached"});
  assert.equal(await page.locator(".marker-pulse").evaluate(e=>getComputedStyle(e).animationPlayState),"paused");
  assert.equal(await page.locator(".world-cloud").first().evaluate(e=>getComputedStyle(e).animationPlayState),"paused");
  await setProgress(page,.5);await geometry(page,.5);
  await page.locator('.tab-item[href="#/habits"]').click();await page.locator(".living-world").waitFor({state:"detached"});
  assert.deepEqual(errors,[]);await context.close();console.log("PASS smooth ascent/descent, haptics, offscreen pause, navigation teardown");
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
