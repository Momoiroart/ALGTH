"""Compress and inspect the existing authored Meadow; never generates scenery."""
import argparse,subprocess
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--gltfpack',type=Path,required=True);args=p.parse_args()
platform=Path(__file__).resolve().parents[3];folder=platform/'art/island-world-r12'
subprocess.run([str(args.gltfpack),'-i',str(folder/'posn-meadow-raw.glb'),'-o',str(folder/'posn-meadow-packed.glb'),
 '-cc','-si','0.69','-se','0.003','-sp','-vn','10','-kn','-r',str(folder/'posn-meadow-pack-report.json')],check=True)
subprocess.run(['node',str(platform/'scripts/art/journey/unpack.mjs'),str(folder/'posn-meadow-packed.glb'),str(folder/'posn-meadow-inspect.glb')],check=True)
subprocess.run(['node',str(Path(__file__).with_name('check_posn_meadow.mjs'))],check=True)
