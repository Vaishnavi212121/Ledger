import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth } from '../lib/auth.js';
import { calculateActivityEmissions, ValidationError } from '../lib/calculator.js';
import { EMISSION_FACTORS } from '../lib/emissionFactors.js';

const router = Router();
router.use(requireAuth);

const CATEGORIES = Object.keys(EMISSION_FACTORS);

const activitySchema = z.object({
  category: z.enum(CATEGORIES),
  type: z.string().min(1),
  quantity: z.number().nonnegative().max(1_000_000),
  unit: z.string().min(1).max(20),
  occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().max(500).optional(),
});

router.post('/', async (req, res) => {
  const parsed = activitySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid activity data', details: parsed.error.flatten() });
  }
  const { category, type, quantity, unit, occurredOn, note } = parsed.data;

  try {
    const co2e = calculateActivityEmissions({ category, type, quantity });
    const result = await pool.query(
      `INSERT INTO activities (user_id, category, type, quantity, unit, co2e_kg, occurred_on, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, category, type, quantity, unit, co2e_kg, occurred_on, note, created_at`,
      [req.userId, category, type, quantity, unit, co2e, occurredOn, note || null]
    );
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err instanceof ValidationError) {
      return res.status(400).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Failed to log activity' });
  }
});

router.get('/', async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
  const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);

  try {
    const result = await pool.query(
      `SELECT id, category, type, quantity, unit, co2e_kg, occurred_on, note, created_at
       FROM activities
       WHERE user_id = $1
       ORDER BY occurred_on DESC, created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.userId, limit, offset]
    );
    return res.json({ activities: result.rows });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch activities' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM activities WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Activity not found' });
    }
    return res.status(204).send();
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete activity' });
  }
});

export default router;
