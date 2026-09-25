// Original short teaching tones. These are NOT recordings of Walnut firmware.
export const SOUND_PRESETS = {
  happy: [523,659,784,1047], angry: [165,156,147,131], yawn: [392,330,262,196],
  correct: [659,880,1047], error: [220,0,196,0,165], current: [440,466,440,466],
  du: [392], alarm: [880,440,880,440], crash: [349,185,98,55],
  drop: [1047,784,523,262], pass: [523,0,784,1047], massage: [659,0,784,0,659],
  startup: [262,392,523,784], shutdown: [784,523,392,262],
};

export function createRobotAudio(getContext = () => new (window.AudioContext || window.webkitAudioContext)()) {
  let context, master, generation=0, disposed=false, nodes=[], motor=null;
  const ensure = () => {
    if (disposed) throw new Error('Audio preview closed');
    if (!context) {
      context=getContext(); master=context.createGain(); master.gain.value=.25;
      master.connect(context.destination);
    }
    return context;
  };
  const stopTone = () => {
    generation++;
    for (const node of nodes) { try { node.stop(); } catch { /* already ended */ } node.disconnect(); }
    nodes=[];
  };
  const stopMotor = () => {
    if (!motor) return;
    try { motor.oscillator.stop(); } catch { /* already stopped */ }
    motor.oscillator.disconnect(); motor.gain.disconnect(); motor=null;
  };
  return {
    unlock() {
      try { const ctx=ensure(); return ctx.state==='running' ? Promise.resolve() : ctx.resume(); }
      catch(error) { return Promise.reject(error); }
    },
    volume(value) { if(master) master.gain.setValueAtTime(Math.max(0,Math.min(1,value)),context.currentTime); },
    async play(name) {
      stopTone(); const ticket=generation;
      if (disposed || typeof name!=='string' || !Object.hasOwn(SOUND_PRESETS,name) || !context) return;
      const notes=SOUND_PRESETS[name];
      if (context.state!=='running') await context.resume();
      if (disposed || ticket!==generation || context.state!=='running') return;
      const start=context.currentTime+.01;
      notes.forEach((frequency,index)=>{
        if (!frequency) return;
        const oscillator=context.createOscillator(), envelope=context.createGain();
        oscillator.type='triangle'; oscillator.frequency.value=frequency;
        const time=start+index*.075;
        envelope.gain.setValueAtTime(0,time); envelope.gain.linearRampToValueAtTime(.28,time+.008);
        envelope.gain.exponentialRampToValueAtTime(.001,time+.065);
        oscillator.connect(envelope); envelope.connect(master);
        oscillator.onended=()=>{oscillator.disconnect();envelope.disconnect();nodes=nodes.filter(node=>node!==oscillator);};
        nodes.push(oscillator); oscillator.start(time); oscillator.stop(time+.07);
      });
    },
    motor(speed) {
      if (disposed || !speed || !context || context.state!=='running') { stopMotor(); return; }
      if (!motor) {
        const oscillator=context.createOscillator(), gain=context.createGain();
        oscillator.type='triangle'; oscillator.connect(gain); gain.connect(master);
        motor={oscillator,gain}; oscillator.start();
      }
      motor.oscillator.frequency.setTargetAtTime(65+Math.min(speed,100)*1.3,context.currentTime,.03);
      motor.gain.gain.setTargetAtTime(.025,context.currentTime,.02);
    },
    stop() { stopTone(); stopMotor(); },
    dispose() {
      stopTone(); stopMotor(); disposed=true;
      if (context && context.state!=='closed') context.close().catch(()=>{});
    },
  };
}
