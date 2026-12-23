from pathlib import Path
import json, zipfile, re

root = Path(__file__).resolve().parent
dist = root / 'dist'
dist.mkdir(exist_ok=True)
src = root / 'src'
css = (src / 'style.css').read_text(encoding='utf-8')
# The host provides the variables. Hard-coded fallback colours are only useful in standalone testing.
css = re.sub(r'var\((--nt-[\w-]+),#[0-9a-fA-F]+\)', r'var(\1)', css)
css = re.sub(r'var\(--nt-card-edge,0 [^)]+\)', 'var(--nt-card-edge)', css)
core = (src / 'core.js').read_text(encoding='utf-8')
for name, source, klass in [('index.html','main.js','app'), ('edit.html','dialog.js','dialog')]:
    js = core + '\n' + (src / source).read_text(encoding='utf-8')
    assert '</script>' not in js.lower()
    html = f'<!doctype html><html lang="zh"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}</style></head><body><main class="{klass}" id="app"></main><script>{js}</script></body></html>'
    (dist / name).write_text(html, encoding='utf-8')

manifest = json.loads((root / 'plugin.json').read_text(encoding='utf-8'))
files = ['plugin.json','icon.svg','README.md','README.en.md','LICENSE','index.html','edit.html'] + manifest.get('screenshots', [])
target = dist / 'plugin.zip'
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for name in files:
        p = (dist if name.endswith('.html') else root) / name
        z.write(p, name)
with zipfile.ZipFile(target) as z:
    assert z.testzip() is None
    assert set(z.namelist()) == set(files)
print(target, target.stat().st_size, 'bytes')
