CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
  status ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  nationality VARCHAR(80) DEFAULT '',
  degree VARCHAR(40) DEFAULT '',
  field VARCHAR(40) DEFAULT '',
  gpa VARCHAR(20) DEFAULT '',
  english VARCHAR(80) DEFAULT '',
  bio TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS scholarships (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  org VARCHAR(255) NOT NULL,
  icon VARCHAR(16) DEFAULT '🎓',
  country VARCHAR(16) NOT NULL,
  degree VARCHAR(32) NOT NULL,
  funding VARCHAR(16) NOT NULL,
  field VARCHAR(32) NOT NULL,
  amount VARCHAR(120) NOT NULL,
  amount_value INT DEFAULT 0,
  deadline_iso DATE NOT NULL,
  featured TINYINT(1) DEFAULT 0,
  color VARCHAR(16) DEFAULT '#1E3A5F',
  apply_url VARCHAR(500) DEFAULT '',
  duration VARCHAR(120) DEFAULT '',
  language VARCHAR(190) DEFAULT '',
  acceptance VARCHAR(80) DEFAULT '',
  overview TEXT,
  who_for TEXT,
  where_study TEXT,
  highlight TEXT
);

CREATE TABLE IF NOT EXISTS applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  scholarship_id INT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'Preparing',
  progress TINYINT NOT NULL DEFAULT 15,
  notes TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_student_award (student_id, scholarship_id),
  CONSTRAINT fk_app_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_app_award FOREIGN KEY (scholarship_id) REFERENCES scholarships(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS saved_scholarships (
  student_id INT NOT NULL,
  scholarship_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id, scholarship_id),
  CONSTRAINT fk_saved_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_saved_award FOREIGN KEY (scholarship_id) REFERENCES scholarships(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reset_codes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  code VARCHAR(12) NOT NULL,
  scope ENUM('student', 'admin') NOT NULL DEFAULT 'student',
  expires_at DATETIME NOT NULL,
  used TINYINT(1) DEFAULT 0,
  INDEX idx_reset_lookup (email, scope, used)
);

CREATE TABLE IF NOT EXISTS eligibility_marks (
  student_id INT NOT NULL,
  scholarship_id INT NOT NULL,
  rule_key VARCHAR(64) NOT NULL,
  mark ENUM('meet', 'unsure', 'no') NOT NULL DEFAULT 'unsure',
  PRIMARY KEY (student_id, scholarship_id, rule_key),
  CONSTRAINT fk_elig_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_elig_award FOREIGN KEY (scholarship_id) REFERENCES scholarships(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS document_pack (
  student_id INT NOT NULL,
  doc_key VARCHAR(64) NOT NULL,
  status ENUM('missing', 'started', 'ready') NOT NULL DEFAULT 'missing',
  notes VARCHAR(255) DEFAULT '',
  PRIMARY KEY (student_id, doc_key),
  CONSTRAINT fk_pack_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS funding_gaps (
  student_id INT NOT NULL,
  scholarship_id INT NOT NULL,
  tuition INT DEFAULT 0,
  visa INT DEFAULT 0,
  flight INT DEFAULT 0,
  deposit INT DEFAULT 0,
  living INT DEFAULT 0,
  award_cover INT DEFAULT 0,
  PRIMARY KEY (student_id, scholarship_id),
  CONSTRAINT fk_gap_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_gap_award FOREIGN KEY (scholarship_id) REFERENCES scholarships(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS shortlists (
  id INT AUTO_INCREMENT PRIMARY KEY,
  token VARCHAR(24) NOT NULL UNIQUE,
  student_id INT NOT NULL,
  title VARCHAR(160) DEFAULT 'My shortlist',
  note TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_sl_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS shortlist_items (
  shortlist_id INT NOT NULL,
  scholarship_id INT NOT NULL,
  PRIMARY KEY (shortlist_id, scholarship_id),
  CONSTRAINT fk_sli_list FOREIGN KEY (shortlist_id) REFERENCES shortlists(id) ON DELETE CASCADE,
  CONSTRAINT fk_sli_award FOREIGN KEY (scholarship_id) REFERENCES scholarships(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS student_notes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  title VARCHAR(160) NOT NULL,
  body TEXT,
  remind_on DATE DEFAULT NULL,
  done TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_note_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS essay_drafts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  title VARCHAR(160) NOT NULL,
  kind VARCHAR(40) DEFAULT 'personal',
  body MEDIUMTEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_essay_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS student_activity (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  text VARCHAR(500) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_act_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);
