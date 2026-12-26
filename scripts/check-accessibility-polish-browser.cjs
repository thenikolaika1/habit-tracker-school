/* v68/v69 responsive regression: test the actual application with isolated synthetic data.
 * BEFORE_ROOT=/path/to/v67 CHROMIUM_PATH=/path/to/chromium
 * SCREENSHOT_DIR=... optional. IMPECCABLE=path to original launcher optional.
 */
const assert=require("node:assert/strict"),{chromium}=require("playwright"),{createServer}=require("node:http"),{resolve,extname,join}=require("node:path"),{readFile,mkdir,writeFile}=require("node:fs/promises"),{spawn}=require("node:child_process");
const root=resolve(__dirname,".."),before=process.env.BEFORE_ROOT,out=process.env.SCREENSHOT_DIR,key="habit-tracker-school:v1";
const screens={progress:".immersive-hero",habits:"#add-habit-fab",challenges:".challenge-list",achievements:"#summit-collection",settings:"#theme-picker"};
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg"};
const day=n=>"2026-12-"+String(n).padStart(2,"0");
const habits=[["read","Чтение","📚","numeric",15,"стр","value"],["water","Вода","💧","boolean",1,"раз","count"],["meditate","Медитация","🌱","numeric",2,"раз","count"],["walk","Прогулка","🏃","boolean",1,"раз","count"]].map(([id,name,icon,type,target,unit,goalKind])=>({id,name,icon,type,target,unit,goalKind,color:"#39733e",createdAt:day(3)+"T12:00:00Z"}));
const entries=Object.fromEntries(habits.map((h,i)=>[h.id,Object.fromEntries([4,5,6,7,26].filter(n=>(n===26?i<2:i<n-3)).map(n=>[day(n),h.type==="boolean"?true:h.target]))]));
const flexHabits=[["flex_weekcount","Тренировки","week","count",5,"раз","💪"],["flex_weekvalue","Английский","week","value",120,"мин","📚"],["flex_monthcount","Плавание","month","count",12,"раз","💧"],["flex_monthvalue","Книги","month","value",300,"стр","📚"]].map(([id,name,period,kind,target,unit,icon])=>({id,name,icon,color:"#39733e",createdAt:day(14)+"T12:00:00Z",revisions:[{effectiveOn:day(14),period,kind,target:id==="flex_weekcount"?3:target,unit}],completionBreaks:[],deletionGaps:[],...(id==="flex_weekcount"?{targetChanges:[{date:day(24),from:3,to:5}]}:{})}));
const flexEntries={"flex_weekcount":{[day(23)]:2},"flex_weekvalue":{[day(23)]:85},"flex_monthcount":{[day(22)]:5},"flex_monthvalue":{[day(22)]:180}};
const summit=month=>({month,conqueredOn:month+(month.endsWith("06")?"-30":"-30"),percent:100,marks:60,perfect:30,points:600,bestCounted:30,bestAny:30});
const fixture={schemaVersion:7,habits,entries,flexHabits,flexEntries,meta:{firstAscentStart:day(3),onboardingCompleted:true,settings:{theme:"light"},globalPauses:[{startedOn:day(8),resumedOn:day(10)}],summits:{"2026-06":summit("2026-06"),"2026-09":summit("2026-09")}}};

