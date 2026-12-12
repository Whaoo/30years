# Sous la banquise en un seul fichier (three.js et les scripts recopiés dans la page), pour une page d'essai hors du site :
#   python3 tools/abysses/unique.py preview-local/abysses-artifact/index.html
import re, sys, os
base = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'jeux')
src = open(os.path.join(base, 'abysses.html'), encoding='utf-8').read()
title = re.search(r'<title>.*?</title>', src, re.S).group(0)
font = re.search(r'<link rel="stylesheet"[^>]*>', src).group(0)
style = re.search(r'<style>(.*?)</style>', src, re.S).group(1)
body = re.search(r'<body[^>]*>(.*)</body>', src, re.S).group(1)
def inline(m):
    code = open(os.path.join(base, m.group(1)), encoding='utf-8').read()
    assert '</script' not in code, m.group(1)
    return '<script>\n' + code.replace('window.parent !== window', 'false') + '\n</script>'
body = re.sub(r'<script src="([^"]+)"></script>', inline, body)
out = title + '\n' + font + '\n<style>\n  :root { color-scheme: dark; }\n' + style + '</style>\n' + body
os.makedirs(os.path.dirname(sys.argv[1]), exist_ok=True)
open(sys.argv[1], 'w', encoding='utf-8').write(out)
print(sys.argv[1], len(out), 'octets,', body.count('<script>'), 'scripts')
