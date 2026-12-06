#!/usr/bin/env python3
"""Installe les dépendances Python de Sector 8 dans un environnement virtuel (.venv).

Usage : python3 install.py [--no-browser] [--no-venv]
  --no-browser  ne télécharge pas Chromium pour Playwright (tests navigateur désactivés)
  --no-venv     installe dans l'interpréteur courant
Le jeu (game/index.html) fonctionne sans rien installer ; ceci sert aux outils d'assets et aux tests.
"""
import argparse, os, subprocess, sys, venv
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REQ = ROOT / "requirements.txt"

def run(cmd):
    print("  $", " ".join(map(str, cmd)), flush=True)
    subprocess.run(list(map(str, cmd)), check=True)

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--no-browser", action="store_true"); ap.add_argument("--no-venv", action="store_true")
    a = ap.parse_args()
    if sys.version_info < (3, 9): sys.exit("Python 3.9 ou plus récent requis (trouvé %d.%d)." % sys.version_info[:2])
    py = Path(sys.executable)
    if not a.no_venv:
        vdir = ROOT / ".venv"
        if not vdir.exists():
            print("Création de l'environnement virtuel…"); venv.EnvBuilder(with_pip=True).create(vdir)
        py = vdir / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    print("Installation des paquets…")
    try:
        run([py, "-m", "pip", "install", "--upgrade", "pip"])
        run([py, "-m", "pip", "install", "-r", REQ])
    except subprocess.CalledProcessError:
        sys.exit("Échec de pip. Sous Debian/Ubuntu : sudo apt install python3-venv, puis relancez.")
    if not a.no_browser:
        print("Téléchargement de Chromium pour Playwright…")
        try: run([py, "-m", "playwright", "install", "chromium"])
        except subprocess.CalledProcessError: print("Chromium n'a pas pu être installé ; les tests navigateur ne tourneront pas (relancez, ou définissez SECTOR_CHROMIUM).")
    print("Vérification…")
    run([py, "-c", "import PIL, numpy, scipy, playwright; print('Imports OK')"])
    act = r".venv\Scripts\activate" if os.name == "nt" else "source .venv/bin/activate"
    print(f"\nTerminé. {'' if a.no_venv else 'Activez l’environnement : ' + act}\nTests : python tests/browser_smoke.py · Assets : python tools/process_assets.py --help")

if __name__ == "__main__": main()
