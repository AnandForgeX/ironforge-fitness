const db = require('../config/db');
const { todayISO, nowDateTimeISO } = require('../utils/validators');
const { getEmailStatus, sendMissedGymEmail } = require('./emailService');

async function getMemberMissedCounts(memberId, refDate = todayISO()) {
  const monthPrefix = String(refDate).slice(0, 7);
  const [totalMissedRow, monthMissedRow, monthCheckInsRow, logs] = await Promise.all([
    db.queryOne('SELECT COUNT(*) AS cnt FROM missed_gym_logs WHERE member_id = ?', [memberId]),
    db.queryOne(
      'SELECT COUNT(*) AS cnt FROM missed_gym_logs WHERE member_id = ? AND missed_date LIKE ?',
      [memberId, `${monthPrefix}%`]
    ),
    db.queryOne(
      'SELECT COUNT(DISTINCT attendance_date) AS cnt FROM attendance WHERE member_id = ? AND attendance_date LIKE ?',
      [memberId, `${monthPrefix}%`]
    ),
    db.query(
      'SELECT * FROM missed_gym_logs WHERE member_id = ? ORDER BY missed_date DESC LIMIT 30',
      [memberId]
    )
  ]);

  return {
    totalMissedDays: Number(totalMissedRow?.cnt || 0),
    missedDaysThisMonth: Number(monthMissedRow?.cnt || 0),
    checkInsThisMonth: Number(monthCheckInsRow?.cnt || 0),
    missedLogs: logs
  };
}

async function getMissedGymOverview(targetDate = todayISO()) {
  const cleanDate = String(targetDate || todayISO()).slice(0, 10);
  const monthPrefix = cleanDate.slice(0, 7);

  const [activeMembers, checkedInRows, existingLogsOnDate, allMissedCounts, monthMissedCounts, monthCheckIns, recentLogs] =
    await Promise.all([
      db.query(
        `SELECT m.id, m.member_code, m.status, u.full_name, u.email, m.phone
         FROM members m
         JOIN users u ON m.user_id = u.id
         WHERE m.status = 'active'
         ORDER BY u.full_name ASC`
      ),
      db.query(
        'SELECT DISTINCT member_id FROM attendance WHERE attendance_date = ?',
        [cleanDate]
      ),
      db.query(
        'SELECT member_id, email_status, sent_at FROM missed_gym_logs WHERE missed_date = ?',
        [cleanDate]
      ),
      db.query('SELECT member_id, COUNT(*) AS cnt FROM missed_gym_logs GROUP BY member_id'),
      db.query(
        'SELECT member_id, COUNT(*) AS cnt FROM missed_gym_logs WHERE missed_date LIKE ? GROUP BY member_id',
        [`${monthPrefix}%`]
      ),
      db.query(
        'SELECT member_id, COUNT(DISTINCT attendance_date) AS cnt FROM attendance WHERE attendance_date LIKE ? GROUP BY member_id',
        [`${monthPrefix}%`]
      ),
      db.query(
        `SELECT ml.*, u.full_name AS member_name, m.member_code
         FROM missed_gym_logs ml
         JOIN members m ON ml.member_id = m.id
         JOIN users u ON m.user_id = u.id
         ORDER BY ml.sent_at DESC LIMIT 50`
      )
    ]);

  const checkedSet = new Set(checkedInRows.map((r) => Number(r.member_id)));
  const alertedMap = new Map(existingLogsOnDate.map((r) => [Number(r.member_id), r]));
  const totalMap = new Map(allMissedCounts.map((r) => [Number(r.member_id), Number(r.cnt)]));
  const monthMap = new Map(monthMissedCounts.map((r) => [Number(r.member_id), Number(r.cnt)]));
  const checkInMonthMap = new Map(monthCheckIns.map((r) => [Number(r.member_id), Number(r.cnt)]));

  const members = activeMembers.map((m) => {
    const mid = Number(m.id);
    const checkedIn = checkedSet.has(mid);
    const alert = alertedMap.get(mid) || null;
    return {
      ...m,
      checked_in_today: checkedIn,
      alert_sent_today: Boolean(alert),
      today_alert_status: alert ? alert.email_status : null,
      today_alert_at: alert ? alert.sent_at : null,
      missed_this_month: monthMap.get(mid) || 0,
      total_missed: totalMap.get(mid) || 0,
      check_ins_this_month: checkInMonthMap.get(mid) || 0
    };
  });

  return {
    date: cleanDate,
    emailConfig: getEmailStatus(),
    summary: {
      activeCount: members.length,
      presentToday: members.filter((m) => m.checked_in_today).length,
      missedToday: members.filter((m) => !m.checked_in_today).length,
      alertsRecordedToday: members.filter((m) => m.alert_sent_today).length
    },
    members,
    recentLogs
  };
}

