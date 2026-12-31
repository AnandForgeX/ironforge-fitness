require('dotenv').config();
const db = require('../src/config/db');
const { seedIfEmpty } = require('../src/utils/seedData');

(async () => {
  try {
    await db.initDatabase();
    await seedIfEmpty({ force: true });
    console.log('[SEED] Database force-seeded successfully using driver:', db.getDriver());
    process.exit(0);
  } catch (err) {
    console.error('[SEED] Failed:', err);
    process.exit(1);
  }
})();
