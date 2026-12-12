// Only the painted CK stages opt in. Camp keeps its sculpted terrain and opaque sky.
interface Environment {
  plate: string;
  center: string;
  edge: string;
  shadow: number;
  opacity: number;
}

// Gradient centers sample the middle 18% of Art's plates so the scene does not flash a different hue while loading.
const worlds: Readonly<Record<string, Environment | undefined>> = {
  'ck-oasis-meadow': { plate: 'ck-env-l2-oasis.webp', center: '#fcaa65', edge: '#995b3e', shadow: 0x402b20, opacity: .34 },
  'ck-cave-dark': { plate: 'ck-env-l3-cave.webp', center: '#5b6ca2', edge: '#233755', shadow: 0x090e24, opacity: .52 },
  'ck-courtyard': { plate: 'ck-env-l4-courtyard.webp', center: '#fcc479', edge: '#966739', shadow: 0x462d20, opacity: .4 },
  'ck-guardians': { plate: 'ck-env-l5-guardians.webp', center: '#a45f5d', edge: '#452332', shadow: 0x311628, opacity: .42 },
  'ck-frost': { plate: 'ck-env-l6-frost.webp', center: '#a8d7f4', edge: '#719dd0', shadow: 0x2a4979, opacity: .32 },
  'ck-castle': { plate: 'ck-env-l7-castle.webp', center: '#626377', edge: '#34354f', shadow: 0x293259, opacity: .36 },
  'ck-dragon-tower': { plate: 'ck-env-l8-dragon.webp', center: '#825e72', edge: '#4d3454', shadow: 0x431b32, opacity: .41 },
};

export function environmentFor(themeId: string) {
  return worlds[themeId];
}