const longFixture=structuredClone(fixture);
longFixture.habits[0].name="Очень длинное название привычки для проверки адаптивности";
longFixture.habits[0].target=9876543;longFixture.habits[0].unit="длиннаяединицаизмерения";
longFixture.entries.read[day(26)]=1234567.89;
longFixture.flexHabits[0].name="Тренировка с очень длинным названием и большой целью";
longFixture.flexHabits[0].revisions[0].target=9876543;
const server=createServer(async(req,res)=>{try{
 const url=new URL(req.url,"http://localhost"),[,version,...parts]=url.pathname.split("/"),dir=version==="before"?before:root;
 const p=resolve(dir,parts.join("/")||"index.html");if(!p.startsWith(dir+"/"))throw Error();
 let data=await readFile(p);
 if(p.endsWith("index.html")&&url.searchParams.has("fixture")){
  const f=structuredClone(fixture);f.meta.settings.theme=url.searchParams.get("theme")||"light";
  const seed="<script>localStorage.setItem("+JSON.stringify(key)+","+JSON.stringify(JSON.stringify(f))+");</script>";
  data=data.toString().replace("<script type=\"module\"",seed+"<script type=\"module\"");
 }
 res.writeHead(200,{"Content-Type":mime[extname(p)]||"application/octet-stream","Cache-Control":"no-store"}).end(data);
 }catch{res.writeHead(404).end();}});
