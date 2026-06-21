import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../lib/auth.js';
import {
  annualizeFromDaily,
  benchmarkComparison,
  generateRecommendations,
  calculateStreak,
} from '../lib/calculator.js';

const router = Router();
router.use(requireAuth);

router.get('/summary', async (req, res) => {
  try {
    const periodDays = Math.min(parseInt(req.query.days, 10) || 30, 365);

    const totalsResult = await pool.query(
      `SELECT category, SUM(co2e_kg)::float AS total
       FROM activities
       WHERE user_id = $1 AND occurred_on >= CURRENT_DATE - $2::int
       GROUP BY category`,
      [req.userId, periodDays]
    );

    const byCategory = {};
    let total = 0;
    for (const row of totalsResult.rows) {
      byCategory[row.category] = row.total;
      total += row.total;
    }

    const dailyAvg = total / periodDays;
    const annualProjection = annualizeFromDaily(dailyAvg);
    const benchmarks = benchmarkComparison(annualProjection);

    const recentResult = await pool.query(
      `SELECT category, type, occurred_on FROM activities
       WHERE user_id = $1 AND occurred_on >= CURRENT_DATE - 14
       ORDER BY occurred_on DESC`,
      [req.userId]
    );

    const recommendations = generateRecommendations(byCategory, recentResult.rows);
    const streak = calculateStreak(recentResult.rows.map((r) => r.occurred_on));

    return res.json({
      periodDays,
      total: Math.round(total * 1000) / 1000,
      byCategory,
      dailyAvg: Math.round(dailyAvg * 1000) / 1000,
      annualProjection,
      benchmarks: benchmarks.benchmarks,
      recommendations,
      streak,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to compute summary' });
  }
});

router.get('/trend', async (req, res) => {
  try {
    const weeks = Math.min(parseInt(req.query.weeks, 10) || 8, 52);
    const result = await pool.query(
      `SELECT date_trunc('week', occurred_on)::date AS week_start,
              SUM(co2e_kg)::float AS total
       FROM activities
       WHERE user_id = $1 AND occurred_on >= CURRENT_DATE - ($2::int * 7)
       GROUP BY week_start
       ORDER BY week_start ASC`,
      [req.userId, weeks]
    );
    return res.json({ trend: result.rows });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to compute trend' });
  }
});

export default router;
