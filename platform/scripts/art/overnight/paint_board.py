"""Clear only the geometry-selected English sign triangles in the station atlas."""
import json,sys
from pathlib import Path
from PIL import Image,ImageDraw
im=Image.open(sys.argv[1]).convert('RGBA');draw=ImageDraw.Draw(im)
for polygon in json.loads(Path(sys.argv[2]).read_text()):
 draw.polygon([(u*im.width,v*im.height) for u,v in polygon],fill='#33435d')
im.save(sys.argv[3])
