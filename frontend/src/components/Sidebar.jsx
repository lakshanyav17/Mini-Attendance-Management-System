import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Sidebar() {
  const { user, logout } = useAuth();

  return (
    <nav className="sidebar">
      <div className="sidebar-brand">
        Attend<span>.</span>Register
      </div>
      <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
        Dashboard
      </NavLink>
      <NavLink to="/employees" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
        Employees
      </NavLink>
      <NavLink to="/attendance" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
        Attendance
      </NavLink>
      <div className="sidebar-footer">
        <div>{user?.fullName || user?.username}</div>
        <button onClick={logout}>Log out</button>
      </div>
    </nav>
  );
}
