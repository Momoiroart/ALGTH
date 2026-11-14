// Desert C0 (plan 7a): the stage slot the lesson chunk imports. It holds no three.js: the 3D desert (Stage3D.tsx) is a
// lazy chunk, fetched only when want3d() allows it. Today's 2D stage (SpriteStage) shows instead with ?scratch=2d, reduced
// motion, Lite or low-power mode, no WebGL, and whenever the 3D chunk or a model fails to load or the context is lost:
// it is the Suspense fallback and the error boundary's fallback, so the stage is never blank.
import { Component, lazy, Suspense, useState, type ComponentProps, type ReactNode } from 'react';
import { SpriteStage } from './SpriteStage.tsx';
import { want3d } from './scratch3d.ts';

export { stage3dOf } from './world.ts';
type StageProps = ComponentProps<typeof SpriteStage>;
const Stage3D = lazy(() => import('./Stage3D.tsx'));

/** Once the 3D stage has failed on this page (a load error, a lost context, the probe measured Lite), later stages are 2D. */
let failed = false;
/** For tests: forget a failure. */
export const resetDesertFallback = () => { failed = false; };

/** Shows `fallback` (the 2D stage) once anything under it throws, and says so once. Exported for tests. */
export class Guard extends Component<{ fallback: ReactNode; onError: () => void; children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.broken ? this.props.fallback : this.props.children; }
}

/** The stage for a lesson with a 3D world (world.ts stage3dOf): the desert in 3D when it may, else the 2D stage. */
export function DesertStage(props: StageProps) {
  const [three, setThree] = useState(() => !failed && want3d());
  const flat = <SpriteStage {...props} desert/>;
  if (!three) return flat;
  const drop = () => { failed = true; setThree(false); };
  return <Guard fallback={flat} onError={drop}><Suspense fallback={flat}><Stage3D {...props} onLost={drop}/></Suspense></Guard>;
}
