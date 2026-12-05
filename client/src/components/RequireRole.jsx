import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { hasRole } from '../utils/auth';

// Wraps routes (inside RequireAuth) that only some roles may open, e.g.
// <RequireRole roles={['admin']} />. Other logged-in users see a notice
// instead of the page. The server enforces the same rules on its APIs.
const RequireRole = ({ roles }) => {
  if (hasRole(...roles)) {
    return <Outlet />;
  }

  const who = roles.includes('owner') ? 'theatre owners and admins' : 'admins';
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
        <h2 className="text-2xl font-bold mb-2">Access denied</h2>
        <p className="text-gray-600 mb-6">This page is only available to {who}.</p>
        <Link
          to="/"
          className="inline-block px-5 py-2 rounded-full bg-rose-500 hover:bg-rose-600 text-white font-semibold"
        >
          Back to movies
        </Link>
      </div>
    </div>
  );
};

export default RequireRole;
