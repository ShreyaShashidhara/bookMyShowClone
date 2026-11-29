import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { apiUrl } from "../config/api";
import AuthLayout, { authButtonClass, authInputClass, authLabelClass } from '../components/AuthLayout';
import { saveToken } from '../utils/auth';

const Login = () => {
  const [userData, setUserData] = useState({});
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleFieldChange = (key) => (e) => {
    const value = e.target.value;
    setUserData((prevFields) => ({
      ...prevFields,
      [key]: value,
    }));
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    fetch(apiUrl("/api/user/login"), {
      method: "POST",
      body: JSON.stringify(userData),
      headers: {
        "Content-Type": "application/json",
      },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Login failed");
        }
        return data;
      })
      .then((res) => {
        saveToken(res.token);
        // Go back to the page that asked for a login (e.g. a movie), if any.
        navigate(location.state?.from || "/", { replace: true });
      })
      .catch((e) => setError(e.message))
      .finally(() => setIsSubmitting(false));
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to book your seats">
      <form onSubmit={handleLogin} noValidate>
        {location.state?.reason === 'auth-required' && (
          <div className="mb-5 rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700" role="status">
            Please log in to see showtimes and book tickets. We'll take you right back.
          </div>
        )}
        <div className="mb-4">
          <label className={authLabelClass} htmlFor="email1">Email</label>
          <input
            type="email"
            id="email1"
            name="email"
            autoComplete="email"
            className={authInputClass}
            placeholder="you@example.com"
            onChange={handleFieldChange("email")}
          />
        </div>
        <div className="mb-6">
          <label className={authLabelClass} htmlFor="password1">Password</label>
          <input
            type="password"
            id="password1"
            name="password"
            autoComplete="current-password"
            className={authInputClass}
            placeholder="Your password"
            onChange={handleFieldChange("password")}
          />
        </div>
        {error && (
          <p className="mb-4 text-sm text-red-600" role="alert">{error}</p>
        )}
        <button
          type="submit"
          disabled={isSubmitting || !userData.email || !userData.password}
          className={authButtonClass}
        >
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </button>
        <p className="mt-5 text-center text-sm text-gray-600">
          New here?{' '}
          <Link to="/signup" className="font-semibold text-rose-600 hover:text-rose-700">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default Login;
