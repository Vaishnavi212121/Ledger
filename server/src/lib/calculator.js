// calculator.js
// Core emissions calculation engine. Pure functions only — no I/O, no
// framework dependencies — so this module is trivially unit-testable
// and can be reused unchanged on the client for instant local previews.

import { EMISSION_FACTORS, BENCHMARKS } from './emissionFactors.js';

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Look up an emission factor, throwing a clear error if the category/key
 * combination doesn't exist rather than silently returning undefined.
 */
function getFactor(category, key) {
  const table = EMISSION_FACTORS[category];
  if (!table) {
    throw new ValidationError(`Unknown emissions category: "${category}"`);
  }
  const factor = table[key];
  if (factor === undefined) {
    throw new ValidationError(`Unknown activity "${key}" in category "${category}"`);
  }
  return factor;
}

/**
 * Calculate kg CO2e for a single logged activity.
 *
 * @param {Object} activity
 * @param {string} activity.category - transport | energy | food | goods | waste
 * @param {string} activity.type - the specific factor key within the category
 * @param {number} activity.quantity - amount in the factor's native unit
 * @returns {number} kg CO2e, rounded to 3 decimal places
 */
export function calculateActivityEmissions(activity) {
  if (!activity || typeof activity !== 'object') {
    throw new ValidationError('Activity must be an object');
  }
  const { category, type, quantity } = activity;

  if (typeof quantity !== 'number' || Number.isNaN(quantity) || quantity < 0) {
    throw new ValidationError('Quantity must be a non-negative number');
  }
  if (quantity > 1_000_000) {
    throw new ValidationError('Quantity exceeds plausible bounds');
  }

  const factor = getFactor(category, type);
  const co2e = factor * quantity;
  return Math.round(co2e * 1000) / 1000;
}

/**
 * Calculate total emissions for a batch of activities, grouped by category.
 */
export function calculateBatchEmissions(activities) {
  if (!Array.isArray(activities)) {
    throw new ValidationError('Activities must be an array');
  }

  const byCategory = {};
  let total = 0;

  for (const activity of activities) {
    const co2e = calculateActivityEmissions(activity);
    byCategory[activity.category] = (byCategory[activity.category] || 0) + co2e;
    total += co2e;
  }

  for (const key of Object.keys(byCategory)) {
    byCategory[key] = Math.round(byCategory[key] * 1000) / 1000;
  }

  return {
    total: Math.round(total * 1000) / 1000,
    byCategory,
  };
}

/**
 * Project a daily/weekly total to an annualized figure for benchmarking.
 */
export function annualizeFromDaily(dailyAvgKg) {
  return Math.round(dailyAvgKg * 365 * 1000) / 1000;
}

/**
 * Compare an annualized footprint against published reference points.
 */
export function benchmarkComparison(annualKg) {
  const entries = Object.entries(BENCHMARKS).map(([key, value]) => ({
    benchmark: key,
    value,
    percentDifference: Math.round(((annualKg - value) / value) * 1000) / 10,
  }));
  return {
    annualKg,
    benchmarks: entries,
  };
}

/**
 * Generate personalized, actionable recommendations based on which
 * category dominates the user's footprint. Each recommendation includes
 * an estimated annual kg CO2e saving so suggestions are ranked by impact,
 * not generic advice ordering.
 */
