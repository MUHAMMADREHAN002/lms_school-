-- Parent Panel Migration
-- Run this on your LMS database before logging in as a parent.

CREATE TABLE IF NOT EXISTS parent_students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  parent_user_id INT NOT NULL,
  student_id INT NOT NULL,
  relation VARCHAR(50) DEFAULT 'Parent',
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_parent_student (parent_user_id, student_id),
  INDEX idx_parent_students_parent (parent_user_id),
  INDEX idx_parent_students_student (student_id),
  CONSTRAINT fk_parent_students_parent_user
    FOREIGN KEY (parent_user_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_parent_students_student
    FOREIGN KEY (student_id) REFERENCES students(id)
    ON DELETE CASCADE
);

-- Optional but recommended if your users.role column is an ENUM.
-- Check your current enum first:
-- SHOW COLUMNS FROM users LIKE 'role';
--
-- If parent is missing from the enum, run an ALTER like this and keep all
-- your existing roles in the list:
-- ALTER TABLE users MODIFY role ENUM(
--   'student',
--   'teacher',
--   'admin',
--   'principal',
--   'super_admin',
--   'bd_agent',
--   'rector',
--   'hr_manager',
--   'finance_manager',
--   'registrar',
--   'admission_officer',
--   'exam_controller',
--   'librarian',
--   'it_admin',
--   'lab_assistant',
--   'parent'
-- ) NOT NULL DEFAULT 'student';

-- Example parent user creation.
-- Replace name/email/password hash/campus_id as needed.
-- Password must be a bcrypt hash, not plain text.
--
-- INSERT INTO users (name, email, password, role, is_approved, campus_id)
-- VALUES ('Parent Name', 'parent@example.com', '$2b$12$REPLACE_WITH_BCRYPT_HASH', 'parent', TRUE, 1);

-- Example parent-child link.
-- parent_user_id = users.id of parent account.
-- student_id = students.id of child student profile.
--
-- INSERT INTO parent_students (parent_user_id, student_id, relation, is_primary)
-- VALUES (123, 45, 'Father', TRUE);
