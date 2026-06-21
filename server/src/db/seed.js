import bcrypt from 'bcryptjs';
import { pool } from './pool.js';
import { calculateActivityEmissions } from '../lib/calculator.js';

const DEMO_EMAIL = 'demo@ledger.app';
const DEMO_PASSWORD = 'DemoPass123!';

const sampleActivities = [
  { category: 'transport', type: 'car_petrol_medium', quantity: 18, unit: 'km', daysAgo: 0 },
  { category: 'food', type: 'meat_light_meal', quantity: 1, unit: 'meal', daysAgo: 0 },
  { category: 'transport', type: 'rail_national', quantity: 22, unit: 'km', daysAgo: 1 },
  { category: 'food', type: 'vegetarian_meal', quantity: 2, unit: 'meal', daysAgo: 1 },
  { category: 'energy', type: 'electricity_grid_avg', quantity: 9.5, unit: 'kWh', daysAgo: 1 },
  { category: 'transport', type: 'car_petrol_medium', quantity: 25, unit: 'km', daysAgo: 2 },
  { category: 'food', type: 'beef', quantity: 0.3, unit: 'kg', daysAgo: 2 },
  { category: 'transport', type: 'bicycle', quantity: 8, unit: 'km', daysAgo: 3 },
  { category: 'food', type: 'vegan_meal', quantity: 1, unit: 'meal', daysAgo: 3 },
  { category: 'goods', type: 'clothing_item_fastfashion', quantity: 1, unit: 'item', daysAgo: 4 },
  { category: 'transport', type: 'bus_local', quantity: 12, unit: 'km', daysAgo: 5 },
  { category: 'energy', type: 'natural_gas_kwh', quantity: 14, unit: 'kWh', daysAgo: 5 },
  { category: 'transport', type: 'car_petrol_medium', quantity: 30, unit: 'km', daysAgo: 6 },
  { category: 'food', type: 'beef', quantity: 0.25, unit: 'kg', daysAgo: 7 },
];

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

    const userResult = await client.query(
      `INSERT INTO users (email, password_hash, display_name, region)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET display_name = EXCLUDED.display_name
       RETURNING id`,
      [DEMO_EMAIL, passwordHash, 'Demo User', 'global']
    );
    const userId = userResult.rows[0].id;

    await client.query('DELETE FROM activities WHERE user_id = $1', [userId]);

    for (const activity of sampleActivities) {
      const co2e = calculateActivityEmissions(activity);
      const occurredOn = new Date(Date.now() - activity.daysAgo * 86400000)
        .toISOString()
        .slice(0, 10);
      await client.query(
        `INSERT INTO activities (user_id, category, type, quantity, unit, co2e_kg, occurred_on)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [userId, activity.category, activity.type, activity.quantity, activity.unit, co2e, occurredOn]
      );
    }

    await client.query(
      `INSERT INTO goals (user_id, category, target_kg, period)
       VALUES ($1, 'overall', $2, 'weekly')
       ON CONFLICT DO NOTHING`,
      [userId, 40]
    );

    await client.query('COMMIT');
    // eslint-disable-next-line no-console
    console.log(`Seed complete. Demo login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  } catch (err) {
    await client.query('ROLLBACK');
    // eslint-disable-next-line no-console
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
