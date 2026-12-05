import React from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import logoMark from '../assets/logo-mark.svg';
import { clearToken, hasRole, isLoggedIn } from '../utils/auth';

export const APP_NAME = 'CineBook';

const navLinkClass = ({ isActive }) =>
  `px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
    isActive ? 'bg-white/15 text-white' : 'text-indigo-100 hover:text-white hover:bg-white/10'
  }`;

const Navbar = () => {
  const navigate = useNavigate();
  // Re-render on navigation so the login state below stays current.
  useLocation();
  const loggedIn = isLoggedIn();

  const logout = () => {
    clearToken();
    navigate('/');
  };

  return (
    <nav className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shadow-md">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2 group" aria-label={`${APP_NAME} home`}>
          <img src={logoMark} alt="" className="h-9 w-9 transition-transform group-hover:-rotate-6" />
          <span className="text-xl font-extrabold tracking-tight">
            Cine<span className="text-rose-400">Book</span>
          </span>
        </Link>
        <div className="flex flex-wrap items-center gap-1">
          <NavLink to="/" end className={navLinkClass}>Movies</NavLink>
          {loggedIn && <NavLink to="/profile/bookings" className={navLinkClass}>My Bookings</NavLink>}
          {hasRole('admin') && <NavLink to="/admin/movies" className={navLinkClass}>Admin</NavLink>}
          {hasRole('admin', 'owner') && <NavLink to="/owner/theatres" className={navLinkClass}>Owner</NavLink>}
          {loggedIn ? (
            <button
              type="button"
              onClick={logout}
              className="ml-2 px-4 py-1.5 rounded-full text-sm font-semibold border border-white/30 hover:bg-white/10"
            >
              Log out
            </button>
          ) : (
            <Link
              to="/login"
              className="ml-2 px-4 py-1.5 rounded-full text-sm font-semibold bg-rose-500 hover:bg-rose-600"
            >
              Log in
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
