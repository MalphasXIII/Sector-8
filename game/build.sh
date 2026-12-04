#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
python3 - <<'P'
from pathlib import Path
t=''.join(Path('ui',n).read_text() for n in Path('ui/ORDER').read_text().split())   # modules de l'interface, dans l'ordre de ORDER
d=open('data.min.json').read()
import base64
import json
from pathlib import Path

faces = [("Barlow","barlow",400),("Barlow","barlow",600),
         ("Barlow Condensed","barlow-condensed",600),
         ("IBM Plex Mono","ibm-plex-mono",400),("IBM Plex Mono","ibm-plex-mono",600)]
fonts = []
for family, filename, weight in faces:
    encoded = base64.b64encode(Path(f'fonts/{filename}-{weight}.woff2').read_bytes()).decode()
    fonts.append(f'@font-face{{font-family:"{family}";font-weight:{weight};font-display:swap;'
                 f'src:url(data:font/woff2;base64,{encoded}) format("woff2")}}')
t = t.replace('/*FONTS*/','\n'.join(fonts))
D=json.loads(d)
N=json.load(open('names.json'))
D['gangs']={N[k]:v for k,v in D['gangs'].items()}
data="const GANGS="+json.dumps(D['gangs'],separators=(',',':'))+";\nconst ITEMS="+json.dumps(D['items'],separators=(',',':'))+";\nconst SITES="+json.dumps(D['sites'],separators=(',',':'))+";"
eng=open('engine.js').read().replace('if (typeof module','//')+'\n'+open('diplo.js').read()+'\n'+open('bios.js').read()+'\n'+open('tips.js').read()
t=t.replace('/*DATA*/',data).replace('/*ENGINE*/',eng).replace('/*AI*/',open('ai.js').read().replace('if (typeof module','//'))
import os
t=t.replace('/*ASSETS*/',open('assets.js').read() if os.path.exists('assets.js') else '')
t=t.replace('RIGHT HANDS',N['RIGHT HANDS'])
open('index.html','w').write(t)
print(len(t))
P
