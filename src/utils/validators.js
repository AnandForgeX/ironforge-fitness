function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function validatePasswordStrength(password) {
  const pwd = String(password || '');
  const errors = [];
  if (pwd.length < 8) errors.push('at least 8 characters');
  if (!/[A-Z]/.test(pwd)) errors.push('one uppercase letter');
  if (!/[a-z]/.test(pwd)) errors.push('one lowercase letter');
  if (!/[0-9]/.test(pwd)) errors.push('one number');
  if (!/[^A-Za-z0-9]/.test(pwd)) errors.push('one special character');

  return {
    valid: errors.length === 0,
    message: errors.length ? `Password must contain ${errors.join(', ')}.` : ''
  };
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function nowDateTimeISO() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

function addDaysToDate(dateStr, days) {
  const base = dateStr ? new Date(`${dateStr}T00:00:00Z`) : new Date();
  base.setUTCDate(base.getUTCDate() + Number(days || 0));
  return base.toISOString().slice(0, 10);
}

function calculateDaysRemaining(expiryDateStr) {
  if (!expiryDateStr) return 0;
  const today = new Date(`${todayISO()}T00:00:00Z`);
  const expiry = new Date(`${String(expiryDateStr).slice(0, 10)}T00:00:00Z`);
  const diffMs = expiry.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function parseFacilities(facilitiesRaw) {
  if (Array.isArray(facilitiesRaw)) return facilitiesRaw;
  try {
    const parsed = JSON.parse(facilitiesRaw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return String(facilitiesRaw || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  }
}

module.exports = {
  isValidEmail,
  validatePasswordStrength,
  todayISO,
  nowDateTimeISO,
  addDaysToDate,
  calculateDaysRemaining,
  parseFacilities
};
