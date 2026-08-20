const express = require('express');
const router = express.Router();
const {
  markAttendance,
  getAttendanceRecords,
  getAttendanceSummary,
  getEmployeeHistory,
  exportAttendanceCsv,
} = require('../controllers/attendance.controller');
const { protect } = require('../middleware/auth.middleware');

router.use(protect);

/**
 * @swagger
 * /api/attendance:
 *   post:
 *     summary: Mark (or update) attendance for an employee on a date
 *     tags: [Attendance]
 *     security: [{ bearerAuth: [] }]
 *   get:
 *     summary: List attendance records (filter, paginate)
 *     tags: [Attendance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: date
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: employeeId
 *         schema: { type: integer }
 *       - in: query
 *         name: status
 *         schema: { type: string }
 *       - in: query
 *         name: department
 *         schema: { type: string }
 */
router.post('/', markAttendance);
router.get('/', getAttendanceRecords);

/**
 * @swagger
 * /api/attendance/summary:
 *   get:
 *     summary: Get attendance summary counts for a given date
 *     tags: [Attendance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: date
 *         schema: { type: string, format: date }
 */
router.get('/summary', getAttendanceSummary);

/**
 * @swagger
 * /api/attendance/export:
 *   get:
 *     summary: Export attendance records as CSV
 *     tags: [Attendance]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/export', exportAttendanceCsv);

/**
 * @swagger
 * /api/attendance/employee/{employeeId}:
 *   get:
 *     summary: Employee-wise attendance history and attendance percentage
 *     tags: [Attendance]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/employee/:employeeId', getEmployeeHistory);

module.exports = router;
