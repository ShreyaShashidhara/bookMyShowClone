import React, { useEffect, useState } from 'react';
import { apiUrl } from '../config/api';
import logoMark from '../assets/logo-mark.svg';

// Full-screen cinematic backdrop for the login and sign-up pages: a tilted wall
// of the app's own movie posters under a dark gradient, with the form card on
// top. Falls back to the gradient alone if posters can't be loaded.
const AuthLayout = ({ title, subtitle, children }) => {
  const [posters, setPosters] = useState([]);

  useEffect(() => {
    let cancelled = false;
    fetch(apiUrl('/api/movie'))
      .then((res) => (res.ok ? res.json() : []))
      .then((movies) => {
        if (cancelled || !Array.isArray(movies)) return;
        const urls = movies.map((movie) => movie.poster).filter(Boolean);
        // Repeat the posters so the wall is always full.
        const wall = [];
        while (urls.length && wall.length < 36) wall.push(...urls);
        setPosters(wall.slice(0, 36));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative min-h-[calc(100vh-64px)] overflow-hidden bg-slate-950 flex items-center justify-center px-4 py-10">
      {posters.length > 0 && (
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <div className="absolute -inset-1/4 grid grid-cols-6 gap-4 -rotate-12 opacity-40">
            {posters.map((src, index) => (
              <img
                key={`${src}-${index}`}
                src={src}
                alt=""
                loading="lazy"
                className="w-full aspect-[2/3] object-cover rounded-xl"
              />
            ))}
          </div>
        </div>
      )}
      {/* Darken the wall, with a soft spotlight behind the card */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(30,27,75,0.55) 0%, rgba(2,6,23,0.92) 60%, rgba(2,6,23,0.98) 100%)',
        }}
      />

      <div className="relative w-full max-w-md">
        <div className="flex flex-col items-center mb-6 text-center">
          <img src={logoMark} alt="" className="h-14 w-14 drop-shadow-lg" />
          <h1 className="mt-3 text-3xl font-extrabold text-white">{title}</h1>
          {subtitle && <p className="mt-1 text-indigo-200">{subtitle}</p>}
        </div>
        <div className="bg-white/95 backdrop-blur rounded-2xl shadow-2xl p-8 text-left">{children}</div>
      </div>
    </div>
  );
};

export const authInputClass =
  'w-full rounded-lg border border-gray-300 px-3 py-2.5 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-400 focus:border-rose-400';

export const authLabelClass = 'block text-gray-700 text-sm font-semibold mb-1.5';

export const authButtonClass =
  'w-full bg-rose-500 hover:bg-rose-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold py-2.5 rounded-lg transition-colors';

export default AuthLayout;
