"""Pure offline SVG -> PNG build. pip install resvg-py==0.5.0 (build tool only)."""
import sys
from pathlib import Path
import resvg_py

folder = Path(sys.argv[1])
for source in folder.glob('*-master.svg'):
    source.with_suffix('.png').write_bytes(resvg_py.svg_to_bytes(svg_string=source.read_text(encoding='utf-8'), background='white'))
    print(source.stem)
