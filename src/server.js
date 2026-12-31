require('dotenv').config();
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');

const db = require('./config/db');
const { seedIfEmpty } = require('./utils/seedData');
const DatabaseSessionStore = require('./utils/sessionStore');
const { uploadsDir } = require('./middleware/upload');

const authRoutes = require('./routes/authRoutes');
const publicRoutes = require('./routes/publicRoutes');
const memberRoutes = require('./routes/memberRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const PORT = Number(process.env.PORT || 3000);
app.set('trust proxy', 1);

async function runSafeMigrations() {
  // Ensure founded_year & updated brand copy settings exist
  const defaultSettings = [
    ['gym_name', 'IRONFORGE FITNESS'],
    ['tagline', 'Strength isn\'t given. It\'s forged.'],
    ['hero_heading', 'BUILT THROUGH DISCIPLINE.'],
    ['hero_subheading', 'Strength isn\'t given. It\'s forged.'],
    ['founded_year', '2014']
  ];
  for (const [k, v] of defaultSettings) {
    const existing = await db.queryOne('SELECT setting_key FROM website_settings WHERE setting_key = ?', [k]);
    if (!existing) {
      await db.query('INSERT INTO website_settings (setting_key, setting_value) VALUES (?, ?)', [k, v]);
    }
  }

  // Upgrade legacy Basic/Premium/Elite plans to the 4 required duration plans
  // while preserving existing plan IDs so memberships/payments FKs stay intact.
  const targetPlans = [
    {
      id: 1,
      matchSlug: 'basic-membership',
      name: 'Monthly',
      slug: 'monthly-membership',
      tagline: 'Full floor access with zero long-term commitment.',
      monthly_price: 79.00,
      duration_days: 30,
      duration_label: '1 Month',
      facilities: JSON.stringify([
        '24/7 Biometric Floor & Cardio Deck Access',
        'Competition Calibrated Barbell Platforms',
        'Luxury Locker Rooms, Rain Showers & Towels',
        '1 Baseline InBody Composition Scan'
      ]),
      personal_training: 'Optional Add-on Sessions',
      gym_access: '24/7 Unlimited Access',
      is_featured: 0,
      sort_order: 1
    },
    {
      id: 2,
      matchSlug: 'premium-membership',
      name: 'Quarterly',
      slug: 'quarterly-membership',
      tagline: 'Ninety days of structured progression and conditioning classes.',
      monthly_price: 219.00,
      duration_days: 90,
      duration_label: '3 Months',
      facilities: JSON.stringify([
        'Everything in Monthly Membership',
        'Unlimited Strength & Conditioning Classes',
        'Infrared Sauna & Steam Recovery Suite',
        'Monthly InBody 3D Composition Analysis',
        'Structured 12-Week Training Blueprint'
      ]),
      personal_training: '2 Guided Coaching Sessions Included',
      gym_access: '24/7 Unlimited + Performance Turf',
      is_featured: 1,
      sort_order: 2
    },
    {
      id: 3,
      matchSlug: 'elite-membership',
      name: 'Half-Yearly',
      slug: 'half-yearly-membership',
      tagline: 'Committed six-month athletic transformation block.',
      monthly_price: 419.00,
      duration_days: 180,
      duration_label: '6 Months',
      facilities: JSON.stringify([
        'Everything in Quarterly Membership',
        'Cold Plunge & Contrast Recovery Lounge',
        'Bi-Weekly Physique & Force Check-ins',
        'Custom Macro & Nutrition Architecture',
        '1 Guest Pass Every Month'
      ]),
      personal_training: '6 Personal Training Sessions Included',
      gym_access: '24/7 Priority All-Zone Access',
      is_featured: 0,
      sort_order: 3
    },
    {
      id: 4,
      matchSlug: 'yearly-membership',
      name: 'Yearly',
      slug: 'yearly-membership',
      tagline: 'The complete annual commitment for dedicated athletes.',
      monthly_price: 749.00,
      duration_days: 365,
      duration_label: '12 Months',
      facilities: JSON.stringify([
        'Everything in Half-Yearly Membership',
        'Dedicated Private Locker & Laundry Service',
        'Unlimited Specialty Olympic & Hypertrophy Labs',
        'Quarterly Bloodwork & Recovery Consultation',
        '2 Guest Passes Every Month',
        'IronForge Founder Apparel Kit'
      ]),
      personal_training: '12 Dedicated 1-on-1 PT Sessions',
      gym_access: '24/7 All-Access VIP + Recovery Lounge',
      is_featured: 0,
      sort_order: 4
    }
  ];

  const legacyBasic = await db.queryOne('SELECT id FROM membership_plans WHERE slug = ?', ['basic-membership']);
  if (legacyBasic) {
    for (const p of targetPlans.slice(0, 3)) {
      await db.query(
        `UPDATE membership_plans
         SET name = ?, slug = ?, tagline = ?, monthly_price = ?, duration_days = ?, duration_label = ?,
             facilities = ?, personal_training = ?, gym_access = ?, is_featured = ?, sort_order = ?, is_active = 1
         WHERE id = ?`,
        [p.name, p.slug, p.tagline, p.monthly_price, p.duration_days, p.duration_label, p.facilities, p.personal_training, p.gym_access, p.is_featured, p.sort_order, p.id]
      );
    }
  }

  const hasYearly = await db.queryOne('SELECT id FROM membership_plans WHERE slug = ?', ['yearly-membership']);
  if (!hasYearly) {
    const y = targetPlans[3];
    await db.query(
      `INSERT INTO membership_plans (name, slug, tagline, monthly_price, duration_days, duration_label, facilities, personal_training, gym_access, is_featured, is_active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [y.name, y.slug, y.tagline, y.monthly_price, y.duration_days, y.duration_label, y.facilities, y.personal_training, y.gym_access, y.is_featured, y.sort_order]
    );
  }

  // Ensure brand-new unique coach image for Meera Verma (formerly Nadia Kurosawa)
  await db.query("UPDATE trainers SET photo_url = '/images/coach-nadia.jpg' WHERE email IN ('nadia.kurosawa@ironforge.fit', 'meera.verma@ironforge.fit')");

  // Normalize the 5 core editorial training programs with distinct photography
  const corePrograms = [
    {
      matchTitles: ['IRON BARBELL FOUNDATION', 'Strength Training'],
      title: 'Strength Training',
      category: 'Strength Training',
      difficulty: 'All Levels',
      duration_minutes: 65,
      schedule_days: 'Mon / Wed / Fri',
      schedule_time: '6:30 AM & 6:00 PM',
      max_capacity: 16,
      description: 'Periodized compound barbell squats, deadlifts, presses, and engineered overload blocks built for raw force output.',
      image_url: '/images/program-strength.jpg'
    },
    {
      matchTitles: ['HYPERTROPHY ARCHITECT', 'Bodybuilding'],
      title: 'Bodybuilding',
      category: 'Bodybuilding',
      difficulty: 'Intermediate',
      duration_minutes: 75,
      schedule_days: 'Mon / Tue / Thu / Fri',
      schedule_time: '7:30 PM',
      max_capacity: 14,
      description: 'Mechanical-tension hypertrophy programming targeting balanced muscular symmetry, joint health, and progressive volume.',
      image_url: '/images/facility-training.jpg'
    },
    {
      matchTitles: ['KETTLEBELL & MOBILITY FLOW', 'Functional Training'],
      title: 'Functional Training',
      category: 'Functional Training',
      difficulty: 'All Levels',
      duration_minutes: 55,
      schedule_days: 'Tue / Thu / Sat',
      schedule_time: '8:30 AM & 5:30 PM',
      max_capacity: 18,
      description: 'Multi-planar athletic movement, loaded carries, kettlebell ballistics, and core stability for real-world power.',
      image_url: '/images/facility-about.jpg'
    },
    {
      matchTitles: ['METCON APEX HIIT', 'Cardio & Conditioning'],
      title: 'Cardio & Conditioning',
      category: 'Cardio & Conditioning',
      difficulty: 'All Levels',
      duration_minutes: 45,
      schedule_days: 'Tue / Thu / Sat',
      schedule_time: '7:00 AM & 6:30 PM',
      max_capacity: 24,
      description: 'High-output metabolic intervals across sled turf lanes, assault bikes, ski ergs, and timed anaerobic finishers.',
      image_url: '/images/hero-gym.jpg'
    },
    {
      matchTitles: ['Personal Training'],
      title: 'Personal Training',
      category: 'Personal Training',
      difficulty: 'All Levels',
      duration_minutes: 60,
      schedule_days: 'By Appointment (Daily)',
      schedule_time: '6:00 AM - 9:00 PM',
      max_capacity: 1,
      description: 'Dedicated one-on-one coaching covering biomechanical assessment, custom periodization, nutrition strategy, and accountability.',
      image_url: '/images/hero-forge.jpg'
    }
  ];

  const trainers = await db.query('SELECT id FROM trainers ORDER BY id ASC');
  for (let i = 0; i < corePrograms.length; i++) {
    const prog = corePrograms[i];
    const trainerId = trainers[i % Math.max(1, trainers.length)]?.id || null;
    const matches = await db.query(
      `SELECT id FROM workout_programs WHERE title IN (${prog.matchTitles.map(() => '?').join(',')}) ORDER BY id ASC`,
      prog.matchTitles
    );
    if (matches.length === 0) {
      await db.query(
        `INSERT INTO workout_programs (title, category, difficulty, duration_minutes, schedule_days, schedule_time, trainer_id, max_capacity, description, image_url, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [prog.title, prog.category, prog.difficulty, prog.duration_minutes, prog.schedule_days, prog.schedule_time, trainerId, prog.max_capacity, prog.description, prog.image_url]
      );
    } else {
      const keepId = matches[0].id;
      await db.query(
        `UPDATE workout_programs
         SET title = ?, category = ?, difficulty = ?, duration_minutes = ?, schedule_days = ?, schedule_time = ?, trainer_id = ?, max_capacity = ?, description = ?, image_url = ?, is_active = 1
         WHERE id = ?`,
        [prog.title, prog.category, prog.difficulty, prog.duration_minutes, prog.schedule_days, prog.schedule_time, trainerId, prog.max_capacity, prog.description, prog.image_url, keepId]
      );
      for (const extra of matches.slice(1)) {
        await db.query('DELETE FROM workout_programs WHERE id = ?', [extra.id]);
      }
    }
  }

  // One-time idempotent INR currency & Indian contact number migration
  const migratedINR = await db.queryOne("SELECT setting_value FROM website_settings WHERE setting_key = 'currency_migrated_inr'");
  if (!migratedINR || migratedINR.setting_value !== '1') {
    const upsertSetting = async (key, val) => {
      const existing = await db.queryOne('SELECT setting_key FROM website_settings WHERE setting_key = ?', [key]);
      if (existing) {
        await db.query('UPDATE website_settings SET setting_value = ? WHERE setting_key = ?', [val, key]);
      } else {
        await db.query('INSERT INTO website_settings (setting_key, setting_value) VALUES (?, ?)', [key, val]);
      }
    };

    await upsertSetting('currency_symbol', '₹');
    await upsertSetting('announcement_banner', 'LIMITED OFFER: Use code IRON20 for 20% OFF any Quarterly, Half-Yearly, or Yearly Membership!');
    await upsertSetting('map_lat', '32.8965');
    await upsertSetting('map_lng', '74.7376');

    // Update membership plan prices to realistic Indian gym pricing (INR)
    const inrPlans = [
      { slug: 'monthly-membership', price: 2499 },
      { slug: 'quarterly-membership', price: 6499 },
      { slug: 'half-yearly-membership', price: 11999 },
      { slug: 'yearly-membership', price: 19999 }
    ];
    for (const p of inrPlans) {
      await db.query('UPDATE membership_plans SET monthly_price = ? WHERE slug = ?', [p.price, p.slug]);
    }

    // Update coupons to realistic INR thresholds & flat discount
    await db.query(
      "UPDATE coupons SET min_purchase_amount = 2000, description = '20% OFF Quarterly, Half-Yearly & Yearly Plans' WHERE code = 'IRON20'"
    );
    await db.query(
      "UPDATE coupons SET code = 'FORGE500', discount_type = 'fixed', discount_value = 500, min_purchase_amount = 2000, description = '₹500 Instant Discount on Any Plan' WHERE code = 'FORGE15'"
    );
    await db.query(
      "UPDATE coupons SET min_purchase_amount = 10000, description = '30% OFF Half-Yearly & Yearly Plans' WHERE code = 'ELITE30'"
    );

    // Convert historical USD sample payment amounts to INR (1 USD = ₹84) once
    await db.query(
      `UPDATE payments
       SET original_amount = ROUND(original_amount * 84),
           discount_amount = ROUND(discount_amount * 84),
           final_amount = ROUND(final_amount * 84)`
    );
    await db.query('UPDATE coupon_usage SET discount_applied = ROUND(discount_applied * 84)');

    // Update sample US phone numbers & addresses to Indian (+91) numbers
    const trainerPhones = [
      ['marcus.thorne@ironforge.fit', '+91 98101 44120'],
      ['elena.vance@ironforge.fit', '+91 98101 44121'],
      ['devon.sterling@ironforge.fit', '+91 98101 44122'],
      ['nadia.kurosawa@ironforge.fit', '+91 98101 44123']
    ];
    for (const [email, ph] of trainerPhones) {
      await db.query('UPDATE trainers SET phone = ? WHERE email = ?', [ph, email]);
    }

    const indianMembers = await db.query("SELECT id, user_id, phone FROM members WHERE phone LIKE '+1%'");
    const sampleNumbers = [
      ['+91 95967 11001', 'Claire Mercer — +91 95967 11002', 'Sector 4, Akhnoor, Jammu, J&K'],
      ['+91 94191 22014', 'Rohan Verma — +91 94191 22015', 'Gandhi Nagar, Jammu, J&K'],
      ['+91 97974 33108', 'Priya Sharma — +91 97974 33109', 'Trikuta Nagar, Jammu, J&K'],
      ['+91 99060 44219', 'Vikram Rathore — +91 99060 44220', 'Channi Himmat, Jammu, J&K'],
      ['+91 96222 55312', 'Neha Kapoor — +91 96222 55313', 'Talab Tillo, Jammu, J&K'],
      ['+91 94190 66405', 'Arjun Mehta — +91 94190 66406', 'Main Bazaar, Akhnoor, J&K'],
      ['+91 98581 77518', 'Ananya Gupta — +91 98581 77519', 'Bakshi Nagar, Jammu, J&K'],
      ['+91 90860 88621', 'Kabir Singh — +91 90860 88622', 'Kachi Chawni, Jammu, J&K'],
      ['+91 94192 99734', 'Simran Kaur — +91 94192 99735', 'Rehari Colony, Jammu, J&K']
    ];
    for (let i = 0; i < indianMembers.length; i++) {
      const m = indianMembers[i];
      const [ph, ec, addr] = sampleNumbers[i % sampleNumbers.length];
      await db.query('UPDATE members SET phone = ?, emergency_contact = ?, address = ? WHERE id = ?', [ph, ec, addr, m.id]);
      await db.query('UPDATE users SET phone = ? WHERE id = ?', [ph, m.user_id]);
    }

    await db.query("UPDATE enquiries SET phone = '+91 98112 77001' WHERE phone LIKE '+1 (415) 889-1201'");
    await db.query("UPDATE enquiries SET phone = '+91 98112 77002' WHERE phone LIKE '+1 (415) 889-4432'");
    await db.query("UPDATE enquiries SET phone = '+91 98112 77003' WHERE phone LIKE '+1 (415) 889-7780'");

    await upsertSetting('currency_migrated_inr', '1');
  }

  // One-time idempotent Indian names migration (leaves real user accounts untouched)
  const migratedNames = await db.queryOne("SELECT setting_value FROM website_settings WHERE setting_key = 'indian_names_migrated'");
  if (!migratedNames || migratedNames.setting_value !== '1') {
    await db.query("UPDATE users SET full_name = 'Vikramaditya Rana (Admin)' WHERE email = 'admin@ironforge.fit' AND full_name = 'Aiden Stark (Admin)'");

    const userRenames = [
      ['alex.mercer@ironforge.fit', 'Arjun Verma', 'arjun.verma@ironforge.fit'],
      ['sophia.lin@example.com', 'Neha Kapoor', 'neha.kapoor@example.com'],
      ['jordan.hayes@example.com', 'Kabir Malhotra', 'kabir.malhotra@example.com'],
      ['tyler.brooks@example.com', 'Siddharth Joshi', 'siddharth.joshi@example.com'],
      ['liam.oconnor@example.com', 'Karan Dogra', 'karan.dogra@example.com'],
      ['camille.laurent@example.com', 'Riya Jamwal', 'riya.jamwal@example.com']
    ];
    for (const [oldEmail, newName, newEmail] of userRenames) {
      await db.query('UPDATE users SET full_name = ?, email = ? WHERE email = ?', [newName, newEmail, oldEmail]);
    }

    const trainerRenames = [
      ['marcus.thorne@ironforge.fit', 'Vikram Rathore', 'vikram.rathore@ironforge.fit', '@vikram_ironforge'],
      ['elena.vance@ironforge.fit', 'Ananya Sharma', 'ananya.sharma@ironforge.fit', '@ananyasharma_fit'],
      ['devon.sterling@ironforge.fit', 'Rohan Kulkarni', 'rohan.kulkarni@ironforge.fit', '@rohankulkarni_pro'],
      ['nadia.kurosawa@ironforge.fit', 'Meera Verma', 'meera.verma@ironforge.fit', '@meera_moves']
    ];
    for (const [oldEmail, newName, newEmail, newIg] of trainerRenames) {
      await db.query('UPDATE trainers SET full_name = ?, email = ?, instagram_handle = ? WHERE email = ?', [newName, newEmail, newIg, oldEmail]);
    }

    await db.query("UPDATE members SET emergency_contact = 'Sneha Verma — +91 95967 11002' WHERE emergency_contact LIKE 'Claire Mercer%'");
    await db.query("UPDATE attendance SET notes = 'PT Session with Rohan' WHERE notes = 'PT Session with Devon'");

    await db.query("UPDATE enquiries SET full_name = 'Aarav Gupta', email = 'aarav.gupta@example.com' WHERE email = 'daniel.cho@example.com'");
    await db.query("UPDATE enquiries SET full_name = 'Divya Rajput', email = 'divya.rajput@example.com', message = REPLACE(message, 'Marcus Thorne', 'Vikram Rathore') WHERE email = 'hannah.a@example.com'");
    await db.query("UPDATE enquiries SET full_name = 'Rajesh Mahajan', email = 'rajesh.mahajan@example.com' WHERE email = 'victor.r@example.com'");

    const existingFlag = await db.queryOne("SELECT setting_key FROM website_settings WHERE setting_key = 'indian_names_migrated'");
    if (existingFlag) {
      await db.query("UPDATE website_settings SET setting_value = '1' WHERE setting_key = 'indian_names_migrated'");
    } else {
      await db.query("INSERT INTO website_settings (setting_key, setting_value) VALUES ('indian_names_migrated', '1')");
    }
  }
}

let readyPromise = null;
function ensureReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      await db.initDatabase();
      await seedIfEmpty({ force: false });
      await runSafeMigrations();
    })().catch(err => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

app.use(async (req, res, next) => {
  try {
    await ensureReady();
    return next();
  } catch (err) {
    return next(err);
  }
});

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        frameSrc: ["'self'", 'https://www.google.com', 'https://maps.google.com'],
        connectSrc: ["'self'"]
      }
    }
  })
);

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    name: 'ironforge.sid',
    secret: process.env.SESSION_SECRET || 'ironforge_dev_secret',
    store: new DatabaseSessionStore(),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: 'auto',
      maxAge: 1000 * 60 * 60 * 24 * 7
    }
  })
);

