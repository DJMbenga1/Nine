import { describe, expect, it } from 'vitest';
import { keepAhead, settleAhead, takeAhead } from '../src/art/ahead';
import { egSettingsPlate, settingsKey } from '../src/art/engraved/plates/settings';
import { choosesEdition } from '../src/view';
import drawer from '../src/art/drawer.ts?raw';
import main from '../src/main.ts?raw';

describe('the leaf under Settings, drawn ahead', () => {
  it('is taken only for the copy it was drawn for', () => {
    keepAhead(`plate:${settingsKey(true, true)}`, 'with an edition to choose');
    keepAhead(`plate:${settingsKey(true, false)}`, 'with none');
    expect(egSettingsPlate(true, false)).toBe('with none');
    expect(egSettingsPlate(true, true)).toBe('with an edition to choose');
  });

  it('is drawn on the page when none has come, with the corner ruled off only for a choice', () => {
    const plain = egSettingsPlate(false, false);
    const choice = egSettingsPlate(false, true);
    expect(plain).toContain('settings-plate');
    expect(choice.length).toBeGreaterThan(plain.length);
  });

  it('is drawn for every copy, and let go where it is not wanted', () => {
    expect(drawer).toContain('[[false, true], [true, true], [false, false], [true, false]]');
    expect(main).toContain('settleAhead(`plate:${settingsKey(music, !choosesEdition({ open: opened(ladder) }))}`)');
    settleAhead('plate:let-go');
    keepAhead('plate:let-go', 'late');
    expect(takeAhead('plate:let-go')).toBeNull();
    expect(choosesEdition({ open: undefined })).toBe(true);
  });
});
