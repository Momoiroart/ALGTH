"""Compress and inspect the existing authored Beacon island; never generates scenery."""
import argparse,subprocess
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--gltfpack',type=Path,required=True);args=p.parse_args()
platform=Path(__file__).resolve().parents[3];folder=platform/'art/island-world-r12'
subprocess.run([str(args.gltfpack),'-i',str(folder/'beacon-raw.glb'),'-o',str(folder/'beacon-packed.glb'),
 '-cc','-si','0.75','-se','0.004','-sp','-vn','10','-kn','-r',str(folder/'beacon-pack-report.json')],check=True)
subprocess.run(['node',str(platform/'scripts/art/journey/unpack.mjs'),str(folder/'beacon-packed.glb'),str(folder/'beacon-inspect.glb')],check=True)
