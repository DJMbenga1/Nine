import { expect, it } from 'vitest';
import { createRun, forceChallenge, grantEngraving, placeStone, previewPlace, setTarget } from '../src/game/game';
import { INSTRUMENT_IDS } from '../src/game/instruments';
import { OMEN_IDS } from '../src/game/omens';
import { reckon, totalOf } from '../src/reckoning';
import { asOrdinary, stone } from './helpers';

it('keeps the peal and the score counter exact beyond the safe integer limit', () => {
  const state = asOrdinary(createRun(9, { instrument: 'carillon', challenges: false, keepsakes: false }));
  state.auspices = [];
  state.instrument.chimes = 2;
  state.board[0] = stone({id:'a', baseValue: Number.MAX_SAFE_INTEGER});
  state.board[1] = stone({id:'b'});
  state.hand[0] = stone({id:'c'});
  const result = placeStone(state, 0, 2);
  const base = BigInt(Number.MAX_SAFE_INTEGER) + 20n;
  expect(result.score?.exact).toBe(String(2n * base));
  expect(totalOf(reckon(result))).toBe(2n * base);
  expect(result.state.scoreExact).toBe(String(2n * base));
});

it('matches preview, play and the displayed tally for stacked doubles under every Omen and device', () => {
  for (const id of INSTRUMENT_IDS) for (const omen of OMEN_IDS) {
    // Seed 1 leaves both lines open under Missing Points.
    let state = forceChallenge(createRun(1, {instrument:id, keepsakes:false}), {omens:[omen]});
    state = grantEngraving(setTarget(asOrdinary(state), 9999999), 1, 'royal');
    state.auspices = [];
    state.relics = ['twin-crown','empty-throne'];
    state.instrument.chimes = 2;
    state.instrument.discovery = 60;
    for (const at of [0,2,9,17]) state.board[at] = stone({id:'p'+at});
    state.hand[0] = stone({id:'center', baseValue:60, intrinsic:'crown', type:'crown', enhancements:['unstable']});
    const snapshot = JSON.stringify(state);
    const preview = previewPlace(state, 0, 1);
    const played = placeStone(state, 0, 1);
    const label = id + '/' + omen;
    expect(played.ok, label).toBe(true);
    expect(played.score, label).toEqual(preview);
    expect(preview?.mills.length, label).toBe(omen === 'division' ? 1 : 2);
    expect(totalOf(reckon(played)).toString(), label).toBe(played.score?.exact);
    expect(JSON.stringify(state), label).toBe(snapshot);
  }
});
