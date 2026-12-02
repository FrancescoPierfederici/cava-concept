// Suono d'ambiente generato dal browser (nessun file audio, nessuna licenza).
// Fuori: vento che cambia con le raffiche e con la velocità dello scroll.
// Dentro: rombo basso della montagna, una nota grave e qualche goccia con eco.
// Spento di default: parte solo quando lo accendi (i browser lo richiedono comunque).

export function createSound() {
  let ctx = null, master, windGain, caveGain, dripBus, on = false;
  let inside = 0, speed = 0, nextDrip = 0;
  const whistles = [];   // filtri stretti che danno il "fischio" morbido del vento
  const bodies = [];     // filtri bassi che danno il corpo del vento

  // rumore che si ripete senza giunture (la coda sfuma dentro l'inizio: niente clic né "pulsazioni")
  function noiseBuffer(ctx, seconds, kind) {
    const len = Math.floor(ctx.sampleRate * seconds), fade = Math.floor(ctx.sampleRate * 0.5);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const raw = new Float32Array(len + fade);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
      for (let i = 0; i < raw.length; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; raw[i] = last * 3.5; }
        else if (kind === 'pink') {
          b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
          b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
          raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
        } else raw[i] = w;
      }
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = raw[i];
      for (let i = 0; i < fade; i++) { const g = i / fade; d[i] = raw[i] * Math.sqrt(g) + raw[len + i] * Math.sqrt(1 - g); }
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

    // vento leggero: rumore rosa (più morbido del bianco), due voci a sinistra e destra.
    // Ogni voce ha un "corpo" basso e un fischio lieve il cui tono vaga lentamente.
    windGain = ctx.createGain(); windGain.gain.value = 0;
    const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 1400; soft.Q.value = 0.4;
    soft.connect(windGain).connect(master);
    [-0.6, 0.6].forEach((side, i) => {
      const src = loop(noiseBuffer(ctx, 11 + i * 3, 'pink'));
      const pan = ctx.createStereoPanner(); pan.pan.value = side; pan.connect(soft);
      const body = ctx.createBiquadFilter(); body.type = 'lowpass'; body.frequency.value = 380; body.Q.value = 0.3;
      const bodyG = ctx.createGain(); bodyG.gain.value = 0.55;
      src.connect(body).connect(bodyG).connect(pan);
      const wh = ctx.createBiquadFilter(); wh.type = 'bandpass'; wh.frequency.value = 520 + i * 180; wh.Q.value = 5;
      const whG = ctx.createGain(); whG.gain.value = 0.22;
      src.connect(wh).connect(whG).connect(pan);
      whistles.push({ f: wh, g: whG, seed: i * 2.7 }); bodies.push({ f: body, g: bodyG, seed: i * 1.9 });
    });

    // dentro la montagna: rombo + nota grave, tutto in una sala con eco
    caveGain = ctx.createGain(); caveGain.gain.value = 0;
    const room = reverb(4.5, 2.6), wet = ctx.createGain(); wet.gain.value = 0.55;
    room.connect(wet).connect(master);
    const rumbleLow = ctx.createBiquadFilter(); rumbleLow.type = 'lowpass'; rumbleLow.frequency.value = 140;
    loop(noiseBuffer(ctx, 8, 'brown')).connect(rumbleLow).connect(caveGain);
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
      master.gain.setTargetAtTime(0.9, ctx.currentTime, 1.4);   // entra piano, come una brezza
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
    // raffiche: somma di onde lente e sfasate, mai uguale a sé stessa
    const e = elapsed;
    const gust = 0.5 + 0.22 * Math.sin(e * 0.11) + 0.16 * Math.sin(e * 0.27 + 1.3) + 0.1 * Math.sin(e * 0.53 + 2.1);
    const out = 1 - inside;
    windGain.gain.setTargetAtTime(out * (0.26 + 0.4 * gust + 0.3 * speed), t, 0.4);
    bodies.forEach((b) => {
      b.f.frequency.setTargetAtTime(300 + 220 * gust + 400 * speed + 40 * Math.sin(e * 0.19 + b.seed), t, 0.5);
    });
    whistles.forEach((w) => {
      const wander = Math.sin(e * 0.07 + w.seed) * 0.5 + Math.sin(e * 0.17 + w.seed * 2) * 0.5;
      w.f.frequency.setTargetAtTime(480 + 260 * wander + 300 * gust + 500 * speed, t, 0.6);
      w.g.gain.setTargetAtTime(0.06 + 0.3 * Math.max(0, gust - 0.45) + 0.2 * speed, t, 0.5);
    });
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
