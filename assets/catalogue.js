"use strict";
// Set your business number (digits only, e.g. 213XXXXXXXXX) to show the WhatsApp button.
const WHATSAPP="";
// Planning assumptions for the estimate on each card: update together with the calculator.
const RATE=254.33,RATE_DATE="2026-12-30",SHIPPING=1500;
const $=id=>document.getElementById(id);
const T={
en:{est:"Estimated price",excl:"before customs and local fees; shipping",search:"Search brand, model or listing ID",price:"Max FOB (USD)",km:"Max mileage (km)",reg:"Registration",year:"Model year",mil:"Mileage",gear:"Transmission",acc:"Accident (as listed)",flood:"Flood (as listed)",avail:"Availability (as listed)",checked:"Latest vehicle check",date:"Catalogue published",show:"Showing",calc:"Calculate this car",orig:"Original listing",ask:"Ask on WhatsApp",turns:"Turns 3 years old as early as",old:"May already be over 3 years old since",nodate:"Age eligibility unknown",fees:"FOB price details",none:"No matching vehicles"},
fr:{est:"Prix estimé",excl:"hors douane et frais locaux ; transport",search:"Marque, modèle ou référence",price:"FOB max (USD)",km:"Kilométrage max",reg:"Mise en circulation",year:"Année modèle",mil:"Kilométrage",gear:"Boîte",acc:"Accident (selon l’annonce)",flood:"Inondation (selon l’annonce)",avail:"Disponibilité (selon l’annonce)",checked:"Dernière vérification des véhicules",date:"Catalogue publié",show:"Affichés",calc:"Calculer le coût",orig:"Annonce d’origine",ask:"Demander sur WhatsApp",turns:"Aura 3 ans au plus tôt le",old:"A peut-être plus de 3 ans depuis le",nodate:"Éligibilité d’âge inconnue",fees:"Détail du prix FOB",none:"Aucun véhicule trouvé"},
ar:{est:"السعر التقديري",excl:"دون الرسوم الجمركية والمصاريف المحلية؛ الشحن",search:"الماركة أو الطراز أو المرجع",price:"أقصى سعر FOB (دولار)",km:"أقصى مسافة (كم)",reg:"أول تسجيل",year:"سنة الطراز",mil:"المسافة المقطوعة",gear:"ناقل الحركة",acc:"الحوادث (حسب الإعلان)",flood:"الغرق (حسب الإعلان)",avail:"التوفر (حسب الإعلان)",checked:"آخر فحص للسيارات",date:"تاريخ نشر الكتالوج",show:"المعروض",calc:"احسب التكلفة",orig:"الإعلان الأصلي",ask:"استفسر عبر واتساب",turns:"قد يبلغ 3 سنوات ابتداءً من",old:"ربما تجاوز 3 سنوات منذ",nodate:"أهلية العمر غير معروفة",fees:"تفاصيل سعر FOB",none:"لا توجد سيارات مطابقة"}};
let all=[],exported="",checked="";
const esc=x=>String(x??"—").replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const usd=x=>x==null||x===""?"—":"$"+Number(x).toLocaleString("en-US");
function age(v,t){
 const m=/^(\d{4})(?:-(\d\d))?(?:-(\d\d))?/.exec(v.registration_date||v.year||"");
 if(!m)return t.nodate;
 const d=new Date(Date.UTC(+m[1]+3,(+m[2]||1)-1,+m[3]||1));
 return `${d<=new Date()?t.old:t.turns} ${d.toISOString().slice(0,10)}`;
}
function draw(){
 const lang=$("lang")?.value||"en",t=T[lang]||T.en;
 document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";
 if($("search"))$("search").placeholder=t.search;if($("maxPrice"))$("maxPrice").placeholder=t.price;if($("maxKm"))$("maxKm").placeholder=t.km;
 const q=($("search")?.value||"").toLowerCase(),g=$("gear")?.value||"",a=($("accident")?.value||"").toLowerCase(),p=+($("maxPrice")?.value||0),k=+($("maxKm")?.value||0),s=$("sort")?.value||"";
 const list=all.filter(v=>[v.listing_id,v.brand,v.model].join(" ").toLowerCase().includes(q)&&(!g||v.transmission===g)&&(!a||String(v.accident_history||"Unknown").toLowerCase()===a)&&(!p||v.fob_price_usd<=p)&&(!k||(v.mileage!=null&&v.mileage<=k)))
  .sort((x,y)=>s==="km"?(x.mileage??1e9)-(y.mileage??1e9):(s==="low"?1:-1)*(x.fob_price_usd-y.fob_price_usd));
 $("cars").innerHTML=list.map(v=>{
  const name=[v.brand,v.model].filter(Boolean).join(" ");
  const fees=Object.entries(v).filter(([key,n])=>/(_fee|_handling|_transport|^vehicle_price)\w*_usd$|^vehicle_price_usd$/.test(key)&&n).map(([key,n])=>`<li>${esc(key.replace(/_usd$/,"").replace(/_/g," "))}: ${usd(n)}</li>`).join("");
  const wa=WHATSAPP?`<a class="btn" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(name+" "+v.listing_id)}" target="_blank" rel="noopener">${t.ask}</a>`:"";
  const orig=/^https:\/\//.test(v.url)?`<a class="btn" href="${esc(v.url)}" target="_blank" rel="noopener">${t.orig}</a>`:"";
  const rows=[[t.reg,v.registration_date],[t.year,v.model_year||v.year],[t.mil,v.mileage==null?null:v.mileage+" km"],[t.gear,v.transmission],[t.acc,v.accident_history],[t.flood,v.flood_damage]];
  return `<article class="card">
<img src="${esc(v.image_url || "")}" alt="${esc(name)}" loading="lazy" onerror="this.style.display='none'" style="width:100%;max-height:220px;object-fit:cover;border-radius:10px;${v.image_url ? "" : "display:none;"}">
<h2>${esc(name)}</h2><p class="muted">${esc(v.listing_id)} · ${esc(v.body_type)}</p><p class="price">FOB Shanghai: ${usd(v.fob_price_usd)}</p>${v.fob_price_usd?`<p class="price">${t.est}: ≈ ${Math.round((v.fob_price_usd+SHIPPING)*RATE).toLocaleString("en-US")} DZD</p><p class="muted">${t.excl} $${SHIPPING}; 1 USD = ${RATE} DZD (${RATE_DATE})</p>`:""}<p class="badge">${age(v,t)}</p><p>${rows.map(([l,x])=>`${l}: ${esc(x)}`).join("<br>")}</p><details><summary>${t.fees}</summary><ul>${fees}</ul></details><a class="btn" href="calculator.html?car=${encodeURIComponent(v.listing_id)}">${t.calc}</a>${orig}${wa}</article>`}).join("")||`<p>${t.none}</p>`;
 $("status").textContent=`${t.show}: ${list.length} / ${all.length} · ${t.checked}: ${checked ? new Date(checked).toLocaleString(lang) : "—"} · ${t.date}: ${exported ? new Date(exported).toLocaleString(lang) : "—"}`;
}
fetch("data/vehicles.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("Catalogue unavailable");return r.json()}).then(d=>{all=d.vehicles||[];exported=d.generated_at_utc||"";checked=d.latest_vehicle_check_at||"";draw()}).catch(e=>$("status").textContent=e.message);
["lang","search","gear","accident","maxPrice","maxKm","sort"].forEach(i=>$(i)?.addEventListener("input",draw));