// Static public assets & uploaded images
const publicDir = path.join(__dirname, '../public');
const clientDistDir = path.join(__dirname, '../client/dist');

app.use('/images', express.static(path.join(publicDir, 'images')));
app.use('/uploads', express.static(uploadsDir));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/member', memberRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', brand: 'IRONFORGE FITNESS', dbDriver: db.getDriver() });
});

// Serve built React SPA if available
if (fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));
  app.get('*', (req, res) => {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(404).json({ error: 'API endpoint not found.' });
    }
    return res.sendFile(path.join(clientDistDir, 'index.html'));
  });
} else {
  // Fallback if client has not been built yet
  app.use('/css', express.static(path.join(publicDir, 'css')));
  app.use('/js', express.static(path.join(publicDir, 'js')));
  app.get('/', (_req, res) => {
    res.sendFile(path.join(publicDir, 'pages/index.html'));
  });
}

// Global Error Handler
app.use((err, _req, res, _next) => {
  console.error('[ERROR]', err);
  res.status(err.statusCode || 500).json({
    error: err.message || 'Internal server error.'
  });
});

async function startServer() {
  await ensureReady();

  app.listen(PORT, () => {
    console.log(`\n==================================================`);
    console.log(`  IRONFORGE FITNESS Platform Running`);
    console.log(`  URL: http://localhost:${PORT}`);
    console.log(`  DB Driver: ${db.getDriver()}`);
    console.log(`  React SPA: ${fs.existsSync(clientDistDir) ? 'ENABLED (client/dist)' : 'NOT BUILT YET'}`);
    console.log(`==================================================\n`);
  });
}

if (require.main === module) {
  startServer().catch(err => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { app, startServer };
