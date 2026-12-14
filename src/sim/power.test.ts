import { describe, expect, it } from 'vitest';
import { alsoDays, efficiency, eventNumber, formatHours, formatTime, joules, plain, runHours, wattHours, wireHeat } from './power';

describe('energy', () => {
  it('is power times time, in seconds', () => {
    expect(joules(10, 30)).toBe(300);
    expect(joules(2000, 3, 'min')).toBe(360_000);
    expect(joules(10, 12, 'h')).toBe(432_000);
  });

  it('is written plainly', () => {
    expect(plain(360000, 0)).toBe('360,000');
    expect(plain(0.25)).toBe('0.25');
    expect(plain(11.1)).toBe('11.1');
    expect(eventNumber(360000)).toBe('360000');
    expect(eventNumber(0.5)).toBe('0.5');
    expect(formatTime(1, 'h')).toBe('1 hour');
    expect(formatTime(3, 'min')).toBe('3 minutes');
  });
});

describe('batteries', () => {
  it('last their capacity divided by the current', () => {
    expect(runHours(2000, 100)).toBe(20);
    expect(runHours(2000, 4000)).toBe(0.5);
    expect(formatHours(20)).toBe('20 hours');
    expect(formatHours(1)).toBe('1 hour');
    expect(formatHours(2.5)).toBe('2.5 hours');
    expect(formatHours(0.5)).toBe('30 minutes');
    expect(alsoDays(200)).toBe('about 8.3 days');
    expect(alsoDays(20)).toBe('');
  });

  it('hold volts times amp-hours of energy', () => {
    expect(wattHours(3.7, 3000)).toBeCloseTo(11.1, 6);
    expect(wattHours(9, 500)).toBeCloseTo(4.5, 6);
    expect(wattHours(1.5, 2500)).toBeCloseTo(3.75, 6);
  });
});

describe('a wire carrying current', () => {
  it('makes heat that rises with the square of the current', () => {
    expect(wireHeat(5, 0.5).watts).toBeCloseTo(1, 6);
    expect(wireHeat(10, 0.5).watts).toBeCloseTo(4, 6);
    expect(wireHeat(20, 0.5).watts).toBeCloseTo(16, 6);
  });

  it('makes less heat, and stays cooler, when it is thicker', () => {
    expect(wireHeat(10, 1).watts).toBeCloseTo(2, 6);
    expect(wireHeat(10, 4).watts).toBeCloseTo(0.5, 6);
    expect(wireHeat(10, 4).celsius).toBeLessThan(wireHeat(10, 1).celsius);
    expect(wireHeat(10, 1).celsius).toBeLessThan(wireHeat(10, 0.5).celsius);
  });

  it('lands near what wiring tables allow', () => {
    // Around 1 mm² is good for roughly 10 A, and 2 mm² or so for roughly 20 A, before the wire passes 70 °C.
    expect(wireHeat(10, 1).band).not.toBe('danger');
    expect(wireHeat(20, 1).band).toBe('danger');
    expect(wireHeat(20, 2).band).not.toBe('danger');
    expect(wireHeat(1, 0.5).band).toBe('cool');
    expect(wireHeat(20, 0.5).celsius).toBeGreaterThan(150);
  });
});

describe('efficiency', () => {
  it('is the useful share of the input', () => {
    expect(efficiency(60, 3)).toBeCloseTo(5, 6);
    expect(efficiency(9, 3)).toBeCloseTo(33.33, 1);
  });
});
