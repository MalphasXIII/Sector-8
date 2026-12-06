// Fenêtre Économie : grand livre par catégorie, graphiques et camemberts
const ECO_IN = {sectors:["Revenus des secteurs","#e3b04b"], chaos:["Chaos (racket)","#d8604c"], loot:["Butin de combat","#c9606b"], sell:["Revente d'équipement","#93b886"], tribute:["Tributs reçus","#78a6c9"], deal:["Ventes et rançons","#a58fc8"], franchise:["Franchises reçues","#72bdcf"], absorb:["Héritage d'un vassal","#d28d5a"], rack:["Racket des gangs spéciaux","#b99a52"]};
const ECO_OUT = {upkeep:["Entretien des gangs","#d8604c"], upkeep_veh:["Entretien des machines","#d28d5a"], hire:["Recrutement","#e3b04b"], veh:["Achat de machines","#c9606b"], equip:["Équipement","#78a6c9"], bribe:["Pots-de-vin","#93b886"], ops:["Opérations","#a58fc8"], contract:["Contrats Flatline","#72bdcf"], tribute:["Tributs versés","#b99a52"], deal:["Achats et rançons","#8d8a7c"], franchise:["Franchises versées","#c78fb0"]};
const ECO_X = ["#e3b04b","#78a6c9","#c9606b","#93b886","#a58fc8","#d28d5a","#72bdcf","#b99a52","#c78fb0","#8d8a7c"];
function ecoLast(p){ const L = G.ledHist || []; return L.length ? L[L.length-1].p[p] : {in:{}, out:{}}; }
function ecoSum(o){ return Object.values(o||{}).reduce((a,b) => a+b, 0); }
function ecoAvg(p, side, n){ const L = (G.ledHist || []).slice(-n); if (!L.length) return {}; const r = {}; for (const e of L) for (const k in e.p[p][side]) r[k] = (r[k]||0) + e.p[p][side][k]/L.length; return r; }
function ecoTot(p, side){ const r = {}; for (const e of (G.ledHist || [])) for (const k in e.p[p][side]) r[k] = (r[k]||0) + e.p[p][side][k]; return r; }
function pieSVG(items, sz){   // items : [{label, v, c}] ; anneau avec total au centre
  const T = items.reduce((a,x) => a + x.v, 0), r = sz/2, ri = r*0.58;
  if (!T) return `<svg viewBox="0 0 ${sz} ${sz}" width="${sz}" height="${sz}"><circle cx="${r}" cy="${r}" r="${(r+ri)/2}" fill="none" stroke="#2c2a26" stroke-width="${r-ri}"/><text x="${r}" y="${r+4}" text-anchor="middle" fill="#7d786d" font-size="12">aucune donnée</text></svg>`;
  let a0 = -Math.PI/2, out = "";
  for (const it of items){
    const da = it.v/T*Math.PI*2, a1 = a0 + da, big = da > Math.PI ? 1 : 0;
    const P = (R,a) => `${(r + R*Math.cos(a)).toFixed(2)} ${(r + R*Math.sin(a)).toFixed(2)}`;
    out += items.length === 1 ? `<circle cx="${r}" cy="${r}" r="${(r+ri)/2}" fill="none" stroke="${it.c}" stroke-width="${r-ri}"><title>${esc(it.label)} : ¤${fmt(it.v)}</title></circle>`
      : `<path d="M ${P(r,a0)} A ${r} ${r} 0 ${big} 1 ${P(r,a1)} L ${P(ri,a1)} A ${ri} ${ri} 0 ${big} 0 ${P(ri,a0)} Z" fill="${it.c}" stroke="#0c0c0b" stroke-width="1.5"><title>${esc(it.label)} : ¤${fmt(it.v)} (${Math.round(it.v/T*100)} %)</title></path>`;
    a0 = a1;
  }
  return `<svg viewBox="0 0 ${sz} ${sz}" width="${sz}" height="${sz}" role="img">${out}<text x="${r}" y="${r-2}" text-anchor="middle" fill="#efe7d6" font-size="${sz/6.5}" font-family="IBM Plex Mono">${fmt(T)}</text><text x="${r}" y="${r+sz/10}" text-anchor="middle" fill="#7d786d" font-size="${sz/16}">total ¤</text></svg>`;
}
function pieBlock(title, items, note){
  items = items.filter(x => x.v > 0).sort((a,b) => b.v - a.v); const T = items.reduce((a,x) => a + x.v, 0);
  return `<div class="ecp"><h3>${esc(title)}</h3><div class="row" style="gap:12px;align-items:center">${pieSVG(items, 150)}<div class="ecl">${items.map(x => `<div><i style="background:${x.c}"></i><span>${esc(x.label)}</span><b>${fmt(x.v)}</b><em>${Math.round(x.v/T*100)} %</em></div>`).join("") || '<span class="dim">Rien à afficher.</span>'}</div></div>${note?`<div class="dim" style="font-size:11px">${note}</div>`:""}</div>`;
}
function catItems(o, M){ return Object.keys(o).map(k => ({label:(M[k]||[k,"#888"])[0], v:o[k], c:(M[k]||[k,"#888"])[1]})); }
function ecoStack(p){   // colonnes empilées : revenus (haut) et dépenses (bas) par tour + courbe de net
  const L = (G.ledHist || []).slice(-30); if (L.length < 2) return '<div class="dim">Le graphique apparaît après deux tours.</div>';
  const W = 640, H = 190, pl = 40, pr = 8, pt = 8, pb = 22, n = L.length, bw = (W-pl-pr)/n;
  const inc = L.map(e => ecoSum(e.p[p].in)), exp = L.map(e => ecoSum(e.p[p].out)), mx = Math.max(10, ...inc, ...exp), y0 = pt + (H-pt-pb)/2, sc = (H-pt-pb)/2/mx;
  let out = `<line x1="${pl}" y1="${y0}" x2="${W-pr}" y2="${y0}" stroke="#4a463d"/>`;
  for (const f of [0.5,1]) out += `<text x="${pl-4}" y="${y0 - mx*f*sc + 3}" text-anchor="end" fill="#7d786d" font-size="10">${fmt(mx*f)}</text><text x="${pl-4}" y="${y0 + mx*f*sc + 3}" text-anchor="end" fill="#7d786d" font-size="10">−${fmt(mx*f)}</text><line x1="${pl}" x2="${W-pr}" y1="${y0 - mx*f*sc}" y2="${y0 - mx*f*sc}" stroke="#23211d"/><line x1="${pl}" x2="${W-pr}" y1="${y0 + mx*f*sc}" y2="${y0 + mx*f*sc}" stroke="#23211d"/>`;
  L.forEach((e,i) => {
    const x = pl + i*bw + bw*0.12, w = bw*0.76; let yi = y0, ye = y0;
    for (const k of Object.keys(ECO_IN)){ const v = e.p[p].in[k]||0; if (!v) continue; yi -= v*sc; out += `<rect x="${x.toFixed(1)}" y="${yi.toFixed(1)}" width="${w.toFixed(1)}" height="${(v*sc).toFixed(1)}" fill="${ECO_IN[k][1]}"><title>Tour ${e.t} · ${esc(ECO_IN[k][0])} : +¤${fmt(v)}</title></rect>`; }
    for (const k of Object.keys(ECO_OUT)){ const v = e.p[p].out[k]||0; if (!v) continue; out += `<rect x="${x.toFixed(1)}" y="${ye.toFixed(1)}" width="${w.toFixed(1)}" height="${(v*sc).toFixed(1)}" fill="${ECO_OUT[k][1]}" opacity=".78"><title>Tour ${e.t} · ${esc(ECO_OUT[k][0])} : −¤${fmt(v)}</title></rect>`; ye += v*sc; }
    if (i % Math.ceil(n/10) === 0) out += `<text x="${(x+w/2).toFixed(1)}" y="${H-6}" text-anchor="middle" fill="#7d786d" font-size="10">${e.t}</text>`;
  });
  const net = L.map((e,i) => `${(pl + i*bw + bw/2).toFixed(1)},${(y0 - (inc[i]-exp[i])*sc).toFixed(1)}`).join(" ");
  out += `<polyline points="${net}" fill="none" stroke="#efe7d6" stroke-width="1.6"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img">${out}</svg><div class="dim" style="font-size:11px">Colonnes vers le haut : revenus par source · vers le bas : dépenses par poste · ligne : net par tour (30 derniers tours).</div>`;
}
function ecoCash(){   // trésorerie de tous les overlords
  const H = G.hist || []; if (H.length < 2) return '<div class="dim">Le graphique apparaît après deux tours.</div>';
  const W = 640, Hh = 170, pl = 40, pr = 8, pt = 8, pb = 20, mx = Math.max(10, ...H.map(x => Math.max(...x.cash))), n = H.length;
  let out = [0,0.5,1].map(f => `<line x1="${pl}" x2="${W-pr}" y1="${pt + (1-f)*(Hh-pt-pb)}" y2="${pt + (1-f)*(Hh-pt-pb)}" stroke="#23211d"/><text x="${pl-4}" y="${pt + (1-f)*(Hh-pt-pb) + 3}" text-anchor="end" fill="#7d786d" font-size="10">${fmt(mx*f)}</text>`).join("");
  for (let q = 0; q < G.n; q++){ const pts = H.map((x,i) => `${(pl + i/(n-1)*(W-pl-pr)).toFixed(1)},${(pt + (1 - Math.max(0,x.cash[q])/mx)*(Hh-pt-pb)).toFixed(1)}`).join(" "); out += `<polyline points="${pts}" fill="none" stroke="${OC[q]}" stroke-width="${q===me()?2.6:1.3}" opacity="${G.alive[q]?1:.35}"><title>${esc(G.names[q])}</title></polyline>`; }
  return `<svg viewBox="0 0 ${W} ${Hh}" width="100%">${out}</svg><div class="row" style="gap:10px;flex-wrap:wrap;font-size:11px">${[...Array(G.n).keys()].map(q => `<span style="color:${OC[q]}">■ ${esc(G.names[q])} · ¤${fmt(Math.max(0,G.cash[q]))}</span>`).join("")}</div>`;
}
function ecoHTML(){
  const p = me(), last = ecoLast(p), inL = ecoSum(last.in), outL = ecoSum(last.out), a10i = ecoSum(ecoAvg(p,"in",10)), a10o = ecoSum(ecoAvg(p,"out",10));
  const f = cashForecast();
  const secs = G.sec.filter(s => s.owner === p).map(s => ({label:sid(s.loc)+" · "+s.name, v:sectorIncome(G,s,p), c:""})).sort((a,b) => b.v - a.v);
  const top = secs.slice(0,7).map((x,i) => Object.assign(x,{c:ECO_X[i]})); const rest = secs.slice(7).reduce((a,x) => a + x.v, 0); if (rest > 0) top.push({label:"Autres secteurs", v:rest, c:"#555"});
  const ups = gl(G).filter(g => g.owner === p).map(g => ({label:nm(g.kind)+" ("+sid(g.loc)+")", v:Math.max(0, GANGS[g.kind].upk*G.P.upkeep_mult), c:""})).sort((a,b) => b.v - a.v);
  const topU = ups.slice(0,7).map((x,i) => Object.assign(x,{c:ECO_X[i]})); const restU = ups.slice(7).reduce((a,x) => a + x.v, 0); if (restU > 0) topU.push({label:"Autres gangs", v:restU, c:"#555"});
  const cats = (M, side) => { const t = ecoTot(p, side), l = last[side], a = ecoAvg(p, side, 10); return Object.keys(M).filter(k => t[k] || l[k]).map(k => `<tr><td><i class="ecdot" style="background:${M[k][1]}"></i>${esc(M[k][0])}</td><td>${fmt(l[k]||0)}</td><td>${fmt(a[k]||0)}</td><td>${fmt(t[k]||0)}</td></tr>`).join(""); };
  const k = (l, v, c) => `<div class="ek"><span class="dim">${l}</span><b class="${c||""}">${v}</b></div>`;
  return `<div class="modal" onclick="UI.ecoOpen=false;render()"><div onclick="event.stopPropagation()" style="max-width:1000px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Économie · ${esc(G.names[p])}</h2><button class="chev" onclick="UI.ecoOpen=false;render()" title="Fermer">${chevI(0)}</button></div>
  <div class="row" style="gap:8px;margin:8px 0;flex-wrap:wrap">${k("Cash","¤"+fmt(G.cash[p]),"amb")}${k("Revenus prévus ce tour","¤"+fmt(f.inc),"ph")}${k("Entretien prévu","¤"+fmt(f.upk),"red")}${k("Net prévu",(f.inc-f.upk>=0?"+":"")+fmt(f.inc-f.upk),f.inc-f.upk>=0?"ph":"red")}${k("Dernier tour : entrées / sorties",`+${fmt(inL)} / −${fmt(outL)}`)}${k("Moyenne 10 tours (net)",(a10i-a10o>=0?"+":"")+fmt(a10i-a10o),a10i-a10o>=0?"ph":"red")}</div>
  <div class="row" style="gap:6px;margin:6px 0"><button class="${(UI.ecoTab||"b")==="b"?"on":""}" onclick="UI.ecoTab='b';render()">Bilan</button><button class="${UI.ecoTab==="g"?"on":""}" onclick="UI.ecoTab='g';render()">Graphiques</button></div>
${UI.ecoTab==="g"?`  <h3>Revenus et dépenses par tour</h3>${ecoStack(p)}
  <div class="ecg">${pieBlock("Revenus du dernier tour, par source", catItems(last.in, ECO_IN))}${pieBlock("Dépenses du dernier tour, par poste", catItems(last.out, ECO_OUT))}
  ${pieBlock("Revenus prévus, par secteur", top, "Revenu net de chaque secteur contrôlé, avant chaos et butin.")}${pieBlock("Entretien prévu, par gang", topU, "Entretien effectif (coefficient "+G.P.upkeep_mult+").")}</div>
  <h3>Trésorerie des overlords</h3>${ecoCash()}`:`  <h3>Détail par catégorie</h3><div class="ecg"><table><tr><th>Entrées</th><th>Dernier tour</th><th>Moy. 10 t.</th><th>Total partie</th></tr>${cats(ECO_IN,"in") || '<tr><td colspan="4" class="dim">Pas encore de tour joué.</td></tr>'}<tr class="tot"><td>Total</td><td>${fmt(inL)}</td><td>${fmt(a10i)}</td><td>${fmt(ecoSum(ecoTot(p,"in")))}</td></tr></table>
  <table><tr><th>Sorties</th><th>Dernier tour</th><th>Moy. 10 t.</th><th>Total partie</th></tr>${cats(ECO_OUT,"out") || '<tr><td colspan="4" class="dim">Pas encore de tour joué.</td></tr>'}<tr class="tot"><td>Total</td><td>${fmt(outL)}</td><td>${fmt(a10o)}</td><td>${fmt(ecoSum(ecoTot(p,"out")))}</td></tr></table></div>
`}
  </div></div>`;
}
