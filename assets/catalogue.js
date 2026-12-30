const cars=document.getElementById("cars"),status=document.getElementById("status");
let all=[];
const esc=x=>String(x??"N/A").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const usd=x=>x===null||x===""||x===undefined?"N/A":"$"+Number(x).toLocaleString();
function draw(){
 const q=document.getElementById("search").value.toLowerCase(),g=document.getElementById("gear").value.toLowerCase(),a=document.getElementById("accident").value.toLowerCase();
 const list=all.filter(v=>[v.listing_id,v.brand,v.model].join(" ").toLowerCase().includes(q)&&(!g||String(v.transmission||"").toLowerCase()===g)&&(!a||String(v.accident_history||"Unknown").toLowerCase()===a));
 cars.innerHTML=list.map(v=>`<article class="card"><h2>${esc([v.brand,v.model].filter(Boolean).join(" ")||"Vehicle")}</h2><p class="muted">${esc(v.listing_id)} · ${esc(v.body_type)}</p><p class="price">FOB Shanghai: ${esc(usd(v.fob_price_usd))}</p><p>Registration: ${esc(v.registration_date)}<br>Model year: ${esc(v.model_year)}<br>Mileage: ${esc(v.mileage)}<br>Fuel: ${esc(v.fuel)}<br>Transmission: ${esc(v.transmission)}<br>Accident: ${esc(v.accident_history||"Unknown")}<br>Flood: ${esc(v.flood_damage||"Unknown")}</p>${v.url?`<a href="${esc(v.url)}" target="_blank" rel="noopener">View original listing</a>`:""}</article>`).join("");
 status.textContent=`Showing ${list.length} of ${all.length} vehicles`;
}
fetch("data/vehicles.json").then(r=>{if(!r.ok)throw Error("First vehicle export has not been published");return r.json()}).then(d=>{all=d.vehicles||[];draw()}).catch(e=>status.textContent=e.message);
["search","gear","accident"].forEach(id=>document.getElementById(id).addEventListener("input",draw));
