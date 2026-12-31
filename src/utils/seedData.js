const bcrypt = require('bcryptjs');
const db = require('../config/db');

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

function formatDateTime(date) {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

function addDays(baseDate, days) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + days);
  return d;
}

async function seedIfEmpty({ force = false } = {}) {
  const existingUsers = await db.queryOne('SELECT COUNT(*) AS cnt FROM users');
  if (!force && existingUsers && Number(existingUsers.cnt) > 0) {
    return false;
  }

  console.log('[SEED] Seeding IRONFORGE FITNESS sample data...');

  const adminHash = await bcrypt.hash('Admin@1234', 10);
  const memberHash = await bcrypt.hash('Member@1234', 10);
  const now = new Date();

  await db.transaction(async tx => {
    if (force) {
      await tx.query('DELETE FROM attendance');
      await tx.query('DELETE FROM coupon_usage');
      await tx.query('DELETE FROM payments');
      await tx.query('DELETE FROM memberships');
      await tx.query('DELETE FROM workout_programs');
      await tx.query('DELETE FROM members');
      await tx.query('DELETE FROM trainers');
      await tx.query('DELETE FROM membership_plans');
      await tx.query('DELETE FROM coupons');
      await tx.query('DELETE FROM enquiries');
      await tx.query('DELETE FROM users');
      await tx.query('DELETE FROM website_settings');
    }

    // 1. Website Settings
    const settings = [
      ['gym_name', 'IRONFORGE FITNESS'],
      ['tagline', 'Forged in Iron. Engineered for Performance.'],
      ['hero_heading', 'TRANSFORM YOUR BODY. TRANSFORM YOUR LIFE.'],
      ['hero_subheading', 'Train in a 28,000 sq. ft. black-steel performance sanctuary equipped with competition racks, recovery cryo-suites, and elite strength coaches.'],
      ['contact_email', 'concierge@ironforge.fit'],
      ['contact_phone', '+91 95967 26838'],
      ['address', 'Akhnoor, Jammu, J&K 181201'],
      ['opening_hours', '24/7 Biometric Access (Staffed 5:00 AM - 10:00 PM Daily)'],
      ['announcement_banner', 'LIMITED OFFER: Use code IRON20 for 20% OFF any Quarterly, Half-Yearly, or Yearly Membership!'],
      ['currency_symbol', '₹'],
      ['payment_gateway_mode', 'pending_verification'],
      ['instagram_url', 'https://instagram.com/ironforgefitness'],
      ['youtube_url', 'https://youtube.com/@ironforgefitness'],
      ['map_lat', '32.8965'],
      ['map_lng', '74.7376']
    ];

    for (const [k, v] of settings) {
      await tx.query(
        'INSERT INTO website_settings (setting_key, setting_value) VALUES (?, ?)',
        [k, v]
      );
    }

    // 2. Trainers
    const trainersData = [
      {
        full_name: 'Vikram Rathore',
        email: 'vikram.rathore@ironforge.fit',
        phone: '+91 98101 44120',
        specialization: 'Strength & Powerlifting',
        experience_years: 9,
        certifications: 'CSCS, USAPL Level 2, Precision Nutrition L1',
        bio: 'Former national powerlifting medalist specializing in raw barbell mechanics, progressive overload programming, and athletic force production.',
        photo_url: '/images/trainer-marcus.jpg',
        instagram_handle: '@vikram_ironforge',
        availability: 'Mon - Sat, 6:00 AM - 3:00 PM'
      },
      {
        full_name: 'Ananya Sharma',
        email: 'ananya.sharma@ironforge.fit',
        phone: '+91 98101 44121',
        specialization: 'HIIT & Metabolic Conditioning',
        experience_years: 7,
        certifications: 'NASM-CPT, CrossFit L2, TRX Elite Coach',
        bio: 'National-level track alumna designing high-output metabolic conditioning blocks that shred body fat while preserving explosive speed.',
        photo_url: '/images/trainer-elena.jpg',
        instagram_handle: '@ananyasharma_fit',
        availability: 'Mon - Fri, 7:00 AM - 7:00 PM'
      },
      {
        full_name: 'Rohan Kulkarni',
        email: 'rohan.kulkarni@ironforge.fit',
        phone: '+91 98101 44122',
        specialization: 'Hypertrophy & Physique Sculpting',
        experience_years: 11,
        certifications: 'IFBB Pro Prep Coach, ACE-CPT, FRCms Mobility',
        bio: 'Over a decade coaching physique athletes and executives through precision hypertrophy blocks, biomechanics optimization, and joint longevity.',
        photo_url: '/images/trainer-devon.jpg',
        instagram_handle: '@rohankulkarni_pro',
        availability: 'Tue - Sun, 9:00 AM - 8:00 PM'
      },
      {
        full_name: 'Meera Verma',
        email: 'meera.verma@ironforge.fit',
        phone: '+91 98101 44123',
        specialization: 'Functional Mobility & Kettlebells',
        experience_years: 6,
        certifications: 'SFG Level II, RYT-500, Functional Range Conditioning',
        bio: 'Integrates hardstyle kettlebell ballistics with end-range articular mobility so members lift heavier without pain.',
        photo_url: '/images/coach-nadia.jpg',
        instagram_handle: '@meera_moves',
        availability: 'Mon - Sat, 8:00 AM - 5:00 PM'
      }
    ];

    const trainerIds = [];
    for (const t of trainersData) {
      const res = await tx.query(
        `INSERT INTO trainers (full_name, email, phone, specialization, experience_years, certifications, bio, photo_url, instagram_handle, availability, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [t.full_name, t.email, t.phone, t.specialization, t.experience_years, t.certifications, t.bio, t.photo_url, t.instagram_handle, t.availability]
      );
      trainerIds.push(res.insertId);
    }

    // 3. Membership Plans (3 core required plans)
    const plansData = [
      {
        name: 'Basic Membership',
        slug: 'basic-membership',
        tagline: 'Essential iron & cardio foundation for consistent daily training.',
        monthly_price: 49.00,
        duration_days: 30,
        duration_label: '1 Month',
        facilities: JSON.stringify([
          'Competition Free Weights & Cardio Deck',
          'Digital App Workout & PR Tracking',
          'Luxury Locker Rooms & Rain Showers',
          '1 Complimentary InBody Scan'
        ]),
        personal_training: 'Pay-per-session Add-on',
        gym_access: 'Standard Hours (5:00 AM - 10:00 PM)',
        is_featured: 0,
        sort_order: 1
      },
      {
        name: 'Premium Membership',
        slug: 'premium-membership',
        tagline: '24/7 performance access, group conditioning & recovery suite.',
        monthly_price: 89.00,
        duration_days: 30,
        duration_label: '1 Month',
        facilities: JSON.stringify([
          '24/7 Biometric Facility Access',
          'Unlimited HIIT & Strength Group Classes',
          'Infrared Sauna & Steam Recovery Suite',
          'Bi-Weekly InBody 3D Body Composition',
          'Custom Macro & Nutrition Blueprint'
        ]),
        personal_training: '2 Guided PT Sessions / Month',
        gym_access: '24/7 Unlimited + Turf Performance Zone',
        is_featured: 1,
        sort_order: 2
      },
      {
        name: 'Elite Membership',
        slug: 'elite-membership',
        tagline: 'All-access VIP athlete experience with dedicated 1-on-1 coaching.',
        monthly_price: 149.00,
        duration_days: 30,
        duration_label: '1 Month',
        facilities: JSON.stringify([
          '24/7 VIP All-Club Priority Access',
          'Unlimited Specialty Classes & Olympic Platforms',
          'Cold Plunge, Cryo & Red-Light Recovery Lounge',
          'Private Dedicated Locker & Laundry Service',
          'Monthly Bloodwork & Supplement Consultation',
          '2 Guest Passes Every Month'
        ]),
        personal_training: '4 Dedicated 1-on-1 PT Sessions / Month',
        gym_access: '24/7 Global VIP + Executive Lounge',
        is_featured: 0,
        sort_order: 3
      }
    ];

    const planIds = [];
    for (const p of plansData) {
      const res = await tx.query(
        `INSERT INTO membership_plans (name, slug, tagline, monthly_price, duration_days, duration_label, facilities, personal_training, gym_access, is_featured, is_active, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        [p.name, p.slug, p.tagline, p.monthly_price, p.duration_days, p.duration_label, p.facilities, p.personal_training, p.gym_access, p.is_featured, p.sort_order]
      );
      planIds.push(res.insertId);
    }

    // 4. Coupons
    const couponsData = [
      {
        code: 'IRON20',
        description: '20% OFF Quarterly, Half-Yearly & Yearly Plans',
        discount_type: 'percentage',
        discount_value: 20,
        min_purchase_amount: 2000,
        max_usage_limit: 200,
        usage_count: 14,
        expiry_date: formatDate(addDays(now, 90)),
        is_active: 1,
        is_public: 1
      },
      {
        code: 'FORGE500',
        description: '₹500 Instant Discount on Any Plan',
        discount_type: 'fixed',
        discount_value: 500,
        min_purchase_amount: 2000,
        max_usage_limit: 100,
        usage_count: 8,
        expiry_date: formatDate(addDays(now, 60)),
        is_active: 1,
        is_public: 1
      },
      {
        code: 'ELITE30',
        description: '30% OFF Half-Yearly & Yearly Plans',
        discount_type: 'percentage',
        discount_value: 30,
        min_purchase_amount: 10000,
        max_usage_limit: 40,
        usage_count: 5,
        expiry_date: formatDate(addDays(now, 45)),
        is_active: 1,
        is_public: 1
      },
      {
        code: 'SUMMER10',
        description: 'Expired Legacy Promo (Test Validation)',
        discount_type: 'percentage',
        discount_value: 10,
        min_purchase_amount: 0,
        max_usage_limit: 50,
        usage_count: 12,
        expiry_date: formatDate(addDays(now, -15)),
        is_active: 0,
        is_public: 0
      }
    ];

    const couponIds = [];
    for (const c of couponsData) {
      const res = await tx.query(
        `INSERT INTO coupons (code, description, discount_type, discount_value, min_purchase_amount, max_usage_limit, usage_count, expiry_date, is_active, is_public)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [c.code, c.description, c.discount_type, c.discount_value, c.min_purchase_amount, c.max_usage_limit, c.usage_count, c.expiry_date, c.is_active, c.is_public]
      );
      couponIds.push(res.insertId);
    }

    // 5. Admin User
    await tx.query(
      `INSERT INTO users (full_name, email, password_hash, role, phone, is_active)
       VALUES (?, ?, ?, 'admin', ?, 1)`,
      ['Vikramaditya Rana (Admin)', 'admin@ironforge.fit', adminHash, '+91 95967 26838']
    );

    // 6. Demo & Sample Members
    const sampleMembers = [
      {
        full_name: 'Arjun Verma',
        email: 'arjun.verma@ironforge.fit',
        phone: '+91 95967 11001',
        gender: 'Male',
        dob: '1994-05-14',
        address: 'Sector 4, Akhnoor, Jammu, J&K',
        emergency: 'Sneha Verma — +91 95967 11002',
        goal: 'Lean Muscle & 180 kg Deadlift',
        trainerIdx: 0,
        planIdx: 1, // Premium
        joinedDaysAgo: 95,
        startDaysAgo: 12,
        expiryDaysAhead: 18,
        status: 'active',
        paymentStatus: 'completed',
        couponIdx: 0
      },
      {
        full_name: 'Neha Kapoor',
        email: 'neha.kapoor@example.com',
        phone: '+91 94191 22014',
        gender: 'Female',
        dob: '1996-09-22',
        address: 'Gandhi Nagar, Jammu, J&K',
        emergency: 'Rohan Kapoor — +91 94191 22015',
        goal: 'Athletic Conditioning & VO2 Max',
        trainerIdx: 1,
        planIdx: 2, // Elite
        joinedDaysAgo: 150,
        startDaysAgo: 6,
        expiryDaysAhead: 24,
        status: 'active',
        paymentStatus: 'completed',
        couponIdx: 2
      },
      {
        full_name: 'Kabir Malhotra',
        email: 'kabir.malhotra@example.com',
        phone: '+91 97974 33108',
        gender: 'Male',
        dob: '1991-11-03',
        address: 'Trikuta Nagar, Jammu, J&K',
        emergency: 'Priya Malhotra — +91 97974 33109',
        goal: 'Body Recomposition (-6 kg Fat)',
        trainerIdx: 2,
        planIdx: 1, // Premium
        joinedDaysAgo: 65,
        startDaysAgo: 25,
        expiryDaysAhead: 5,
        status: 'active',
        paymentStatus: 'completed',
        couponIdx: null
      },
      {
        full_name: 'Priya Nair',
        email: 'priya.nair@example.com',
        phone: '+1 (415) 704-9823',
        gender: 'Female',
        dob: '1995-02-18',
        address: '550 Mission St, San Francisco, CA',
        emergency: 'Arjun Nair — +1 (415) 704-9800',
        goal: 'Strength & Kettlebell Mastery',
        trainerIdx: 3,
        planIdx: 0, // Basic
        joinedDaysAgo: 45,
        startDaysAgo: 40,
        expiryDaysAhead: -10,
        status: 'expired',
        paymentStatus: 'completed',
        couponIdx: 1
      },
      {
        full_name: 'Siddharth Joshi',
        email: 'siddharth.joshi@example.com',
        phone: '+91 96222 55312',
        gender: 'Male',
        dob: '1989-07-29',
        address: 'Talab Tillo, Jammu, J&K',
        emergency: 'Neha Joshi — +91 96222 55313',
        goal: 'Hypertrophy & Shoulder Mobility',
        trainerIdx: 2,
        planIdx: 2, // Elite
        joinedDaysAgo: 110,
        startDaysAgo: 2,
        expiryDaysAhead: 28,
        status: 'active',
        paymentStatus: 'pending',
        couponIdx: null
      },
      {
        full_name: 'Maya Patel',
        email: 'maya.patel@example.com',
        phone: '+1 (415) 706-7741',
        gender: 'Female',
        dob: '1998-01-08',
        address: '215 King St, San Francisco, CA',
        emergency: 'Kiran Patel — +1 (415) 706-7700',
        goal: 'Half-Marathon Strength Support',
        trainerIdx: 1,
        planIdx: 1, // Premium
        joinedDaysAgo: 20,
        startDaysAgo: 20,
        expiryDaysAhead: 10,
        status: 'active',
        paymentStatus: 'completed',
        couponIdx: 0
      },
      {
        full_name: 'Karan Dogra',
        email: 'karan.dogra@example.com',
        phone: '+91 98581 77518',
        gender: 'Male',
        dob: '1992-04-11',
        address: 'Bakshi Nagar, Jammu, J&K',
        emergency: 'Ananya Dogra — +91 98581 77519',
        goal: 'Powerbuilding & Core Stability',
        trainerIdx: 0,
        planIdx: 0, // Basic
        joinedDaysAgo: 78,
        startDaysAgo: 38,
        expiryDaysAhead: -8,
        status: 'expired',
        paymentStatus: 'completed',
        couponIdx: null
      },
      {
        full_name: 'Riya Jamwal',
        email: 'riya.jamwal@example.com',
        phone: '+91 90860 88621',
        gender: 'Female',
        dob: '1993-12-01',
        address: 'Kachi Chawni, Jammu, J&K',
        emergency: 'Kabir Jamwal — +91 90860 88622',
        goal: 'Functional Strength & Posture',
        trainerIdx: 3,
        planIdx: 2, // Elite
        joinedDaysAgo: 5,
        startDaysAgo: 5,
        expiryDaysAhead: 25,
        status: 'active',
        paymentStatus: 'completed',
        couponIdx: 1
      }
    ];

    const memberIds = [];
    for (let i = 0; i < sampleMembers.length; i++) {
      const m = sampleMembers[i];
      const userRes = await tx.query(
        `INSERT INTO users (full_name, email, password_hash, role, phone, is_active, created_at)
         VALUES (?, ?, ?, 'member', ?, 1, ?)`,
        [m.full_name, m.email, memberHash, m.phone, formatDateTime(addDays(now, -m.joinedDaysAgo))]
      );

      const memberCode = `IF-2026-${String(1001 + i)}`;
      const memRes = await tx.query(
        `INSERT INTO members (user_id, member_code, phone, gender, date_of_birth, address, emergency_contact, fitness_goal, assigned_trainer_id, joined_at, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userRes.insertId,
          memberCode,
          m.phone,
          m.gender,
          m.dob,
          m.address,
          m.emergency,
          m.goal,
          trainerIds[m.trainerIdx],
          formatDate(addDays(now, -m.joinedDaysAgo)),
          m.status
        ]
      );
      const memberId = memRes.insertId;
      memberIds.push(memberId);

      const plan = plansData[m.planIdx];
      const planId = planIds[m.planIdx];
      const msStatus = m.status === 'expired' ? 'expired' : 'active';

      const msRes = await tx.query(
        `INSERT INTO memberships (member_id, plan_id, start_date, expiry_date, status, auto_renew, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          memberId,
          planId,
          formatDate(addDays(now, -m.startDaysAgo)),
          formatDate(addDays(now, m.expiryDaysAhead)),
          msStatus,
          m.planIdx >= 1 ? 1 : 0,
          'Initial enrollment'
        ]
      );

      // Historical payments across prior months for realistic revenue charts
      const monthsBack = [150, 120, 90, 60, 30];
      for (let mb = 0; mb < monthsBack.length; mb++) {
        if (m.joinedDaysAgo >= monthsBack[mb]) {
          const histDate = addDays(now, -monthsBack[mb]);
          const txId = `TXN-HIST-${memberId}-${mb}-${Math.floor(1000 + Math.random() * 9000)}`;
          await tx.query(
            `INSERT INTO payments (member_id, membership_id, plan_id, coupon_id, transaction_id, gateway, payment_method, original_amount, discount_amount, final_amount, status, paid_at, notes)
             VALUES (?, ?, ?, NULL, ?, 'stripe', ?, ?, 0, ?, 'completed', ?, ?)`,
            [
              memberId,
              msRes.insertId,
              planId,
              txId,
              mb % 2 === 0 ? 'card' : 'upi',
              plan.monthly_price,
              plan.monthly_price,
              formatDateTime(histDate),
              'Monthly cycle renewal'
            ]
          );
        }
      }

      // Current cycle payment
      let discount = 0;
      let couponId = null;
      if (m.couponIdx !== null) {
        const c = couponsData[m.couponIdx];
        couponId = couponIds[m.couponIdx];
        discount = c.discount_type === 'percentage'
          ? Number(((plan.monthly_price * c.discount_value) / 100).toFixed(2))
          : Math.min(plan.monthly_price, c.discount_value);
      }
      const finalAmt = Number(Math.max(0, plan.monthly_price - discount).toFixed(2));
      const curTxId = `TXN-${202600 + i}-${memberId}`;
      const payRes = await tx.query(
        `INSERT INTO payments (member_id, membership_id, plan_id, coupon_id, transaction_id, gateway, payment_method, original_amount, discount_amount, final_amount, status, paid_at, notes)
         VALUES (?, ?, ?, ?, ?, 'sandbox', ?, ?, ?, ?, ?, ?, ?)`,
        [
          memberId,
          msRes.insertId,
          planId,
          couponId,
          curTxId,
          i % 3 === 0 ? 'card' : i % 3 === 1 ? 'upi' : 'bank_transfer',
          plan.monthly_price,
          discount,
          finalAmt,
          m.paymentStatus,
          formatDateTime(addDays(now, -m.startDaysAgo)),
          m.paymentStatus === 'pending' ? 'Awaiting invoice settlement' : 'Membership activation'
        ]
      );

      if (couponId && discount > 0) {
        await tx.query(
          `INSERT INTO coupon_usage (coupon_id, member_id, payment_id, discount_applied)
           VALUES (?, ?, ?, ?)`,
          [couponId, memberId, payRes.insertId, discount]
        );
      }
    }

    // 7. Workout Programs
    const programs = [
      {
        title: 'IRON BARBELL FOUNDATION',
        category: 'Strength & Power',
        difficulty: 'Intermediate',
        duration_minutes: 65,
        schedule_days: 'Mon / Wed / Fri',
        schedule_time: '6:30 AM & 6:00 PM',
        trainer_id: trainerIds[0],
        max_capacity: 16,
        description: 'Periodized compound barbell squats, bench press, deadlifts, and accessory strength blocks.',
        image_url: '/images/facility-training.jpg'
      },
      {
        title: 'METCON APEX HIIT',
        category: 'Metabolic Conditioning',
        difficulty: 'All Levels',
        duration_minutes: 45,
        schedule_days: 'Tue / Thu / Sat',
        schedule_time: '7:00 AM & 5:30 PM',
        trainer_id: trainerIds[1],
        max_capacity: 24,
        description: 'High-octane turf intervals combining sled pushes, assault bikes, battle ropes, and core finishers.',
        image_url: '/images/facility-training.jpg'
      },
      {
        title: 'HYPERTROPHY ARCHITECT',
        category: 'Bodybuilding',
        difficulty: 'Intermediate',
        duration_minutes: 75,
        schedule_days: 'Mon / Tue / Thu / Fri',
        schedule_time: '7:30 PM',
        trainer_id: trainerIds[2],
        max_capacity: 14,
        description: 'Precision mechanical-tension and volume training targeting balanced muscular development.',
        image_url: '/images/hero-gym.jpg'
      },
      {
        title: 'KETTLEBELL & MOBILITY FLOW',
        category: 'Mobility & Conditioning',
        difficulty: 'Beginner',
        duration_minutes: 50,
        schedule_days: 'Wed / Sat / Sun',
        schedule_time: '9:00 AM',
        trainer_id: trainerIds[3],
        max_capacity: 18,
        description: 'Joint armor, thoracic mobility, and explosive kettlebell swings for resilient athletic movement.',
        image_url: '/images/facility-training.jpg'
      }
    ];

    for (const prog of programs) {
      await tx.query(
        `INSERT INTO workout_programs (title, category, difficulty, duration_minutes, schedule_days, schedule_time, trainer_id, max_capacity, description, image_url, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [prog.title, prog.category, prog.difficulty, prog.duration_minutes, prog.schedule_days, prog.schedule_time, prog.trainer_id, prog.max_capacity, prog.description, prog.image_url]
      );
    }

    // 8. Attendance (Today & past few days)
    const todayStr = formatDate(now);
    const yesterdayStr = formatDate(addDays(now, -1));
    const twoDaysAgoStr = formatDate(addDays(now, -2));
    const attendanceSeed = [
      [memberIds[0], todayStr, `${todayStr} 06:18:00`, `${todayStr} 07:35:00`, 'Morning Strength Block'],
      [memberIds[1], todayStr, `${todayStr} 07:05:00`, `${todayStr} 08:10:00`, 'HIIT Turf Session'],
      [memberIds[2], todayStr, `${todayStr} 08:42:00`, null, 'Checked in at front biometric gate'],
      [memberIds[5], todayStr, `${todayStr} 09:15:00`, null, 'Mobility + Cardio'],
      [memberIds[0], yesterdayStr, `${yesterdayStr} 17:40:00`, `${yesterdayStr} 19:00:00`, 'Evening Deadlift Session'],
      [memberIds[4], yesterdayStr, `${yesterdayStr} 18:10:00`, `${yesterdayStr} 19:30:00`, 'PT Session with Rohan'],
      [memberIds[7], twoDaysAgoStr, `${twoDaysAgoStr} 07:30:00`, `${twoDaysAgoStr} 08:45:00`, 'Onboarding Assessment']
    ];

    for (const [mId, d, inTime, outTime, note] of attendanceSeed) {
      await tx.query(
        `INSERT INTO attendance (member_id, attendance_date, check_in_time, check_out_time, notes, recorded_by)
         VALUES (?, ?, ?, ?, ?, 1)`,
        [mId, d, inTime, outTime, note]
      );
    }

    // 9. Enquiries
    const enquiriesSeed = [
      ['Aarav Gupta', 'aarav.gupta@example.com', '+91 98112 77001', 'Corporate Wellness Group Plan', 'Looking into 12 Quarterly memberships for our engineering team in Jammu. Do you offer corporate billing?', 'new', null],
      ['Divya Rajput', 'divya.rajput@example.com', '+91 98112 77002', '1-on-1 Powerlifting Coaching', 'Interested in pairing the Yearly plan with Vikram Rathore for competition prep.', 'contacted', 'Scheduled intro tour for Thursday 5 PM.'],
      ['Rajesh Mahajan', 'rajesh.mahajan@example.com', '+91 98112 77003', 'Recovery Lounge Day Pass', 'Can non-members book the infrared sauna and cold plunge?', 'resolved', 'Sent guest pass policy and plan breakdown.']
    ];

    for (const [name, email, phone, subject, message, status, notes] of enquiriesSeed) {
      await tx.query(
        `INSERT INTO enquiries (full_name, email, phone, subject, message, status, admin_notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [name, email, phone, subject, message, status, notes]
      );
    }
  });

  console.log('[SEED] Seed data inserted successfully.');
  return true;
}

module.exports = { seedIfEmpty };
