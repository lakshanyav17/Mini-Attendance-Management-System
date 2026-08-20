import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/stats')
      .then((res) => setStats(res.data.data))
      .catch(() => setError('Could not load dashboard statistics.'));
  }, []);

  return (
    <div className="main">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <div className="subtitle">Today's snapshot across the organization</div>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      {stats && (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-label">Total employees</div>
              <div className="stat-value">{stats.totalEmployees}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Active employees</div>
              <div className="stat-value">{stats.activeEmployees}</div>
            </div>
            <div className="stat-card ok">
              <div className="stat-label">Present today</div>
              <div className="stat-value">{stats.presentToday}</div>
            </div>
            <div className="stat-card danger">
              <div className="stat-label">Absent today</div>
              <div className="stat-value">{stats.absentToday}</div>
            </div>
          </div>

          <h2 style={{ fontSize: 16, marginBottom: 12 }}>Department-wise headcount</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Employees</th>
                </tr>
              </thead>
              <tbody>
                {stats.departmentWiseCount.map((d) => (
                  <tr key={d.department_name}>
                    <td>{d.department_name}</td>
                    <td className="mono">{d.employee_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
