"""Run with Blender -b -t 4 --python tools/blender/plants/build.py -- [species...]."""
import importlib
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
species=(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or ['monstera','pothos','hearts','spider','snake','cactus','pots']
for name in species:
    importlib.import_module(name).build()
