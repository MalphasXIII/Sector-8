#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
python3 - <<'P'
t=open('ui.html').read()
d=open('data.min.json').read()
import json
D=json.loads(d)
N=json.load(open('names.json'))
D['gangs']={N[k]:v for k,v in D['gangs'].items()}
data="const GANGS="+json.dumps(D['gangs'],separators=(',',':'))+";\nconst ITEMS="+json.dumps(D['items'],separators=(',',':'))+";\nconst SITES="+json.dumps(D['sites'],separators=(',',':'))+";"
t=t.replace('/*DATA*/',data).replace('/*ENGINE*/',open('engine.js').read().replace('if (typeof module','//').replace('//  !== "undefined") module.exports','')).replace('/*AI*/',open('ai.js').read().replace('if (typeof module','//'))
import os
t=t.replace('/*ASSETS*/',open('assets.js').read() if os.path.exists('assets.js') else '')
t=t.replace('RIGHT HANDS',N['RIGHT HANDS'])
open('index.html','w').write(t)
print(len(t))
P
