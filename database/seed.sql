-- =====================================================================
-- Seed data — run after schema.sql
-- Default login: username "admin"  password "Admin@123"
-- (bcrypt hash below corresponds to "Admin@123", 10 rounds)
-- =====================================================================

INSERT INTO users (username, password_hash, full_name, role) VALUES
('admin', '$2a$10$2eJqhXiL2nXbF0QJTfk9d.h.LBrzdQqZXKKrjiPy3l5EoBFep07HS', 'System Administrator', 'admin');

INSERT INTO departments (department_name) VALUES
('Engineering'),
('Human Resources'),
('Sales'),
('Marketing'),
('Finance');

INSERT INTO employees (employee_code, employee_name, email, mobile_number, department_id, designation, status) VALUES
('EMP-0001', 'Arun Kumar',       'arun.kumar@twiteai.com',       '9876543210', 1, 'Software Engineer',        'Active'),
('EMP-0002', 'Divya Sundar',     'divya.sundar@twiteai.com',     '9876543211', 1, 'Senior Software Engineer', 'Active'),
('EMP-0003', 'Karthik Raja',     'karthik.raja@twiteai.com',     '9876543212', 3, 'Sales Executive',          'Active'),
('EMP-0004', 'Meena Priya',      'meena.priya@twiteai.com',      '9876543213', 2, 'HR Manager',               'Active'),
('EMP-0005', 'Suresh Babu',      'suresh.babu@twiteai.com',      '9876543214', 4, 'Marketing Associate',      'Inactive');

INSERT INTO attendance (employee_id, attendance_date, check_in_time, check_out_time, attendance_status, marked_by) VALUES
(1, CURRENT_DATE, '09:05:00', '18:10:00', 'Present', 1),
(2, CURRENT_DATE, '09:15:00', NULL,       'Present', 1),
(3, CURRENT_DATE, NULL,       NULL,       'Absent',  1),
(4, CURRENT_DATE, '09:00:00', '17:45:00', 'Present', 1),
(1, CURRENT_DATE - INTERVAL '1 day', '09:10:00', '18:00:00', 'Present', 1),
(2, CURRENT_DATE - INTERVAL '1 day', NULL,        NULL,       'Leave',   1),
(3, CURRENT_DATE - INTERVAL '1 day', '10:00:00',  '13:00:00', 'Half-Day', 1);
