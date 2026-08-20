import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import Pagination from '../components/Pagination';
import MarkAttendanceModal from '../components/MarkAttendanceModal';

export default function Attendance() {
  const [searchParams, setSearchParams] = useSearchParams();
  const employeeIdFilter = searchParams.get('employeeId') || '';

  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [summary, setSummary] = useState(null);
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [showMark, setShowMark] = useState(false);
  const [error, setError] = useState('');
  const [employeeName, setEmployeeName] = useState('');
  const [history, setHistory] = useState(null);

  const today = new Date().toISOString().slice(0, 10);

  const fetchRecords = useCallback(() => {
    api
      .get('/attendance', { params: { date, status, employeeId: employeeIdFilter, page, limit: 8 } })
      .then((res) => {
        setRecords(res.data.data);
        setPagination(res.data.pagination);
        if (res.data.data[0]) setEmployeeName(res.data.data[0].employee_name);
        setError('');
      })
      .catch(() => setError('Could not load attendance records.'));
  }, [date, status, employeeIdFilter, page]);

  const fetchSummary = useCallback(() => {
    api.get('/attendance/summary', { params: { date: date || today } }).then((res) => setSummary(res.data.data));
  }, [date, today]);

  useEffect(() => {
    fetchRecords();
    fetchSummary();
  }, [fetchRecords, fetchSummary]);

  useEffect(() => {
    if (employeeIdFilter) {
      api.get(`/attendance/employee/${employeeIdFilter}`).then((res) => setHistory(res.data.data));
    } else {
      setHistory(null);
    }
  }, [employeeIdFilter]);

  function clearEmployeeFilter() {
    searchParams.delete('employeeId');
    setSearchParams(searchParams);
  }

  async function handleExport() {
    const res = await api.get('/attendance/export', { params: { department: '', status }, responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_report_${today}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  return (
    <div className="main">
      <div className="page-header">
        <div>
          <h1>Attendance</h1>
          <div className="subtitle">
            {employeeIdFilter ? `History for ${employeeName || 'employee'}` : "Today's register and full attendance history"}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-outline" onClick={handleExport}>
            Export CSV
          </button>
          <button className="btn btn-accent" onClick={() => setShowMark(true)}>
            + Mark attendance
          </button>
        </div>
      </div>

      {employeeIdFilter && (
        <div style={{ marginBottom: 16 }}>
          <button className="btn btn-outline btn-sm" onClick={clearEmployeeFilter}>
            ← Back to all attendance
          </button>
        </div>
      )}

      {history?.summary && (
        <div className="stat-grid">
          <div className="stat-card accent">
            <div className="stat-label">Attendance %</div>
            <div className="stat-value">{history.summary.attendance_percentage ?? '—'}%</div>
          </div>
          <div className="stat-card ok">
            <div className="stat-label">Present days</div>
            <div className="stat-value">{history.summary.present_days}</div>
          </div>
          <div className="stat-card danger">
            <div className="stat-label">Absent days</div>
            <div className="stat-value">{history.summary.absent_days}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Leave days</div>
            <div className="stat-value">{history.summary.leave_days}</div>
          </div>
        </div>
      )}

      {!employeeIdFilter && summary && (
        <div className="stat-grid">
          <div className="stat-card ok">
            <div className="stat-label">Present ({summary.date})</div>
            <div className="stat-value">{summary.Present}</div>
          </div>
          <div className="stat-card danger">
            <div className="stat-label">Absent</div>
            <div className="stat-value">{summary.Absent}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Half-Day</div>
            <div className="stat-value">{summary['Half-Day']}</div>
          </div>
          <div className="stat-card accent">
            <div className="stat-label">Leave</div>
            <div className="stat-value">{summary.Leave}</div>
          </div>
        </div>
      )}

      <div className="toolbar">
        <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="Present">Present</option>
          <option value="Absent">Absent</option>
          <option value="Half-Day">Half-Day</option>
          <option value="Leave">Leave</option>
        </select>
        {date && (
          <button className="btn btn-outline btn-sm" onClick={() => setDate('')}>
            Clear date
          </button>
        )}
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              {!employeeIdFilter && <th>Employee</th>}
              {!employeeIdFilter && <th>Department</th>}
              <th>Check-in</th>
              <th>Check-out</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {(employeeIdFilter ? history?.records || [] : records).map((rec) => (
              <tr key={rec.attendance_id}>
                <td className="mono">{new Date(rec.attendance_date).toISOString().slice(0, 10)}</td>
                {!employeeIdFilter && <td>{rec.employee_name}</td>}
                {!employeeIdFilter && <td>{rec.department_name}</td>}
                <td className="mono">{rec.check_in_time || '—'}</td>
                <td className="mono">{rec.check_out_time || '—'}</td>
                <td>
                  <span className={`badge ${rec.attendance_status.toLowerCase()}`}>{rec.attendance_status}</span>
                </td>
              </tr>
            ))}
            {!employeeIdFilter && records.length === 0 && (
              <tr>
                <td colSpan={6}>
                  <div className="empty-state">No attendance records for these filters.</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {!employeeIdFilter && <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={setPage} />}
      </div>

      {showMark && (
        <MarkAttendanceModal
          onClose={() => setShowMark(false)}
          onSaved={() => {
            setShowMark(false);
            fetchRecords();
            fetchSummary();
          }}
        />
      )}
    </div>
  );
}
