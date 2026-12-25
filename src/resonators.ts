// Impulse responses of the table. Each mode is [Hz, seconds to -60 dB, relative amplitude].
// Off-harmonic modes die at different rates. Playback rate changes both size and sustain.
const modes = {
  walnut: [[212,.105,.72],[481,.056,.43],[918,.037,.31],[2110,.017,.25]],
  slate: [[397,.09,.41],[943,.062,.35],[1486,.044,.39],[3315,.027,.24],[5260,.015,.12]],
  brass: [[587.33,.54,.55],[1480,.27,.24],[2296,.19,.17],[3709,.07,.11]],
  felt: [[167,.078,.65],[356,.039,.38],[630,.021,.25],[1292,.012,.11]],
} as const;

export type Material = keyof typeof modes;

export function renderStrike(material: Material, rate: number): Float32Array {
  const data = new Float32Array(Math.ceil(rate * modes[material][0][1]));
  // A damped second-order oscillator per mode. Only render once per material.
  for (const [hz, decay, amplitude] of modes[material]) {
    if (hz >= rate / 2) continue;
    const radius = 0.001 ** (1 / (rate * decay));
    const angle = 2 * Math.PI * hz / rate;
    const a = 2 * radius * Math.cos(angle);
    const b = radius * radius;
    let previous = 0, current = amplitude * Math.sin(angle);
    for (let i = 0; i < Math.ceil(rate * decay); i++) {
      data[i] += current;
      const next = a * current - b * previous;
      previous = current;
      current = next;
    }
  }
  let peak = .001;
  for (const value of data) peak = Math.max(peak, Math.abs(value));
  for (let i = 0; i < data.length; i++) data[i] *= Math.min(1, i / (rate * .0006)) / peak;
  return data;
}
