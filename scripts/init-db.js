require('dotenv').config();
const db = require('../src/config/db');
const { seedIfEmpty } = require('../src/utils/seedData');

(async () => {
  try {
    await db.initDatabase();
    await seedIfEmpty({ force: false });
    console.log('[INIT] Database initialized successfully using driver:', db.getDriver());
    process.exit(0);
  } catch (err) {
    console.error('[INIT] Failed:', err);
    process.exit(1);
  }
})();