export function generateRecommendations(byCategory, recentActivities = []) {
  const recommendations = [];
  const total = Object.values(byCategory).reduce((a, b) => a + b, 0) || 1;

  const transportShare = (byCategory.transport || 0) / total;
  const foodShare = (byCategory.food || 0) / total;
  const energyShare = (byCategory.energy || 0) / total;
  const goodsShare = (byCategory.goods || 0) / total;

  // Detect specific high-impact activity patterns in recent logs.
  const hasFrequentDriving = recentActivities.filter(
    (a) => a.category === 'transport' && a.type?.startsWith('car_')
  ).length >= 3;
  const hasFrequentBeef = recentActivities.filter(
    (a) => a.category === 'food' && a.type === 'beef'
  ).length >= 2;
  const hasFlights = recentActivities.some(
    (a) => a.category === 'transport' && a.type?.startsWith('flight_')
  );

  if (hasFrequentDriving) {
    recommendations.push({
      id: 'switch_transit_2x',
      category: 'transport',
      title: 'Swap two weekly car trips for transit or cycling',
      detail:
        'You\u2019ve logged frequent car trips this period. Replacing two short trips a week with rail, bus, or bike cuts both emissions and fuel cost.',
      estimatedAnnualSavingKg: 280,
      effort: 'medium',
    });
  }

  if (transportShare > 0.35 && !hasFrequentDriving) {
    recommendations.push({
      id: 'transport_largest_share',
      category: 'transport',
      title: 'Transport is your largest category — consider a hybrid or EV for your next vehicle',
      detail:
        'Transport makes up a large share of your footprint. Even a hybrid cuts per-km emissions by roughly a third versus a petrol mid-size car.',
      estimatedAnnualSavingKg: 420,
      effort: 'high',
    });
  }

  if (hasFlights) {
    recommendations.push({
      id: 'flight_alternative',
      category: 'transport',
      title: 'Consider rail for routes under 700km',
      detail:
        'Short-haul flights carry a disproportionate per-km footprint. Rail alternatives on regional routes typically cut trip emissions by 80% or more.',
      estimatedAnnualSavingKg: 180,
      effort: 'medium',
    });
  }

  if (hasFrequentBeef) {
    recommendations.push({
      id: 'reduce_beef',
      category: 'food',
      title: 'Swap beef for poultry or legumes twice a week',
      detail:
        'Beef has roughly 5x the footprint of poultry and 35x that of legumes per kg. Two weekly swaps meaningfully reduce your food emissions without cutting meat entirely.',
      estimatedAnnualSavingKg: 240,
      effort: 'low',
    });
  } else if (foodShare > 0.3) {
    recommendations.push({
      id: 'one_plant_day',
      category: 'food',
      title: 'Add one fully plant-based day per week',
      detail:
        'Food is a significant share of your footprint. One plant-based day weekly is a manageable change with a measurable annual effect.',
      estimatedAnnualSavingKg: 130,
      effort: 'low',
    });
  }

  if (energyShare > 0.25) {
    recommendations.push({
      id: 'renewable_tariff',
      category: 'energy',
      title: 'Check if a renewable electricity tariff is available to you',
      detail:
        'Energy is a notable share of your footprint. Where available, renewable tariffs can cut grid electricity emissions by 90%+ at little or no cost premium.',
      estimatedAnnualSavingKg: 520,
      effort: 'low',
    });
  }

  if (goodsShare > 0.2) {
    recommendations.push({
      id: 'buy_less_durable',
      category: 'goods',
      title: 'Favor durable goods over fast-fashion replacements',
      detail:
        'Purchases make up a meaningful share of your footprint. Durable items are typically replaced half as often, lowering embodied emissions per year of use.',
      estimatedAnnualSavingKg: 95,
      effort: 'low',
    });
  }

  // Always include at least one recommendation so the UI never shows empty.
  if (recommendations.length === 0) {
    recommendations.push({
      id: 'maintain_habits',
      category: 'general',
      title: 'Your footprint is well-balanced — keep logging to track trends',
      detail:
        'No single category dominates your footprint right now. Keep logging activities to catch trends early as your routine changes.',
      estimatedAnnualSavingKg: 0,
      effort: 'low',
    });
  }

  return recommendations
    .sort((a, b) => b.estimatedAnnualSavingKg - a.estimatedAnnualSavingKg)
    .slice(0, 5);
}

/**
 * Compute a day-over-day or week-over-week streak of consecutive days
 * with at least one logged activity, used for engagement/gamification.
 */
export function calculateStreak(activityDates) {
  if (!Array.isArray(activityDates) || activityDates.length === 0) return 0;

  const uniqueDays = [...new Set(activityDates.map((d) => new Date(d).toISOString().slice(0, 10)))]
    .sort()
    .reverse();

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  if (uniqueDays[0] !== today && uniqueDays[0] !== yesterday) return 0;

  let streak = 1;
  for (let i = 0; i < uniqueDays.length - 1; i++) {
    const current = new Date(uniqueDays[i]);
    const next = new Date(uniqueDays[i + 1]);
    const diffDays = Math.round((current - next) / 86400000);
    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export default {
  calculateActivityEmissions,
  calculateBatchEmissions,
  annualizeFromDaily,
  benchmarkComparison,
  generateRecommendations,
  calculateStreak,
  ValidationError,
};