async function triggerMissedAlertForMember(memberId, targetDate = todayISO()) {
  const cleanDate = String(targetDate || todayISO()).slice(0, 10);
  const member = await db.queryOne(
    `SELECT m.id, m.member_code, m.status, u.full_name, u.email
     FROM members m
     JOIN users u ON m.user_id = u.id
     WHERE m.id = ?`,
    [memberId]
  );
  if (!member) {
    const err = new Error('Member not found.');
    err.statusCode = 404;
    throw err;
  }

  const checkedIn = await db.queryOne(
    'SELECT id FROM attendance WHERE member_id = ? AND attendance_date = ?',
    [member.id, cleanDate]
  );
  if (checkedIn) {
    return { skipped: true, reason: `${member.full_name} already checked in on ${cleanDate}.` };
  }

  const alreadyLogged = await db.queryOne(
    'SELECT * FROM missed_gym_logs WHERE member_id = ? AND missed_date = ?',
    [member.id, cleanDate]
  );
  if (alreadyLogged) {
    return {
      skipped: true,
      alreadyAlerted: true,
      log: alreadyLogged,
      reason: `Missed-gym alert already recorded for ${member.full_name} on ${cleanDate}.`
    };
  }

  const countsBefore = await getMemberMissedCounts(member.id, cleanDate);
  const missedThisMonth = countsBefore.missedDaysThisMonth + 1;
  const totalMissed = countsBefore.totalMissedDays + 1;

  const mailResult = await sendMissedGymEmail({
    to: member.email,
    memberName: member.full_name,
    missedDate: cleanDate,
    missedThisMonth,
    totalMissed,
    checkInsThisMonth: countsBefore.checkInsThisMonth
  });

  const insertRes = await db.query(
    `INSERT INTO missed_gym_logs (member_id, missed_date, email_to, email_status, email_subject, email_error, sent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      member.id,
      cleanDate,
      member.email,
      mailResult.status,
      mailResult.subject,
      mailResult.error,
      nowDateTimeISO()
    ]
  );

  return {
    skipped: false,
    id: insertRes.insertId,
    memberName: member.full_name,
    email: member.email,
    emailStatus: mailResult.status,
    missedThisMonth,
    totalMissed,
    error: mailResult.error
  };
}

async function runMissedGymAlerts(targetDate = todayISO()) {
  const overview = await getMissedGymOverview(targetDate);
  const absentUnalerted = overview.members.filter((m) => !m.checked_in_today && !m.alert_sent_today);
  const results = [];

  for (const m of absentUnalerted) {
    const res = await triggerMissedAlertForMember(m.id, overview.date);
    results.push(res);
  }

  const sentCount = results.filter((r) => !r.skipped && r.emailStatus === 'sent').length;
  const loggedCount = results.filter((r) => !r.skipped && r.emailStatus === 'logged').length;
  const failedCount = results.filter((r) => !r.skipped && r.emailStatus === 'failed').length;

  return {
    date: overview.date,
    processed: results.length,
    sentCount,
    loggedCount,
    failedCount,
    emailConfig: overview.emailConfig,
    results
  };
}

module.exports = {
  getMemberMissedCounts,
  getMissedGymOverview,
  triggerMissedAlertForMember,
  runMissedGymAlerts
};
