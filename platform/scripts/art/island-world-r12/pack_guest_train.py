"""Compress and inspect the existing authored guest Train; never generates scenery."""
import argparse,subprocess
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--gltfpack',type=Path,required=True);args=p.parse_args()
platform=Path(__file__).resolve().parents[3];folder=platform/'art/island-world-r12'
subprocess.run([str(args.gltfpack),'-i',str(folder/'guest-train-raw.glb'),'-o',str(folder/'guest-train-packed.glb'),
 '-cc','-si','0.62','-se','0.004','-sp','-vn','10','-kn','-r',str(folder/'guest-train-pack-report.json')],check=True)
subprocess.run(['node',str(platform/'scripts/art/journey/unpack.mjs'),str(folder/'guest-train-packed.glb'),str(folder/'guest-train-inspect.glb')],check=True)
