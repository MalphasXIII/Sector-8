function terrEdges(){
  if (TOPO._edges) return TOPO._edges;
  const key = p => p[0].toFixed(1)+","+p[1].toFixed(1), m = new Map();
  TOPO.poly.forEach((pts,loc) => pts.forEach((a,i) => { const b = pts[(i+1)%pts.length], ka = key(a), kb = key(b), k = ka < kb ? ka+"|"+kb : kb+"|"+ka; (m.get(k) || m.set(k,[]).get(k)).push([loc,a,b]); }));
  return TOPO._edges = [...m.values()];
}
function borderSVG(){
  let h = "";
  for (const e of terrEdges()) for (const [loc,a,b] of e){
    const o = G.sec[loc].owner; if (o === null) continue;
    const other = e.find(x => x[0] !== loc);
    if (other && G.sec[other[0]].owner === o) continue;
    h += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${OC[o]}" stroke-width="2.4" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
  }
  return `<g pointer-events="none">${h}</g>`;
}
function mapSVG(){
  const [W,Hh] = TOPO.size, tg = new Set();
  if (UI.move && UI.gsel && G.gangs[UI.gsel]) for (let n=0;n<TOPO.adj.length;n++) if (n!==G.gangs[UI.gsel].loc && cheb(G.gangs[UI.gsel].loc,n) <= moveRange(G.gangs[UI.gsel])) tg.add(n);
  const order = [...Array(64).keys()].sort((a,b) => (UI.sel===a)-(UI.sel===b) || tg.has(a)-tg.has(b));
  let h = `<div class="mapw"><svg class="cairo" style="--z:${UI.view?+(UI.view.w/TOPO.size[0]).toFixed(4):1}" viewBox="${UI.view?[UI.view.x,UI.view.y,UI.view.w,UI.view.h].map(v=>+v.toFixed(1)).join(" "):`0 0 ${W} ${Hh}`}" preserveAspectRatio="xMidYMid meet"><defs>${terrainDefs()}<pattern id="cop" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="10" fill="rgba(216,96,76,.28)"/></pattern></defs>`;
  for (const loc of order){
    const s = G.sec[loc], k = known(loc), pts = TOPO.poly[loc], [cx,cy] = TOPO.cents[loc];
    const col = s.owner !== null ? OC[s.owner] : "#6b665a";
    const tint = district(s)?.color || "#6b665a";
    const own = s.owner !== null, fill = own ? col + "38" : tint + "12", stroke = s.owner !== null ? col+"55" : tint+"50";
    const mine = myGangs().filter(g => g.loc===loc).length, en = visEnemies(loc).length;
    const pm = Object.values(UI.pend.gangs).some(o => o[0]==="move" && o[1]===loc);
    const sel = UI.sel===loc, tgt = tg.has(loc);
    const P = pts.map(p => p[0].toFixed(1)+","+p[1].toFixed(1)).join(" ");
    const sites = s.sites.map((n,i) => (k && svgIc(SITE_ID(n), cx-41+i*28, cy+2, 26, s.active[i]?1:.38)) || `<rect x="${cx-14+i*11}" y="${cy+1}" width="8" height="8" fill="${k&&s.active[i]?col:"none"}" stroke="${k?col:"#55514a"}" stroke-width="1" opacity="${k?1:.35}"/>`).join("");
    const isHq = G.hq.includes(loc) && G.alive[G.hq.indexOf(loc)];
    const hqOwn = G.hq.indexOf(loc), hqIc = isHq ? (svgIc("hq_marker_"+FLAGC[hqOwn], cx+10, cy-44, 30) || svgIc("status_hq", cx+16, cy-31, 20)) : "";
    const flagIc = own && !isHq ? svgIc("flag_"+FLAGC[s.owner], cx-40, cy-30, 22) : "";
    const myG = k ? myGangs().filter(g => g.loc===loc) : [];
    const toks = "";
    const hiddenMk = myG.some(g => g.order && g.order[0]==="hide") ? svgIc("marker_hidden_ghost", cx+20, cy-4, 20) : "";
    const awayMk = gl(G).some(g => g.owner===me() && g.away && g.opLoc===loc) ? svgIc("marker_away_case", cx+20, cy+16, 20) : "";
    const hasO = n => myG.some(g => { const o = UI.pend.gangs[g.id] || g.order; return o && o[0]===n; });
    const ordMk = (hasO("chaos") ? svgIc("marker_chaos_fire", cx-46, cy-12, 20) : "") + (hasO("attack") ? svgIc("marker_attack_mark", cx+22, cy-24, 20) : "") + (hasO("influence") ? svgIc("marker_influence_ring", cx-8, cy-50, 20, .85) : "") + (mine && en ? svgIc("marker_contested", cx-30, cy-48, 20) : "") + (pm ? svgIc("marker_move_arrow", cx+22, cy+20, 20) : "");
    const visMk = (G.vis && G.vis[me()] && G.vis[me()][loc] && !mine) ? `<text x="${cx+34}" y="${cy+34}" text-anchor="middle" style="font-size:calc(12px*var(--z,1))" fill="#8ae1df"><title>Secteur observé par Vision</title>◉</text>` : "";
    const copMk = s.cops ? svgIc("marker_police", cx-44, cy+8, 22) : "";
    const ring = sel ? svgIc("marker_select_ring", cx-30, cy-34, 60, .65) : "";
    const hq = isHq && !hqIc ? " ⌂" : "";
    h += `<g class="t" data-loc="${loc}" onclick="clickCell(${loc})"><title>${sid(loc)} — ${district(s)?.name || ""} · ${k?esc(s.name):"Inexploré"}${own?" · propriétaire : "+esc(G.names[s.owner]):""}${en?" · "+en+" adverse(s) repéré(s)":""}${G.vis&&G.vis[me()]&&G.vis[me()][loc]?" · observé par Vision":""}</title>
      ${k && HAS_ART && SPR["terrain_"+TERR[s.cls]] ? `<polygon points="${P}" fill="url(#tr_${TERR[s.cls]})" opacity=".62" pointer-events="none"/>` : ""}
      <polygon class="b" vector-effect="non-scaling-stroke" points="${P}" fill="${fill}" stroke="${sel?"#d9b25a":tgt?"#e2a24a":stroke}" stroke-width="${sel?3:tgt?2.5:.8}" ${tgt?'stroke-dasharray="6 4"':""} stroke-linejoin="round"/>
      ${s.cops?`<polygon vector-effect="non-scaling-stroke" points="${P}" fill="url(#cop)" pointer-events="none"/>`:""}
      <text x="${cx}" y="${cy-16}" text-anchor="middle" style="font-size:calc(11px*var(--z,1))" fill="${s.owner!==null?col:"#8a8578"}" opacity="${k?1:.6}">${sid(loc)}${hq}</text>${own?`<text x="${cx-14}" y="${cy-23}" style="font-size:calc(11px*var(--z,1))" font-weight="700" fill="${col}">${esc((G.names[s.owner]||"?").trim().charAt(0).toUpperCase())}</text>`:""}${visMk}${hqIc}${flagIc}${toks}${hiddenMk}${awayMk}${copMk}${ordMk}${ring}
      <text x="${cx}" y="${cy-4}" text-anchor="middle" style="font-size:calc(9.5px*var(--z,1))" fill="#7d786d">${k?CLASS_CODES[s.cls]:"??"}</text>${sites}
      ${mine?svgIc("token_"+tokenOf(myG[0]), cx-(en?42:28), cy+22, 20):""}<text x="${cx+(mine?(en?12:10):0)}" y="${cy+38}" text-anchor="middle" font-weight="600" style="font-size:calc(19px*var(--z,1));font-family:'Barlow Condensed',sans-serif;paint-order:stroke;stroke:#050505;stroke-width:calc(3.5px*var(--z,1));stroke-linejoin:round">${mine?`<tspan fill="#fff4d6" dx="${en?0:0}">×${mine}</tspan>`:""}${en?`<tspan fill="#ff7a62" dx="${mine?10:0}">▣${en}</tspan>`:""}${s.cops?`<tspan fill="#ff7a62" dx="6">✖${s.cops}</tspan>`:""}${pm?`<tspan fill="#e2a24a" dx="6">▸</tspan>`:""}</text></g>`;
  }
  return h + borderSVG() + `</svg><div class="mapctl"><button title="Zoom avant (molette)" onclick="mapZoom(1.35)">+</button><button title="Zoom arrière (molette)" onclick="mapZoom(1/1.35)">−</button><button title="Vue d'ensemble : tout le plan" onclick="mapReset()">⌂</button></div></div>`;
}
function mapHTML(){
  if (TOPO.kind === "cairo") return mapSVG();
  let h = `<div class="mapw"><div class="grid"><div class="hd"></div>${[...COLS].map(c=>`<div class="hd">${c}</div>`).join("")}`;
  const tg = new Set();
  if (UI.move && UI.gsel && G.gangs[UI.gsel]) for (let n=0;n<TOPO.adj.length;n++) if (n!==G.gangs[UI.gsel].loc && cheb(G.gangs[UI.gsel].loc,n) <= moveRange(G.gangs[UI.gsel])) tg.add(n);
  for (let r=0;r<8;r++){
    h += `<div class="hd">${r+1}</div>`;
    for (let c=0;c<8;c++){
      const loc = r*8+c, s = G.sec[loc], k = known(loc);
      const col = s.owner !== null ? OC[s.owner] : "#34322c";
      const tint = district(s)?.color;
      const bg = `${s.owner!==null ? "background:"+col+"38;" : tint ? "background:"+tint+"12;" : ""}${s.owner!==null ? "border-color:"+col+"55;color:"+col+";"+[["top",r>0,loc-8],["bottom",r<7,loc+8],["left",c>0,loc-1],["right",c<7,loc+1]].filter(([,ok,n]) => !ok || G.sec[n].owner !== s.owner).map(([sd]) => `border-${sd}:2px solid ${col};`).join("") : ""}`;
      const mine = myGangs().filter(g => g.loc===loc).length, en = visEnemies(loc).length;
      const sites = s.sites.map((n,i) => k ? (ic(SITE_ID(n),20,s.active[i]?"":"off",n) || `<i class="${s.active[i]?"a":""}" title="${esc(n)}"></i>`) : `<i style="opacity:.3"></i>`).join("");
      const pm = Object.values(UI.pend.gangs).some(o => o[0]==="move" && o[1]===loc) ? '<span class="amb">▸</span>' : "";
      h += `<button data-loc="${loc}" class="cell ${UI.sel===loc?"sel":""} ${tg.has(loc)?"tgt":""} ${s.cops?"cops":""} ${k?"":"fog"}" style="${bg}" onclick="clickCell(${loc})" title="${sid(loc)} — ${district(s)?.name || ""} · ${k?esc(s.name):"Inexploré"}">
        <span class="id">${sid(loc)}${G.hq.includes(loc)&&G.alive[G.hq.indexOf(loc)]?" ⌂":""}</span><span class="cl">${k?CLASS_CODES[s.cls]:"??"}</span>
        <span class="sites">${sites}</span>
        <span class="gp">${mine?`<span class="ph">■${mine}</span>`:""}${en?`<span class="red">▣${en}</span>`:""}${s.cops?`<span class="red">✖${s.cops}</span>`:""}${pm}</span></button>`;
    }
  }
  return h + `</div></div>`;
}
// zoom et déplacement de la carte (SVG)
function mapSvg(){ return document.querySelector("svg.cairo"); }
function mapFull(){ const [W,Hh] = TOPO.size; return {x:0,y:0,w:W,h:Hh}; }
function mapSetView(v){
  const F = mapFull(); v.w = Math.min(F.w*2, Math.max(F.w/8, v.w)); v.h = v.w * F.h / F.w;
  // latitude : la carte peut sortir du cadre, il en reste toujours au moins 25 % visible
  v.x = Math.min(F.w - v.w*.25, Math.max(-v.w*.75, v.x)); v.y = Math.min(F.h - v.h*.25, Math.max(-v.h*.75, v.y));
  UI.view = (Math.abs(v.w - F.w) < 0.5 && Math.abs(v.x) < 0.5 && Math.abs(v.y) < 0.5) ? null : v;
  const s = mapSvg(); if (s) s.style.setProperty("--z", UI.view ? (v.w / F.w).toFixed(4) : 1);
  if (s) s.setAttribute("viewBox", UI.view ? `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.w.toFixed(1)} ${v.h.toFixed(1)}` : `0 0 ${F.w} ${F.h}`);
}
function mapZoom(k, cx, cy){
  const F = mapFull(), v = Object.assign({}, UI.view || F);
  if (cx == null){ cx = v.x + v.w/2; cy = v.y + v.h/2; }
  const nw = v.w / k, nh = v.h / k;
  mapSetView({x: cx - (cx - v.x) * nw / v.w, y: cy - (cy - v.y) * nh / v.h, w: nw, h: nh});
}
function mapReset(){ mapSetView(mapFull()); }
function mapPt(s, e){ const p = s.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(s.getScreenCTM().inverse()); }
(function(){
  let drag = null;
  document.addEventListener("wheel", e => { const s = e.target.closest && e.target.closest("svg.cairo"); if (!s || !G) return; e.preventDefault();
    const p = mapPt(s, e); mapZoom(Math.exp(-e.deltaY * 0.0015), p.x, p.y); }, {passive:false});
  document.addEventListener("pointerdown", e => { const s = e.target.closest && e.target.closest("svg.cairo"); if (!s || e.button > 0) return;
    e.preventDefault(); getSelection && getSelection().removeAllRanges();
    drag = {x:e.clientX, y:e.clientY, v:Object.assign({}, UI.view || mapFull()), moved:false, s, ppu:s.getScreenCTM().a}; });
  window.addEventListener("pointermove", e => { if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx,dy) < 5) return; drag.moved = true;
    mapSetView({x: drag.v.x - dx / drag.ppu, y: drag.v.y - dy / drag.ppu, w: drag.v.w, h: drag.v.h});
    drag.s.style.cursor = "grabbing"; });
  window.addEventListener("pointerup", () => { if (drag && drag.moved){ UI.dragAt = Date.now(); drag.s.style.cursor = ""; } drag = null; });
})();
function clickCell(loc){
  if (UI.dragAt && Date.now() - UI.dragAt < 300) return;
  if (UI.move && UI.gsel){
    const g = G.gangs[UI.gsel];
    if (g && loc !== g.loc && cheb(g.loc, loc) <= moveRange(g)){ UI.note = ""; setOrder(g.id, ["move", loc]); return; }
    UI.note = "Destination invalide : "+(g && loc === g.loc ? "l'escouade s'y trouve déjà" : "hors de portée")+". Choisissez un secteur en pointillés (Échap annule)."; render(); return;
  }
  if (UI.hq !== null){ // recrutement : choisir le secteur
    if (G.sec[loc].owner === me() && countOwner(G,loc,me()) < G.P.max_per_sector){
      const cost = hireCost(G,me(),G.queue[me()][UI.hq],loc);
      if (G.cash[me()] >= cost){ UI.pend.hire = [UI.hq,loc]; UI.hq = null; UI.note = ""; }
      else UI.note = `Recrutement en ${sid(loc)} · ¤${cost} requis`;
    }
  }
  UI.sel = loc; UI.gsel = null; render();
}