async function setup(browser,url,theme,width,height=width>=768?900:844,stress=false){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<768,hasTouch:width<768,timezoneId:"UTC",reducedMotion:"reduce",serviceWorkers:"block"});
 const p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("response",r=>{if(r.status()>=400)errors.push(r.status()+" "+r.url())});
 await p.clock.setFixedTime(new Date(day(26)+"T12:00:00Z"));
 await p.addInitScript(({key,fixture,theme})=>{if(!localStorage.getItem(key)){fixture.meta.settings.theme=theme;localStorage.setItem(key,JSON.stringify(fixture));}},{key,fixture:stress?longFixture:fixture,theme});
 await p.goto(url+"#/progress");await p.locator(screens.progress).waitFor();await p.locator(".app-toast.is-visible").waitFor({state:"hidden"});return {p,ctx,errors};
}
async function tab(p,screen){await p.locator('.tab-item[href="#/'+screen+'"]').click();await p.locator(screens[screen]).waitFor();await p.locator("#view-container").evaluate(e=>e.scrollTop=0);}
async function shot(p,name){if(out){await mkdir(out,{recursive:true});await p.screenshot({path:join(out,name+".png"),animations:"disabled"});}}
async function sizes(p){
 return p.evaluate(()=>{
 const root=document.querySelector("#view-container"),visible=e=>{let r=e.getBoundingClientRect();return r.width&&r.height&&!e.closest("[hidden],[inert],[aria-hidden=true]")};
 const headings=[...root.querySelectorAll("h1,h2,h3,h4")].filter(visible).map(e=>Number(e.tagName[1]));
 const range=e=>{let r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect()};
 const nav=[...document.querySelectorAll(".tab-item")].map(e=>{const b=e.getBoundingClientRect(),text=e.lastElementChild,r=range(text);return {w:b.width,h:b.height,font:parseFloat(getComputedStyle(text).fontSize),fits:r.left>=b.left-1&&r.right<=b.right+1&&r.bottom<=b.bottom+1}});
 const cells=[...root.querySelectorAll(".calendar-day")].filter(visible).map(e=>e.getBoundingClientRect().width);
 const overflow=[...root.querySelectorAll(".month-habits-summary-value,.month-habits-summary-name,.smart-value strong,.habit-expand strong")].filter(visible).filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.textContent);
 return {root:root.scrollWidth,client:root.clientWidth,doc:document.documentElement.scrollWidth,viewport:innerWidth,headings,nav,cells,overflow,toggle:root.querySelector(".settings-toggle")?.getBoundingClientRect().height};
 });
}
function contrast(p,selector,pseudo=null){
 return p.evaluate(({selector,pseudo})=>{
 const el=document.querySelector(selector),cs=getComputedStyle(el,pseudo),color=s=>{const m=s.match(/[\d.]+/g)?.map(Number);return m?.length>=3?[...m.slice(0,3),m[3]??1]:[0,0,0,0]};
 const blend=(f,b)=>[...f.slice(0,3).map((v,i)=>v*f[3]+b[i]*(1-f[3])),1],lum=v=>v.slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
 let bg=[255,255,255,1],nodes=[],opacity=1;for(let n=el;n;n=n.parentElement){nodes.push(n);opacity*=Number(getComputedStyle(n).opacity);}
 for(const n of nodes.reverse()){const c=getComputedStyle(n);bg=blend(color(c.backgroundColor),bg)}
 const fg=color(cs.color);fg[3]*=opacity*Number(pseudo?cs.opacity:1);
 const l=lum(blend(fg,bg)),b=lum(bg);return {ratio:(Math.max(l,b)+.05)/(Math.min(l,b)+.05),fg:cs.color,bg,opacity};
 },{selector,pseudo});
}
async function detector(url,screen,theme){
 if(!process.env.IMPECCABLE)return;
 const args=["detect","--cdp",process.env.DETECTOR_PORT||"19268","--target","#/"+screen,"--json"];
 let stdout="",stderr="";
 const code=await new Promise(r=>{const c=spawn("sh",[process.env.IMPECCABLE,...args],{cwd:root,env:{...process.env,NO_PROXY:"127.0.0.1,localhost",no_proxy:"127.0.0.1,localhost"}});c.stdout.on("data",d=>stdout+=d);c.stderr.on("data",d=>stderr+=d);c.on("exit",r);});
 assert.ok([0,2].includes(code),stderr);if(out){await writeFile(join(out,"detect-"+theme+"-"+screen+".json"),stdout);await writeFile(join(out,"detect-"+theme+"-"+screen+".stderr"),stderr);}
}
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--remote-debugging-port="+(process.env.DETECTOR_PORT||"19268")]});
 try{
 for(const theme of ["light","dark"]){
  if(before&&!process.env.DETECT_ONLY){for(const beforeWidth of [390,1280]){const {p,ctx,errors}=await setup(browser,base+"/before/",theme,beforeWidth);
   for(const screen of Object.keys(screens)){await tab(p,screen);await p.waitForTimeout(300);await shot(p,"before-"+theme+"-"+beforeWidth+"-"+screen);}
   await tab(p,"progress");await p.locator("#progress-calendar-section").scrollIntoViewIfNeeded();await shot(p,"before-"+theme+"-"+beforeWidth+"-calendar");
   await tab(p,"habits");console.log("BEFORE contrast search",theme,await contrast(p,"#habit-search","::placeholder"));
   assert.deepEqual(errors,[]);await ctx.close();}}
  for(const [width,height] of (process.env.DETECT_ONLY?[[390,844],[1280,900]]:process.env.DESKTOP_ONLY?[[1280,900]]:process.env.TOAST_ONLY?[[320,844]]:[[320,844],[375,844],[390,844],[430,844],[768,900],[1024,768],[1280,900],[1440,900],[1920,1080],[844,390]])){
   const {p,ctx,errors}=await setup(browser,base+"/after/",theme,width,height);
   for(const screen of Object.keys(screens)){
    await tab(p,screen);const m=await sizes(p);
    assert.ok(m.root<=m.client+1&&m.doc<=m.viewport+1,JSON.stringify({theme,width,screen,m}));
    assert.ok(m.headings.every((v,i)=>i===0?v===1:v<=m.headings[i-1]+1),JSON.stringify({screen,headings:m.headings}));
    assert.ok(m.nav.every(n=>n.fits&&n.font>=10&&n.w>=44&&n.h>=44),JSON.stringify(m.nav));
    assert.deepEqual(m.overflow,[],theme+" "+width+" "+screen+" internal text");
    if(screen==="settings"){assert.ok(m.toggle>=44);assert.ok(await p.locator(".settings-group").count()>=6,"grouped settings");}
    const shell=await p.evaluate(()=>{
      const app=document.querySelector(".app-shell"),nav=document.querySelector(".tabbar"),tabs=[...nav.querySelectorAll(".tab-item")],view=document.querySelector("#view-container");
      const box=app.getBoundingClientRect(),n=nav.getBoundingClientRect(),v=view.getBoundingClientRect();
      return {width:box.width,left:box.left,right:box.right,navWidth:n.width,navBottom:n.bottom,viewBottom:v.bottom,navTop:n.top,tabY:tabs.map(e=>e.getBoundingClientRect().top),floating:document.querySelector("#add-habit-fab")?getComputedStyle(document.querySelector("#add-habit-fab")).position:null,desktopNodes:document.querySelectorAll(".desktop-nav-brand,.desktop-add-label,.progress-desktop-top,.progress-desktop-bottom,.habits-layout,.achievements-layout,.settings-layout").length};
    });
    assert.ok(Math.abs(shell.width-Math.min(width,480))<=1,JSON.stringify(shell));
    assert.ok(Math.abs(shell.left-(width-shell.width)/2)<=1&&Math.abs(shell.right-(width+shell.width)/2)<=1,JSON.stringify(shell));
    assert.ok(Math.abs(shell.navWidth-shell.width)<=1&&Math.abs(shell.navBottom-height)<=2&&Math.abs(shell.viewBottom-shell.navTop)<=2,JSON.stringify(shell));
    assert.ok(shell.tabY.every(y=>Math.abs(y-shell.tabY[0])<=1)&&shell.desktopNodes===0,JSON.stringify(shell));
    if(screen==="habits")assert.equal(shell.floating,"fixed");
    if(screen==="progress")assert.equal(await p.locator(".ascent-flame").count(),1,"v69 flame preserved");
    if(screen==="challenges")assert.equal(await p.locator(".challenge-list").evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(" ").filter(v=>v!=="none").length<=1),true,"one expedition column");
    if(screen==="challenges"){const cards=p.locator(".challenge-card");assert.equal(await cards.count(),5);assert.ok(await cards.evaluateAll(es=>es.every(e=>{const art=e.querySelector(".challenge-card-art").getBoundingClientRect();return e.getAttribute("role")==="button"&&e.querySelector(".challenge-more")&&e.querySelector('[role="progressbar"]')&&Math.abs(art.width-art.height)<=2;})),"artwork ratio and card semantics");}

    if(screen==="progress")assert.ok(Math.min(...m.cells)>=36,JSON.stringify(m.cells));
    if(width===320&&screen==="habits"){
      await p.evaluate(async()=> (await import("./js/components/toast.js")).showToast("Испытание пройдено: Разгон","medal"));
      await p.locator(".app-toast.is-visible").waitFor();
      assert.ok(await p.evaluate(()=>{const t=document.querySelector(".app-toast").getBoundingClientRect(),f=document.querySelector(".fab").getBoundingClientRect();return t.right<=f.left||t.bottom<=f.top||t.top>=f.bottom;}),"toast overlaps FAB");
      await p.locator("#add-habit-fab").click();await p.locator(".modal-sheet").waitFor();
      assert.ok(await p.evaluate(()=>{const t=document.querySelector(".app-toast").getBoundingClientRect(),m=document.querySelector(".modal-sheet").getBoundingClientRect();return t.bottom<=m.top+1;}),"toast overlaps modal");
      await shot(p,"toast-"+theme+"-320");
      await p.keyboard.press("Escape");await p.locator(".app-toast.is-visible").waitFor({state:"hidden"});
    }
    if([320,390,768,1024,1280,1440,1920].includes(width)){await p.waitForTimeout(300);await shot(p,"after-"+theme+"-"+width+"-"+screen);}
    if(width===390||process.env.DETECT_ONLY&&width>=1024){
     if(screen==="progress"){
      let c=await contrast(p,".calendar-day.is-future .calendar-day-value");console.log("AFTER future contrast",theme,c);assert.ok(c.ratio>=4.5);
      await p.locator("#progress-calendar-section").scrollIntoViewIfNeeded();await shot(p,"after-"+theme+"-"+width+"-calendar");
      const day=p.locator('.calendar-day[data-date-key="2026-12-27"]');await day.focus();await p.keyboard.press("Enter");
      await p.locator(".modal-sheet").waitFor();assert.equal(await p.locator("#app").evaluate(e=>e.inert),true);
      for(let n=0;n<8;n++){await p.keyboard.press("Tab");assert.ok(await p.evaluate(()=>!!document.activeElement.closest(".modal-sheet")));}
      await p.keyboard.press("Escape");assert.ok(await day.evaluate(e=>document.activeElement===e));assert.equal(await p.locator("#app").evaluate(e=>e.inert),false);
      await p.locator("#view-container").evaluate(e=>e.scrollTop=0);
     }
     if(screen==="habits"){let c=await contrast(p,"#habit-search","::placeholder");console.log("AFTER search contrast",theme,c);assert.ok(c.ratio>=4.5);}
     if(screen==="challenges"){let c=await contrast(p,".difficulty-label.is-medium");console.log("AFTER challenge contrast",theme,c);assert.ok(c.ratio>=4.5);
      const imgs=await p.locator(".challenge-card-art img").evaluateAll(async es=>Promise.all(es.map(async e=>{e.loading="eager";await e.decode();return [e.src,e.naturalWidth]})));
      assert.ok(imgs.length&&imgs.every(([s,w])=>s.endsWith(".webp")&&w>0));await shot(p,"after-"+theme+"-challenge-decoded");}
     if(screen==="settings"){
      const selected=p.locator('#theme-picker button[aria-pressed=true]');assert.equal(await selected.count(),1);assert.equal(await selected.getAttribute("data-value"),theme);
      const other=theme==="light"?"dark":"light";const btn=p.locator('#theme-picker button[data-value="'+other+'"]');await btn.focus();await p.keyboard.press("Enter");
      assert.equal(await p.locator('#theme-picker button[aria-pressed=true]').getAttribute("data-value"),other);assert.ok(await p.locator('#theme-picker button[data-value="'+other+'"]').evaluate(e=>document.activeElement===e));
      await p.locator('#theme-picker button[data-value="'+theme+'"]').click();
      const unit=p.locator("#default-unit-trigger");await unit.focus();await p.keyboard.press("ArrowDown");assert.ok(await p.evaluate(()=>document.activeElement.getAttribute("role")==="option"));
      await p.keyboard.press("ArrowDown");await p.keyboard.press("Escape");assert.ok(await unit.evaluate(e=>document.activeElement===e));assert.equal(await unit.getAttribute("aria-expanded"),"false");
     }
     await detector(base,screen,theme+"-"+width);
    }
   }
   assert.deepEqual(errors,[]);console.log("PASS five screens",theme,width,height);await ctx.close();
  }
  if(process.env.DETECT_ONLY||process.env.DESKTOP_ONLY||process.env.TOAST_ONLY)continue;
  const {p,ctx,errors}=await setup(browser,base+"/after/",theme,320,844,true);
  for(const screen of ["progress","habits"]){await tab(p,screen);const m=await sizes(p);assert.ok(m.root<=m.client+1&&m.doc<=m.viewport+1);assert.deepEqual(m.overflow,[]);if(screen==="progress"){await p.locator(".month-habits-summary-list").scrollIntoViewIfNeeded();await shot(p,"stress-"+theme+"-summary");}else await shot(p,"stress-"+theme+"-habits");}
  assert.deepEqual(errors,[]);await ctx.close();console.log("PASS long names/large values",theme);
 }
 if(process.env.IMPECCABLE){
  let log="";const code=await new Promise(r=>{let c=spawn("sh",[process.env.IMPECCABLE,"measure","align",base+"/after/?fixture=1&theme=light#/challenges","--viewport","1280x900","--selector",".challenge-list","--json"],{cwd:root,env:process.env});c.stdout.on("data",d=>log+=d);c.stderr.on("data",d=>log+=d);c.on("exit",r);});console.log("alignment",code,log.slice(0,1800));
 }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
