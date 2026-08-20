import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function MarkAttendanceModal({ onClose, onSaved }) {
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({
    employeeId: '',
    attendanceDate: new Date().toISOString().slice(0, 10),
    checkInTime: '',
    checkOutTime: '',
    attendanceStatus: 'Present',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/employees', { params: { limit: 100, status: 'Active' } }).then((res) => setEmployees(res.data.data));
  }, []);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/attendance', form);
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not mark attendance.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ marginBottom: 18 }}>Mark attendance</h2>
        {error && <div className="alert error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Employee</label>
            <select value={form.employeeId} onChange={(e) => update('employeeId', e.target.value)} required>
              <option value="">Select employee</option>
              {employees.map((emp) => (
                <option key={emp.employee_id} value={emp.employee_id}>
                  {emp.employee_code} — {emp.employee_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Date</label>
            <input type="date" value={form.attendanceDate} onChange={(e) => update('attendanceDate', e.target.value)} required />
          </div>
          <div className="field">
            <label>Status</label>
            <select value={form.attendanceStatus} onChange={(e) => update('attendanceStatus', e.target.value)}>
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
              <option value="Half-Day">Half-Day</option>
              <option value="Leave">Leave</option>
            </select>
          </div>
          <div className="field">
            <label>Check-in time</label>
            <input type="time" value={form.checkInTime} onChange={(e) => update('checkInTime', e.target.value)} />
          </div>
          <div className="field">
            <label>Check-out time</label>
            <input type="time" value={form.checkOutTime} onChange={(e) => update('checkOutTime', e.target.value)} />
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Mark attendance'}
            </button>
            <button className="btn btn-outline" type="button" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
