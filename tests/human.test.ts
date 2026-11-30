import { describe, it, expect, vi } from 'vitest';
import {
  estimateHumanConsultationMs,
  getHumanTimingProfile,
  humanMove,
  humanType,
  rand,
  randInt,
  resetHumanTimingProfile,
  updateHumanTimingProfile,
} from '../src/browser/human.js';

describe('human utilities', () => {
  it('rand should stay within bounds', () => {
    for (let i = 0; i < 100; i++) {
      const v = rand(10, 20);
      expect(v).toBeGreaterThanOrEqual(10);
      expect(v).toBeLessThanOrEqual(20);
    }
  });

  it('randInt should stay within bounds', () => {
    for (let i = 0; i < 100; i++) {
      const v = randInt(10, 20);
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(10);
      expect(v).toBeLessThanOrEqual(20);
    }
  });

  it('humanMove should call mouse.move multiple times', async () => {
    const mockPage = {
      mouse: {
        move: vi.fn().mockResolvedValue(undefined)
      }
    } as any;

    await humanMove(mockPage, 100, 100, 0, 0);
    expect(mockPage.mouse.move.mock.calls.length).toBeGreaterThan(1);
    // Last call should be close to destination
    const lastCall = mockPage.mouse.move.mock.calls[mockPage.mouse.move.mock.calls.length - 1];
    expect(lastCall[0]).toBeCloseTo(100, 0);
    expect(lastCall[1]).toBeCloseTo(100, 0);
  });

  function mockKeyboard() {
    return {
      keyboard: {
        type: vi.fn().mockResolvedValue(undefined),
        press: vi.fn().mockResolvedValue(undefined)
      }
    } as any;
  }

  it('humanType should call keyboard.type for each character', async () => {
    const mockPage = mockKeyboard();
    // humanType injects typos and thinking pauses at random; pin the roll above
    // both thresholds so the per-character behaviour is the only thing asserted.
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    try {
      await humanType(mockPage, 'hello');
    } finally {
      random.mockRestore();
    }

    expect(mockPage.keyboard.type).toHaveBeenCalledTimes(5);
    expect(mockPage.keyboard.type).toHaveBeenNthCalledWith(1, 'h', { delay: 0 });
    expect(mockPage.keyboard.press).not.toHaveBeenCalled();
  });

  it('humanType should correct a typo when the random roll asks for one', async () => {
    const mockPage = mockKeyboard();
    // 0 is below the typo threshold, so every letter is mistyped and corrected:
    // type neighbour -> Backspace -> type the intended character.
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      await humanType(mockPage, 'ab');
    } finally {
      random.mockRestore();
    }

    expect(mockPage.keyboard.type).toHaveBeenCalledTimes(4);
    expect(mockPage.keyboard.press).toHaveBeenCalledTimes(2);
    expect(mockPage.keyboard.press).toHaveBeenNthCalledWith(1, 'Backspace');
    // Every letter has a neighbour key: 'a' is mistyped as 's', 'b' as 'n'.
    expect(mockPage.keyboard.type.mock.calls.map((c: any[]) => c[0])).toEqual(['s', 'a', 'n', 'b']);
  });

  it('estimateHumanConsultationMs should increase with text length', () => {
    vi.stubEnv('BRIDGE_HUMAN_CONSULT_SPEED', '1');
    resetHumanTimingProfile();
    const shortText = 'Petit paragraphe.';
    const longText = Array(120).fill('mot').join(' ');

    const shortDuration = estimateHumanConsultationMs(shortText);
    const longDuration = estimateHumanConsultationMs(longText);

    expect(shortDuration).toBeGreaterThanOrEqual(900);
    expect(longDuration).toBeGreaterThan(shortDuration);
    vi.unstubAllEnvs();
  });

  it('human timing profile should be adjustable at runtime', () => {
    const original = resetHumanTimingProfile();
    const updated = updateHumanTimingProfile({ consultSpeed: 2, minFocusedMs: 5000, feedbackIntervalMs: 600 });

    expect(updated.consultSpeed).toBe(2);
    expect(updated.minFocusedMs).toBe(5000);
    expect(updated.feedbackIntervalMs).toBe(600);
    expect(getHumanTimingProfile()).toEqual(updated);

    expect(resetHumanTimingProfile()).toEqual(original);
  });
});
