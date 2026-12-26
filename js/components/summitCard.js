import { monthLabel } from "../logic/dateUtils.js";
export function summitLabel(record) {
  const [year,month]=record.month.split("-").map(Number);
  return monthLabel(year,month-1);
}
// Medal artwork is local vector; existing achievement and challenge assets
// are untouched. The exact same SVG is used for the card and PNG export.
const SEASON_ART=[
 ["#5f8497","#263c53","#e2ecf2","#f2efd8","<path d='M104 71v20m-10-10h20m-17-7 14 14m0-14-14 14' stroke='#edf5f6' stroke-width='2'/>"],
 ["#797e9d","#33374f","#c8d3e1","#f0d3b8","<path d='M101 73l5 9-5 9-5-9Z M113 77l3 5-3 5-3-5Z' fill='#d7e5ee'/>"],
 ["#829d96","#38574c","#c1d3aa","#eee0a6","<path d='M106 90q-14-20-1-22 12 9 1 22m0 0q13-17 18-10-4 9-18 10' fill='#c7deb2'/>"],
 ["#649271","#284e39","#b8cf91","#f3dfab","<path d='M104 92v-16m0 9q-14 0-11-11 12 0 11 11m0-4q14-1 11-12-11 2-11 12' fill='#d6e9b4' stroke='#d6e9b4' stroke-width='1.2'/>"],
 ["#7f9c66","#425c35","#d1dba0","#f7e1a9","<g fill='#f8d8b7'><circle cx='103' cy='76' r='4'/><circle cx='111' cy='79' r='4'/><circle cx='108' cy='87' r='4'/><circle cx='100' cy='85' r='4'/><circle cx='106' cy='82' r='3' fill='#9a773c'/></g>"],
 ["#8da66e","#365e46","#c3d392","#fbe59b","<g stroke='#ffe9ad' stroke-width='1.5'><path d='M104 63v6m0 24v6m-18-18h6m24 0h6m-31-13 4 4m18 18 4 4m0-26-4 4m-18 18-4 4'/></g>"],
 ["#657f4b","#334c31","#cbd395","#f0ce8d","<path d='M103 95V74m0 14-9-7m9 3 10-9m-10 16 10-5' stroke='#e5cf80' stroke-width='2' fill='none'/>"],
 ["#507f83","#264b53","#a4cbbb","#f5e2a6","<path d='M91 86q7-5 14 0t14 0m-28 5q7-5 14 0t14 0' stroke='#d5ecdf' stroke-width='2' fill='none'/>"],
 ["#a18a55","#594c30","#d7c394","#ffe2a0","<path d='M103 93V70m0 9-7-5m7 12 9-6m-9 10-9-5' stroke='#edd093' stroke-width='2' fill='none'/>"],
 ["#a6724d","#654b32","#d4b087","#f2c989","<path d='M93 77q22-11 22 7-14 7-22-7m8 3 11 6' fill='#eeb779' stroke='#edd1a0' stroke-width='1'/>"],
 ["#708482","#394b4b","#bcc6ba","#e6d9b4","<path d='M90 75h27m-22 5h24m-29 5h24' stroke='#dfe4d8' stroke-width='2' stroke-linecap='round'/>"],
 ["#486b75","#263c4b","#c8dad9","#f6e8b1","<path d='M104 66l3 9 10 1-8 6 3 10-8-6-8 6 3-10-8-6 10-1Z' fill='#f9e6a8'/>"]
];
// A unified struck-metal medallion, with a different seasonal landscape
// and metal hue for each month. Same offline SVG goes into PNG export.
const METALS=[
 ["#f7fbfd","#b9ccd2","#697f89"],["#fff1ca","#d9b66e","#8e6e36"],
 ["#edf4e5","#a8b7a0","#60786a"],["#fff0c2","#d3af65","#8a6632"],
 ["#f9e3c9","#cfaa8b","#946e55"],["#fff7d1","#e0b96c","#99763d"],
 ["#f7ead0","#c5aa75","#80663c"],["#e9f5f1","#9fbbc0","#526b75"],
 ["#fff0bc","#d6ad5f","#8b642d"],["#f5e0c7","#c3926f","#81543f"],
 ["#edf0e9","#b9c2c0","#6e8781"],["#fff3be","#d8ae64","#8d6b39"]
];
export function summitMedal(month,scope="detail") {
  const id="summit-"+month.replace("-","")+"-"+scope;
  const i=Math.max(0,Math.min(11,(Number(month.slice(5))||1)-1));
  const [sky,base,peak,sun,detail]=SEASON_ART[i];
  const [shine,metal,shade]=METALS[i];
  const ridge=[73,81,67,78,72,84,65,79,70,82,75,69][i],height=[69,73,66,70,76,64,72,68,74,67,71,65][i];
  const tick=Array.from({length:36},(_,n)=>`<path d="M80 34v${n%3===0?5:2.8}" transform="rotate(${n*10} 80 100)"/>`).join("");
  return `<svg class="summit-medal" viewBox="0 0 160 172" role="img" aria-label="Медаль восхождения" xmlns="http://www.w3.org/2000/svg">
  <defs>
   <linearGradient id="${id}-metal" x1=".12" y1="0" x2=".85" y2="1"><stop stop-color="${shine}"/><stop offset=".22" stop-color="${metal}"/><stop offset=".47" stop-color="${shade}"/><stop offset=".65" stop-color="${shine}"/><stop offset="1" stop-color="${shade}"/></linearGradient>
   <linearGradient id="${id}-bevel" x2=".85" y2="1"><stop stop-color="${shade}"/><stop offset=".43" stop-color="${metal}"/><stop offset="1" stop-color="${shine}"/></linearGradient>
   <linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".65" stop-color="${peak}"/><stop offset="1" stop-color="${base}"/></linearGradient>
   <linearGradient id="${id}-mountain" x2=".8" y2="1"><stop stop-color="${peak}"/><stop offset="1" stop-color="${base}"/></linearGradient>
   <clipPath id="${id}-cut"><circle cx="80" cy="100" r="49"/></clipPath>
  </defs>
  <path d="M57 1h46l-7 35-16 15-16-15Z" fill="${base}" stroke="${shade}" stroke-width="1"/>
  <path d="M64 2h32l-6 33-10 10-10-10Z" fill="${sky}"/><path d="M72 2h4l-3 32-3-3M84 2h4l2 29-3 3" fill="${shine}" opacity=".72"/>
  <rect x="70" y="32" width="20" height="16" rx="4" fill="url(#${id}-metal)" stroke="${shade}"/>
  <circle cx="80" cy="100" r="69" fill="url(#${id}-metal)" stroke="${shade}" stroke-width="1.4"/>
  <circle cx="80" cy="100" r="65.5" fill="none" stroke="${shine}" stroke-opacity=".8" stroke-width="1.2"/>
  <circle cx="80" cy="100" r="60.5" fill="url(#${id}-bevel)" stroke="${shade}" stroke-width="1"/>
  <g stroke="${shade}" opacity=".65" stroke-width=".65">${tick}</g>
  <circle cx="80" cy="100" r="52" fill="${shade}" stroke="${shine}" stroke-width="1.4"/>
  <g clip-path="url(#${id}-cut)">
    <circle cx="80" cy="100" r="49" fill="url(#${id}-sky)"/>
    <circle cx="105" cy="79" r="10.5" fill="${sun}" opacity=".92"/>${detail}
    <path d="M26 119 47 92 57 104 76 87 94 106 113 91 137 117V155H26Z" fill="${sky}" opacity=".85"/>
    <path d="M28 129 ${ridge} ${height} 98 99 112 86 135 130V151H28Z" fill="url(#${id}-mountain)"/>
    <path d="M${ridge} ${height} 98 99 88 99 79 91 75 109 63 101Z" fill="${shine}" opacity=".75"/>
    <path d="M${ridge} ${height} 98 99 112 86 135 130 102 120 91 105Z" fill="${base}" opacity=".62"/>
    <path d="M27 126Q48 109 68 126T104 124Q117 117 135 121V155H27Z" fill="${base}"/>
    <path d="M29 137Q58 125 78 137T131 132" fill="none" stroke="${peak}" stroke-opacity=".7" stroke-width="2"/>
    <g fill="${base}">${[42,51,116,124].map((x,j)=>`<path d="M${x} ${102+j%2*7}l-6 12h3l-5 8h16l-5-8h3Z"/>`).join("")}</g>
  </g>
  <path d="M55 147Q80 160 105 147" stroke="${shine}" stroke-width="1.2" fill="none"/>
  <path d="M50 140q-9-2-13-10m73 10q9-2 13-10" stroke="${shine}" stroke-width="1.25" fill="none" stroke-linecap="round"/>
  <rect x="67" y="139" width="26" height="17" rx="6" fill="${shade}" stroke="${metal}" stroke-width=".8"/>
  <text x="80" y="151" fill="${shine}" text-anchor="middle" font-family="sans-serif" font-size="11.5" font-weight="bold" letter-spacing=".6">${month.slice(5)}</text>
  </svg>`;
}
export function summitCardHtml(r) {
 return `<div class="summit-result-card"><div class="summit-medal-holder">${summitMedal(r.month)}</div><small class="summit-eyebrow">КОЛЛЕКЦИЯ ВОСХОЖДЕНИЙ</small><h3>${summitLabel(r)}</h3><strong class="summit-pct">100%</strong><span>Вершина покорена · ${r.conqueredOn.split("-").reverse().join(".")}</span>
  <dl class="summit-metrics"><div><dt>Отметок</dt><dd>${r.marks}</dd></div><div><dt>Идеальных дней</dt><dd>${r.perfect}</dd></div><div><dt>Очков за месяц</dt><dd>${r.points}</dd></div><div><dt>Лучшая серия</dt><dd>${r.bestCounted} дн.</dd></div><div><dt>Дней с отметками подряд</dt><dd>${r.bestAny}</dd></div></dl></div>`;
}
export async function saveSummitImage(r) {
 const canvas=document.createElement("canvas");canvas.width=900;canvas.height=1140;
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas unavailable");
 const gradient=ctx.createLinearGradient(0,0,900,1140);gradient.addColorStop(0,"#19382c");gradient.addColorStop(1,"#47765a");ctx.fillStyle=gradient;ctx.fillRect(0,0,900,1140);
 ctx.strokeStyle="#cdb777";ctx.lineWidth=3;ctx.strokeRect(24,24,852,1092);
 const svgBlob=new Blob([summitMedal(r.month)],{type:"image/svg+xml"});
 const url=URL.createObjectURL(svgBlob);
 try{const image=new Image();image.src=url;await image.decode();ctx.drawImage(image,350,68,200,215);}finally{URL.revokeObjectURL(url);}
 ctx.textAlign="center";ctx.fillStyle="#eddfb1";ctx.font="bold 24px sans-serif";ctx.fillText("HABIT MOUNTAIN · ВОСХОЖДЕНИЕ",450,330);
 ctx.fillStyle="#fff9e9";ctx.font="bold 48px sans-serif";ctx.fillText(summitLabel(r),450,400);
 ctx.font="bold 124px serif";ctx.fillText("100%",450,540);
 ctx.font="28px sans-serif";ctx.fillText("Вершина покорена · "+r.conqueredOn.split("-").reverse().join("."),450,595);
 const metrics=[["Отметок",r.marks],["Идеальных дней",r.perfect],["Очков за месяц",r.points],["Лучшая серия",r.bestCounted+" дн."],["Дней с отметками подряд",r.bestAny]];
 metrics.forEach(([label,n],i)=>{const y=690+i*76;ctx.font="27px sans-serif";ctx.textAlign="left";ctx.fillText(label,90,y);ctx.font="bold 32px sans-serif";ctx.textAlign="right";ctx.fillText(n,810,y);ctx.strokeStyle="#ffffff30";ctx.beginPath();ctx.moveTo(90,y+24);ctx.lineTo(810,y+24);ctx.stroke();});
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));if(!blob)throw Error("Image unavailable");
 const pngUrl=URL.createObjectURL(blob);const a=document.createElement("a");a.href=pngUrl;a.download="Habit-Mountain-"+r.month+".png";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(pngUrl),5000);
}
