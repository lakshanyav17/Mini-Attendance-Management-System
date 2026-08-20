const { Parser } = require('json2csv');
const pool = require('../config/db');

// POST /api/attendance
// Marks (or upserts) attendance for one employee on one date.
async function markAttendance(req, res, next) {
  try {
    const { employeeId, attendanceDate, checkInTime, checkOutTime, attendanceStatus } = req.body;

    if (!employeeId || !attendanceDate || !attendanceStatus) {
      return res.status(400).json({ success: false, message: 'employeeId, attendanceDate and attendanceStatus are required.' });
    }

    const result = await pool.query(
      `INSERT INTO attendance (employee_id, attendance_date, check_in_time, check_out_time, attendance_status, marked_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (employee_id, attendance_date)
       DO UPDATE SET
         check_in_time = EXCLUDED.check_in_time,
         check_out_time = EXCLUDED.check_out_time,
         attendance_status = EXCLUDED.attendance_status,
         marked_by = EXCLUDED.marked_by
       RETURNING *`,
      [employeeId, attendanceDate, checkInTime || null, checkOutTime || null, attendanceStatus, req.user?.userId || null]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// GET /api/attendance?date=&employeeId=&status=&department=&page=&limit=
async function getAttendanceRecords(req, res, next) {
  try {
    const { date, employeeId, status, department, page = 1, limit = 10 } = req.query;

    const conditions = [];
    const params = [];
    let idx = 1;

    if (date) {
      conditions.push(`a.attendance_date = $${idx}`);
      params.push(date);
      idx++;
    }
    if (employeeId) {
      conditions.push(`a.employee_id = $${idx}`);
      params.push(employeeId);
      idx++;
    }
    if (status) {
      conditions.push(`a.attendance_status = $${idx}`);
      params.push(status);
      idx++;
    }
    if (department) {
      conditions.push(`d.department_name = $${idx}`);
      params.push(department);
      idx++;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 200);
    const offset = (pageNum - 1) * limitNum;

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM attendance a
       JOIN employees e ON e.employee_id = a.employee_id
       JOIN departments d ON d.department_id = e.department_id
       ${whereClause}`,
      params
    );

    const dataResult = await pool.query(
      `SELECT
         a.attendance_id, a.attendance_date, a.check_in_time, a.check_out_time, a.attendance_status,
         e.employee_id, e.employee_code, e.employee_name, d.department_name
       FROM attendance a
       JOIN employees e ON e.employee_id = a.employee_id
       JOIN departments d ON d.department_id = e.department_id
       ${whereClause}
       ORDER BY a.attendance_date DESC, e.employee_name ASC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, limitNum, offset]
    );

    res.json({
      success: true,
      data: dataResult.rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: countResult.rows[0].total,
        totalPages: Math.ceil(countResult.rows[0].total / limitNum) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/attendance/summary?date=
// Day-level summary: present / absent / half-day / leave counts.
async function getAttendanceSummary(req, res, next) {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().slice(0, 10);

    const result = await pool.query(
      `SELECT attendance_status, COUNT(*)::int AS count
       FROM attendance
       WHERE attendance_date = $1
       GROUP BY attendance_status`,
      [targetDate]
    );

    const summary = { date: targetDate, Present: 0, Absent: 0, 'Half-Day': 0, Leave: 0 };
    result.rows.forEach((row) => {
      summary[row.attendance_status] = row.count;
    });

    res.json({ success: true, data: summary });
  } catch (err) {
    next(err);
  }
}

// GET /api/attendance/employee/:employeeId
// Employee-wise attendance history + attendance percentage.
async function getEmployeeHistory(req, res, next) {
  try {
    const { employeeId } = req.params;
    const { from, to } = req.query;

    const conditions = ['employee_id = $1'];
    const params = [employeeId];
    let idx = 2;

    if (from) {
      conditions.push(`attendance_date >= $${idx}`);
      params.push(from);
      idx++;
    }
    if (to) {
      conditions.push(`attendance_date <= $${idx}`);
      params.push(to);
      idx++;
    }

    const historyResult = await pool.query(
      `SELECT attendance_id, attendance_date, check_in_time, check_out_time, attendance_status
       FROM attendance
       WHERE ${conditions.join(' AND ')}
       ORDER BY attendance_date DESC`,
      params
    );

    const summaryResult = await pool.query(
      'SELECT * FROM employee_attendance_summary WHERE employee_id = $1',
      [employeeId]
    );

    res.json({
      success: true,
      data: {
        records: historyResult.rows,
        summary: summaryResult.rows[0] || null,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/attendance/export?from=&to=&department=&status=
// Exports matching attendance records as a CSV file.
async function exportAttendanceCsv(req, res, next) {
  try {
    const { from, to, department, status } = req.query;
    const conditions = [];
    const params = [];
    let idx = 1;

    if (from) { conditions.push(`a.attendance_date >= $${idx}`); params.push(from); idx++; }
    if (to) { conditions.push(`a.attendance_date <= $${idx}`); params.push(to); idx++; }
    if (department) { conditions.push(`d.department_name = $${idx}`); params.push(department); idx++; }
    if (status) { conditions.push(`a.attendance_status = $${idx}`); params.push(status); idx++; }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT
         e.employee_code AS "Employee ID",
         e.employee_name AS "Employee Name",
         d.department_name AS "Department",
         a.attendance_date AS "Date",
         a.check_in_time AS "Check-In",
         a.check_out_time AS "Check-Out",
         a.attendance_status AS "Status"
       FROM attendance a
       JOIN employees e ON e.employee_id = a.employee_id
       JOIN departments d ON d.department_id = e.department_id
       ${whereClause}
       ORDER BY a.attendance_date DESC, e.employee_name ASC`,
      params
    );

    const parser = new Parser();
    const csv = parser.parse(result.rows);

    res.header('Content-Type', 'text/csv');
    res.attachment(`attendance_report_${new Date().toISOString().slice(0, 10)}.csv`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  markAttendance,
  getAttendanceRecords,
  getAttendanceSummary,
  getEmployeeHistory,
  exportAttendanceCsv,
};
