const mysql = require('mysql2/promise');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { DatabaseSync } = require('node:sqlite');

let driver = null; // 'mysql' | 'sqlite'
let mysqlPool = null;
let sqliteDb = null;

const SQLITE_SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('admin', 'member')),
  phone TEXT DEFAULT NULL,
  avatar_url TEXT DEFAULT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS trainers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT DEFAULT NULL,
  specialization TEXT NOT NULL,
  experience_years INTEGER NOT NULL DEFAULT 1,
  certifications TEXT DEFAULT NULL,
  bio TEXT DEFAULT NULL,
  photo_url TEXT DEFAULT NULL,
  instagram_handle TEXT DEFAULT NULL,
  availability TEXT DEFAULT 'Mon - Sat, 6:00 AM - 8:00 PM',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS membership_plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  tagline TEXT DEFAULT NULL,
  monthly_price REAL NOT NULL,
  duration_days INTEGER NOT NULL DEFAULT 30,
  duration_label TEXT NOT NULL DEFAULT '1 Month',
  facilities TEXT NOT NULL,
  personal_training TEXT NOT NULL,
  gym_access TEXT NOT NULL,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  member_code TEXT NOT NULL UNIQUE,
  phone TEXT DEFAULT NULL,
  gender TEXT DEFAULT NULL,
  date_of_birth TEXT DEFAULT NULL,
  address TEXT DEFAULT NULL,
  emergency_contact TEXT DEFAULT NULL,
  fitness_goal TEXT DEFAULT NULL,
  assigned_trainer_id INTEGER DEFAULT NULL REFERENCES trainers(id) ON DELETE SET NULL,
  joined_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'expired', 'suspended')),
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS memberships (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  plan_id INTEGER NOT NULL REFERENCES membership_plans(id) ON DELETE RESTRICT,
  start_date TEXT NOT NULL,
  expiry_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'expired', 'cancelled', 'pending')),
  auto_renew INTEGER NOT NULL DEFAULT 0,
  notes TEXT DEFAULT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS coupons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT NULL,
  discount_type TEXT NOT NULL DEFAULT 'percentage' CHECK(discount_type IN ('percentage', 'fixed')),
  discount_value REAL NOT NULL,
  min_purchase_amount REAL NOT NULL DEFAULT 0.00,
  max_usage_limit INTEGER DEFAULT NULL,
  usage_count INTEGER NOT NULL DEFAULT 0,
  expiry_date TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  is_public INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  membership_id INTEGER DEFAULT NULL REFERENCES memberships(id) ON DELETE SET NULL,
  plan_id INTEGER NOT NULL REFERENCES membership_plans(id) ON DELETE RESTRICT,
  coupon_id INTEGER DEFAULT NULL REFERENCES coupons(id) ON DELETE SET NULL,
  transaction_id TEXT NOT NULL UNIQUE,
  gateway TEXT NOT NULL DEFAULT 'sandbox',
  payment_method TEXT NOT NULL DEFAULT 'card',
  original_amount REAL NOT NULL,
  discount_amount REAL NOT NULL DEFAULT 0.00,
  final_amount REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed' CHECK(status IN ('completed', 'pending', 'failed', 'refunded')),
  paid_at TEXT NOT NULL,
  notes TEXT DEFAULT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS coupon_usage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  coupon_id INTEGER NOT NULL REFERENCES coupons(id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  payment_id INTEGER DEFAULT NULL REFERENCES payments(id) ON DELETE SET NULL,
  discount_applied REAL NOT NULL,
  used_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS workout_programs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'All Levels' CHECK(difficulty IN ('Beginner', 'Intermediate', 'Advanced', 'All Levels')),
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  schedule_days TEXT NOT NULL,
  schedule_time TEXT NOT NULL,
  trainer_id INTEGER DEFAULT NULL REFERENCES trainers(id) ON DELETE SET NULL,
  max_capacity INTEGER NOT NULL DEFAULT 20,
  description TEXT DEFAULT NULL,
  image_url TEXT DEFAULT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  attendance_date TEXT NOT NULL,
  check_in_time TEXT NOT NULL,
  check_out_time TEXT DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  recorded_by INTEGER DEFAULT NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'contacted', 'resolved')),
  admin_notes TEXT DEFAULT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS website_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS password_resets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  sid TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS missed_gym_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  missed_date TEXT NOT NULL,
  email_to TEXT NOT NULL,
  email_status TEXT NOT NULL DEFAULT 'logged' CHECK(email_status IN ('sent', 'logged', 'failed')),
  email_subject TEXT NOT NULL,
  email_error TEXT DEFAULT NULL,
  sent_at TEXT NOT NULL,
  UNIQUE(member_id, missed_date)
);
`;

async function ensureMySQLSchema(pool) {
  const schemaPath = path.join(__dirname, '../../database/schema.sql');
  const raw = fs.readFileSync(schemaPath, 'utf8');
  const dbName = process.env.DB_NAME || 'ironforge_fitness';

  // Ensure database exists first
  const bootstrapConn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  await bootstrapConn.query(
    `CREATE DATABASE IF NOT EXISTS \`${dbName.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
  );
  await bootstrapConn.end();

  // Execute table definitions on pool
  const statements = raw
    .replace(/--.*$/gm, '')
    .split(';')
    .map(s => s.trim())
    .filter(s => s && !/^CREATE DATABASE/i.test(s) && !/^USE /i.test(s));

  for (const stmt of statements) {
    await pool.query(stmt);
  }
}

async function initDatabase() {
  if (driver) return driver;

  const preferred = (process.env.DB_DRIVER || 'auto').toLowerCase();

  if (preferred === 'mysql' || preferred === 'auto') {
    try {
      const pool = mysql.createPool({
        host: process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'ironforge_fitness',
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        dateStrings: true
      });

      await ensureMySQLSchema(pool);
      await pool.query('SELECT 1');
      mysqlPool = pool;
      driver = 'mysql';
      console.log('[DB] Connected to MySQL database:', process.env.DB_NAME || 'ironforge_fitness');
      return driver;
    } catch (err) {
      if (preferred === 'mysql') {
        console.error('[DB] MySQL connection failed (DB_DRIVER=mysql):', err.message);
        throw err;
      }
      console.warn('[DB] MySQL unavailable locally (' + err.code + '). Using embedded SQLite fallback (data/ironforge.db).');
    }
  }

  const dataDir = process.env.VERCEL
    ? os.tmpdir()
    : path.join(__dirname, '../../data');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'ironforge.db');
  sqliteDb = new DatabaseSync(dbPath);
  sqliteDb.exec(SQLITE_SCHEMA);
  driver = 'sqlite';
  console.log('[DB] Connected to SQLite database:', dbPath);
  return driver;
}

function normalizeParams(params = []) {
  return params.map(v => {
    if (v === undefined) return null;
    if (typeof v === 'boolean') return v ? 1 : 0;
    return v;
  });
}

async function query(sql, params = []) {
  if (!driver) await initDatabase();
  const safeParams = normalizeParams(params);

  if (driver === 'mysql') {
    const [rows] = await mysqlPool.execute(sql, safeParams);
    return rows;
  }

  const stmt = sqliteDb.prepare(sql);
  const trimmed = sql.trim().toUpperCase();
  if (trimmed.startsWith('SELECT') || trimmed.startsWith('WITH') || trimmed.startsWith('PRAGMA')) {
    return stmt.all(...safeParams);
  }
  const info = stmt.run(...safeParams);
  return {
    insertId: Number(info.lastInsertRowid || 0),
    affectedRows: Number(info.changes || 0)
  };
}

async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return Array.isArray(rows) ? (rows[0] || null) : null;
}

async function transaction(fn) {
  if (!driver) await initDatabase();

  if (driver === 'mysql') {
    const conn = await mysqlPool.getConnection();
    try {
      await conn.beginTransaction();
      const tx = {
        query: async (sql, params = []) => {
          const [rows] = await conn.execute(sql, normalizeParams(params));
          return rows;
        },
        queryOne: async (sql, params = []) => {
          const [rows] = await conn.execute(sql, normalizeParams(params));
          return Array.isArray(rows) ? (rows[0] || null) : null;
        }
      };
      const result = await fn(tx);
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  sqliteDb.exec('BEGIN TRANSACTION');
  try {
    const tx = {
      query: async (sql, params = []) => query(sql, params),
      queryOne: async (sql, params = []) => queryOne(sql, params)
    };
    const result = await fn(tx);
    sqliteDb.exec('COMMIT');
    return result;
  } catch (err) {
    sqliteDb.exec('ROLLBACK');
    throw err;
  }
}

function getDriver() {
  return driver;
}

module.exports = {
  initDatabase,
  query,
  queryOne,
  transaction,
  getDriver
};
