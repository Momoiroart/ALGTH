"""Compress authored activity meshes, then check actual packed contracts."""
import argparse
import subprocess
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--gltfpack', type=Path, required=True)
args = parser.parse_args()
platform = Path(__file__).resolve().parents[3]
folder = platform / 'art/island-world-r12'
subprocess.run([str(args.gltfpack), '-i', str(folder / 'garden-activity-raw.glb'),
    '-o', str(folder / 'garden-activity-packed.glb'), '-cc', '-si', '0.5',
    '-se', '0.006', '-sp', '-vn', '10', '-kn',
    '-r', str(folder / 'garden-activity-pack-report.json')], check=True)
subprocess.run(['node', str(platform / 'scripts/art/journey/unpack.mjs'),
    str(folder / 'garden-activity-packed.glb'), str(folder / 'garden-activity-inspect.glb')], check=True)
subprocess.run(['node', str(Path(__file__).with_name('check_garden_activity.mjs'))], check=True)
