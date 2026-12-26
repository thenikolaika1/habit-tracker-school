const {chromium,devices}=require("playwright"),assert=require("node:assert/strict");
const {createServer}=require("node:http"),{readFile,mkdir}=require("node:fs/promises"),{resolve,extname,join}=require("node:path");
const root=resolve(__dirname,".."),out=process.env.SCREENSHOT_DIR,key="habit-tracker-school:v1";
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg"};
const server=createServer(async(req,res)=>{try{const file=resolve(root,new URL(req.url,"http://localhost").pathname.slice(1)||"index.html");if(!file.startsWith(root+"/"))throw Error();res.writeHead(200,{"Content-Type":mime[extname(file)]||"application/octet-stream","Cache-Control":"no-store"}).end(await readFile(file));}catch{res.writeHead(404).end();}});
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{for(const theme of ["light","dark"]){
  const ctx=await browser.newContext({...devices["iPhone 13"],timezoneId:"UTC",acceptDownloads:true,reducedMotion:theme==="dark"?"reduce":"no-preference"});
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.clock.setFixedTime(new Date("2026-12-31T12:00:00Z"));
  await page.addInitScript(({key,theme})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({schemaVersion:4,habits:[{id:"h",name:"Чтение",type:"boolean",createdAt:"2026-12-30T12:00:00Z",icon:"📚",color:"#39733e"}],entries:{h:{"2026-12-30":true}},meta:{firstAscentStart:"2026-12-30",onboardingCompleted:true,settings:{theme}}}))},{key,theme});
  await page.goto("http://127.0.0.1:"+server.address().port+"/#/progress");
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
  await page.locator('.today-item[data-habit-id="h"] button').click();
  if(theme==="light"){await page.locator("#summit-skip").waitFor();if(out){await mkdir(out,{recursive:true});await page.screenshot({path:join(out,"summit-cinematic.png")});}await page.locator("#summit-skip").click();}
  await page.locator("#summit-save").waitFor();
  assert.equal(await page.locator(".summit-pct").innerText(),"100%");
  if(out)await page.screenshot({path:join(out,"summit-"+theme+".png")});
  const download=page.waitForEvent("download");await page.locator("#summit-save").click();
  const dl=await download;assert.equal(dl.suggestedFilename(),"Habit-Mountain-2026-12.png");
  const png=await readFile(await dl.path());assert.equal(png.readUInt32BE(16),900);assert.equal(png.readUInt32BE(20),1140);
  await page.locator("#summit-celebration-ok").click();
  const stored=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const snapshot=(await stored()).meta.summits;assert.equal(snapshot["2026-12"].marks,2);
  await page.reload();await page.locator('.today-item[data-habit-id="h"] button').waitFor();
  assert.equal(await page.locator(".summit-celebration").count(),0);
  await page.locator('.today-item[data-habit-id="h"] button').click();await page.locator('.today-item[data-habit-id="h"] button').click();
  assert.deepEqual((await stored()).meta.summits,snapshot);assert.equal(await page.locator(".summit-celebration").count(),0);
  await page.locator('.tab-item[href="#/achievements"]').click();
  await page.locator(".collection-medal.is-earned").waitFor();
  assert.equal(await page.locator(".collection-medal").count(),12);
  assert.equal(await page.locator(".collection-medal.is-earned").count(),1);
  assert.equal(await page.locator(".collection-history-row").count(),1);
  if(out){await page.locator("#summit-collection").scrollIntoViewIfNeeded();await page.locator("#summit-collection").screenshot({path:join(out,"collection-"+theme+".png")});}
  await page.locator('.collection-medal[data-month="2026-12"]').click();
  await page.locator("#collection-download").waitFor();await page.locator(".modal-close").click();
  await page.clock.setFixedTime(new Date("2027-01-02T12:00:00Z"));await page.reload();
  const recap=page.locator("#recap-ok");if(await recap.count())await recap.click();
  await page.locator("#collection-year").click();await page.locator(".date-picker-cell[data-year=\"2026\"]").click();await page.locator(".date-picker-layer").waitFor({state:"detached"});
  assert.equal(await page.locator(".collection-medal.is-earned").count(),1);
  await page.locator("#collection-year").click();await page.locator(".date-picker-cell[data-year=\"2027\"]").click();await page.locator(".date-picker-layer").waitFor({state:"detached"});
  assert.equal(await page.locator(".collection-medal.is-earned").count(),0);
  await page.locator('.tab-item[href="#/progress"]').click();
  await ctx.setOffline(true);await page.reload();await page.locator(".mountain-svg").waitFor();
  assert.deepEqual((await stored()).meta.summits,snapshot);assert.deepEqual(errors,[]);await ctx.close();
  console.log("PASS summit "+theme+": genuine completion, skip/reduced motion, PNG, reload, re-mark, offline, no duplicates");
 }}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
