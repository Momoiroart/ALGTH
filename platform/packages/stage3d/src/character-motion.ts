import * as THREE from 'three';

const smooth = (value: number) => { const t = Math.max(0, Math.min(1, value)); return t * t * t * (t * (t * 6 - 15) + 10); };

/** Sample the approved rig's poses, keeping quaternion interpolation and every bone binding intact. */
function retime(clip: THREE.AnimationClip, duration: number, sourceAt: (seconds: number) => number, settle = 0) {
  const frames = Math.ceil(duration * 30);
  const times = Array.from({ length: frames + 1 }, (_, i) => duration * i / frames);
  const tracks = clip.tracks.map(track => {
    const sampler = track.ValueTypeName === 'quaternion'
      ? new THREE.QuaternionLinearInterpolant(track.times, track.values, track.getValueSize())
      : new THREE.LinearInterpolant(track.times, track.values, track.getValueSize());
    const rest = Array.from(sampler.evaluate(sourceAt(0)) as Float32Array);
    const values = times.flatMap(time => {
      const value = Array.from(sampler.evaluate(sourceAt(time)) as Float32Array);
      if (settle && time > duration - settle) {
        const mix = smooth((time - duration + settle) / settle);
        if (track.ValueTypeName === 'quaternion') THREE.Quaternion.slerpFlat(value, 0, value, 0, rest, 0, mix);
        else value.forEach((v, i) => { value[i] = v + (rest[i]! - v) * mix; });
      }
      if (track.ValueTypeName === 'quaternion') {
        const length = Math.hypot(...value);
        value.forEach((v, i) => { value[i] = v / length; });
      }
      return value;
    });
    const next = track.clone(); next.times = new Float32Array(times); next.values = new Float32Array(values); return next;
  });
  return new THREE.AnimationClip(clip.name, duration, tracks);
}

/** R2 rig: soil contact is at 2.0 s, beyond the old rig's 0.3–1.5 s excerpt.
 * One readable dip, a contact hold, then the same joints recover to their initial pose.
 * The source's later sideways pickup and repeated jumps do not belong to planting a seed.
 */
export function tumtumMotionClips(clips: THREE.AnimationClip[], contactAt = 2) {
  return clips.map(clip => clip.name === 'plant' ? retime(clip, 2.4, time => {
    if (time < 1.1) return contactAt - 1.8 + 1.8 * smooth(time / 1.1);
    if (time < 1.3) return contactAt;
    return contactAt - 1.8 * smooth((time - 1.3) / 1.1);
  }) : clip.name === 'fits' ? retime(clip, 1.7, time => Math.min(time, 1.35), .35) : clip);
}

/** Interruptible pose blending. A new fade starts at the displayed weights, not at weight 1.
 * Two instances let a rapid repeat blend out the previous pose rather than resetting it underneath the viewer.
 */
export class CharacterMotion {
  readonly mixer: THREE.AnimationMixer;
  private entries: { name: string; action: THREE.AnimationAction }[];
  private current?: THREE.AnimationAction;
  private weights = new Map<THREE.AnimationAction, number>();
  private fadeAge = 0;
  private fadeLength = 0;
  name = '';
  constructor(root: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.mixer = new THREE.AnimationMixer(root);
    this.entries = clips.flatMap(clip => [clip, clip.clone()].map(copy => ({ name: clip.name, action: this.mixer.clipAction(copy) })));
  }
  play(name: string, { duration, once = false, fade = .28, restart = false }: { duration?: number; once?: boolean; fade?: number; restart?: boolean } = {}) {
    if (name === this.name && !restart) return;
    const entry = this.entries.find(each => each.name === name && each.action !== this.current);
    if (!entry) return;
    this.weights = new Map(this.entries.map(({ action }) => [action, action.isScheduled() ? action.getEffectiveWeight() : 0]));
    const action = entry.action;
    // The unused alternate is fully faded out before a normal repeat. If an unusually fast input reuses it,
    // retain its current pose until the blend reaches the new destination instead of amplifying its weight.
    action.reset().setEffectiveTimeScale(duration ? action.getClip().duration / duration : 1)
      .setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity).setEffectiveWeight(0).play();
    action.clampWhenFinished = once;
    this.weights.set(action, 0); this.current = action; this.name = name;
    this.fadeAge = 0; this.fadeLength = fade; this.advance(0);
  }
  get finished() { return !!this.current && this.current.loop === THREE.LoopOnce && this.current.time >= this.current.getClip().duration; }
  advance(delta: number) {
    this.fadeAge += delta;
    const blend = this.fadeLength ? smooth(this.fadeAge / this.fadeLength) : 1;
    for (const { action } of this.entries) {
      const from = this.weights.get(action) ?? 0, weight = from + ((action === this.current ? 1 : 0) - from) * blend;
      action.setEffectiveWeight(weight);
      if (blend === 1 && action !== this.current && action.isScheduled()) action.stop();
    }
    this.mixer.update(delta);
  }
  dispose() { this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.mixer.getRoot()); }
}
