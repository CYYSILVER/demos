/** 本地合成低频泵声、脚步回声和手电按键声，默认静音。 */
export function createSound(params) {
  let context,
    master,
    noiseBuffer,
    delay,
    step = 0,
    enabled = false;
  function init() {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    delay = context.createDelay(0.5);
    delay.delayTime.value = 0.17;
    const feedback = context.createGain();
    feedback.gain.value = 0.22;
    delay.connect(feedback);
    feedback.connect(delay);
    feedback.connect(master);
    noiseBuffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
    const channel = noiseBuffer.getChannelData(0);
    for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1;
    for (const freq of [54.8, 83, 109.9, 111.25]) {
      const osc = context.createOscillator(),
        volume = context.createGain();
      osc.frequency.value = freq;
      volume.gain.value = 0.022;
      osc.connect(volume);
      volume.connect(master);
      osc.start();
    }
    const bed = context.createBufferSource(),
      filter = context.createBiquadFilter(),
      room = context.createGain();
    bed.buffer = noiseBuffer;
    bed.loop = true;
    filter.frequency.value = 420;
    room.gain.value = 0.31;
    bed.connect(filter);
    filter.connect(room);
    room.connect(master);
    bed.start();
  }
  function impact(hz, duration, level) {
    if (!enabled) return;
    const noise = context.createBufferSource(),
      filter = context.createBiquadFilter(),
      gain = context.createGain();
    const t = context.currentTime;
    noise.buffer = noiseBuffer;
    filter.type = 'lowpass';
    filter.frequency.value = hz;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(level, t + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    gain.connect(delay);
    noise.start(t, Math.random() * 2);
    noise.stop(t + duration + 0.03);
  }
  function toggle() {
    if (!context) init();
    enabled = !enabled;
    if (enabled) context.resume();
    master.gain.setTargetAtTime(enabled ? params.volume / 100 : 0, context.currentTime, 0.038);
    return enabled;
  }
  function update(s, active) {
    if (!context) return;
    const target = enabled && active ? params.volume / 100 : 0;
    master.gain.setTargetAtTime(target, context.currentTime, 0.065);
    const nextStep = Math.floor((s.phase + 0.28) / Math.PI);
    if (step !== nextStep && s.gait > 0.38 && active) {
      impact(180 + Math.random() * 75, 0.28, 1.24 - 0.6 * s.crouch);
      impact(1800 + Math.random() * 600, 0.14, 0.19 + 0.08 * s.run);
    }
    step = nextStep;
  }
  return { toggle, update, click: () => impact(2600, 0.069, 0.56) };
}
