const pool = require('../config/db');

// GET /api/dashboard/stats
async function getDashboardStats(req, res, next) {
  try {
    const today = new Date().toISOString().slice(0, 10);

    const [totalEmployees, activeEmployees, presentToday, absentToday, departmentCounts] = await Promise.all([
      pool.query('SELECT COUNT(*)::int AS count FROM employees'),
      pool.query("SELECT COUNT(*)::int AS count FROM employees WHERE status = 'Active'"),
      pool.query(
        "SELECT COUNT(*)::int AS count FROM attendance WHERE attendance_date = $1 AND attendance_status = 'Present'",
        [today]
      ),
      pool.query(
        "SELECT COUNT(*)::int AS count FROM attendance WHERE attendance_date = $1 AND attendance_status = 'Absent'",
        [today]
      ),
      pool.query(
        `SELECT d.department_name, COUNT(e.employee_id)::int AS employee_count
         FROM departments d
         LEFT JOIN employees e ON e.department_id = d.department_id
         GROUP BY d.department_name
         ORDER BY d.department_name`
      ),
    ]);

    res.json({
      success: true,
      data: {
        totalEmployees: totalEmployees.rows[0].count,
        activeEmployees: activeEmployees.rows[0].count,
        presentToday: presentToday.rows[0].count,
        absentToday: absentToday.rows[0].count,
        departmentWiseCount: departmentCounts.rows,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboardStats };
