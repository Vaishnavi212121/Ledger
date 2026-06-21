import { describe, it, expect } from 'vitest';
import {
  calculateActivityEmissions,
  calculateBatchEmissions,
  annualizeFromDaily,
  benchmarkComparison,
  generateRecommendations,
  calculateStreak,
  ValidationError,
} from '../lib/calculator.js';

describe('calculateActivityEmissions', () => {
  it('calculates correct CO2e for a simple car trip', () => {
    const result = calculateActivityEmissions({
      category: 'transport',
      type: 'car_petrol_medium',
      quantity: 10,
    });
    expect(result).toBeCloseTo(1.7, 3);
  });

  it('calculates correct CO2e for food', () => {
    const result = calculateActivityEmissions({
      category: 'food',
      type: 'beef',
      quantity: 0.5,
    });
    expect(result).toBeCloseTo(13.5, 3);
  });

  it('returns 0 for zero-emission activities like walking', () => {
    const result = calculateActivityEmissions({
      category: 'transport',
      type: 'walking',
      quantity: 5,
    });
    expect(result).toBe(0);
  });

  it('throws ValidationError for unknown category', () => {
    expect(() =>
      calculateActivityEmissions({ category: 'space_travel', type: 'rocket', quantity: 1 })
    ).toThrow(ValidationError);
  });

  it('throws ValidationError for unknown type within a valid category', () => {
    expect(() =>
      calculateActivityEmissions({ category: 'transport', type: 'teleporter', quantity: 1 })
    ).toThrow(ValidationError);
  });

  it('throws ValidationError for negative quantity', () => {
    expect(() =>
      calculateActivityEmissions({ category: 'transport', type: 'car_petrol_medium', quantity: -5 })
    ).toThrow(ValidationError);
  });

  it('throws ValidationError for non-numeric quantity', () => {
    expect(() =>
      calculateActivityEmissions({ category: 'transport', type: 'car_petrol_medium', quantity: 'a lot' })
    ).toThrow(ValidationError);
  });

  it('throws ValidationError for implausibly large quantity', () => {
    expect(() =>
      calculateActivityEmissions({ category: 'transport', type: 'car_petrol_medium', quantity: 99_999_999 })
    ).toThrow(ValidationError);
  });

  it('accepts zero quantity', () => {
    const result = calculateActivityEmissions({
      category: 'transport',
      type: 'car_petrol_medium',
      quantity: 0,
    });
    expect(result).toBe(0);
  });
});

describe('calculateBatchEmissions', () => {
  it('sums multiple activities and groups by category', () => {
    const activities = [
      { category: 'transport', type: 'car_petrol_medium', quantity: 10 },
      { category: 'food', type: 'beef', quantity: 0.5 },
      { category: 'transport', type: 'bus_local', quantity: 5 },
    ];
    const result = calculateBatchEmissions(activities);
    expect(result.byCategory.transport).toBeCloseTo(1.7 + 0.525, 2);
    expect(result.byCategory.food).toBeCloseTo(13.5, 2);
    expect(result.total).toBeCloseTo(1.7 + 0.525 + 13.5, 2);
  });

  it('returns zero total for an empty array', () => {
    const result = calculateBatchEmissions([]);
    expect(result.total).toBe(0);
    expect(result.byCategory).toEqual({});
  });

  it('throws ValidationError if any activity in the batch is invalid', () => {
    const activities = [
      { category: 'transport', type: 'car_petrol_medium', quantity: 10 },
      { category: 'transport', type: 'car_petrol_medium', quantity: -1 },
    ];
    expect(() => calculateBatchEmissions(activities)).toThrow(ValidationError);
  });

  it('throws ValidationError if activities is not an array', () => {
    expect(() => calculateBatchEmissions('not an array')).toThrow(ValidationError);
  });
});

describe('annualizeFromDaily', () => {
  it('multiplies daily average by 365', () => {
    expect(annualizeFromDaily(10)).toBeCloseTo(3650, 1);
  });

  it('handles zero', () => {
    expect(annualizeFromDaily(0)).toBe(0);
  });
});

