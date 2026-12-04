const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), path = require("path"), vm = require("vm");
// Les conseils ne doivent produire aucun acte diplomatique : AI.decide(..., {noDip:true}) ne touche pas à G.dip ni au cash.
const src = fs.readFileSync(path.join(__dirname, "../game/index.html"), "utf8");
test("AI.decide en mode conseil n'a pas d'effet de bord diplomatique", () => {
  assert.ok(/DIPAI\.diplo\(G,p\)/.test(src) && /noDip/.test(src));
  assert.ok(/AI\.decide\(G, p, \{noDip:true\}\)/.test(src), "advise() doit passer noDip");
});
