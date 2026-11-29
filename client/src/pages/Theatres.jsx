import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiUrl } from "../config/api";

// Group by the viewer's local calendar day. Show dates are stored as local
// midnight (e.g. 2026-05-06T18:30Z for 7 May in India), so a UTC-based key
// would put them on the previous day.
const dayKey = (value) => {
  const date = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const startOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

const formatDay = (key) => {
  const date = new Date(`${key}T00:00:00`);
  return {
    weekday: date.toLocaleDateString('en-IN', { weekday: 'short' }),
    day: date.getDate(),
    month: date.toLocaleDateString('en-IN', { month: 'short' }),
  };
};

// "02:00 PM" or "20:30" -> minutes since midnight, for sorting show times
const timeToMinutes = (time = '') => {
  const match = time.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return 0;
  const [, rawHours, minutes, meridiem] = match;
  let hours = Number(rawHours);
  if (meridiem) {
    hours = (hours % 12) + (meridiem.toUpperCase() === 'PM' ? 12 : 0);
  }
  return hours * 60 + Number(minutes);
};

const availabilityStyle = (show) => {
  const total = show.totalSeats || 0;
  const left = Math.max(0, total - (show.bookedSeats?.length || 0));
  if (left === 0) return { left, className: 'border-gray-300 text-gray-400 bg-gray-50 cursor-not-allowed', label: 'Sold out' };
  if (left / total <= 0.3) return { left, className: 'border-amber-400 text-amber-600 hover:bg-amber-50', label: 'Filling fast' };
  return { left, className: 'border-emerald-500 text-emerald-600 hover:bg-emerald-50', label: 'Available' };
};

const Theatres = () => {
  const { movieId } = useParams();
  const [shows, setShows] = useState([]);
  const [movie, setMovie] = useState(null);
  const [selectedDay, setSelectedDay] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(apiUrl(`/api/show?movie=${movieId}`)).then((res) => res.json()),
      fetch(apiUrl(`/api/movie/${movieId}`)).then((res) => res.json()).catch(() => null),
    ])
      .then(([showData, movieData]) => {
        const today = startOfToday();
        setShows(Array.isArray(showData) ? showData.filter((show) => new Date(show.date) >= today) : []);
        setMovie(movieData);
      })
      .finally(() => setIsLoading(false));
  }, [movieId]);

  const days = useMemo(() => [...new Set(shows.map((show) => dayKey(show.date)))].sort(), [shows]);

  useEffect(() => {
    if (!days.includes(selectedDay)) {
      setSelectedDay(days[0] || '');
    }
  }, [days, selectedDay]);

  const theatres = useMemo(() => {
    const byTheatre = {};
    shows
      .filter((show) => dayKey(show.date) === selectedDay && show.theatre)
      .forEach((show) => {
        const id = show.theatre._id;
        if (!byTheatre[id]) byTheatre[id] = { ...show.theatre, shows: [] };
        byTheatre[id].shows.push(show);
      });
    return Object.values(byTheatre)
      .map((theatre) => ({
        ...theatre,
        shows: theatre.shows.sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time)),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [shows, selectedDay]);

  return (
    <div className="min-h-screen bg-gray-100 pb-10">
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
        <div className="max-w-5xl mx-auto px-4 py-6">
          <p className="text-indigo-300 text-sm">Book tickets for</p>
          <h1 className="text-2xl md:text-3xl font-bold">{movie?.title || 'Movie'}</h1>
          {movie?.language?.length > 0 && (
            <p className="text-indigo-200 mt-1 text-sm">{movie.language.join(' · ')}</p>
          )}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 mt-6">
        {isLoading ? (
          <div className="bg-white rounded-xl shadow p-6 text-gray-500">Loading shows…</div>
        ) : days.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-6 text-gray-600">
            No upcoming shows for this movie yet. Check back soon!
          </div>
        ) : (
          <>
            <div className="flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Show dates">
              {days.map((key) => {
                const { weekday, day, month } = formatDay(key);
                const active = key === selectedDay;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedDay(key)}
                    className={`flex-shrink-0 w-16 rounded-xl py-2 text-center border transition-colors ${
                      active
                        ? 'bg-rose-500 border-rose-500 text-white shadow'
                        : 'bg-white border-gray-200 text-gray-700 hover:border-rose-300'
                    }`}
                  >
                    <div className="text-xs uppercase">{weekday}</div>
                    <div className="text-xl font-bold leading-tight">{day}</div>
                    <div className="text-xs uppercase">{month}</div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-gray-500 mt-3 mb-4">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded border-2 border-emerald-500" /> Available</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded border-2 border-amber-400" /> Filling fast</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded border-2 border-gray-300 bg-gray-50" /> Sold out</span>
            </div>

            <div className="space-y-4">
              {theatres.map((theatre) => (
                <div key={theatre._id} className="bg-white rounded-xl shadow p-5 flex flex-col md:flex-row md:items-center gap-4">
                  <div className="md:w-56 flex-shrink-0">
                    <h3 className="text-lg font-semibold text-gray-800">{theatre.name}</h3>
                    <p className="text-gray-500 text-sm">{theatre.location}</p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {theatre.shows.map((show) => {
                      const { left, className, label } = availabilityStyle(show);
                      const button = (
                        <span
                          className={`inline-flex flex-col items-center rounded-lg border-2 px-4 py-1.5 transition-colors ${className}`}
                          title={`${label}: ${left} seats left`}
                        >
                          <span className="font-semibold">{show.time}</span>
                          <span className="text-[10px] leading-tight">₹{show.ticketPrice} · {left} left</span>
                        </span>
                      );
                      return left === 0 ? (
                        <span key={show._id} aria-disabled="true">{button}</span>
                      ) : (
                        <Link key={show._id} to={`/movie/${movieId}/theatres/${theatre._id}/shows/${show._id}`}>
                          {button}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Theatres;