describe('benchmarkComparison', () => {
  it('flags a footprint above the global average as positive percent difference', () => {
    const result = benchmarkComparison(9400); // 2x global average
    const globalAvg = result.benchmarks.find((b) => b.benchmark === 'global_average_annual_kg');
    expect(globalAvg.percentDifference).toBeCloseTo(100, 0);
  });

  it('flags a footprint below the global average as negative percent difference', () => {
    const result = benchmarkComparison(2350); // half global average
    const globalAvg = result.benchmarks.find((b) => b.benchmark === 'global_average_annual_kg');
    expect(globalAvg.percentDifference).toBeCloseTo(-50, 0);
  });

  it('includes all defined benchmarks', () => {
    const result = benchmarkComparison(5000);
    expect(result.benchmarks.length).toBeGreaterThanOrEqual(5);
  });
});

describe('generateRecommendations', () => {
  it('recommends transit swap when frequent driving is detected', () => {
    const recentActivities = [
      { category: 'transport', type: 'car_petrol_medium', quantity: 10 },
      { category: 'transport', type: 'car_petrol_medium', quantity: 8 },
      { category: 'transport', type: 'car_petrol_medium', quantity: 12 },
    ];
    const recs = generateRecommendations({ transport: 50, food: 20 }, recentActivities);
    expect(recs.some((r) => r.id === 'switch_transit_2x')).toBe(true);
  });

  it('recommends beef reduction when frequent beef consumption is detected', () => {
    const recentActivities = [
      { category: 'food', type: 'beef', quantity: 0.5 },
      { category: 'food', type: 'beef', quantity: 0.3 },
    ];
    const recs = generateRecommendations({ food: 50, transport: 20 }, recentActivities);
    expect(recs.some((r) => r.id === 'reduce_beef')).toBe(true);
  });

  it('falls back to a maintain-habits message when nothing dominates', () => {
    const recs = generateRecommendations({ transport: 10, food: 10, energy: 10, goods: 10 }, []);
    expect(recs.length).toBeGreaterThan(0);
  });

  it('never returns more than 5 recommendations', () => {
    const recentActivities = [
      { category: 'transport', type: 'car_petrol_medium', quantity: 10 },
      { category: 'transport', type: 'car_petrol_medium', quantity: 10 },
      { category: 'transport', type: 'car_petrol_medium', quantity: 10 },
      { category: 'transport', type: 'flight_long_haul', quantity: 5000 },
      { category: 'food', type: 'beef', quantity: 1 },
      { category: 'food', type: 'beef', quantity: 1 },
    ];
    const recs = generateRecommendations(
      { transport: 80, food: 60, energy: 40, goods: 30 },
      recentActivities
    );
    expect(recs.length).toBeLessThanOrEqual(5);
  });

  it('sorts recommendations by estimated savings descending', () => {
    const recentActivities = [
      { category: 'transport', type: 'car_petrol_medium', quantity: 10 },
      { category: 'transport', type: 'car_petrol_medium', quantity: 10 },
      { category: 'transport', type: 'car_petrol_medium', quantity: 10 },
      { category: 'food', type: 'beef', quantity: 1 },
      { category: 'food', type: 'beef', quantity: 1 },
    ];
    const recs = generateRecommendations({ transport: 80, food: 60 }, recentActivities);
    for (let i = 1; i < recs.length; i++) {
      expect(recs[i - 1].estimatedAnnualSavingKg).toBeGreaterThanOrEqual(
        recs[i].estimatedAnnualSavingKg
      );
    }
  });
});

describe('calculateStreak', () => {
  it('returns 0 for empty input', () => {
    expect(calculateStreak([])).toBe(0);
  });

  it('counts consecutive days correctly ending today', () => {
    const today = new Date();
    const dates = [0, 1, 2].map((offset) => {
      const d = new Date(today);
      d.setDate(d.getDate() - offset);
      return d.toISOString();
    });
    expect(calculateStreak(dates)).toBe(3);
  });

  it('breaks streak on a gap', () => {
    const today = new Date();
    const dates = [0, 1, 3].map((offset) => {
      const d = new Date(today);
      d.setDate(d.getDate() - offset);
      return d.toISOString();
    });
    expect(calculateStreak(dates)).toBe(2);
  });

  it('returns 0 if the most recent activity is older than yesterday', () => {
    const old = new Date();
    old.setDate(old.getDate() - 5);
    expect(calculateStreak([old.toISOString()])).toBe(0);
  });

  it('deduplicates multiple activities logged on the same day', () => {
    const today = new Date().toISOString();
    expect(calculateStreak([today, today, today])).toBe(1);
  });
});
