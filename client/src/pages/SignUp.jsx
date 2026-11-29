import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiUrl } from "../config/api";
import AuthLayout, { authButtonClass, authInputClass, authLabelClass } from "../components/AuthLayout";

const fields = [
  { key: "name", label: "Name", type: "text", placeholder: "Your name", autoComplete: "name" },
  { key: "email", label: "Email", type: "email", placeholder: "you@example.com", autoComplete: "email" },
  { key: "phone", label: "Phone", type: "tel", placeholder: "10-digit mobile number", autoComplete: "tel" },
  { key: "password", label: "Password", type: "password", placeholder: "3–10 characters", autoComplete: "new-password" },
  { key: "confirmPassword", label: "Confirm password", type: "password", placeholder: "Type it again", autoComplete: "new-password" },
];

const SignUp = () => {
  const [userData, setUserData] = useState({});
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleFieldChange = (key) => (e) => {
    const value = e.target.value;
    setUserData((prevFields) => ({
      ...prevFields,
      [key]: value,
    }));
  };

  const passwordsMismatch =
    Boolean(userData.confirmPassword) && userData.confirmPassword !== userData.password;

  const handleRegister = (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);
    const { confirmPassword, ...payload } = userData;
    fetch(apiUrl("/api/user"), {
      method: "POST",
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
      },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Sign up failed");
        }
        navigate("/login");
      })
      .catch((e) => setError(e.message))
      .finally(() => setIsSubmitting(false));
  };

  return (
    <AuthLayout title="Create your account" subtitle="Book movie tickets in seconds">
      <form onSubmit={handleRegister} noValidate>
        {fields.map(({ key, label, type, placeholder, autoComplete }) => (
          <div className="mb-4" key={key}>
            <label className={authLabelClass} htmlFor={`signup-${key}`}>{label}</label>
            <input
              type={type}
              id={`signup-${key}`}
              autoComplete={autoComplete}
              className={authInputClass}
              placeholder={placeholder}
              onChange={handleFieldChange(key)}
            />
          </div>
        ))}
        {passwordsMismatch && (
          <p className="-mt-2 mb-4 text-sm text-red-600">Passwords don't match</p>
        )}
        {error && (
          <p className="mb-4 text-sm text-red-600" role="alert">{error}</p>
        )}
        <button
          type="submit"
          className={authButtonClass}
          disabled={
            isSubmitting ||
            !userData.name ||
            !userData.email ||
            !userData.phone ||
            !userData.password ||
            userData.confirmPassword !== userData.password
          }
        >
          {isSubmitting ? "Creating account…" : "Sign up"}
        </button>
        <p className="mt-5 text-center text-sm text-gray-600">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-rose-600 hover:text-rose-700">
            Log in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default SignUp;
