require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { init, getPool, resetSeedAwards, purgeExpiredAwards } = require('./db');
const { SOURCES, preview } = require('./import');
const essayLab = require('./essay-lab');

const PORT = Number(process.env.PORT || 3001);
const JWT_SECRET = process.env.JWT_SECRET || 'scholarship-finder-dev-secret';

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: '2mb' }));

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
}

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'Sign in required' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Session expired. Sign in again.' });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  next();
}

function mapUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    role: row.role,
    status: row.status,
    nationality: row.nationality || '',
    degree: row.degree || '',
    field: row.field || '',
    gpa: row.gpa || '',
    english: row.english || '',
    bio: row.bio || '',
    avatar: row.avatar || '',
    joined: row.created_at ? String(row.created_at).slice(0, 10) : ''
  };
}

function mapNote(row) {
  return {
    id: row.id,
    title: row.title,
    body: row.body || '',
    remindOn: row.remind_on ? String(row.remind_on).slice(0, 10) : '',
    done: Boolean(row.done),
    createdAt: row.created_at
  };
}

function mapEssay(row) {
  return {
    id: row.id,
    title: row.title,
    kind: row.kind || 'personal',
    body: row.body || '',
    updatedAt: row.updated_at
  };
}

function cleanAvatar(raw) {
  const value = String(raw || '');
  if (!value) return '';
  if (!/^data:image\/(png|jpe?g|webp);base64,/i.test(value)) {
    throw new Error('Use a JPG, PNG, or WebP photo');
  }
  if (value.length > 350000) throw new Error('Photo is too large. Choose a smaller image.');
  return value;
}

function journeyFromMe(me) {
  const user = me.user || {};
  const packStarted = Object.values(me.pack || {}).some((row) => row.status && row.status !== 'missing');
  const steps = [
    { id: 'photo', label: 'Add a profile photo', done: Boolean(user.avatar) },
    { id: 'academics', label: 'Add degree, field, and GPA', done: Boolean(user.degree && user.field && user.gpa) },
    { id: 'bio', label: 'Write a short bio', done: Boolean(user.bio) },
    { id: 'save', label: 'Save a scholarship', done: (me.saved || []).length > 0 },
    { id: 'track', label: 'Track an application', done: (me.applications || []).length > 0 },
    { id: 'pack', label: 'Start your document pack', done: packStarted },
    { id: 'essay', label: 'Draft an essay', done: (me.essays || []).length > 0 },
    { id: 'note', label: 'Add a reminder note', done: (me.notes || []).length > 0 }
  ];
  const done = steps.filter((step) => step.done).length;
  return { percent: Math.round((done / steps.length) * 100), done, total: steps.length, steps };
}

function mapScholarship(row) {
  return {
    id: row.id,
    title: row.title,
    org: row.org,
    icon: row.icon,
    country: row.country,
    degree: row.degree,
    funding: row.funding,
    field: row.field,
    amount: row.amount,
    amountValue: Number(row.amount_value || 0),
    deadlineISO: String(row.deadline_iso).slice(0, 10),
    featured: Boolean(row.featured),
    color: row.color,
    applyUrl: row.apply_url,
    duration: row.duration,
    language: row.language,
    acceptance: row.acceptance,
    overview: row.overview,
    whoFor: row.who_for,
    where: row.where_study,
    highlight: row.highlight
  };
}

function mapApplication(row) {
  return {
    id: row.id,
    scholarshipId: row.scholarship_id,
    studentId: row.student_id,
    student: row.email || '',
    title: row.title || '',
    deadline: row.deadline_iso ? String(row.deadline_iso).slice(0, 10) : '',
    status: row.status,
    progress: Number(row.progress || 0),
    notes: row.notes || '',
    updatedAt: row.updated_at
  };
}

