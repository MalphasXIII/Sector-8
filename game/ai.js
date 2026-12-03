// ===== IA — port des 7 profils heuristiques =====
const PROFILES = {
  greedy:    {label:"Spéculateur", hunt:0.1, w:[0.7,1.6,0.6,0.3,0.4,0.2], aggr:1.4, spread:0.6, research:0.3, equip:0.5, risk:-4, sites:{"CASINO":8,"CORPORATE TOWERS":7,"ARENA":6,"OFFICES":4,"MASS MEDIA STATION":5}},
  raider:    {label:"Pillard", hunt:1.0, w:[1.6,0.6,0.6,0.2,0.2,0.3], aggr:0.7, spread:0.7, research:0.2, equip:1.0, sites:{"FACTORY":6,"HOSPITAL":6,"CASINO":4,"GYM":4,"TEMPLE":3}},
  economist: {label:"Comptable", hunt:0.1, w:[0.5,1.8,0.6,0.3,0.3,0.2], aggr:1.6, spread:0.6, research:0.2, equip:0.4, sites:{"CASINO":8,"CORPORATE TOWERS":7,"ARENA":6,"OFFICES":4,"MASS MEDIA STATION":5,"HOSPITAL":3}},
  scientist: {label:"Technocrate", hunt:0.2, w:[0.6,0.8,0.5,1.6,0.3,0.2], aggr:1.3, spread:0.5, research:1.0, equip:1.0, sites:{"RESEARCH LAB":9,"SCIENCE CENTER":7,"FACTORY":5,"CASINO":4,"HOSPITAL":3}},
  stealth:   {label:"Ombre", hunt:0.4, w:[0.6,0.8,0.6,0.3,1.6,0.2], aggr:1.1, spread:0.6, research:0.4, equip:0.5, sites:{"BACK ALLEY NETWORK":8,"CASINO":5,"HOUSING":4,"BAR/DANCE CLUB":4,"HOSPITAL":3}},
  balanced:  {label:"Opportuniste", hunt:0.3, w:[1.0,1.0,0.6,0.5,0.4,0.3], aggr:1.0, spread:0.6, research:0.5, equip:0.8, sites:{"CASINO":6,"HOSPITAL":5,"FACTORY":4,"TEMPLE":4,"CORPORATE TOWERS":5,"RESEARCH LAB":4}},
  turtle:    {label:"Retranché", hunt:0.05, w:[0.8,1.0,0.5,0.3,0.4,1.2], aggr:1.5, spread:0.35, research:0.3, equip:0.8, sites:{"HOSPITAL":9,"TEMPLE":8,"CLINIC":5,"CASINO":5,"CONDOS":4,"CORPORATE TOWERS":4}},
};

