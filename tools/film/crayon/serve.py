"""Petit serveur local pour le film crayon (bibliothèque standard uniquement).

- GET  : sert le dossier tools/film (film.html, polices de v3/fonts, etc.)
- POST /save?name=fichier.mp4 : écrit le corps de la requête dans « Claude outputs/film-crayon/ »
  (dossier jamais commité). N'écoute que sur 127.0.0.1.

Usage : python tools/film/crayon/serve.py [port]
"""
import http.server
import os
import re
import sys
from urllib.parse import urlparse, parse_qs

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE_FILM = os.path.dirname(ICI)                                   # tools/film
DEPOT = os.path.dirname(os.path.dirname(RACINE_FILM))                # le dépôt 30years
SORTIE = os.path.join(DEPOT, 'Claude outputs', 'film-crayon')


class Gestionnaire(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=RACINE_FILM, **kw)

    def translate_path(self, path):
        # /out/<fichier> : relire une vidéo exportée (pour vérifier la lecture)
        chemin = urlparse(path).path
        if chemin.startswith('/out/'):
            nom = os.path.basename(chemin[5:])
            return os.path.join(SORTIE, nom)
        return super().translate_path(path)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_POST(self):
        url = urlparse(self.path)
        if url.path != '/save':
            self.send_error(404)
            return
        nom = parse_qs(url.query).get('name', [''])[0]
        if not re.fullmatch(r'[\w.-]{1,80}', nom) or nom.startswith('.'):
            self.send_error(400, 'nom de fichier invalide')
            return
        taille = int(self.headers.get('Content-Length', '0'))
        os.makedirs(SORTIE, exist_ok=True)
        chemin = os.path.join(SORTIE, nom)
        reste = taille
        with open(chemin, 'wb') as f:
            while reste > 0:
                bloc = self.rfile.read(min(reste, 1 << 20))
                if not bloc:
                    break
                f.write(bloc)
                reste -= len(bloc)
        self.send_response(200)
        self.send_header('Content-Type', 'text/plain; charset=utf-8')
        self.end_headers()
        self.wfile.write(f'ok {chemin} ({taille} octets)'.encode('utf-8'))


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8792
    print(f'Film crayon : http://127.0.0.1:{port}/crayon/film.html  (sorties : {SORTIE})', flush=True)
    http.server.ThreadingHTTPServer(('127.0.0.1', port), Gestionnaire).serve_forever()
