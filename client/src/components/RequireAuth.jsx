import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { isLoggedIn } from '../utils/auth';

// Wraps routes that need a logged-in user. Logged-out visitors are sent to
// /login, which brings them back to the page they wanted after logging in.
const RequireAuth = () => {
  const location = useLocation();

  if (!isLoggedIn()) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}`, reason: 'auth-required' }}
      />
    );
  }

  return <Outlet />;
};

export default RequireAuth;
