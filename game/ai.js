// ===== IA — port des 7 profils heuristiques =====
const PROFILES = {
  greedy:    {label:"Spéculateur", hunt:0.1, w:[0.7,1.6,0.6,0.3,0.4,0.2], aggr:1.4, spread:0.6, research:0.3, equip:0.5, risk:-4, sites:{"CASINO":8,"CORPORATE TOWERS":7,"ARENA":6,"OFFICES":4,"MASS MEDIA STATION":5}},
  raider:    {label:"Pillard", hunt:1.0, w:[1.6,0.6,0.6,0.2,0.2,0.3], aggr:0.7, spread:0.7, research:0.2, equip:1.0, sites:{"FACTORY":6,"HOSPITAL":6,"CASINO":4,"GYM":4,"TEMPLE":3}},
  economist: {label:"Comptable", hunt:0.1, w:[0.5,1.8,0.6,0.3,0.3,0.2], aggr:1.6, spread:0.6, research:0.2, equip:0.4, sites:{"CASINO":8,"CORPORATE TOWERS":7,"ARENA":6,"OFFICES":4,"MASS MEDIA STATION":5,"HOSPITAL":3}},
  scientist: {label:"Technocrate", techPref:true, hunt:0.2, w:[0.6,0.8,0.5,1.6,0.3,0.2], aggr:1.3, spread:0.5, research:1.0, equip:1.0, sites:{"RESEARCH LAB":9,"SCIENCE CENTER":7,"FACTORY":5,"CASINO":4,"HOSPITAL":3}},
  stealth:   {label:"Ombre", hunt:0.4, w:[0.6,0.8,0.6,0.3,1.6,0.2], aggr:1.1, spread:0.6, research:0.4, equip:0.5, sites:{"BACK ALLEY NETWORK":8,"CASINO":5,"HOUSING":4,"BAR/DANCE CLUB":4,"HOSPITAL":3}},
  balanced:  {label:"Opportuniste", hunt:0.3, w:[1.0,1.0,0.6,0.5,0.4,0.3], aggr:1.0, spread:0.6, research:0.5, equip:0.8, sites:{"CASINO":6,"HOSPITAL":5,"FACTORY":4,"TEMPLE":4,"CORPORATE TOWERS":5,"RESEARCH LAB":4}},
  conqueror: {label:"Conquérant", hunt:0.4, w:[1.2,0.9,0.7,1.0,0.2,0.3], aggr:0.7, spread:0.6, research:0.8, equip:0.8, techPref:true, sites:{"RESEARCH LAB":10,"SCIENCE CENTER":8,"FACTORY":5,"CASINO":4,"HOSPITAL":3}},
  turtle:    {label:"Retranché", hunt:0.05, w:[0.8,1.0,0.5,0.3,0.4,1.2], aggr:1.5, spread:0.35, research:0.3, equip:0.8, sites:{"HOSPITAL":9,"TEMPLE":8,"CLINIC":5,"CASINO":5,"CONDOS":4,"CORPORATE TOWERS":4}},
};