function portalUrl(url) {
  const value = String(url || '').trim();
  if (!value || /^https?:\/\/$/i.test(value)) return '';
  if (!/^https?:\/\//i.test(value)) return `https://${value}`;
  return value;
}

function awardCols(body) {
  return {
    title: String(body.title || '').trim(),
    org: String(body.org || '').trim(),
    icon: body.icon || '🎓',
    country: body.country || 'uk',
    degree: body.degree || 'master',
    funding: body.funding === 'partial' ? 'partial' : 'full',
    field: body.field || 'stem',
    amount: body.amount || '',
    amount_value: Number(body.amountValue || 0),
    deadline_iso: body.deadlineISO || body.deadline_iso,
    featured: body.featured ? 1 : 0,
    color: body.color || '#1B3A6B',
    apply_url: portalUrl(body.applyUrl || body.apply_url || ''),
    duration: body.duration || '',
    language: body.language || '',
    acceptance: body.acceptance || '',
    overview: body.overview || '',
    who_for: body.whoFor || body.who_for || '',
    where_study: body.where || body.where_study || '',
    highlight: body.highlight || ''
  };
}

async function findUserByEmail(email) {
  const [rows] = await getPool().query('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0] || null;
}

async function findUserById(id) {
  const [rows] = await getPool().query('SELECT * FROM users WHERE id = ?', [id]);
  return rows[0] || null;
}

async function loadMe(userId) {
  const rawUser = await findUserById(userId);
  const user = mapUser(rawUser);
  const [savedRows] = await getPool().query(
    'SELECT scholarship_id FROM saved_scholarships WHERE student_id = ?',
    [userId]
  );
  const [appRows] = await getPool().query(
    `SELECT a.*, s.title, s.deadline_iso, u.email
     FROM applications a
     JOIN scholarships s ON s.id = a.scholarship_id
     JOIN users u ON u.id = a.student_id
     WHERE a.student_id = ?
     ORDER BY a.updated_at DESC`,
    [userId]
  );
  const [eligRows] = await getPool().query(
    'SELECT scholarship_id, rule_key, mark FROM eligibility_marks WHERE student_id = ?',
    [userId]
  );
  const eligibility = {};
  eligRows.forEach((r) => {
    (eligibility[r.scholarship_id] ||= {})[r.rule_key] = r.mark;
  });
  const [packRows] = await getPool().query(
    'SELECT doc_key, status, notes FROM document_pack WHERE student_id = ?',
    [userId]
  );
  const pack = {};
  packRows.forEach((r) => { pack[r.doc_key] = { status: r.status, notes: r.notes || '' }; });
  const [gapRows] = await getPool().query(
    'SELECT * FROM funding_gaps WHERE student_id = ?',
    [userId]
  );
  const funding = {};
  gapRows.forEach((r) => {
    funding[r.scholarship_id] = {
      tuition: Number(r.tuition || 0),
      visa: Number(r.visa || 0),
      flight: Number(r.flight || 0),
      deposit: Number(r.deposit || 0),
      living: Number(r.living || 0),
      awardCover: Number(r.award_cover || 0)
    };
  });
  const [noteRows] = await getPool().query(
    'SELECT * FROM student_notes WHERE student_id = ? ORDER BY done ASC, remind_on IS NULL, remind_on ASC, id DESC',
    [userId]
  );
  const [essayRows] = await getPool().query(
    'SELECT * FROM essay_drafts WHERE student_id = ? ORDER BY updated_at DESC',
    [userId]
  );
  const [actRows] = await getPool().query(
    'SELECT id, text, created_at FROM student_activity WHERE student_id = ? ORDER BY id DESC LIMIT 20',
    [userId]
  );
  let settings = null;
  try {
    settings = rawUser && rawUser.settings_json ? JSON.parse(rawUser.settings_json) : null;
  } catch {
    settings = null;
  }
  const me = {
    user,
    saved: savedRows.map((r) => r.scholarship_id),
    applications: appRows.map(mapApplication),
    eligibility,
    pack,
    funding,
    notes: noteRows.map(mapNote),
    essays: essayRows.map(mapEssay),
    settings,
    activity: actRows.map((r) => ({ id: r.id, text: r.text, time: new Date(r.created_at).getTime() }))
  };
  me.journey = journeyFromMe(me);
  return me;
}

function studentOnly(req, res, next) {
  if (req.user.role !== 'student') return res.status(403).json({ error: 'Student only' });
  next();
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'scholarship-finder-api' });
});

