// Illustrative Mecanum wheel intent, ordered FL / FR / RL / RR.
// Signs describe travel at the tyre, not electrical motor polarity or measured RPM.
export const WHEEL_NAMES = ['FL', 'FR', 'RL', 'RR'];
const PATTERNS = {
  forward: [1,1,1,1], backward: [-1,-1,-1,-1],
  left: [-1,1,1,-1], right: [1,-1,-1,1],
  FL: [0,1,1,0], FR: [1,0,0,1], RL: [-1,0,0,-1], RR: [0,-1,-1,0],
  clockwise: [1,-1,1,-1], counterclockwise: [-1,1,-1,1],
};
const STOPPED = { direction: null, speed: 0 };
export function intervalMotion(events, index) {
  const event = events[index];
  if (!event) return STOPPED;
  if (['move','turn','motor'].includes(event.type)) {
    const motion = event.motion;
    if (!motion || !motion.speed || motion.distanceCm===0 || motion.angleDegrees===0) return STOPPED;
    return motion;
  }
  const motors = events[index-1]?.state.motors;
  return motors?.mode==='continuous' ? motors : STOPPED;
}
export function wheelReplay(events, position, reduced = false) {
  const phases = [0,0,0,0];
  const progress = reduced ? Math.floor(position) : position;
  for (let i=0; i<Math.ceil(progress) && i<events.length; i++) {
    const motion = intervalMotion(events,i), signs = PATTERNS[motion.direction] || phases.map(()=>0);
    const amount = Math.min(1,progress-i)*motion.speed/100*1080;
    signs.forEach((sign,wheel)=>{phases[wheel]+=sign*amount;});
  }
  const motion = intervalMotion(events,Math.floor(position));
  return { phases, signs: PATTERNS[motion.direction] || [0,0,0,0], speed: motion.speed, direction: motion.direction };
}
