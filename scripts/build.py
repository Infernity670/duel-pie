"""Build a public offline HTML by default. Use --local for private artwork."""
import argparse
import base64
import json
from pathlib import Path
import re
import zipfile

root = Path(__file__).resolve().parents[1]
out = root / 'dist'
out.mkdir(exist_ok=True)
parser = argparse.ArgumentParser()
parser.add_argument('--local', action='store_true', help='include local artwork and create an importable ZIP')
args = parser.parse_args()

def read(name):
    return (root / name).read_text('utf-8-sig')

def uri(name, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode((root / name).read_bytes()).decode()

catalog = json.loads(read('catalog.json'))
paths = sorted({entry['image'] for entry in catalog['entries']})
assert all(re.fullmatch(r'art/[\w.-]+\.(webp|jpg|svg)', p) for p in paths)
html = read('index.html').replace('<link rel="stylesheet" href="style.css">', '<style>'+read('style.css')+'</style>')
html = html.replace('href="favicon.svg"', 'href="'+uri('favicon.svg','image/svg+xml')+'"')
pattern = r'<script defer src="([^"]+)"></script>'
scripts = re.findall(pattern, html)
assert scripts[-1]=='app.js'
html = re.sub(pattern, '', html)
name = 'duel-pie-V1' + ('-local' if args.local else '')
if args.local:
    for path in paths:
        if not (root/path).is_file():
            raise SystemExit('Missing '+path)
    with zipfile.ZipFile(out/'duel-pie-art-V1.zip','w',compression=zipfile.ZIP_STORED) as z:
        for path in paths:
            z.write(root/path,path)

with (out/(name+'.html')).open('w',encoding='utf8') as f:
    f.write(html.split('</body>')[0])
    if args.local:
        types={'.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml'}
        f.write('<script>globalThis.DuelAssets=')
        json.dump({p:uri(p,types[Path(p).suffix]) for p in paths},f,separators=(',',':'))
        f.write(';</script>\n')
    for script in scripts:
        content=read(script)
        if script=='export-font.js':
            content=content.replace('fonts/export.woff2',uri('fonts/export.woff2','font/woff2'))
        f.write('<script>'+content.replace('</script','<\\/script')+'</script>\n')
    notices='\n'.join(read(n) for n in ['LICENSE','NOTICE.md','fonts/LICENSE.txt','fflate-LICENSE.txt'])
    f.write('<!--\n'+notices.replace('--','—')+'\n--></body></html>')
print('Built',name+'.html')
