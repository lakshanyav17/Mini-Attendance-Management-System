import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import Pagination from '../components/Pagination';
import EmployeeFormModal from '../components/EmployeeFormModal';

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [sortBy, setSortBy] = useState('created');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchEmployees = useCallback(() => {
    setLoading(true);
    api
      .get('/employees', { params: { search, department, status, sortBy, sortDir, page, limit: 8 } })
      .then((res) => {
        setEmployees(res.data.data);
        setPagination(res.data.pagination);
        setError('');
      })
      .catch(() => setError('Could not load employees.'))
      .finally(() => setLoading(false));
  }, [search, department, status, sortBy, sortDir, page]);

  useEffect(() => {
    api.get('/employees/meta/departments').then((res) => setDepartments(res.data.data));
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchEmployees, 250); // debounce search typing
    return () => clearTimeout(timer);
  }, [fetchEmployees]);

  async function handleDelete(emp) {
    if (!window.confirm(`Delete ${emp.employee_name}? This cannot be undone.`)) return;
    try {
      await api.delete(`/employees/${emp.employee_id}`);
      fetchEmployees();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not delete employee.');
    }
  }

  function toggleSort(column) {
    if (sortBy === column) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortDir('asc');
    }
  }

  return (
    <div className="main">
      <div className="page-header">
        <div>
          <h1>Employees</h1>
          <div className="subtitle">Manage employee records and department assignments</div>
        </div>
        <button
          className="btn btn-accent"
          onClick={() => {
            setEditingEmployee(null);
            setShowForm(true);
          }}
        >
          + Add employee
        </button>
      </div>

      <div className="toolbar">
        <input
          placeholder="Search by name, ID, or email…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          style={{ minWidth: 240 }}
        />
        <select
          value={department}
          onChange={(e) => {
            setDepartment(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All departments</option>
          {departments.map((d) => (
            <option key={d.department_id} value={d.department_name}>
              {d.department_name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th onClick={() => toggleSort('code')} style={{ cursor: 'pointer' }}>ID {sortBy === 'code' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</th>
              <th onClick={() => toggleSort('name')} style={{ cursor: 'pointer' }}>Name {sortBy === 'name' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</th>
              <th>Email</th>
              <th onClick={() => toggleSort('department')} style={{ cursor: 'pointer' }}>Department {sortBy === 'department' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</th>
              <th>Designation</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {employees.map((emp) => (
              <tr key={emp.employee_id}>
                <td className="mono">{emp.employee_code}</td>
                <td>
                  <Link to={`/attendance?employeeId=${emp.employee_id}`}>{emp.employee_name}</Link>
                </td>
                <td>{emp.email}</td>
                <td>{emp.department_name}</td>
                <td>{emp.designation}</td>
                <td>
                  <span className={`badge ${emp.status.toLowerCase()}`}>{emp.status}</span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setEditingEmployee(emp);
                        setShowForm(true);
                      }}
                    >
                      Edit
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(emp)}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && employees.length === 0 && (
              <tr>
                <td colSpan={7}>
                  <div className="empty-state">No employees match these filters yet.</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={setPage} />
      </div>

      {showForm && (
        <EmployeeFormModal
          employee={editingEmployee}
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            fetchEmployees();
          }}
        />
      )}
    </div>
  );
}
