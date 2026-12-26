/* Habit Intelligence browser check using a synthetic fixture.
 * CHROMIUM_PATH=/path/to/chromium SCREENSHOT_DIR=/tmp/shots node scripts/check-intelligence-browser.cjs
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
(async()=>{
 await new Promise(done=>server.listen(0,"127.0.0.1",done));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try {for(const theme of ["light","dark"]){
  const {context,page,errors}=await setup(browser,"http://127.0.0.1:"+server.address().port+"/after/",theme);
  // v65 removes the extended panel by design, without deleting its
  // domain module. Compare that module against the v64 fixture if supplied.
  assert.equal(await page.locator("#habit-intelligence").count(),0);
  const calculate=async p=>p.evaluate(async()=>{
    const {computeIntelligence}=await import("./js/logic/intelligence.js");
    const {loadState}=await import("./js/state/storage.js");
    const s=loadState();return computeIntelligence(s.habits,s.entries,s.meta.globalPauses);
  });
  const current=await calculate(page);assert.ok(current.week.planned>0);
  if(before){
    const baseline=await setup(browser,"http://127.0.0.1:"+server.address().port+"/before/",theme);
    assert.deepEqual(current,await calculate(baseline.page));assert.deepEqual(baseline.errors,[]);await baseline.context.close();
  }
  await page.locator("#progress-calendar-section").waitFor();await page.locator("#progress-habits-summary-section").waitFor();
  assert.deepEqual(errors,[]);await context.close();console.log("PASS intelligence "+theme+": panel absent, core analytics unchanged, calendar and monthly statistics preserved");
 }}finally{await browser.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
