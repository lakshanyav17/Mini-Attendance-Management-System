-- =====================================================================
-- Mini Attendance Management System — Database Schema (PostgreSQL)
-- =====================================================================
-- Design notes:
--   * 3NF normalized: Users, Departments, Employees, Attendance are
--     separate entities linked by foreign keys — no repeated group data.
--   * Every table carries audit fields (created_at, updated_at) and a
--     trigger keeps updated_at accurate on every UPDATE.
--   * Attendance has a UNIQUE(employee_id, attendance_date) constraint
--     so an employee can only have one attendance row per day.
--   * ON DELETE RESTRICT on employee_id in attendance protects history —
--     an employee with attendance records cannot be hard-deleted; the
--     app soft-deletes via employees.status instead.
-- =====================================================================

DROP TABLE IF EXISTS attendance CASCADE;
DROP TABLE IF EXISTS employees CASCADE;
DROP TABLE IF EXISTS departments CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ---------------------------------------------------------------------
-- USERS  (admin / staff who can log in to the system)
-- ---------------------------------------------------------------------
CREATE TABLE users (
    user_id         SERIAL PRIMARY KEY,
    username        VARCHAR(50)  NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(100) NOT NULL,
    role            VARCHAR(20)  NOT NULL DEFAULT 'admin'
                        CHECK (role IN ('admin', 'staff')),
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- DEPARTMENTS  (lookup table — keeps department names normalized,
-- not free-typed on every employee row)
-- ---------------------------------------------------------------------
CREATE TABLE departments (
    department_id   SERIAL PRIMARY KEY,
    department_name VARCHAR(100) NOT NULL UNIQUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- EMPLOYEES
-- ---------------------------------------------------------------------
CREATE TABLE employees (
    employee_id     SERIAL PRIMARY KEY,
    employee_code   VARCHAR(20)  NOT NULL UNIQUE,        -- human-facing "Employee ID", e.g. EMP-0001
    employee_name   VARCHAR(100) NOT NULL,
    email           VARCHAR(150) NOT NULL UNIQUE,
    mobile_number   VARCHAR(15)  NOT NULL,
    department_id   INTEGER      NOT NULL REFERENCES departments(department_id) ON DELETE RESTRICT,
    designation     VARCHAR(100) NOT NULL,
    status          VARCHAR(10)  NOT NULL DEFAULT 'Active'
                        CHECK (status IN ('Active', 'Inactive')),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_employee_email  CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    CONSTRAINT chk_mobile_number   CHECK (mobile_number ~ '^[0-9+\-\s]{7,15}$')
);

CREATE INDEX idx_employees_department ON employees(department_id);
CREATE INDEX idx_employees_status     ON employees(status);
CREATE INDEX idx_employees_name       ON employees(employee_name);

-- ---------------------------------------------------------------------
-- ATTENDANCE
-- ---------------------------------------------------------------------
CREATE TABLE attendance (
    attendance_id     SERIAL PRIMARY KEY,
    employee_id       INTEGER     NOT NULL REFERENCES employees(employee_id) ON DELETE RESTRICT,
    attendance_date   DATE        NOT NULL,
    check_in_time     TIME        NULL,
    check_out_time    TIME        NULL,
    attendance_status VARCHAR(10) NOT NULL DEFAULT 'Present'
                          CHECK (attendance_status IN ('Present', 'Absent', 'Half-Day', 'Leave')),
    marked_by         INTEGER     NULL REFERENCES users(user_id) ON DELETE SET NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_employee_date UNIQUE (employee_id, attendance_date),
    CONSTRAINT chk_checkout_after_checkin
        CHECK (check_out_time IS NULL OR check_in_time IS NULL OR check_out_time > check_in_time)
);

CREATE INDEX idx_attendance_employee ON attendance(employee_id);
CREATE INDEX idx_attendance_date     ON attendance(attendance_date);
CREATE INDEX idx_attendance_status   ON attendance(attendance_status);

-- ---------------------------------------------------------------------
-- Trigger: auto-update `updated_at` on every UPDATE
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_departments_updated_at
    BEFORE UPDATE ON departments
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_employees_updated_at
    BEFORE UPDATE ON employees
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_attendance_updated_at
    BEFORE UPDATE ON attendance
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------
-- Convenience view: employee-wise attendance % (used by the summary API)
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW employee_attendance_summary AS
SELECT
    e.employee_id,
    e.employee_code,
    e.employee_name,
    COUNT(a.attendance_id)                                              AS total_marked_days,
    COUNT(*) FILTER (WHERE a.attendance_status = 'Present')             AS present_days,
    COUNT(*) FILTER (WHERE a.attendance_status = 'Absent')              AS absent_days,
    COUNT(*) FILTER (WHERE a.attendance_status = 'Half-Day')            AS half_days,
    COUNT(*) FILTER (WHERE a.attendance_status = 'Leave')               AS leave_days,
    ROUND(
        100.0 * COUNT(*) FILTER (WHERE a.attendance_status = 'Present')
        / NULLIF(COUNT(a.attendance_id), 0), 2
    ) AS attendance_percentage
FROM employees e
LEFT JOIN attendance a ON a.employee_id = e.employee_id
GROUP BY e.employee_id, e.employee_code, e.employee_name;