const AI = {
  decide(G, p, opt){
    let pf = PROFILES[(G.prof && G.prof[p]) || "balanced"];
    const diff = G.diff;
    const noise = [0.35, 0.15, 0, 0][diff] || 0;
    const aggrMul = diff === 3 ? 0.85 : 1;
    const P = G.P;
    const mine = gl(G).filter(g => g.owner === p);
    const mysec = G.sec.filter(s => s.owner === p);
    const orders = {}, res = {};
    if (G.dip && !(opt && opt.noDip)) DIPAI.diplo(G,p); // noDip : simple simulation d'ordres (conseils), sans actes diplomatiques
    const flow = Math.max(0, upkeepOf(G,p) - incomeOf(G,p));
    let spend = G.cash[p] - upkeepOf(G,p) - flow;
    const scores = G.queue[p].map(k => AI.gangScore(pf, k, G.turn));
    const pool = mysec.filter(s => countOwner(G,s.loc,p) < P.max_per_sector);
    let quality = 0.3;
    for (const s of pool) for (const [i,k] of G.queue[p].entries()){
      if (!hireRoom(G,p,k)) continue;
      const cost = hireCost(G,p,k,s.loc);
      const value = scores[i] + (GANGS[k].hir-cost)/14 + siteSum(G,s,"hel")*.12;
      const legB = GANGS[k].leg && spend >= cost*2.5 ? 12 : 0;   // les légendaires chers : on les prend dès que la caisse est confortable
      if (value + legB > quality && spend >= cost){ quality = value + legB; res.hire = [i,s.loc]; }
    }
    {   // machines : on achète la plus chère que l'on peut s'offrir avec une marge, dans le secteur le moins chargé
      let bk = null, bs = null;
      for (const k of vehAvailable(G,p)){
        const s = pool.filter(x => hireRoom(G,p,k)).sort((a,b) => countOwner(G,a.loc,p) - countOwner(G,b.loc,p))[0];
        if (s && spend >= hireCost(G,p,k,s.loc) + 25 && (!bk || GANGS[k].hir > GANGS[bk].hir)){ bk = k; bs = s; }
      }
      if (bk){ res.buyVeh = [bk, bs.loc]; spend -= hireCost(G,p,bk,bs.loc); }
    }
    if (res.hire) spend -= hireCost(G,p,G.queue[p][res.hire[0]],res.hire[1]);
    else {
      const worst = scores.indexOf(Math.min(...scores));
      if (scores[worst] < 0) res.dismiss = worst;
    }
    const budget = {};
    for (const s of mysec) budget[s.loc] = tol(G,s) + (pf.risk != null ? pf.risk : 3) * -1;
    mine.sort((a,b) => a.force - b.force);
    let rtot = 0, infc = {}, resc = {};
    const cand = mine.filter(g => !g.isNew && g.force >= 6).sort((a,b) => (b.force+2*stat(G,b,"ctr")) - (a.force+2*stat(G,a,"ctr")));
    // ouverture : tant qu'un overlord tient moins de 7 secteurs (et avant le tour 45), il s'étend avant d'exprimer son style
    const opening = mysec.length < 7 && G.turn <= 45;
    if (opening) pf = Object.assign({}, pf, {spread:0.9, hunt:Math.min(pf.hunt, 0.1), research:Math.min(pf.research, 0.2)});
    const kk = Math.max(mine.length >= 3 || mysec.length <= 3 ? 1 : 0, Math.floor(cand.length * pf.spread * (opening ? 0.7 : 0.5)));
    const rushOn = !!pf.rush && G.turn > 12 && mine.length >= 8;
    if (rushOn) pf = Object.assign({}, pf, {hunt:0.6, spread:0.8, equip:0.9});
    const domin = mysec.length >= 8 && mysec.length >= 1.25*Math.max(1,...G.sec.reduce((m,s) => { if (s.owner !== null && s.owner !== p) m[s.owner] = (m[s.owner]||0)+1; return m; }, []).filter(x => x)) ;
    const explorers = new Set(cand.slice(0,kk + (rushOn ? 2 : 0) + (domin ? 2 : 0)).map(g => g.id));
    let rushers = new Set(), lab = null;
    if (rushOn){
      lab = mysec.filter(s => s.sites.some((n,i) => s.active[i] && (SITES[n].res||0) >= 2)).sort((x,y) => siteSum(G,y,"res") - siteSum(G,x,"res"))[0] || null;
      if (lab) rushers = new Set(mine.filter(g => !g.isNew && stat(G,g,"res") > 0).sort((x,y) => stat(G,y,"res") - stat(G,x,"res")).slice(0, G.turn > 20 ? 2 : 1).map(g => g.id));
    }
    let rcap = 1 + Math.floor(mine.length * pf.research * (faction(G,p)?.research ?? 1) * 0.3);
    rcap = G.turn <= 15 ? Math.min(rcap, 1) : Math.min(rcap, Math.max(2, Math.floor(mine.length*0.25)));
    for (const g of mine){
      if (g.isNew) continue;
      if (noise && G.r() < noise){ orders[g.id] = ["hide"]; continue; }
      const loc = g.loc, s = G.sec[loc];
      const enemies = here(G,loc).filter(e => e.owner !== p && visible(G,e,p) && atWar(G,p,e.owner));
      const allies = here(G,loc).filter(a => a.owner === p);
      let o = null;
      if (rushers.has(g.id) && !enemies.length){
        if (g.loc === lab.loc){ const it = AI.pickResearch(G,g,p); if (it) o = ["research", it]; }
        else o = ["move", AI.stepToward(loc,lab.loc,moveRange(g))];
        if (o){ orders[g.id] = o; continue; }
      }
      if (enemies.length && s.cops === 0){
        let bt = null, bvv = -9;
        for (const e of enemies){
          const md = strike(G,g,e).nn/3 + AI.chainGain(G,g,e,enemies), th = strike(G,e,g).nn/3;
          const v = (md+0.1)/(th+0.1) + (e.kind === "RIGHT HANDS" ? 1 : 0);
          if (v > bvv){ bt = e; bvv = v; }
        }
        if (bvv >= pf.aggr*aggrMul*(domin ? 0.7 : 1) && g.force >= 4) o = ["attack", bt.id];
        else if (g.force < 5 && s.owner === p && healAmount(G,g) >= 3) o = ["heal"];
        else if (bvv < 0.5){
          const near = mysec.filter(t => t.loc !== loc && cheb(loc,t.loc) <= 2);
          if (near.length){ const t = near.reduce((a,b) => cheb(loc,b.loc) < cheb(loc,a.loc) ? b : a); o = ["move", AI.stepToward(loc,t.loc,moveRange(g))]; }
          else o = ["hide"];
        }
      }
      if (!o && GANGS[g.kind].blind && g.force >= 4){   // Blind Shot : tir depuis un secteur adjacent, sans riposte
        let bt = null, bvv = 0;
        for (const e of TOPO.adj[loc].flatMap(l => here(G,l))){
          if (e.owner === p || !atWar(G,p,e.owner) || !visible(G,e,p) || !blindOk(G,g,e)) continue;
          const md = strike(G,g,e).nn/3 + AI.chainGain(G,g,e,here(G,e.loc).filter(x => x.owner !== p && atWar(G,p,x.owner)));
          if (md > bvv && md >= Math.max(1.5, e.force*0.25)){ bt = e; bvv = md; }
        }
        if (bt) o = ["attack", bt.id];
      }
      if (!o && g.force <= 5 && (healAmount(G,g) >= 3 || g.force <= 3)){
        if (s.owner === p && healAmount(G,g) >= 2) o = ["heal"];
        else {
          const hs = mysec.filter(t => t.sites.some((n,i) => SITES[n].hel >= 3 && t.active[i]));
          if (hs.length){ const t = hs.reduce((a,b) => cheb(loc,b.loc) < cheb(loc,a.loc) ? b : a); o = t.loc !== loc ? ["move", AI.stepToward(loc,t.loc,moveRange(g))] : ["heal"]; }
        }
      }
      if (!o && explorers.has(g.id)){
        if (s.owner !== p && s.cops === 0 && (s.owner === null || atWar(G,p,s.owner))) o = ["control"];
        else { const t = AI.pickTarget(G,g,p,pf); if (t != null && t !== loc) o = ["move", AI.stepToward(loc,t,moveRange(g))]; }
      }
      if (!o && s.owner === p){
        if ((infc[loc]||0) < 2){
          let bi = null, bvv = 0;
          for (let i=0;i<3;i++){ if (s.active[i]) continue; const n = s.sites[i];
            const supportWeight = G.mode === "accept" ? 1.5 : .5;
            const cashWeight = G.mode === "greed" ? 1.6 : 1;
            const local = district(s)?.sites;
            const synergy = local && local.includes(n) && !districtSynergy(s) &&
              s.sites.some((site,j)=>s.active[j] && local.includes(site)) ? 2 : 0;
            const v = synergy + (pf.sites[n]||0) + SITES[n].cas*cashWeight + SITES[n].sup*supportWeight -
              Math.max(0,SITES[n].resist-s.prog[i]) * 3 / Math.max(1,influenceDice(G,g));
            if (v > bvv){ bi = i; bvv = v; } }
          if (bi !== null && bvv > 0.5){ infc[loc] = (infc[loc]||0)+1; o = ["influence", bi]; }
        }
        if (!o && researchDice(G,g) > 0 && (resc[loc]||0) < 3 && rtot < rcap && G.r() < pf.research * bonus(G,p,s,"research") + 0.2){
          const it = AI.pickResearch(G,g,p);
          if (it){ resc[loc] = (resc[loc]||0)+1; rtot++; o = ["research", it]; }
        }
        if (!o){ const ex = chaosDice(G,g)/3; if (ex > 0.8 && budget[loc] >= ex*1.15){ budget[loc] -= ex*1.15; o = ["chaos"]; } }
        if (!o && G.r() < pf.equip){ const it = AI.pickEquip(G,g,p,pf,spend); if (it){ spend -= itemCost(G,g,it); o = ["equip", it]; } }
      } else if (!o){
        if (s.cops === 0) o = ["control"];
        else { const t = AI.pickTarget(G,g,p,pf); o = t != null ? ["move", AI.stepToward(loc,t,moveRange(g))] : ["hide"]; }
      }
      if (!o){
        if (G.r() < pf.spread || allies.length > 3){ const t = AI.pickTarget(G,g,p,pf); if (t != null && t !== loc) o = ["move", AI.stepToward(loc,t,moveRange(g))]; }
        if (!o){
          const ex = chaosDice(G,g)/3;
          if (s.owner === p && ex > 0.5 && (budget[loc]||0) >= ex){ o = ["chaos"]; budget[loc] -= ex; }
          else o = (s.owner === p || (s.owner !== null && !atWar(G,p,s.owner))) ? ["hide"] : ["control"];
        }
      }
      orders[g.id] = o;
    }
    if (G.dip) DIPAI.units(G,p,pf,orders,mine);
    res.gangs = orders;
    const cnt = {};
    for (const gid in orders) if (orders[gid][0] === "chaos"){ const l = G.gangs[gid].loc; cnt[l] = (cnt[l]||0)+1; }
    res.bribe = Object.keys(cnt).filter(l => cnt[l] >= 3 && G.cash[p] > 20 + 2*bribeCost(G,G.sec[l])).map(Number);
    return res;
  },
  gangScore(pf, kind, turn){
    const g = GANGS[kind]; let [wf,we,wc,wr,ws,wh] = pf.w;
    if (turn <= 15) we += 1;
    const fight = Math.max(g.com + Math.max(g.str+g.fig, g.mar), g.com + g.ran) + g.def*0.8;
    const eco = Math.max(0, 10+3+2*g.cha)/3 - g.upk;
    const ctr = g.ctr + 0.7*g.inf;
    const res = g.res * (g.tec >= 5 ? 1 : 0.4);
    const stl = g.stl*0.6 + (g.det-7)*0.2;
    const raw = wf*fight/4 + we*eco/2.5 + wc*ctr/2 + wr*res/2 + ws*stl/4 + wh*g.hel/3;
    let bonusT = 0; if (pf.techPref && turn > 12) bonusT = (g.tec-6)*0.35;
    return raw + bonusT - (g.hir + 8*g.upk)/14;
  },
  stepToward(a,b,r){ r = r||1; if (a===b) return a; let best=a, bd=TOPO.dist[a][b]; for (let n=0;n<TOPO.adj.length;n++) if (TOPO.dist[a][n] <= r && TOPO.dist[n][b] < bd){ bd = TOPO.dist[n][b]; best = n; } return best; },
  stepToward1(a,b){ if (a===b) return a; let best=a, bd=1e9; for (const n of TOPO.adj[a]) if (TOPO.dist[n][b] < bd){ bd = TOPO.dist[n][b]; best = n; } return best; },
  pickTarget(G,g,p,pf){
    let best = null, bvv = -1e9; let hunt = pf.hunt != null ? pf.hunt : 0.2;
    if (sectorCount(G,p) >= G.P.snowball_sec) hunt = Math.max(hunt, 0.7); // emballement : le dominant écrase ses voisins
    for (const s of G.sec){
      if (s.owner === p || s.cops > 0 || (s.owner !== null && !atWar(G,p,s.owner))) continue;
      const d = cheb(g.loc, s.loc); if (d > 6) continue;
      const known = G.explored[p].has(s.loc) || s.loc === g.loc;
      const dct = district(s);
      let val = dct ? (G.P.sector_income * ((dct.income ?? 1)-1)) * (G.mode === "greed" ? 4 : 2) +
        (1-(dct.hire ?? 1))*3 + (1-(dct.equip ?? 1))*pf.equip*3 +
        ((dct.research ?? 1)-1)*pf.research*4 + (dct.tolerance ?? 0)*.15 : 0;
      if (known) val += s.sites.reduce((a,n) => a+(pf.sites[n] ?? 1),0)/4;
      if (G.mode === "bigman" && TOPO.center.includes(s.loc)) val += 4;
      if (G.mode === "siege" && G.hq.includes(s.loc)) val += 4;
      if (G.mode === "elim" && s.owner !== null && s.owner === G.target[p]) val += 2;
      let v;
      if (s.owner === null) v = val + 3 - 1.4*d;
      else {
        const en = known ? here(G,s.loc).filter(e => e.owner !== p && visible(G,e,p)) : [];
        const estr = en.reduce((a,e) => a+e.force, 0)/10;
        const act = known ? s.active.filter(Boolean).length : 0;
        const left = sectorCount(G,s.owner), fin = G.alive[s.owner] && left <= 3 ? (4 - left)*1.5 : 0; // achever un rival : plus de case = éliminé
        v = val + 2.5*hunt + 0.5*act*hunt - 1.4*d - 1.0*estr/(0.3+hunt) + fin;
      }
      if (v > bvv){ best = s.loc; bvv = v; }
    }
    return best;
  },
  pickResearch(G,g,p){
    let best = null, bvv = 0;
    for (const it in ITEMS){
      const d = ITEMS[it];
      if (G.researched[p].has(it) || !canResearch(G,g,it)) continue;
      const left = d.rc - (G.rprog[p][it]||0);
      const val = (d.com + d.def + d.hel*0.8 + d.res*0.6 + d.stl*0.1 + d.inf*0.4 + d.cha*0.4 + (d.mov||0)*3 + (d.dbl ? 4 : 0) + AI.perkValue(d) + (d.typ === 5 ? 18 : 0))/Math.pow(Math.max(1,d.cos),0.5);
      const v = val/(1+Math.max(0,left)*0.3);
      if (v > bvv){ best = it; bvv = v; }
    }
    return best;
  },
  pickEquip(G,g,p,pf,spend){
    let best = null, bvv = 0;
    for (const it of G.researched[p]){
      const d = ITEMS[it]; if (!canUse(g,it)) continue;
      const cost = itemCost(G,g,it);
      if (cost > spend || cost <= 0) continue;
      const cur = g.items.filter(x => slotOf(x) === slotOf(it));
      const curv = cur.length ? AI.itemValue(g,cur[0],pf) : 0;
      const v = AI.itemValue(g,it,pf) - curv;
      if (v > 0.8 && v/Math.sqrt(cost) > bvv){ best = it; bvv = v/Math.sqrt(cost); }
    }
    return best;
  },
  // valeur des effets spéciaux d'un objet, en dés de combat équivalents
  perkValue(d){ return (d.pen ? 3 : 0) + (d.chain ? 2.5 : 0) + (d.rip ? 3 : 0) + (d.regen ? 2.5*d.regen : 0); },
  // dés supplémentaires d'un arc électrique sur les autres ennemis du secteur (pondérés : l'arc n'est pas garanti)
  chainGain(G, g, e, enemies){
    const ai = atkInfo(G,g), W = ai.w && ITEMS[ai.w]; if (!W || !W.chain) return 0;
    const others = enemies.filter(x => x.id !== e.id && !x.hide).sort((x,y) => y.force - x.force);
    return W.chain.reduce((n,_,i) => n + (others[i] ? strike(G,g,others[i],i).nn/3*0.6 : 0), 0);
  },
  itemValue(g,it,pf){
    const d = ITEMS[it], gk = GANGS[g.kind];
    if (d.typ <= 2){
      const sk = d.typ === 0 ? gk.str : d.typ === 1 ? gk.str+gk.bla : gk.ran;
      const un = Math.max(gk.str+gk.fig, gk.mar);
      return (Math.max(0, d.com+sk-un) + AI.perkValue(d))*pf.w[0] + d.stl*0.05;
    }
    return AI.perkValue(d)*pf.w[0] + (d.dbl ? 4*pf.w[0] : 0) + d.def*pf.w[0]*0.8 + d.stl*0.25*pf.w[4] + d.hel*0.9 + d.res*0.5*pf.w[3] + d.cha*0.6 + d.det*0.2 + d.inf*0.3;
  },
};
if (typeof module !== "undefined") module.exports = {AI, PROFILES};

