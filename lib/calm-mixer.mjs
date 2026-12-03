// Bộ trộn Góc Bình Yên: tối đa hai lớp âm tổng hợp và một lớp đệm nhạc dịu, chung một AudioContext.
// Tất cả tạo ngay trên máy (không tải âm thanh, không thu âm). Chỉ phát khi người dùng bấm.
export const MIX_SOUNDS = ['rain', 'ocean', 'fire', 'soft', 'fan'];
export const LAYER_GAIN = 0.14, PAD_GAIN = 0.05;
// Hợp âm Đô trưởng bảy (C3 G3 B3 E4), sóng sin qua lọc thấp, phồng xẹp chậm như hơi thở.
export const PAD_NOTES = [130.81, 196, 246.94, 329.63];
const clamp = value => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;

// Cùng công thức với âm thanh một lớp trước đây, để "Mưa" vẫn nghe như "Mưa".
export function ambienceSamples(preset, rate, length, random = Math.random) {
  const data = new Float32Array(length);
  let low = 0, crack = 0;
  for (let i = 0; i < length; i++) {
    const white = random() * 2 - 1;
    low = 0.98 * low + 0.02 * white;
    if (preset === 'fire' && random() < 6 / rate) crack = 1;
    crack *= 0.993;
    data[i] = preset === 'rain' ? white * 0.19 + low * 0.9
      : preset === 'fan' ? low * 2 + Math.sin(i / rate * Math.PI * 2 * 80) * 0.08
      : preset === 'ocean' ? low * 2.8 * (0.25 + 0.75 * Math.sin(Math.PI * i / length) ** 2)
      : preset === 'fire' ? low * 2.2 + white * crack * 0.5
      : low * 2.6;
  }
  // Nối đuôi vào đầu cho vòng lặp không có tiếng tách.
  const fade = Math.min(Math.round(rate * 0.08), Math.floor(length / 4));
  for (let i = 0; i < fade; i++) { const blend = i / fade; data[length - fade + i] = data[length - fade + i] * (1 - blend) + data[i] * blend; }
  return data;
}

// mix = { layers: [{ preset, level }] (0–2 lớp, khác nhau), pad: mức 0–1 hoặc null }; master = âm lượng chung 0–1.
export function validMix(mix) {
  const layers = Array.isArray(mix?.layers) ? mix.layers : [];
  if (layers.length > 2 || !layers.every(l => l && MIX_SOUNDS.includes(l.preset)) || new Set(layers.map(l => l.preset)).size !== layers.length) return false;
  return layers.length > 0 || (mix?.pad != null && Number.isFinite(mix.pad));
}

export function createCalmMixer(runtime = globalThis) {
  let active = null, generation = 0, disposed = false;
  const close = audio => {
    if (!audio) return;
    for (const node of audio.sources) { try { node.stop(); } catch {} try { node.disconnect(); } catch {} }
    for (const node of audio.nodes) { try { node.disconnect(); } catch {} }
    try { Promise.resolve(audio.context.close()).catch(() => {}); } catch {}
  };
  const stop = () => { generation++; const previous = active; active = null; close(previous); };
  const ramp = (node, value) => node.gain.setTargetAtTime(value, active.context.currentTime, 0.12);
  // slot: 0, 1 (lớp âm) hoặc 'pad'.
  const setLevel = (slot, value) => { const node = active?.levels[slot]; if (node) ramp(node, clamp(value) * (slot === 'pad' ? PAD_GAIN : LAYER_GAIN)); };
  const setMaster = value => { if (active?.master) ramp(active.master, clamp(value)); };
  // Nhỏ dần rồi tắt theo đồng hồ âm thanh, nên vẫn đúng giờ khi màn hình đã khoá.
  const fadeOut = (after, over) => {
    if (!active?.master) return false;
    const t = active.context.currentTime, g = active.master.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t + Math.max(0, after)); g.linearRampToValueAtTime(0, t + Math.max(0, after) + Math.max(0.1, over));
    return true;
  };
  return {
    stop, setLevel, setMaster, fadeOut,
    get playing() { return !!active?.master; },
    dispose() { disposed = true; stop(); },
    async start(mix, master = 0.5) {
      if (disposed) return false;
      if (!validMix(mix)) throw new Error('Chọn tối đa hai âm thanh khác nhau, hoặc bật đệm nhạc.');
      const Context = runtime.AudioContext || runtime.webkitAudioContext;
      if (!Context) throw new Error('Trình duyệt này chưa hỗ trợ âm thanh thư giãn. Bạn vẫn có thể dùng bài thở hoặc góc viết.');
      stop();
      const stamp = ++generation, context = new Context(), audio = { context, sources: [], nodes: [], levels: {}, master: null };
      active = audio;
      try {
        await context.resume();
        if (disposed || stamp !== generation || active !== audio || context.state !== 'running') { if (active === audio) { active = null; close(audio); } return false; }
        const out = context.createGain(); out.gain.value = 0; out.connect(context.destination); audio.nodes.push(out);
        const rate = context.sampleRate, length = Math.round(rate * 8);
        mix.layers.forEach((layer, i) => {
          const buffer = context.createBuffer(1, length, rate);
          buffer.getChannelData(0).set(ambienceSamples(layer.preset, rate, length));
          const source = context.createBufferSource(), gain = context.createGain();
          source.buffer = buffer; source.loop = true; gain.gain.value = clamp(layer.level) * LAYER_GAIN;
          source.connect(gain); gain.connect(out); source.start();
          audio.sources.push(source); audio.nodes.push(gain); audio.levels[i] = gain;
        });
        if (mix.pad != null) {
          const level = context.createGain(), swell = context.createGain(), filter = context.createBiquadFilter();
          level.gain.value = clamp(mix.pad) * PAD_GAIN; swell.gain.value = 0.75;
          filter.type = 'lowpass'; filter.frequency.value = 900;
          for (const [i, frequency] of PAD_NOTES.entries()) {
            const osc = context.createOscillator(); osc.type = 'sine'; osc.frequency.value = frequency * (i % 2 ? 1.002 : 0.998);
            osc.connect(filter); osc.start(); audio.sources.push(osc);
          }
          const lfo = context.createOscillator(), depth = context.createGain();
          lfo.type = 'sine'; lfo.frequency.value = 0.07; depth.gain.value = 0.25;
          lfo.connect(depth); depth.connect(swell.gain); lfo.start(); audio.sources.push(lfo);
          filter.connect(swell); swell.connect(level); level.connect(out);
          audio.nodes.push(filter, swell, level, depth); audio.levels.pad = level;
        }
        audio.master = out;
        setMaster(master);
        return true;
      } catch (error) { if (active === audio) { active = null; close(audio); } throw error; }
    },
  };
}
