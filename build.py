"""Old entry point, kept so `python3 build.py` still works.
The real build is build.mjs (Node): Journey cards from data/journey.json -> index.html,
then bn/index.html and sitemap.xml. Vercel runs it on every deploy."""
import subprocess, pathlib, sys
sys.exit(subprocess.call(['node', str(pathlib.Path(__file__).parent / 'build.mjs')]))
