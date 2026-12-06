// ----- écran de fin : phrase d'accroche, statistiques de la partie, sort des rivaux, fresque chronologique
function chronAll(){
  const c = (G.chron || []).map(e => ({...e})), h = G.hist || [], me_ = me();
  for (let p = 0; p < G.n; p++) if (!G.alive[p] && !c.some(e => e.k === "elim" && e.p[0] === p)){   // anciennes parties : on déduit la chute de la courbe
    let pk = 0; h.forEach((x,i) => { if (x.sec[p] >= h[pk].sec[p]) pk = i; });
    const f = h.findIndex((x,i) => i > pk && x.sec[p] === 0);
    c.push({t: f >= 0 ? h[f].t : (G.over ? G.over.turn : G.turn), k:"elim", text:`${G.names[p]} est éliminé`, p:[p], loc:null});
  }
  for (const n of [8,16,32,48,64]){ const x = h.find(x => x.sec[me_] >= n); if (x) c.push({t:x.t, k:"mile", text:`${n} secteurs tenus`, p:[me_], loc:null}); }
  return c.sort((a,b) => a.t - b.t);
}
function peakOf(p){ const h = G.hist || []; let b = 0, bt = 0; for (const x of h) if (x.sec[p] > b){ b = x.sec[p]; bt = x.t; } return [b, bt]; }
function victoryLines(){
  const me_ = me(), o = G.over, w = o.winner, sc = sectorCount(G,me_), kills = (G.killsBy && G.killsBy[me_]) || 0;
  const dead = [...Array(G.n).keys()].filter(p => p !== me_ && !G.alive[p]).length, [pk] = peakOf(me_), cash = G.cash[me_] || 0;
  const wars = (G.chron || []).filter(e => e.k === "war" && e.p[0] === me_).length;
  if (o.lost) return [pk >= 20 ? "Votre empire s'arrête ici. La ville continue sans vous." : "Vous n'aurez pas tenu longtemps. La ville ne s'en souviendra pas.", `${o.turn} tours, ${pk} secteurs au sommet, ${kills} victime${kills>1?"s":""}.`];
  if (w !== me_) return [`${G.names[w]} tient la ville. Un autre règne commence.`, `Vous aurez culminé à ${pk} secteurs avant de céder la place.`];
  const sub = `${dead} rival${dead>1?"aux":""} rayé${dead>1?"s":""} de la carte en ${o.turn} tours, ${kills} victime${kills>1?"s":""} à votre actif.`.replace("rivalaux","rivaux");
  if (sc >= 60) return ["Félicitations. Vous régnez maintenant sur un tas de cendres. Qu'en ferez-vous ?", sub];
  if (kills >= 30) return ["Le sol est rouge et la ville se tait. Voilà ce que coûte une couronne.", sub];
  if (cash >= 300) return ["Le coffre est plein, les rues sont vides. Les deux vous appartiennent.", sub];
  if (wars <= 1 && kills < 10) return ["Vous avez gagné sans trop salir vos gants. La ville ne vous fait pas confiance pour autant.", sub];
  return ["Le dernier rival est tombé. Reste à savoir ce que vous ferez de leur ville.", sub];
}
function victoryStats(){
  const me_ = me(), h = G.hist || [], ch = G.chron || [], st = G.stat || {}, fin = o => o.turn;
  const mx = (f) => h.reduce((b,x) => Math.max(b, f(x)), 0), [pk, pkt] = peakOf(me_);
  const mineChron = k => ch.filter(e => e.k === k && e.p[0] === me_).length;
  const killed = (G.killsBy && G.killsBy[me_]) || 0, dead = [...Array(G.n).keys()].filter(p => p !== me_ && !G.alive[p]).length;
  const tot = Object.keys(ITEMS).filter(i => !ITEMS[i].gift).length;
  const fb = ch.find(e => e.k === "first");
  const S = [
    ["Durée", `${G.over ? G.over.turn : G.turn} tours`], ["Pic de secteurs", `${pk}`, `tour ${pkt}`], ["Secteurs finaux", sectorCount(G,me_)],
    ["Squads au sommet", mx(x => x.gangs[me_])], ["Cash final", fmt(G.cash[me_] || 0)], ["Cash au sommet", fmt(mx(x => x.cash[me_]))],
    ["Victimes", killed, "", killed ? "amb" : ""], ["Rivaux éliminés", `${dead} / ${G.n-1}`, "", dead ? "amb" : ""],
    ["Guerres déclarées", mineChron("war"), `${ch.filter(e => e.k === "war").length} au total`], ["Pactes", ch.filter(e => e.k === "pact" && e.p.includes(me_)).length],
    ["Prises de secteur", st.captures || 0, "toutes factions"], ["Combats", st.attacks || 0, "toutes factions"],
    ["Descentes de police", st.crackdowns || 0], ["Chaos encaissé", fmt(st.chaos_cash || 0)],
    ["Objets acquis", `${G.researched[me_].size} / ${tot}`], ["Légendaires recrutés", mineChron("leg")], ["Machines achetées", mineChron("veh")],
    ["Premier sang", fb ? `tour ${fb.t}` : "—"]
  ];
  return `<div class="vstats">${S.map(([l,v,sub,cls]) => `<div class="bchip"><span class="dim">${l}</span><b class="${cls||""}">${v}</b>${sub?`<span class="dim vsub">${sub}</span>`:""}</div>`).join("")}</div>`;
}
function victoryRivals(){
  const me_ = me(), el = {}; for (const e of chronAll()) if (e.k === "elim") el[e.p[0]] = e.t;
  return `<div class="vrivals">${[...Array(G.n).keys()].filter(p => p !== me_).map(p => {
    const [pk, pkt] = peakOf(p), alive = G.alive[p], emb = IMGu("crest_" + HUMOR_COL[p]) ? `<img alt="" src="${IMGu("crest_" + HUMOR_COL[p])}" width="40" height="40" style="image-rendering:pixelated">` : (ic("faction_" + (faction(G,p)?.art || OVERLORD_RULES[p].art), 40) || "");
    return `<div class="vr ${alive?"":"dead"}" style="border-color:${OC[p]}55"><div class="vremb">${emb}${alive?"":'<b class="vx">✝</b>'}</div>
      <div><b style="color:${OC[p]}">${esc(G.names[p])}</b><div class="dim">${alive ? "Encore debout" : `Tombé au tour <b>${el[p] ?? "?"}</b>`}</div><div class="dim">Pic : ${pk} secteur${pk>1?"s":""} (tour ${pkt})</div></div></div>`; }).join("")}</div>`;
}
function victoryTimeline(){
  const h = G.hist || []; if (h.length < 2) return "";
  const W = 1000, X0 = 100, X1 = 984, YT = 26, YB = 196, T0 = h[0].t, T1 = h[h.length-1].t, me_ = me();
  const xs = t => X0 + (t - T0) / Math.max(1, T1 - T0) * (X1 - X0), mxs = Math.max(16, ...h.map(x => Math.max(...x.sec))), ys = v => YB - v / mxs * (YB - YT);
  let s = "";
  const step = T1 - T0 > 90 ? 20 : 10;
  for (let t = Math.ceil(T0/step)*step; t <= T1; t += step) s += `<line x1="${xs(t)}" y1="${YT}" x2="${xs(t)}" y2="${YB}" stroke="rgba(150,185,195,.1)"/><text x="${xs(t)}" y="${YB+14}" text-anchor="middle" class="tl-ax">${t}</text>`;
  for (const v of [0, Math.round(mxs/2), mxs]) s += `<line x1="${X0}" y1="${ys(v)}" x2="${X1}" y2="${ys(v)}" stroke="rgba(150,185,195,.12)"/><text x="${X0-8}" y="${ys(v)+4}" text-anchor="end" class="tl-ax">${v}</text>`;
  s += `<text x="${X0-8}" y="${YT-10}" text-anchor="end" class="tl-ax">secteurs</text>`;
  const order = [...Array(G.n).keys()].sort((a,b) => (a===me_)-(b===me_));
  for (const p of order) s += `<polyline fill="none" stroke="${OC[p]}" stroke-width="${p===me_?3:1.6}" stroke-linejoin="round" points="${h.map(x => `${xs(x.t).toFixed(1)},${ys(x.sec[p]).toFixed(1)}`).join(" ")}"/>`;
  const C = chronAll(), mk = (e, x, y, glyph, col, icon) => {
    const ico = icon && typeof svgIc === "function" ? svgIc(icon, x-9, y-9, 18) : "";
    return `<g class="tl-mk"><title>Tour ${e.t} — ${esc(e.text)}</title><circle cx="${x}" cy="${y}" r="9" fill="#0b1115" stroke="${col}" stroke-width="1.6"/>${ico || `<text x="${x}" y="${y+4.5}" text-anchor="middle" class="tl-gl" fill="${col}">${glyph}</text>`}</g>`; };
  // éliminations : repère vertical + marqueur sur la courbe du mort
  for (const e of C.filter(e => e.k === "elim")){
    const p = e.p[0], x = xs(e.t), x_ = Math.max(X0, Math.min(X1, x)), prev = [...h].reverse().find(q => q.t <= e.t && q.sec[p] > 0), py = prev ? ys(prev.sec[p]) : YB;
    s += `<line x1="${x_}" y1="${YT}" x2="${x_}" y2="${YB}" stroke="${OC[p]}" stroke-dasharray="3 4" stroke-opacity=".55"/>` + mk(e, x_, Math.max(YT+10, py - 14), "✝", OC[p], "icon_ev_elim");
  }
  // couloirs d'événements
  const lanes = [["Guerres", "war", "⚔", "icon_rel_war"], ["Arrivées", null, "★", null], ["Jalons", null, "⚑", null]], LY = [226, 262, 298];
  lanes.forEach(([lab], i) => { s += `<line x1="${X0}" y1="${LY[i]+14}" x2="${X1}" y2="${LY[i]+14}" stroke="rgba(150,185,195,.1)"/><text x="${X0-8}" y="${LY[i]+4}" text-anchor="end" class="tl-ax">${lab}</text>`; });
  const wars = C.filter(e => e.k === "war"), ws = wars.filter(e => e.p.includes(me_)).concat(wars.filter(e => !e.p.includes(me_))).slice(0, 26).sort((a,b) => a.t - b.t);
  ws.forEach((e, i) => { s += mk(e, xs(e.t), LY[0] + (i % 2) * 6, "⚔", OC[e.p[0]], "icon_rel_war"); });
  C.filter(e => e.k === "leg" || e.k === "veh" || e.k === "legdead").forEach((e, i) => { s += mk(e, xs(e.t), LY[1] + (i % 2) * 6, e.k === "veh" ? "⚙" : e.k === "legdead" ? "✖" : "★", OC[e.p[0]]); });
  C.filter(e => e.k === "mile" || e.k === "first" || e.k === "hq" || e.k === "pact").forEach((e, i) => { s += mk(e, xs(e.t), LY[2] + (i % 2) * 6, e.k === "first" ? "☠" : e.k === "hq" ? "⌂" : e.k === "pact" ? "◆" : "⚑", OC[e.p[0]]); });
  const legend = [...Array(G.n).keys()].map(p => `<span class="tl-lg"><i style="background:${OC[p]}"></i>${esc(G.names[p])}${G.alive[p] ? "" : " ✝"}</span>`).join("");
  const key = `<span class="tl-lg dim">⚔ guerre · ★ légendaire · ⚙ machine · ✖ légendaire tombé · ⌂ QG pris · ☠ premier sang · ◆ pacte · ⚑ jalon de secteurs</span>`;
  return `<div class="tl"><div class="tl-legend">${legend}</div><svg viewBox="0 0 ${W} 330" width="100%" role="img" aria-label="Chronologie de la partie">${s}</svg><div class="tl-legend">${key}</div></div>`;
}
function victoryChronicle(){
  const C = chronAll().filter(e => ["elim","leg","veh","hq","first","legdead","mile"].includes(e.k) || (e.k === "war" && e.p.includes(me())));
  if (!C.length) return "";
  return `<details class="vchron"><summary>Chronique (${C.length} faits)</summary><div class="vchron-l">${C.map(e => `<div><span class="dim mono">T${e.t}</span> <span style="color:${OC[e.p[0]]}">●</span> ${esc(e.text)}</div>`).join("")}</div></details>`;
}
function victoryPalmares(){
  const mg = myGangs().filter(g => (g.kills||0) > 0).sort((a,b) => (b.kills||0) - (a.kills||0)).slice(0, 3);
  if (!mg.length) return "";
  return `<h3>Palmarès des squads</h3><div class="vpal">${mg.map((g,i) => `<div class="vp"><b class="vrank">${i+1}</b>${faceG(g,48)}<div><b>${esc(nm(g.kind))}</b> ${galonTag(g)}<div class="dim">${g.kills} victime${g.kills>1?"s":""} · N${g.lvl||1} · ${sid(g.loc)}</div></div></div>`).join("")}</div>`;
}
function victoryHTML(){
  const o = G.over, w = o.winner, win = w === me(), [hl, sub] = victoryLines();
  const why = (o.why || "").toLowerCase(), lostKey = /trahi|trahison/.test(why) ? "defeat_betrayed" : /ruin|faillite|cash/.test(why) ? "defeat_bankrupt" : "defeat_eliminated";
  const img = typeof IMG !== "undefined" ? (o.lost ? (IMG[lostKey] || IMG.splash_defeat) : (IMG["splash_win_" + G.mode] || IMG.victory)) : "";
  return `<div class="modal"><div class="vict" style="max-width:1100px;width:96vw">${img ? `<img class="splash" alt="" src="${img}">` : ""}
    <div class="title" style="font-size:20px">${o.lost ? "VOUS ÊTES MORT" : win ? "VOUS RÉGNEZ SUR LES RUINES" : "UN AUTRE RÈGNE"}</div>
    <p class="vhl">${esc(hl)}</p><p class="dim">${esc(sub)} <span class="dim">${esc(o.why || "")}</span></p>
    <h3>La partie en chiffres</h3>${victoryStats()}
    <h3>Chronologie</h3>${victoryTimeline()}${victoryChronicle()}
    <h3>Le sort des rivaux</h3>${victoryRivals()}${victoryPalmares()}
    ${UI.report ? `<details class="vchron"><summary>Dernier tour</summary><div class="vchron-l">${UI.report.evs.map(e => `<div class="ev k-${e.kind}">${esc(e.text)}</div>`).join("")}</div></details>` : ""}
    <p>${o.lost ? "" : `<button class="hot" onclick="keepPlaying()" title="La victoire est actée, la partie continue sans limite de tours. Seule votre élimination y met fin.">Continuer à jouer</button> `}<button class="${o.lost ? "hot" : ""}" onclick="UI.setup=true;G=null;UI.report=null;render()">Nouvelle partie</button></p></div></div>`;
}
