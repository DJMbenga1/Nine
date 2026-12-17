// Fixed-length mono takes rendered by scripts/music/chamber.py. A missing bank
// never delays a gesture. Its physical model can play immediately instead.
const files = { chamber: 'music/chamber.mp3', contacts: 'music/contacts.mp3', workshop: 'music/workshop-foley.mp3' };
type Bank = keyof typeof files;
const banks = new Map<Bank, AudioBuffer>();
const loading = new Map<Bank, Promise<void>>();

export function prepareSamples(ctx: AudioContext): Promise<void[]> {
  return Promise.all((Object.keys(files) as Bank[]).map(name => {
    const pending = loading.get(name);
    if (pending) return pending;
    const request = fetch(files[name]).then(response => {
      if (!response.ok) throw Error(files[name]);
      return response.arrayBuffer();
    }).then(bytes => ctx.decodeAudioData(bytes)).then(decoded => { banks.set(name, decoded); })
      .catch(() => { /* Play the other banks and the local fallback. */ });
    loading.set(name, request);
    return request;
  }));
}

const instruments = {
  guitar: [38, 45, 50, 54, 57, 62, 66, 69, 74],
  harp: [48, 52, 55, 59, 62, 65, 69, 72, 76, 79, 83, 86, 89],
  piano: [49, 56, 64, 68, 71, 73, 75, 76, 80],
};
export type Instrument = keyof typeof instruments;
const first = { guitar: 0, harp: instruments.guitar.length, piano: instruments.guitar.length + instruments.harp.length };

export function tuning(instrument: Instrument, hz: number) {
  const keys = instruments[instrument];
  const note = 69 + 12 * Math.log2(hz / 440);
  const i = keys.reduce((best, key, j) => Math.abs(key - note) < Math.abs(keys[best] - note) ? j : best, 0);
  return { offset: (first[instrument] + i) * 3, rate: 2 ** ((note - keys[i]) / 12) };
}

export function hasInstruments() {
  return banks.has('chamber');
}

export function sampledNote(instrument: Instrument, hz: number) {
  const buffer = banks.get('chamber');
  return buffer && { buffer, ...tuning(instrument, hz) };
}

// Last audible frame (seconds, with a little guard) and alternate takes
// in the two banks. Release the voice before the next one-second slot.
const contacts = {
  timber: [.3, 0, 1, 2, 3, 4], paper: [.58, 5, 6, 7], switch: [.17, 8, 9], brush: [.6, 10, 11, 12],
  book: [.3, 13, 14], glass: [.46, 15, 16], keys: [.47, 17], metal: [.47, 18], drop: [.34, 19, 20],
  water: [.68, 21], silver: [.35, 22], bell: [.97, 23],
};
const workshop = {
  coins: [.89, 0], leaf: [.25, 1], click: [.44, 2], block: [.4, 3], cloth: [.53, 4], latch: [.99, 5],
  leather: [.32, 6], pot: [.99, 7], creak: [.99, 8], step: [.36, 9], cover: [.22, 10],
};
export type WorkshopSample = keyof typeof workshop;

// Trim to one gesture for handling. In particular the pot, creak and click
// have a second, louder impact that can land on top of the next item.
// Start and length in seconds within the slot, then the relative level.
const inspection: Record<WorkshopSample, [number, number, number]> = {
  coins: [.075, .235, 1], leaf: [.245, .15, 1], click: [.05, .145, 1],
  block: [0, .18, .8], cloth: [0, .22, .71], latch: [0, .16, 1],
  leather: [0, .23, 1], pot: [0, .15, .85], creak: [0, .18, .52],
  step: [0, .21, .83], cover: [0, .16, .85],
};

export function workshopTake(sample: WorkshopSample) {
  const buffer = banks.get('workshop');
  const [start, length, gain] = inspection[sample];
  return buffer && { buffer, offset: workshop[sample][1] + start, length, gain };
}

const takes = { ...contacts, ...workshop };
export type Sample = keyof typeof takes;
const previous = new Map<Sample, number>();

export function contactTake(sample: Sample) {
  const buffer = banks.get(sample in workshop ? 'workshop' : 'contacts');
  if (!buffer) return;
  const [length, ...group] = takes[sample];
  const last = previous.get(sample) ?? -1;
  const count = last < 0 ? group.length : group.length - 1;
  const index = (last + 1 + Math.floor(Math.random() * count)) % group.length;
  previous.set(sample, index);
  return { buffer, offset: group[index], length };
}
