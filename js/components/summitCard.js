import { monthLabel } from "../logic/dateUtils.js";
export function summitLabel(record) {
  const [year,month]=record.month.split("-").map(Number);
  return monthLabel(year,month-1);
}
// Medal artwork is local vector; existing achievement and challenge assets
// are untouched. The exact same SVG is used for the card and PNG export.
export function summitMedal(month) {
  const id="summit-"+month.replace("-","");
  return `<svg class="summit-medal" viewBox="0 0 160 172" role="img" aria-label="Медаль восхождения" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="${id}-gold" x2="1" y2="1"><stop stop-color="#fff1bd"/><stop offset=".4" stop-color="#d6ad62"/><stop offset="1" stop-color="#98753d"/></linearGradient><linearGradient id="${id}-green" x2="0" y2="1"><stop stop-color="#537961"/><stop offset="1" stop-color="#1c392f"/></linearGradient></defs>
    <path d="M46 2h68L99 56H61Z" fill="#477257"/><path d="M63 2h34L90 55H70Z" fill="#ece0b0"/>
    <path d="M80 34 143 70 143 135 80 170 17 135 17 70Z" fill="url(#${id}-gold)" stroke="#f9d88e" stroke-width="2"/>
    <path d="M80 43 134 74 134 130 80 160 26 130 26 74Z" fill="url(#${id}-green)" stroke="#806a42" stroke-width="1.5"/>
    <circle cx="104" cy="81" r="12" fill="#efda91"/><path d="M35 123 73 73 95 98 108 87 126 123Z" fill="#a6bf99"/><path d="M59 91 73 73 89 92 74 87Z" fill="#f4edca"/>
    <path d="M35 125 59 103 78 124 102 111 126 125 80 151Z" fill="#315846"/>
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
