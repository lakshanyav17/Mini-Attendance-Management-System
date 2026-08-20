import { useEffect, useState } from 'react';
import api from '../api/axios';

const emptyForm = {
  employeeCode: '',
  employeeName: '',
  email: '',
  mobileNumber: '',
  departmentId: '',
  designation: '',
  status: 'Active',
};

export default function EmployeeFormModal({ employee, onClose, onSaved }) {
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/employees/meta/departments').then((res) => setDepartments(res.data.data));
  }, []);

  useEffect(() => {
    if (employee) {
      setForm({
        employeeCode: employee.employee_code,
        employeeName: employee.employee_name,
        email: employee.email,
        mobileNumber: employee.mobile_number,
        departmentId: employee.department_id,
        designation: employee.designation,
        status: employee.status,
      });
    } else {
      setForm(emptyForm);
    }
  }, [employee]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (employee) {
        await api.put(`/employees/${employee.employee_id}`, form);
      } else {
        await api.post('/employees', form);
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save employee.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ marginBottom: 18 }}>{employee ? 'Edit employee' : 'Add employee'}</h2>

        {error && <div className="alert error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Employee ID</label>
            <input value={form.employeeCode} onChange={(e) => update('employeeCode', e.target.value)} placeholder="EMP-0006" required />
          </div>
          <div className="field">
            <label>Full name</label>
            <input value={form.employeeName} onChange={(e) => update('employeeName', e.target.value)} required />
          </div>
          <div className="field">
            <label>Email address</label>
            <input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} required />
          </div>
          <div className="field">
            <label>Mobile number</label>
            <input value={form.mobileNumber} onChange={(e) => update('mobileNumber', e.target.value)} required />
          </div>
          <div className="field">
            <label>Department</label>
            <select value={form.departmentId} onChange={(e) => update('departmentId', e.target.value)} required>
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d.department_id} value={d.department_id}>
                  {d.department_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Designation</label>
            <input value={form.designation} onChange={(e) => update('designation', e.target.value)} required />
          </div>
          <div className="field">
            <label>Status</label>
            <select value={form.status} onChange={(e) => update('status', e.target.value)}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save employee'}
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
