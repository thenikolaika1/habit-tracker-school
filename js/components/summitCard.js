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
export function summitMedal(month,scope="detail") {
  const id="summit-"+month.replace("-","")+"-"+scope;
  const [sky,base,peak,sun,detail]=SEASON_ART[Number(month.slice(5))-1]??SEASON_ART[0];
  return `<svg class="summit-medal" viewBox="0 0 160 172" role="img" aria-label="Медаль восхождения" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="${id}-gold" x2="1" y2="1"><stop stop-color="#fff1bd"/><stop offset=".4" stop-color="#d6ad62"/><stop offset="1" stop-color="#98753d"/></linearGradient><linearGradient id="${id}-green" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${base}"/></linearGradient></defs>
    <path d="M46 2h68L99 56H61Z" fill="${sky}"/><path d="M63 2h34L90 55H70Z" fill="#ece0b0"/>
    <path d="M80 34 143 70 143 135 80 170 17 135 17 70Z" fill="url(#${id}-gold)" stroke="#f9d88e" stroke-width="2"/>
    <path d="M80 43 134 74 134 130 80 160 26 130 26 74Z" fill="url(#${id}-green)" stroke="#806a42" stroke-width="1.5"/>
    <circle cx="104" cy="81" r="12" fill="${sun}" opacity=".8"/>${detail}<path d="M35 123 73 73 95 98 108 87 126 123Z" fill="${peak}"/><path d="M59 91 73 73 89 92 74 87Z" fill="#f4edca"/>
    <path d="M35 125 59 103 78 124 102 111 126 125 80 151Z" fill="${base}"/>
    <text x="80" y="143" fill="#f4e4ae" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold">${month.slice(5)}</text>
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
