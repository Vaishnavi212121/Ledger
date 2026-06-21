import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth } from '../lib/auth.js';

const router = Router();
router.use(requireAuth);

const goalSchema = z.object({
  category: z.enum(['transport', 'energy', 'food', 'goods', 'waste', 'overall']),
  targetKg: z.number().positive().max(1_000_000),
  period: z.enum(['weekly', 'monthly', 'annual']),
});

router.post('/', async (req, res) => {
  const parsed = goalSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid goal data', details: parsed.error.flatten() });
  }
  const { category, targetKg, period } = parsed.data;

  try {
    await pool.query(
      `UPDATE goals SET active = false WHERE user_id = $1 AND category = $2 AND active = true`,
      [req.userId, category]
    );
    const result = await pool.query(
      `INSERT INTO goals (user_id, category, target_kg, period)
       VALUES ($1, $2, $3, $4)
       RETURNING id, category, target_kg, period, created_at`,
      [req.userId, category, targetKg, period]
    );
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to set goal' });
  }
});

router.get('/', async (req, res) => {
  try {
    const goalsResult = await pool.query(
      `SELECT id, category, target_kg, period FROM goals WHERE user_id = $1 AND active = true`,
      [req.userId]
    );

    const goalsWithProgress = await Promise.all(
      goalsResult.rows.map(async (goal) => {
        const periodDays = { weekly: 7, monthly: 30, annual: 365 }[goal.period];
        const categoryFilter = goal.category === 'overall' ? '' : 'AND category = $3';
        const params =
          goal.category === 'overall'
            ? [req.userId, periodDays]
            : [req.userId, periodDays, goal.category];

        const progressResult = await pool.query(
          `SELECT COALESCE(SUM(co2e_kg), 0)::float AS used
           FROM activities
           WHERE user_id = $1 AND occurred_on >= CURRENT_DATE - $2::int ${categoryFilter}`,
          params
        );

        return {
          ...goal,
          usedKg: progressResult.rows[0].used,
          percentUsed: Math.round((progressResult.rows[0].used / goal.target_kg) * 1000) / 10,
        };
      })
    );

    return res.json({ goals: goalsWithProgress });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch goals' });
  }
});

export default router;
