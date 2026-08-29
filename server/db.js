const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const awards = require('./scholarships-seed');

const config = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME || 'scholarship_finder'
};

let pool;

function getPool() {
  if (!pool) throw new Error('Database is not initialized');
  return pool;
}

const AWARD_SQL = `INSERT INTO scholarships
  (id, title, org, icon, country, degree, funding, field, amount, amount_value, deadline_iso, featured, color, apply_url, duration, language, acceptance, overview, who_for, where_study, highlight)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON DUPLICATE KEY UPDATE
    title=VALUES(title), org=VALUES(org), icon=VALUES(icon), country=VALUES(country),
    degree=VALUES(degree), funding=VALUES(funding), field=VALUES(field), amount=VALUES(amount),
    amount_value=VALUES(amount_value), deadline_iso=VALUES(deadline_iso), featured=VALUES(featured),
    color=VALUES(color), apply_url=VALUES(apply_url), duration=VALUES(duration), language=VALUES(language),
    acceptance=VALUES(acceptance), overview=VALUES(overview), who_for=VALUES(who_for),
    where_study=VALUES(where_study), highlight=VALUES(highlight)`;

function awardParams(s) {
  return [
    s.id, s.title, s.org, s.icon, s.country, s.degree, s.funding, s.field, s.amount,
    s.amountValue, s.deadlineISO, s.featured ? 1 : 0, s.color, s.applyUrl, s.duration,
    s.language, s.acceptance, s.overview, s.whoFor, s.where, s.highlight
  ];
}

async function insertAwards(conn) {
  for (const s of awards) {
    await conn.query(AWARD_SQL, awardParams(s));
  }
}

async function seedIfEmpty() {
  const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM users');
  if (n > 0) return;

  const hashStudent = await bcrypt.hash('demo123', 10);
  const hashAdmin = await bcrypt.hash('admin123', 10);

  await pool.query(
    `INSERT INTO users (first_name, last_name, email, password_hash, role, status, nationality, degree, field, gpa, english, bio)
     VALUES (?, ?, ?, ?, 'student', 'active', 'gh', 'master', 'engineering', '3.7', 'advanced', ?)`,
    ['Amara', 'Mensah', 'amara.demo@scholarshipfinder.app', hashStudent, 'Energy-systems engineer looking for a fully funded master’s in Europe or the UK.']
  );
  await pool.query(
    `INSERT INTO users (first_name, last_name, email, password_hash, role, status, nationality, degree, field, gpa, english, bio)
     VALUES (?, ?, ?, ?, 'student', 'active', 'jp', 'phd', 'stem', '3.8', 'advanced', ?)`,
    ['Kenji', 'Sato', 'kenji.sato@email.com', hashStudent, 'Doctoral candidate in materials science.']
  );
  await pool.query(
    `INSERT INTO users (first_name, last_name, email, password_hash, role, status, nationality, degree, field, gpa, english, bio)
     VALUES (?, ?, ?, ?, 'student', 'active', 'eg', 'master', 'social', '3.5', 'advanced', ?)`,
    ['Fatima', 'Omar', 'f.omar@email.com', hashStudent, 'Public-policy graduate targeting European research stays.']
  );
  await pool.query(
    `INSERT INTO users (first_name, last_name, email, password_hash, role, status, nationality, degree, field, gpa, english, bio)
     VALUES (?, ?, ?, ?, 'student', 'suspended', 'ng', 'bachelor', 'business', '3.2', 'intermediate', ?)`,
    ['Noah', 'Adeyemi', 'noah.a@email.com', hashStudent, 'Undergraduate applicant.']
  );
  await pool.query(
    `INSERT INTO users (first_name, last_name, email, password_hash, role, status)
     VALUES (?, ?, ?, ?, 'admin', 'active')`,
    ['Leila', 'Okoye', 'admin@scholarshipfinder.app', hashAdmin]
  );

  const [[amara]] = await pool.query('SELECT id FROM users WHERE email = ?', ['amara.demo@scholarshipfinder.app']);
  const [[kenji]] = await pool.query('SELECT id FROM users WHERE email = ?', ['kenji.sato@email.com']);
  const [[fatima]] = await pool.query('SELECT id FROM users WHERE email = ?', ['f.omar@email.com']);
  const [[noah]] = await pool.query('SELECT id FROM users WHERE email = ?', ['noah.a@email.com']);

  await insertAwards(pool);

  for (const sid of [1, 4, 6, 13]) {
    await pool.query('INSERT INTO saved_scholarships (student_id, scholarship_id) VALUES (?, ?)', [amara.id, sid]);
  }

  await pool.query(
    'INSERT INTO applications (student_id, scholarship_id, status, progress, notes) VALUES (?, ?, ?, ?, ?)',
    [amara.id, 1, 'Interview', 75, 'Essay 3 still needs a sharper leadership story.']
  );
  await pool.query(
    'INSERT INTO applications (student_id, scholarship_id, status, progress, notes) VALUES (?, ?, ?, ?, ?)',
    [amara.id, 6, 'Applied', 90, '']
  );
  await pool.query(
    'INSERT INTO applications (student_id, scholarship_id, status, progress, notes) VALUES (?, ?, ?, ?, ?)',
    [amara.id, 13, 'Preparing', 30, 'Waiting on second referee.']
  );
  await pool.query(
    'INSERT INTO applications (student_id, scholarship_id, status, progress, notes) VALUES (?, ?, ?, ?, ?)',
    [kenji.id, 4, 'Applied', 80, '']
  );
  await pool.query(
    'INSERT INTO applications (student_id, scholarship_id, status, progress, notes) VALUES (?, ?, ?, ?, ?)',
    [fatima.id, 3, 'Preparing', 25, '']
  );
  await pool.query(
    'INSERT INTO applications (student_id, scholarship_id, status, progress, notes) VALUES (?, ?, ?, ?, ?)',
    [noah.id, 11, 'Rejected', 100, '']
  );
}

async function resetSeedAwards() {
  for (const s of awards) {
    await pool.query(AWARD_SQL, awardParams(s));
  }
  await purgeExpiredAwards();
}

async function purgeExpiredAwards() {
  const [result] = await getPool().query(
    'DELETE FROM scholarships WHERE deadline_iso < CURDATE()'
  );
  return result.affectedRows || 0;
}

async function init() {
  const boot = await mysql.createConnection({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    multipleStatements: true
  });
  await boot.query(
    `CREATE DATABASE IF NOT EXISTS \`${config.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await boot.end();

  pool = mysql.createPool({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true
  });

  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const statements = schema.split(';').map((s) => s.trim()).filter(Boolean);
  for (const sql of statements) {
    await pool.query(sql);
  }

  const alters = [
    'ALTER TABLE users ADD COLUMN avatar MEDIUMTEXT',
    'ALTER TABLE users ADD COLUMN settings_json TEXT'
  ];
  for (const sql of alters) {
    try {
      await pool.query(sql);
    } catch (err) {
      if (!/Duplicate column/i.test(err.message)) throw err;
    }
  }

  const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM scholarships');
  if (n === 0) await insertAwards(pool);

  await seedIfEmpty();
  await purgeExpiredAwards();
  return pool;
}

module.exports = { init, getPool, resetSeedAwards, purgeExpiredAwards };
