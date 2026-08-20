const express = require('express');
const router = express.Router();
const {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getDepartments,
} = require('../controllers/employee.controller');
const { protect } = require('../middleware/auth.middleware');

router.use(protect); // every employee route requires a valid JWT

/**
 * @swagger
 * /api/employees/meta/departments:
 *   get:
 *     summary: List all departments (for dropdowns)
 *     tags: [Employees]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: List of departments }
 */
router.get('/meta/departments', getDepartments);

/**
 * @swagger
 * /api/employees:
 *   get:
 *     summary: List employees (search, filter, sort, paginate)
 *     tags: [Employees]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: department
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [Active, Inactive] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *       - in: query
 *         name: sortBy
 *         schema: { type: string, enum: [name, code, department, designation, status, created] }
 *       - in: query
 *         name: sortDir
 *         schema: { type: string, enum: [asc, desc] }
 *     responses:
 *       200: { description: Paginated employee list }
 *   post:
 *     summary: Create an employee
 *     tags: [Employees]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Employee created }
 */
router.get('/', getEmployees);
router.post('/', createEmployee);

/**
 * @swagger
 * /api/employees/{id}:
 *   get:
 *     summary: Get an employee by ID
 *     tags: [Employees]
 *     security: [{ bearerAuth: [] }]
 *   put:
 *     summary: Update an employee
 *     tags: [Employees]
 *     security: [{ bearerAuth: [] }]
 *   delete:
 *     summary: Delete an employee (blocked if attendance history exists)
 *     tags: [Employees]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/:id', getEmployeeById);
router.put('/:id', updateEmployee);
router.delete('/:id', deleteEmployee);

module.exports = router;