const AI = {
  decide(G, p){
    const pf = PROFILES[(G.prof && G.prof[p]) || "balanced"];
    const diff = G.diff;
    const noise = [0.35, 0.15, 0, 0][diff] || 0;
    const aggrMul = diff === 3 ? 0.85 : 1;
    const P = G.P;
    const mine = gl(G).filter(g => g.owner === p);
    const mysec = G.sec.filter(s => s.owner === p);
    const orders = {}, res = {};
    const upk = mine.reduce((a,g) => a + GANGS[g.kind].upk, 0);
    const flow = Math.max(0, upk - mysec.length);
    const scores = G.queue[p].map(k => AI.gangScore(pf, k, G.turn));
    let best = 0; for (let i=1;i<3;i++) if (scores[i] > scores[best]) best = i;
    const k = G.queue[p][best], hir = GANGS[k].hir;
    if (mysec.length && scores[best] > 0.3 && G.cash[p] - hir >= 2*flow && mine.length < P.max_gangs){
      const cand = mysec.filter(s => s.sites.some((n,i) => SITES[n].hel >= 3 && s.active[i]) && countOwner(G,s.loc,p) < P.max_per_sector);
      const pool = (cand.length ? cand : mysec).filter(s => countOwner(G,s.loc,p) < P.max_per_sector);
      if (pool.length) res.hire = [best, pick(G, pool).loc];
    } else {
      let worst = 0; for (let i=1;i<3;i++) if (scores[i] < scores[worst]) worst = i;
      if (scores[worst] < 0) res.dismiss = worst;
    }
    const budget = {};
    for (const s of mysec) budget[s.loc] = tol(G,s) + (pf.risk != null ? pf.risk : 3) * -1;
    mine.sort((a,b) => a.force - b.force);
    let rtot = 0, infc = {}, resc = {};
    const cand = mine.filter(g => !g.isNew && g.force >= 6).sort((a,b) => (b.force+2*stat(G,b,"ctr")) - (a.force+2*stat(G,a,"ctr")));
    const kk = Math.max(mine.length >= 3 ? 1 : 0, Math.floor(cand.length * pf.spread * 0.5));
    const explorers = new Set(cand.slice(0,kk).map(g => g.id));
    const rcap = 1 + Math.floor(mine.length * pf.research * 0.3);
    for (const g of mine){
      if (g.isNew) continue;
      if (noise && G.r() < noise){ orders[g.id] = ["hide"]; continue; }
      const loc = g.loc, s = G.sec[loc];
      const enemies = here(G,loc).filter(e => e.owner !== p && visible(G,e,p));
      const allies = here(G,loc).filter(a => a.owner === p);
      let o = null;
      if (enemies.length && s.cops === 0){
        let bt = null, bvv = -9;
        for (const e of enemies){
          const md = Math.max(0, atk(G,g)+g.force-stat(G,e,"def"))/3, th = Math.max(0, atk(G,e)+e.force-stat(G,g,"def"))/3;
          const v = (md+0.1)/(th+0.1) + (e.kind === "RIGHT HANDS" ? 1 : 0);
          if (v > bvv){ bt = e; bvv = v; }
        }
        if (bvv >= pf.aggr*aggrMul && g.force >= 4) o = ["attack", bt.id];
        else if (g.force < 5 && s.owner === p && stat(G,g,"hel") >= 2) o = ["heal"];
        else if (bvv < 0.5){
          const near = mysec.filter(t => t.loc !== loc && cheb(loc,t.loc) <= 2);
          if (near.length){ const t = near.reduce((a,b) => cheb(loc,b.loc) < cheb(loc,a.loc) ? b : a); o = ["move", AI.stepToward(loc,t.loc)]; }
          else o = ["hide"];
        }
      }
      if (!o && g.force <= 5 && (stat(G,g,"hel") >= 2 || g.force <= 3)){
        if (s.owner === p && stat(G,g,"hel") >= 1) o = ["heal"];
        else {
          const hs = mysec.filter(t => t.sites.some((n,i) => SITES[n].hel >= 3 && t.active[i]));
          if (hs.length){ const t = hs.reduce((a,b) => cheb(loc,b.loc) < cheb(loc,a.loc) ? b : a); o = t.loc !== loc ? ["move", AI.stepToward(loc,t.loc)] : ["heal"]; }
        }
      }
      if (!o && explorers.has(g.id)){
        if (s.owner !== p && s.cops === 0) o = ["control"];
        else { const t = AI.pickTarget(G,g,p,pf); if (t != null && t !== loc) o = ["move", AI.stepToward(loc,t)]; }
      }
      if (!o && s.owner === p){
        if ((infc[loc]||0) < 2){
          let bi = null, bvv = 0;
          for (let i=0;i<3;i++){ if (s.active[i]) continue; const n = s.sites[i];
            let v = (pf.sites[n]||0) + SITES[n].cas + SITES[n].sup*0.5 - Math.max(0, SITES[n].resist - s.prog[i])*0.35;
            if (v > bvv){ bi = i; bvv = v; } }
          if (bi !== null && bvv > 0.5){ infc[loc] = (infc[loc]||0)+1; o = ["influence", bi]; }
        }
        if (!o && stat(G,g,"res") > 0 && (resc[loc]||0) < 3 && rtot < rcap && G.r() < pf.research+0.2){
          const it = AI.pickResearch(G,g,p);
          if (it){ resc[loc] = (resc[loc]||0)+1; rtot++; o = ["research", it]; }
        }
        if (!o){ const ex = chaosDice(G,g)/3; if (ex > 0.8 && budget[loc] >= ex*1.15){ budget[loc] -= ex*1.15; o = ["chaos"]; } }
        if (!o && G.r() < pf.equip){ const it = AI.pickEquip(G,g,p,pf); if (it) o = ["equip", it]; }
      } else if (!o){
        if (s.cops === 0) o = ["control"];
        else { const t = AI.pickTarget(G,g,p,pf); o = t != null ? ["move", AI.stepToward(loc,t)] : ["hide"]; }
      }
      if (!o){
        if (G.r() < pf.spread || allies.length > 3){ const t = AI.pickTarget(G,g,p,pf); if (t != null && t !== loc) o = ["move", AI.stepToward(loc,t)]; }
        if (!o){
          const ex = chaosDice(G,g)/3;
          if (s.owner === p && ex > 0.5 && (budget[loc]||0) >= ex){ o = ["chaos"]; budget[loc] -= ex; }
          else o = s.owner === p ? ["hide"] : ["control"];
        }
      }
      orders[g.id] = o;
    }
    res.gangs = orders;
    const cnt = {};
    for (const gid in orders) if (orders[gid][0] === "chaos"){ const l = G.gangs[gid].loc; cnt[l] = (cnt[l]||0)+1; }
    res.bribe = Object.keys(cnt).filter(l => cnt[l] >= 3 && G.cash[p] > 20).map(Number);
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
    return raw - (g.hir + 8*g.upk)/14;
  },
  stepToward(a,b){ if (a===b) return a; let best=a, bd=1e9; for (const n of TOPO.adj[a]) if (TOPO.dist[n][b] < bd){ bd = TOPO.dist[n][b]; best = n; } return best; },
  pickTarget(G,g,p,pf){
    let best = null, bvv = -1e9; const hunt = pf.hunt != null ? pf.hunt : 0.2;
    for (const s of G.sec){
      if (s.owner === p || s.cops > 0) continue;
      const d = cheb(g.loc, s.loc); if (d > 6) continue;
      const val = s.sites.reduce((a,n) => a + (pf.sites[n] != null ? pf.sites[n] : 1), 0)/4;
      let v;
      if (s.owner === null) v = val + 3 - 1.4*d;
      else {
        const en = here(G,s.loc).filter(e => e.owner !== p);
        const estr = en.reduce((a,e) => a+e.force, 0)/10;
        const act = s.active.filter(Boolean).length;
        v = val + 2.5*hunt + 0.5*act*hunt - 1.4*d - 1.0*estr/(0.3+hunt);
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
      const val = (d.com + d.def + d.hel*0.8 + d.res*0.6 + d.stl*0.1 + d.inf*0.4 + d.cha*0.4)/Math.pow(Math.max(1,d.cos),0.5);
      const v = val/(1+Math.max(0,left)*0.3);
      if (v > bvv){ best = it; bvv = v; }
    }
    return best;
  },
  pickEquip(G,g,p,pf){
    const s = G.sec[g.loc], disc = s.owner === p ? siteSum(G,s,"ed") : 0;
    const have = new Set(g.items.map(slotOf));
    let best = null, bvv = 0; const spend = G.cash[p] - 6;
    for (const it of G.researched[p]){
      const d = ITEMS[it]; if (!canUse(g,it)) continue;
      const cost = Math.floor(d.cos*(100-disc)/100);
      if (cost > spend || cost <= 0) continue;
      const cur = g.items.filter(x => slotOf(x) === slotOf(it));
      const curv = cur.length ? AI.itemValue(g,cur[0],pf) : 0;
      const v = AI.itemValue(g,it,pf) - curv;
      if (v > 0.8 && v/Math.sqrt(cost) > bvv){ best = it; bvv = v/Math.sqrt(cost); }
    }
    return best;
  },
  itemValue(g,it,pf){
    const d = ITEMS[it], gk = GANGS[g.kind];
    if (d.typ <= 2){
      const sk = d.typ === 0 ? gk.str : d.typ === 1 ? gk.str+gk.bla : gk.ran;
      const un = Math.max(gk.str+gk.fig, gk.mar);
      return Math.max(0, d.com+sk-un)*pf.w[0] + d.stl*0.05;
    }
    return d.def*pf.w[0]*0.8 + d.stl*0.25*pf.w[4] + d.hel*0.9 + d.res*0.5*pf.w[3] + d.cha*0.6 + d.det*0.2 + d.inf*0.3;
  },
};
if (typeof module !== "undefined") module.exports = {AI, PROFILES};