// ===== IA — diplomatie, espionnage, dossiers =====
const DIPAI = {
  confirm(G, p, g, kind, t, od, flagged){ // règle d'espérance : une opération repérée vaut-elle le coup ?
    if (!flagged) return true;
    let w = {kill:0.7, purge:0.55, unrest:0.35, sabo:0.2}[kind] + (G.dip.dom === t.victim ? 0.2 : 0) + (atWar(G,p,t.victim) ? 0.25 : 0);
    if (strength(G,t.victim) > strength(G,p)*1.5 && !atWar(G,p,t.victim)) w *= 0.5;
    return G.r() < w;
  },
  offered(G, p, to, kind){ return G.dip.inbox.some(o => o.from === p && o.to === to && o.kind === kind); },
  diplo(G, p){
    const d = G.dip, P = G.P, tr = dtr(G,p), pf = PROFILES[(G.prof && G.prof[p]) || "balanced"], A = alive(G).filter(q => q !== p);
    const sec = q => sectorCount(G,q), me = sec(p), inc = incomeOf(G,p);
    // dossiers : un usage par tour
    const L = d.dossiers[p].filter(e => { const f = d.facts.find(x => x.id === e.fid); if (!f || G.turn - f.t > P.dossier_life){ dossierDrop(G,p,e.did); return false; } return true; });
    L.sort((x,y) => y.level - x.level);
    for (const e of L){
      const f = d.facts.find(x => x.id === e.fid);
      if (f.author === p){ dossierDrop(G,p,e.did); continue; }
      if (e.level < 1) continue;
      const sev = sevOf(f.kind), sd = (G.turn + e.did) % 3;
      if (tr.info === "reveal" && (f.victim === p || d.compat[p][f.author] < 1)){ dossierAct(G,p,e.did,"reveal"); break; }
      if (tr.info === "ransom" && G.alive[f.author] && !this.offered(G,p,f.author,"ransom")){ const r = dossierAct(G,p,e.did,"ransom",null,Math.ceil(sev*(e.level+1)*2.5)); if (r.ok || r.pending) break; if (e.level >= 2 && sd === 0){ dossierAct(G,p,e.did,"reveal"); break; } }
      if (tr.info === "sell" || (tr.info === "ransom" && e.level >= 1)){ const b = G.alive[f.victim] && f.victim !== p ? f.victim : null;
        if (b != null && sd === 1){ const r = dossierAct(G,p,e.did,"sell",b,Math.ceil(sev*(e.level+1)*2)); if (r.ok || r.pending) break; } }
      if (tr.info === "bury" && G.turn - e.t > 6){ dossierDrop(G,p,e.did); break; }
    }
    // paix
    for (const q of warList(G,p)) if ((G.turn + p) % 3 === 0 && !this.offered(G,p,q,"peace")) dipPropose(G,p,q,{kind:"peace"});
    // intégration des vassaux
    for (const v of A) if (d.master[v] === p && (G.turn + p) % 4 === 0 && G.r() < 0.35) dipPropose(G,p,v,{kind:"integrate"});
    const top = A.reduce((b,q) => (b == null || sec(q) > sec(b)) ? q : b, null);
    if ((G.turn + p) % 3 === 1){
      // vassalité des petits vers le dominant
      if (d.dom != null && d.dom !== p && me > 0 && me < sec(d.dom)*0.4 && d.rel[p][d.dom] === "peace" && G.r() < (1-tr.treach)*0.5 && !this.offered(G,p,d.dom,"vassal")) dipPropose(G,p,d.dom,{kind:"vassal"});
      // le dominant exige la soumission d'un petit voisin
      if (d.dom === p) for (const q of A) if (sec(q) > 0 && sec(q) < me*0.5 && d.rel[p][q] === "peace" && contacts(G,p,q) > 0 && G.r() < 0.12*tr.greed && !this.offered(G,p,q,"demandvassal")){ dipPropose(G,p,q,{kind:"demandvassal"}); break; }
      // alliances : entre moyens, ou entre voisins compatibles
      for (const q of A) if (d.rel[p][q] === "peace" && d.compat[p][q] >= P.ally_min - 1 && allyList(G,p).length < 2 && G.r() < 0.4*tr.loy + (d.dom != null && q !== d.dom && p !== d.dom ? 0.25 : 0) && !this.offered(G,p,q,"ally")){ dipPropose(G,p,q,{kind:"ally"}); break; }
      // racket diplomatique
      for (const q of A) if (d.rel[p][q] === "peace" && strength(G,p) >= strength(G,q)*1.6 && contacts(G,p,q) > 0 && G.r() < 0.10*tr.greed && !this.offered(G,p,q,"extort")){ dipPropose(G,p,q,{kind:"extort", amt:1+Math.floor(incomeOf(G,q)/5), turns:8}); break; }
    }
    // ventes et achats de territoires
    if ((G.turn + p) % 4 === 2){
      if (G.cash[p] < 8){
        const mine = G.sec.filter(s => s.owner === p && s.loc !== G.hq[p] && !gl(G).some(g => g.owner === p && g.loc === s.loc)).sort((a,b) => dipValue(G,a) - dipValue(G,b));
        const buyers = A.filter(q => d.rel[p][q] === "peace" || d.rel[p][q] === "ally").sort((a,b) => G.cash[b] - G.cash[a]);
        if (mine.length && buyers.length && G.r() < 0.5*tr.greed) dipPropose(G,p,buyers[0],{kind:"sell", loc:mine[0].loc, price:Math.floor(dipValue(G,mine[0])*0.95)});
      } else if (G.cash[p] > 60 && G.r() < 0.12*tr.greed){
        const t = G.sec.filter(s => s.owner != null && s.owner !== p && d.rel[p][s.owner] === "peace" && s.loc !== G.hq[s.owner] && TOPO.adj[s.loc].some(m => G.sec[m].owner === p));
        if (t.length){ const s = t[Math.floor(G.r()*t.length)]; dipPropose(G,p,s.owner,{kind:"buy", loc:s.loc, price:Math.ceil(dipValue(G,s)*1.4)}); }
      }
    }
    // déclaration de guerre
    const dominant = me >= 8 && A.every(q => me >= 1.25*sec(q));
    const rushOn = !!pf.rush && G.turn > 12 && gangCount(G,p) >= 8;
    const wmax = P.war_max + (dominant ? 1 : 0);
    if (warList(G,p).length < wmax && G.r() < (dominant ? 0.5 : 0.12*pf.aggr*(G.turn > 12 ? 1.5 : 0.6))*P.war_rate){
      let best = null, bs = 2.0;
      for (const q of A){
        const r = d.rel[p][q]; if (r === "war" || r === "vassal") continue;
        const c = contacts(G,p,q) + contacts(G,q,p); if (!c && G.target?.[p] !== q) continue;
        let s = clampN(-streetCred(G,q)*0.25,-1,1) + (hasCb(G,p,q) ? 2.2 : 0) - d.compat[p][q]*0.35 + Math.min(c,4)*0.35 + (me+1)/(sec(q)+1)*0.4 - (sec(q)/(me+1))*0.3;
        if (d.dom === q && d.dom !== p && sec(p) >= sec(q)*P.coal_mid) s += 1.8;
        if (G.target?.[p] === q) s += 2;
        if (dominant) s += 1.5 - Math.min(2, sec(q)/Math.max(1,me)*3); // écraser le plus faible d'abord
        s += clampN((G.cash[q]-G.cash[p])/60, -0.5, 1.2)*(0.5+tr.greed); // les riches pacifiques attirent les convoitises
        if (r === "ally") s = tr.treach > 0.5 && G.r() < 0.1 ? s - 1 : -9;
        s += (G.r()-0.5)*0.8;
        if (s > bs){ bs = s; best = q; }
      }
      if (best != null) declareWar(G,p,best,"");
    }
  },
  units(G, p, pf, orders, mine){
    const d = G.dip, P = G.P, tr = dtr(G,p), A = alive(G).filter(q => q !== p);
    const hostile = q => d.rel[p][q] !== "ally" && d.rel[p][q] !== "vassal" && (atWar(G,p,q) || d.dom === q || d.compat[p][q] < 1 || hasCb(G,p,q));
    const med = A.map(q => strength(G,q)).sort((x,y) => x-y)[Math.floor(A.length/2)] || 0;
    const targets = G.cash[p] < 25 || mine.length < 5 ? [] : A.filter(q => hostile(q) && (atWar(G,p,q) || d.dom === q || strength(G,q) >= med));
    const slots = Math.round((Math.round(tr.spy*1.3) + (tr.spy >= 0.9 && mine.length >= 8 ? 1 : 0))*(P.spy_mult ?? 1));
    const cands = mine.filter(g => !g.isNew && g.id in G.gangs && stat(G,g,"stl") >= P.op_min_stl && !(g.spent && g.opT != null && G.turn - g.opT < 99) && !g.contract && !g.away).sort((a,b) => stat(G,b,"stl") - stat(G,a,"stl"));
    let used = 0;
    if (targets.length && tr.spy >= 0.4 && !mine.some(x => x.contract) && G.cash[p] >= 35){
      const ag = cands.find(x => !x.contract && !x.away);
      const vq = targets.find(q => atWar(G,p,q)) ?? (d.dom != null && targets.includes(d.dom) ? d.dom : null);
      if (ag && vq != null){
        const L = contractList(G, vq).map(x => ({x, q: contractQuote(G, ag, x.gid, 6)})).filter(y => y.q && y.q.prob >= 0.3 && y.q.cost + 15 <= G.cash[p]).sort((u,v) => v.q.prob*v.x.power - u.q.prob*u.x.power)[0];
        if (L) contractSign(G, p, ag.id, L.x.gid, 6);
      }
    }
    if (targets.length) for (const g of cands){
      if (used >= slots) break;
      const loc = g.loc, s = G.sec[loc];
      if (s.owner != null && s.owner !== p && targets.includes(s.owner)){
        const foes = here(G,loc).filter(x => x.owner === s.owner);
        let o = null;
        const pick = k => { const oo = ["op",k]; return opCheck(G,g,oo) ? oo : null; };
        if (!o && tr.spy >= 0.3 && [...G.researched[s.owner]].some(it => ITEMS[it].rc > 0 && !G.researched[p].has(it)) && G.r() < 0.8) o = pick("purge");
        if (!o && atWar(G,p,s.owner)) o = pick("unrest");
        if (!o) o = pick("sabo");
        if (o){ orders[g.id] = o; used++; continue; }
      }
      if (s.owner === p || s.owner == null || !targets.includes(s.owner)){
        const tsec = G.sec.filter(x => x.owner != null && targets.includes(x.owner) && cheb(loc,x.loc) <= 6).sort((a,b) => cheb(loc,a.loc) - cheb(loc,b.loc))[0];
        if (tsec && (orders[g.id] == null || orders[g.id][0] === "hide" || orders[g.id][0] === "control")){ orders[g.id] = ["move", AI.stepToward(loc,tsec.loc,moveRange(g))]; used++; }
      }
    }
    // contre-espionnage / enquête
    const free = mine.filter(g => !g.isNew && g.id in G.gangs && stat(G,g,"det") >= 7 && (!orders[g.id] || ["hide","control","heal","chaos"].includes(orders[g.id][0]))).sort((a,b) => stat(G,b,"det") - stat(G,a,"det"));
    const hit = d.facts.filter(f => f.victim === p && !f.exposed && G.turn - f.t <= 8);
    if (free.length){
      if (hit.length && G.r() < 0.7) orders[free[0].id] = ["investigate", p];
      else if (tr.spy >= 0.3 && free.length > 1 && G.r() < 0.25 + 0.4*tr.spy){
        const rec = d.suspLog.filter(x => x.victim === p && G.turn - x.t <= 12).map(x => x.sus);
        const q = rec.length ? rec[rec.length-1] : (d.dom != null && d.dom !== p ? d.dom : null);
        if (q != null && G.alive[q]) orders[free[0].id] = ["investigate", q];
      }
    }
  },
};