app.post('/api/auth/signup', async (req, res) => {
  try {
    const firstName = String(req.body.firstName || '').trim();
    const lastName = String(req.body.lastName || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const role = req.body.role === 'admin' ? 'admin' : 'student';
    if (!firstName || !lastName || !email || password.length < 6) {
      return res.status(400).json({ error: 'Name, email, and a password of at least 6 characters are required' });
    }
    if (await findUserByEmail(email)) {
      return res.status(409).json({ error: 'That email already has an account. Log in or reset the password.' });
    }
    const hash = await bcrypt.hash(password, 10);
    const [result] = await getPool().query(
      'INSERT INTO users (first_name, last_name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [firstName, lastName, email, hash, role]
    );
    const user = mapUser(await findUserById(result.insertId));
    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const scope = req.body.scope === 'admin' ? 'admin' : 'student';
    const row = await findUserByEmail(email);
    if (!row) return res.status(401).json({ error: 'No account for that email' });
    if (row.role !== scope) {
      return res.status(403).json({
        error: scope === 'admin'
          ? 'That account is not staff. Use the student site.'
          : 'Staff accounts sign in on admin.html.'
      });
    }
    if (row.status === 'suspended') return res.status(403).json({ error: 'This account is suspended' });
    const ok = await bcrypt.compare(password, row.password_hash);
    if (!ok) return res.status(401).json({ error: 'Wrong password' });
    const user = mapUser(row);
    res.json({ token: signToken(user), user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/forgot', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const scope = req.body.scope === 'admin' ? 'admin' : 'student';
    const row = await findUserByEmail(email);
    if (!row || row.role !== scope) return res.status(404).json({ error: 'No account for that email' });
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expires = new Date(Date.now() + 15 * 60 * 1000);
    await getPool().query(
      'INSERT INTO reset_codes (email, code, scope, expires_at) VALUES (?, ?, ?, ?)',
      [email, code, scope, expires]
    );
    res.json({ ok: true, code, email });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/reset', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const scope = req.body.scope === 'admin' ? 'admin' : 'student';
    const code = String(req.body.code || '').trim();
    const password = String(req.body.password || '');
    const confirm = req.body.confirmPassword != null ? String(req.body.confirmPassword) : password;
    if (password !== confirm) return res.status(400).json({ error: 'Passwords do not match' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    const [rows] = await getPool().query(
      `SELECT * FROM reset_codes
       WHERE email = ? AND scope = ? AND code = ? AND used = 0
       ORDER BY id DESC LIMIT 1`,
      [email, scope, code]
    );
    const rec = rows[0];
    if (!rec) return res.status(400).json({ error: 'That code is not correct' });
    if (new Date(rec.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'That code expired. Request another.' });
    }
    const user = await findUserByEmail(email);
    if (!user || user.role !== scope) return res.status(404).json({ error: 'No account for that email' });
    const hash = await bcrypt.hash(password, 10);
    await getPool().query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, user.id]);
    await getPool().query('UPDATE reset_codes SET used = 1 WHERE id = ?', [rec.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/scholarships', async (_req, res) => {
  try {
    await purgeExpiredAwards();
    const [rows] = await getPool().query('SELECT * FROM scholarships ORDER BY id DESC');
    res.json(rows.map(mapScholarship));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/scholarships/:id', async (req, res) => {
  try {
    await purgeExpiredAwards();
    const [rows] = await getPool().query('SELECT * FROM scholarships WHERE id = ?', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Scholarship not found' });
    res.json(mapScholarship(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/me', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') return res.status(403).json({ error: 'Student profile only' });
    res.json(await loadMe(req.user.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/me', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') return res.status(403).json({ error: 'Student profile only' });
    const b = req.body || {};
    await getPool().query(
      `UPDATE users SET first_name=?, last_name=?, nationality=?, degree=?, field=?, gpa=?, english=?, bio=?
       WHERE id=?`,
      [
        String(b.firstName || '').trim() || 'Student',
        String(b.lastName || '').trim() || '',
        b.nationality || '',
        b.degree || '',
        b.field || '',
        b.gpa || '',
        b.english || '',
        b.bio || '',
        req.user.id
      ]
    );
    res.json(await loadMe(req.user.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/me/settings', auth, studentOnly, async (req, res) => {
  try {
    const cur = await findUserById(req.user.id);
    let prev = {};
    try { prev = cur.settings_json ? JSON.parse(cur.settings_json) : {}; } catch { prev = {}; }
    const next = {
      theme: req.body.theme === 'dark' ? 'dark' : 'light',
      deadlineReminders: req.body.deadlineReminders !== false,
      statusUpdates: req.body.statusUpdates !== false,
      weeklyDigest: Boolean(req.body.weeklyDigest),
      publicProfile: Boolean(req.body.publicProfile),
      premiumWaitlist: Boolean(req.body.premiumWaitlist || prev.premiumWaitlist)
    };
    await getPool().query('UPDATE users SET settings_json = ? WHERE id = ?', [JSON.stringify(next), req.user.id]);
    res.json(await loadMe(req.user.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/me/activity', auth, studentOnly, async (req, res) => {
  try {
    const text = String(req.body.text || '').slice(0, 500);
    if (text) {
      await getPool().query('INSERT INTO student_activity (student_id, text) VALUES (?, ?)', [req.user.id, text]);
    }
    const me = await loadMe(req.user.id);
    res.status(201).json(me.activity);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/me/avatar', auth, studentOnly, async (req, res) => {
  try {
    const avatar = cleanAvatar(req.body.avatar);
    await getPool().query('UPDATE users SET avatar = ? WHERE id = ?', [avatar, req.user.id]);
    res.json(await loadMe(req.user.id));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/essay-lab', (_req, res) => {
  res.json({
    guides: essayLab.GUIDES,
    samples: essayLab.SAMPLES,
    premium: {
      title: '1:1 essay guidance',
      status: 'coming',
      blurb: 'A future paid add-on: a human reader on a booked call. The free coach and samples stay free.'
    }
  });
});

app.post('/api/essay-lab/coach', (req, res) => {
  const replies = essayLab.answerCoach(req.body.message, req.body.draft);
  res.json({ replies });
});

app.get('/api/me/notes', auth, studentOnly, async (req, res) => {
  try {
    const me = await loadMe(req.user.id);
    res.json(me.notes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/me/notes', auth, studentOnly, async (req, res) => {
  try {
    const title = String(req.body.title || '').trim().slice(0, 160);
    if (!title) return res.status(400).json({ error: 'Give the note a title' });
    const body = String(req.body.body || '').slice(0, 2000);
    const remindOn = req.body.remindOn || null;
    await getPool().query(
      'INSERT INTO student_notes (student_id, title, body, remind_on) VALUES (?, ?, ?, ?)',
      [req.user.id, title, body, remindOn || null]
    );
    const me = await loadMe(req.user.id);
    res.status(201).json(me.notes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/me/notes/:id', auth, studentOnly, async (req, res) => {
  try {
    const [rows] = await getPool().query(
      'SELECT * FROM student_notes WHERE id = ? AND student_id = ?',
      [req.params.id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Note not found' });
    const title = req.body.title != null ? String(req.body.title).trim().slice(0, 160) : rows[0].title;
    const body = req.body.body != null ? String(req.body.body).slice(0, 2000) : rows[0].body;
    const remindOn = req.body.remindOn !== undefined ? (req.body.remindOn || null) : rows[0].remind_on;
    const done = req.body.done != null ? (req.body.done ? 1 : 0) : rows[0].done;
    if (!title) return res.status(400).json({ error: 'Give the note a title' });
    await getPool().query(
      'UPDATE student_notes SET title=?, body=?, remind_on=?, done=? WHERE id=? AND student_id=?',
      [title, body, remindOn, done, req.params.id, req.user.id]
    );
    const me = await loadMe(req.user.id);
    res.json(me.notes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/me/notes/:id', auth, studentOnly, async (req, res) => {
  try {
    await getPool().query('DELETE FROM student_notes WHERE id = ? AND student_id = ?', [req.params.id, req.user.id]);
    const me = await loadMe(req.user.id);
    res.json(me.notes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/me/essays', auth, studentOnly, async (req, res) => {
  try {
    const me = await loadMe(req.user.id);
    res.json(me.essays);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/me/essays', auth, studentOnly, async (req, res) => {
  try {
    const title = String(req.body.title || 'Untitled draft').trim().slice(0, 160) || 'Untitled draft';
    const kind = String(req.body.kind || 'personal').slice(0, 40);
    const body = String(req.body.body || '').slice(0, 20000);
    const [result] = await getPool().query(
      'INSERT INTO essay_drafts (student_id, title, kind, body) VALUES (?, ?, ?, ?)',
      [req.user.id, title, kind, body]
    );
    const [rows] = await getPool().query('SELECT * FROM essay_drafts WHERE id = ?', [result.insertId]);
    res.status(201).json(mapEssay(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/me/essays/:id', auth, studentOnly, async (req, res) => {
  try {
    const [found] = await getPool().query(
      'SELECT id FROM essay_drafts WHERE id = ? AND student_id = ?',
      [req.params.id, req.user.id]
    );
    if (!found[0]) return res.status(404).json({ error: 'Draft not found' });
    const title = String(req.body.title || 'Untitled draft').trim().slice(0, 160) || 'Untitled draft';
    const kind = String(req.body.kind || 'personal').slice(0, 40);
    const body = String(req.body.body || '').slice(0, 20000);
    await getPool().query(
      'UPDATE essay_drafts SET title=?, kind=?, body=? WHERE id=? AND student_id=?',
      [title, kind, body, req.params.id, req.user.id]
    );
    const [rows] = await getPool().query('SELECT * FROM essay_drafts WHERE id = ?', [req.params.id]);
    res.json(mapEssay(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/me/essays/:id', auth, studentOnly, async (req, res) => {
  try {
    await getPool().query('DELETE FROM essay_drafts WHERE id = ? AND student_id = ?', [req.params.id, req.user.id]);
    const me = await loadMe(req.user.id);
    res.json(me.essays);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/me/applications', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') return res.status(403).json({ error: 'Student only' });
    const me = await loadMe(req.user.id);
    res.json(me.applications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/me/applications', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') return res.status(403).json({ error: 'Student only' });
    const scholarshipId = Number(req.body.scholarshipId || req.body.scholarship_id);
    if (!scholarshipId) return res.status(400).json({ error: 'scholarshipId is required' });
    const [existing] = await getPool().query(
      'SELECT id FROM applications WHERE student_id = ? AND scholarship_id = ?',
      [req.user.id, scholarshipId]
    );
    if (existing[0]) return res.status(409).json({ error: 'Already on your tracker' });
    const [result] = await getPool().query(
      'INSERT INTO applications (student_id, scholarship_id, status, progress, notes) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, scholarshipId, req.body.status || 'Preparing', Number(req.body.progress || 15), req.body.notes || '']
    );
    const [rows] = await getPool().query(
      `SELECT a.*, s.title, s.deadline_iso, u.email
       FROM applications a
       JOIN scholarships s ON s.id = a.scholarship_id
       JOIN users u ON u.id = a.student_id
       WHERE a.id = ?`,
      [result.insertId]
    );
    res.status(201).json(mapApplication(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/me/applications/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') return res.status(403).json({ error: 'Student only' });
    const [rows] = await getPool().query(
      'SELECT * FROM applications WHERE id = ? AND student_id = ?',
      [req.params.id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Application not found' });
    const status = req.body.status != null ? String(req.body.status) : rows[0].status;
    const progress = req.body.progress != null ? Number(req.body.progress) : rows[0].progress;
    const notes = req.body.notes != null ? String(req.body.notes) : rows[0].notes;
    await getPool().query(
      'UPDATE applications SET status=?, progress=?, notes=? WHERE id=?',
      [status, progress, notes, req.params.id]
    );
    const [updated] = await getPool().query(
      `SELECT a.*, s.title, s.deadline_iso, u.email
       FROM applications a
       JOIN scholarships s ON s.id = a.scholarship_id
       JOIN users u ON u.id = a.student_id
       WHERE a.id = ?`,
      [req.params.id]
    );
    res.json(mapApplication(updated[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/me/applications/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') return res.status(403).json({ error: 'Student only' });
    const [result] = await getPool().query(
      'DELETE FROM applications WHERE id = ? AND student_id = ?',
      [req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Application not found' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/me/saved', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') return res.status(403).json({ error: 'Student only' });
    const me = await loadMe(req.user.id);
    res.json(me.saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/me/saved', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') return res.status(403).json({ error: 'Student only' });
    const scholarshipId = Number(req.body.scholarshipId || req.body.scholarship_id);
    if (!scholarshipId) return res.status(400).json({ error: 'scholarshipId is required' });
    await getPool().query(
      'INSERT IGNORE INTO saved_scholarships (student_id, scholarship_id) VALUES (?, ?)',
      [req.user.id, scholarshipId]
    );
    const me = await loadMe(req.user.id);
    res.status(201).json(me.saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/me/saved/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') return res.status(403).json({ error: 'Student only' });
    await getPool().query(
      'DELETE FROM saved_scholarships WHERE student_id = ? AND scholarship_id = ?',
      [req.user.id, req.params.id]
    );
    const me = await loadMe(req.user.id);
    res.json(me.saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/me/eligibility/:id', auth, studentOnly, async (req, res) => {
  try {
    const scholarshipId = Number(req.params.id);
    const marks = req.body.marks || {};
    const allowed = new Set(['meet', 'unsure', 'no']);
    for (const [key, mark] of Object.entries(marks)) {
      if (!allowed.has(mark)) continue;
      await getPool().query(
        `INSERT INTO eligibility_marks (student_id, scholarship_id, rule_key, mark)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE mark = VALUES(mark)`,
        [req.user.id, scholarshipId, String(key).slice(0, 64), mark]
      );
    }
    const me = await loadMe(req.user.id);
    res.json(me.eligibility[scholarshipId] || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/me/pack/:key', auth, studentOnly, async (req, res) => {
  try {
    const status = ['missing', 'started', 'ready'].includes(req.body.status) ? req.body.status : 'missing';
    await getPool().query(
      `INSERT INTO document_pack (student_id, doc_key, status, notes)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status), notes = VALUES(notes)`,
      [req.user.id, String(req.params.key).slice(0, 64), status, String(req.body.notes || '').slice(0, 255)]
    );
    const me = await loadMe(req.user.id);
    res.json(me.pack);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/me/funding/:id', auth, studentOnly, async (req, res) => {
  try {
    const scholarshipId = Number(req.params.id);
    const n = (v) => Math.max(0, Number(v || 0));
    await getPool().query(
      `INSERT INTO funding_gaps (student_id, scholarship_id, tuition, visa, flight, deposit, living, award_cover)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         tuition=VALUES(tuition), visa=VALUES(visa), flight=VALUES(flight),
         deposit=VALUES(deposit), living=VALUES(living), award_cover=VALUES(award_cover)`,
      [req.user.id, scholarshipId, n(req.body.tuition), n(req.body.visa), n(req.body.flight), n(req.body.deposit), n(req.body.living), n(req.body.awardCover)]
    );
    const me = await loadMe(req.user.id);
    res.json(me.funding[scholarshipId] || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/me/shortlists', auth, studentOnly, async (req, res) => {
  try {
    const [rows] = await getPool().query(
      'SELECT id, token, title, note, created_at FROM shortlists WHERE student_id = ? ORDER BY id DESC',
      [req.user.id]
    );
    res.json(rows.map((r) => ({
      id: r.id,
      token: r.token,
      title: r.title,
      note: r.note || '',
      createdAt: r.created_at
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/me/shortlists', auth, studentOnly, async (req, res) => {
  try {
    const ids = [...new Set((req.body.scholarshipIds || req.body.ids || []).map(Number).filter(Boolean))].slice(0, 8);
    if (!ids.length) return res.status(400).json({ error: 'Save at least one award first' });
    const token = crypto.randomBytes(8).toString('hex');
    const title = String(req.body.title || 'My shortlist').slice(0, 160);
    const note = String(req.body.note || '').slice(0, 800);
    const [result] = await getPool().query(
      'INSERT INTO shortlists (token, student_id, title, note) VALUES (?, ?, ?, ?)',
      [token, req.user.id, title, note]
    );
    for (const id of ids) {
      await getPool().query(
        'INSERT IGNORE INTO shortlist_items (shortlist_id, scholarship_id) VALUES (?, ?)',
        [result.insertId, id]
      );
    }
    res.status(201).json({ token, title, note });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/share/:token', async (req, res) => {
  try {
    await purgeExpiredAwards();
    const [lists] = await getPool().query(
      `SELECT sl.*, u.first_name
       FROM shortlists sl
       JOIN users u ON u.id = sl.student_id
       WHERE sl.token = ?`,
      [req.params.token]
    );
    if (!lists[0]) return res.status(404).json({ error: 'This shortlist link is not valid' });
    const [items] = await getPool().query(
      `SELECT s.* FROM shortlist_items i
       JOIN scholarships s ON s.id = i.scholarship_id
       WHERE i.shortlist_id = ?
       ORDER BY s.id`,
      [lists[0].id]
    );
    res.json({
      title: lists[0].title,
      note: lists[0].note || '',
      firstName: lists[0].first_name,
      scholarships: items.map(mapScholarship)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/scholarships', auth, adminOnly, async (_req, res) => {
  try {
    await purgeExpiredAwards();
    const [rows] = await getPool().query('SELECT * FROM scholarships ORDER BY id DESC');
    res.json(rows.map(mapScholarship));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/scholarships', auth, adminOnly, async (req, res) => {
  try {
    const c = awardCols(req.body);
    if (!c.title || !c.org || !c.deadline_iso) {
      return res.status(400).json({ error: 'Title, organization, and deadline are required' });
    }
    if (!c.apply_url) {
      return res.status(400).json({ error: 'Application portal link is required' });
    }
    const [result] = await getPool().query(
      `INSERT INTO scholarships
        (title, org, icon, country, degree, funding, field, amount, amount_value, deadline_iso, featured, color, apply_url, duration, language, acceptance, overview, who_for, where_study, highlight)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [c.title, c.org, c.icon, c.country, c.degree, c.funding, c.field, c.amount, c.amount_value, c.deadline_iso, c.featured, c.color, c.apply_url, c.duration, c.language, c.acceptance, c.overview, c.who_for, c.where_study, c.highlight]
    );
    const [rows] = await getPool().query('SELECT * FROM scholarships WHERE id = ?', [result.insertId]);
    res.status(201).json(mapScholarship(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/scholarships/:id', auth, adminOnly, async (req, res) => {
  try {
    const [found] = await getPool().query('SELECT * FROM scholarships WHERE id = ?', [req.params.id]);
    if (!found[0]) return res.status(404).json({ error: 'Scholarship not found' });
    const c = awardCols({ ...mapScholarship(found[0]), ...req.body });
    await getPool().query(
      `UPDATE scholarships SET
        title=?, org=?, icon=?, country=?, degree=?, funding=?, field=?, amount=?, amount_value=?,
        deadline_iso=?, featured=?, color=?, apply_url=?, duration=?, language=?, acceptance=?,
        overview=?, who_for=?, where_study=?, highlight=?
       WHERE id=?`,
      [c.title, c.org, c.icon, c.country, c.degree, c.funding, c.field, c.amount, c.amount_value, c.deadline_iso, c.featured, c.color, c.apply_url, c.duration, c.language, c.acceptance, c.overview, c.who_for, c.where_study, c.highlight, req.params.id]
    );
    const [rows] = await getPool().query('SELECT * FROM scholarships WHERE id = ?', [req.params.id]);
    res.json(mapScholarship(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/scholarships/:id', auth, adminOnly, async (req, res) => {
  try {
    const [result] = await getPool().query('DELETE FROM scholarships WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Scholarship not found' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/scholarships/reset', auth, adminOnly, async (_req, res) => {
  try {
    await resetSeedAwards();
    const [rows] = await getPool().query('SELECT * FROM scholarships ORDER BY id DESC');
    res.json(rows.map(mapScholarship));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/users', auth, adminOnly, async (_req, res) => {
  try {
    const [rows] = await getPool().query(
      "SELECT * FROM users WHERE role = 'student' ORDER BY created_at DESC"
    );
    res.json(rows.map(mapUser));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/users/:id', auth, adminOnly, async (req, res) => {
  try {
    const status = req.body.status === 'suspended' ? 'suspended' : 'active';
    const [found] = await getPool().query("SELECT * FROM users WHERE id = ? AND role = 'student'", [req.params.id]);
    if (!found[0]) return res.status(404).json({ error: 'Student not found' });
    await getPool().query('UPDATE users SET status = ? WHERE id = ?', [status, req.params.id]);
    const [rows] = await getPool().query('SELECT * FROM users WHERE id = ?', [req.params.id]);
    res.json(mapUser(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/applications', auth, adminOnly, async (_req, res) => {
  try {
    const [rows] = await getPool().query(
      `SELECT a.*, s.title, s.deadline_iso, u.email
       FROM applications a
       JOIN scholarships s ON s.id = a.scholarship_id
       JOIN users u ON u.id = a.student_id
       ORDER BY a.updated_at DESC`
    );
    res.json(rows.map(mapApplication));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/import/sources', auth, adminOnly, (_req, res) => {
  res.json(Object.values(SOURCES));
});

app.get('/api/admin/import/:source', auth, adminOnly, async (req, res) => {
  try {
    const source = SOURCES[req.params.source];
    if (!source) return res.status(404).json({ error: 'Unknown source' });
    const items = await preview(req.params.source);
    res.json({ source, items, fetchedAt: new Date().toISOString() });
  } catch (err) {
    res.status(502).json({ error: err.message || 'Could not reach that feed' });
  }
});

app.post('/api/admin/import/publish', auth, adminOnly, async (req, res) => {
  try {
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    if (!items.length) return res.status(400).json({ error: 'Select at least one award to publish' });
    const created = [];
    for (const raw of items) {
      const c = awardCols(raw);
      if (!c.title || !c.org) continue;
      if (!c.deadline_iso) c.deadline_iso = new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10);
      if (c.deadline_iso < new Date().toISOString().slice(0, 10)) continue;
      if (!c.apply_url) continue;
      const [dup] = await getPool().query(
        'SELECT id FROM scholarships WHERE title = ? OR apply_url = ? LIMIT 1',
        [c.title, c.apply_url]
      );
      if (dup[0]) continue;
      const [result] = await getPool().query(
        `INSERT INTO scholarships
          (title, org, icon, country, degree, funding, field, amount, amount_value, deadline_iso, featured, color, apply_url, duration, language, acceptance, overview, who_for, where_study, highlight)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [c.title, c.org, c.icon, c.country, c.degree, c.funding, c.field, c.amount, c.amount_value, c.deadline_iso, c.featured, c.color, c.apply_url, c.duration, c.language, c.acceptance, c.overview, c.who_for, c.where_study, c.highlight]
      );
      created.push(result.insertId);
    }
    res.status(201).json({ published: created.length, ids: created });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/stats', auth, adminOnly, async (_req, res) => {
  try {
    await purgeExpiredAwards();
    const [[{ awards }]] = await getPool().query('SELECT COUNT(*) AS awards FROM scholarships');
    const [[{ featured }]] = await getPool().query('SELECT COUNT(*) AS featured FROM scholarships WHERE featured = 1');
    const [[{ soon }]] = await getPool().query(
      "SELECT COUNT(*) AS soon FROM scholarships WHERE deadline_iso BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 60 DAY)"
    );
    const [[{ students }]] = await getPool().query("SELECT COUNT(*) AS students FROM users WHERE role = 'student'");
    const [[{ applications }]] = await getPool().query('SELECT COUNT(*) AS applications FROM applications');
    res.json({ awards, featured, soon, students, applications });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

init()
  .then(() => {
    setInterval(() => {
      purgeExpiredAwards().catch((err) => console.error('Expired award cleanup failed', err.message));
    }, 60 * 60 * 1000);
    app.listen(PORT, () => {
      console.log(`ScholarshipFinder API on http://127.0.0.1:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Could not start API. Is XAMPP MySQL running?');
    console.error(err.message);
    process.exit(1);
  });
