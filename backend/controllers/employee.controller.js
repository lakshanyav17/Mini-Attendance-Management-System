const pool = require('../config/db');

const SORTABLE_COLUMNS = {
  name: 'e.employee_name',
  code: 'e.employee_code',
  department: 'd.department_name',
  designation: 'e.designation',
  status: 'e.status',
  created: 'e.created_at',
};

// GET /api/employees?search=&department=&status=&page=&limit=&sortBy=&sortDir=
async function getEmployees(req, res, next) {
  try {
    const {
      search = '',
      department = '',
      status = '',
      page = 1,
      limit = 10,
      sortBy = 'created',
      sortDir = 'desc',
    } = req.query;

    const conditions = [];
    const params = [];
    let idx = 1;

    if (search) {
      conditions.push(`(e.employee_name ILIKE $${idx} OR e.employee_code ILIKE $${idx} OR e.email ILIKE $${idx})`);
      params.push(`%${search}%`);
      idx++;
    }
    if (department) {
      conditions.push(`d.department_name = $${idx}`);
      params.push(department);
      idx++;
    }
    if (status) {
      conditions.push(`e.status = $${idx}`);
      params.push(status);
      idx++;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderColumn = SORTABLE_COLUMNS[sortBy] || SORTABLE_COLUMNS.created;
    const orderDirection = sortDir.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
    const offset = (pageNum - 1) * limitNum;

    const countQuery = `
      SELECT COUNT(*)::int AS total
      FROM employees e
      JOIN departments d ON d.department_id = e.department_id
      ${whereClause}
    `;
    const countResult = await pool.query(countQuery, params);
    const total = countResult.rows[0].total;

    const dataQuery = `
      SELECT
        e.employee_id, e.employee_code, e.employee_name, e.email, e.mobile_number,
        e.designation, e.status, e.created_at, e.updated_at,
        d.department_id, d.department_name
      FROM employees e
      JOIN departments d ON d.department_id = e.department_id
      ${whereClause}
      ORDER BY ${orderColumn} ${orderDirection}
      LIMIT $${idx} OFFSET $${idx + 1}
    `;
    const dataResult = await pool.query(dataQuery, [...params, limitNum, offset]);

    res.json({
      success: true,
      data: dataResult.rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/employees/:id
async function getEmployeeById(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT e.*, d.department_name
       FROM employees e
       JOIN departments d ON d.department_id = e.department_id
       WHERE e.employee_id = $1`,
      [req.params.id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// POST /api/employees
async function createEmployee(req, res, next) {
  try {
    const { employeeCode, employeeName, email, mobileNumber, departmentId, designation, status } = req.body;

    if (!employeeCode || !employeeName || !email || !mobileNumber || !departmentId || !designation) {
      return res.status(400).json({ success: false, message: 'All employee fields are required.' });
    }

    const result = await pool.query(
      `INSERT INTO employees (employee_code, employee_name, email, mobile_number, department_id, designation, status)
       VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, 'Active'))
       RETURNING *`,
      [employeeCode, employeeName, email, mobileNumber, departmentId, designation, status]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// PUT /api/employees/:id
async function updateEmployee(req, res, next) {
  try {
    const { employeeCode, employeeName, email, mobileNumber, departmentId, designation, status } = req.body;

    const result = await pool.query(
      `UPDATE employees SET
        employee_code = COALESCE($1, employee_code),
        employee_name = COALESCE($2, employee_name),
        email         = COALESCE($3, email),
        mobile_number = COALESCE($4, mobile_number),
        department_id = COALESCE($5, department_id),
        designation   = COALESCE($6, designation),
        status        = COALESCE($7, status)
       WHERE employee_id = $8
       RETURNING *`,
      [employeeCode, employeeName, email, mobileNumber, departmentId, designation, status, req.params.id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/employees/:id
async function deleteEmployee(req, res, next) {
  try {
    const result = await pool.query('DELETE FROM employees WHERE employee_id = $1 RETURNING employee_id', [req.params.id]);
    if (!result.rows[0]) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }
    res.json({ success: true, message: 'Employee deleted successfully.' });
  } catch (err) {
    // Foreign key violation → employee still has attendance history
    if (err.code === '23503') {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete this employee: attendance history exists. Set status to Inactive instead.',
      });
    }
    next(err);
  }
}

// GET /api/employees/meta/departments  (helper for dropdowns)
async function getDepartments(req, res, next) {
  try {
    const result = await pool.query('SELECT department_id, department_name FROM departments ORDER BY department_name');
    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getDepartments,
};
