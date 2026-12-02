// Suono d'ambiente generato dal browser (nessun file audio, nessuna licenza).
// Fuori: vento che cambia con le raffiche e con la velocità dello scroll.
// Dentro: rombo basso della montagna, una nota grave e qualche goccia con eco.
// Spento di default: parte solo quando lo accendi (i browser lo richiedono comunque).

export function createSound() {
  let ctx = null, master, windGain, windBand, caveGain, dripBus, on = false;
  let inside = 0, speed = 0, gust = 0.5, gustTarget = 0.5, nextGust = 0, nextDrip = 0;

  function noiseBuffer(ctx, seconds, brown) {
    const len = ctx.sampleRate * seconds, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
      }
      // dissolvenza agli estremi: il loop non fa "clic"
      const f = Math.floor(ctx.sampleRate * 0.05);
      for (let i = 0; i < f; i++) { const g = i / f; d[i] *= g; d[len - 1 - i] *= g; }
    }
    return buf;
  }
  function loop(buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; }
  function reverb(seconds, decay) {
    const len = ctx.sampleRate * seconds, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    const c = ctx.createConvolver(); c.buffer = buf; return c;
  }

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);

    // vento: rumore bianco filtrato, il filtro si muove con le raffiche
    windBand = ctx.createBiquadFilter(); windBand.type = 'bandpass'; windBand.frequency.value = 500; windBand.Q.value = 0.8;
    const windLow = ctx.createBiquadFilter(); windLow.type = 'lowpass'; windLow.frequency.value = 1800;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    loop(noiseBuffer(ctx, 6, false)).connect(windBand).connect(windLow).connect(windGain).connect(master);

    // dentro la montagna: rombo + nota grave, tutto in una sala con eco
    caveGain = ctx.createGain(); caveGain.gain.value = 0;
    const room = reverb(4.5, 2.6), wet = ctx.createGain(); wet.gain.value = 0.55;
    room.connect(wet).connect(master);
    const rumbleLow = ctx.createBiquadFilter(); rumbleLow.type = 'lowpass'; rumbleLow.frequency.value = 140;
    loop(noiseBuffer(ctx, 8, true)).connect(rumbleLow).connect(caveGain);
    [55, 82.4, 110.3].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; o.detune.value = (i - 1) * 4;
      g.gain.value = [0.05, 0.025, 0.012][i];
      o.connect(g).connect(caveGain); o.start();
    });
    caveGain.connect(master); caveGain.connect(room);
    dripBus = ctx.createGain(); dripBus.gain.value = 0;
    dripBus.connect(room); dripBus.connect(master);
  }

  function drip() {
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), pan = ctx.createStereoPanner();
    const f = 900 + Math.random() * 900;
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.45, t + 0.09);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    pan.pan.value = Math.random() * 1.6 - 0.8;
    o.connect(g).connect(pan).connect(dripBus);
    o.start(t); o.stop(t + 0.2);
  }

  async function setOn(v) {
    on = v;
    if (on) {
      if (!ctx) build();
      await ctx.resume();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.6);
    } else if (ctx) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
      setTimeout(() => { if (!on) ctx.suspend(); }, 1200);
    }
  }

  // chiamata a ogni fotogramma: in = 0 fuori, 1 dentro; v = velocità del volo
  function update(inAmt, v, elapsed) {
    inside = inAmt; speed += (Math.min(v, 1) - speed) * 0.08;
    if (!on || !ctx) return;
    const t = ctx.currentTime;
    if (elapsed > nextGust) { gustTarget = 0.3 + Math.random() * 0.7; nextGust = elapsed + 2 + Math.random() * 4; }
    gust += (gustTarget - gust) * 0.01;
    const out = 1 - inside;
    windGain.gain.setTargetAtTime(out * (0.08 + 0.16 * gust + 0.35 * speed), t, 0.15);
    windBand.frequency.setTargetAtTime(320 + 520 * gust + 900 * speed, t, 0.3);
    caveGain.gain.setTargetAtTime(inside * 0.9, t, 0.4);
    dripBus.gain.setTargetAtTime(inside, t, 0.4);
    if (inside > 0.6 && elapsed > nextDrip) { drip(); nextDrip = elapsed + 1.6 + Math.random() * 4.5; }
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx || !on) return;
    document.hidden ? ctx.suspend() : ctx.resume();
  });

  return { setOn, update, get on() { return on; } };
}
