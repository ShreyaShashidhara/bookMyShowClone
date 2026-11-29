import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Elements } from "@stripe/react-stripe-js";
import { jwtToken } from "../constants/authToken";
import { stripePromise } from "../stripe";
import CheckoutForm from "./CheckoutForm";
import SeatMap, { SeatLegend } from "../components/SeatMap";
import { apiUrl } from "../config/api";
import { MAX_SEATS_PER_BOOKING, sortSeatLabels } from "../utils/seats";

const formatPrice = (amount) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);

const formatShowDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
    : "";

const getToken = () => localStorage.getItem("token") || jwtToken;

const ShowPage = () => {
  const { showId } = useParams();
  const navigate = useNavigate();
  const [show, setShow] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [notice, setNotice] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [isStartingPayment, setIsStartingPayment] = useState(false);

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("token");
    navigate("/login", { state: { from: window.location.pathname } });
  }, [navigate]);

  const loadShow = useCallback(() => {
    fetch(apiUrl(`/api/show/${showId}`))
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data) {
          throw new Error(data?.message || "Unable to load this show");
        }
        setShow(data);
      })
      .catch((error) => setLoadError(error.message));
  }, [showId]);

  useEffect(() => {
    loadShow();
  }, [loadShow]);

  const ticketPrice = Number(show?.ticketPrice) || 0;
  const bookedSeats = show?.bookedSeats || [];
  const availableSeats = Math.max(0, (show?.totalSeats || 0) - bookedSeats.length);
  const total = selectedSeats.length * ticketPrice;
  const isPaying = Boolean(clientSecret);

  const toggleSeat = (label) => {
    setNotice("");
    setSelectedSeats((current) => {
      if (current.includes(label)) {
        return current.filter((seat) => seat !== label);
      }
      if (current.length >= MAX_SEATS_PER_BOOKING) {
        setNotice(`You can book up to ${MAX_SEATS_PER_BOOKING} seats at a time.`);
        return current;
      }
      return sortSeatLabels([...current, label]);
    });
  };

  const startPayment = () => {
    if (!getToken()) {
      handleUnauthorized();
      return;
    }
    if (!stripePromise) {
      setPaymentError("Payments aren't configured for this site yet.");
      return;
    }

    setPaymentError("");
    setIsStartingPayment(true);

    fetch(apiUrl("/api/booking/get-payment-secret"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify({ showId, seatNumbers: selectedSeats }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (res.status === 401) {
          handleUnauthorized();
          return;
        }
        if (res.status === 409) {
          // Someone booked some of these seats meanwhile: refresh the map.
          loadShow();
          setSelectedSeats([]);
          throw new Error(data.message || "Some of those seats were just booked. Please choose again.");
        }
        if (!res.ok || !data.clientSecret) {
          throw new Error(data.message || "Unable to start payment");
        }
        setClientSecret(data.clientSecret);
      })
      .catch((error) => setPaymentError(error.message))
      .finally(() => setIsStartingPayment(false));
  };

  const changeSeats = () => {
    setClientSecret("");
    setPaymentError("");
  };

  if (loadError) {
    return (
      <div className="min-h-screen p-4 bg-gray-100">
        <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl shadow">
          <p className="text-red-600" role="alert">{loadError}</p>
        </div>
      </div>
    );
  }

  if (!show) {
    return (
      <div className="min-h-screen p-4 bg-gray-100">
        <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl shadow text-gray-500">Loading show…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 pb-28">
      {/* Show summary */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
        <div className="max-w-5xl mx-auto px-4 py-6 flex gap-5 items-center">
          {show.movie?.poster && (
            <img
              src={show.movie.poster}
              alt={`${show.movie.title} poster`}
              className="w-20 h-28 md:w-24 md:h-36 object-cover rounded-lg shadow-lg flex-shrink-0"
            />
          )}
          <div className="min-w-0">
            <h1 className="text-2xl md:text-3xl font-bold truncate">{show.movie?.title}</h1>
            <p className="text-indigo-200 mt-1">
              {show.theatre?.name}
              {show.theatre?.location ? ` · ${show.theatre.location}` : ""}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-sm">
              <span className="bg-white/10 rounded-full px-3 py-1">{formatShowDate(show.date)}</span>
              <span className="bg-white/10 rounded-full px-3 py-1">{show.time}</span>
              {show.movie?.duration && (
                <span className="bg-white/10 rounded-full px-3 py-1">{show.movie.duration} min</span>
              )}
              <span className="bg-white/10 rounded-full px-3 py-1">{formatPrice(ticketPrice)} / seat</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 mt-6">
        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
            <h2 className="text-xl font-bold text-gray-800">Choose your seats</h2>
            <p className="text-sm text-gray-500">
              <span className="font-semibold text-emerald-600">{availableSeats}</span> of {show.totalSeats} seats available
            </p>
          </div>

          <SeatLegend />

          <div className="mt-6">
            <SeatMap
              totalSeats={show.totalSeats}
              bookedSeats={bookedSeats}
              selectedSeats={selectedSeats}
              onToggle={toggleSeat}
              disabled={isPaying}
            />
          </div>

          {notice && (
            <p className="mt-4 text-center text-amber-600 text-sm" role="status">{notice}</p>
          )}
          {availableSeats === 0 && (
            <p className="mt-4 text-center text-red-600 font-semibold">This show is sold out.</p>
          )}
        </div>

        {isPaying && (
          <div className="bg-white rounded-xl shadow p-6 mt-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-800">Payment</h2>
              <button
                type="button"
                onClick={changeSeats}
                className="text-sm text-indigo-600 hover:text-indigo-800 font-semibold"
              >
                ← Change seats
              </button>
            </div>
            <Elements options={{ clientSecret, appearance: { theme: "stripe" } }} stripe={stripePromise}>
              <CheckoutForm successUrl={`${window.location.origin}/profile/bookings`} />
            </Elements>
          </div>
        )}
      </div>

      {/* Sticky booking summary */}
      <div className="fixed bottom-0 inset-x-0 bg-white border-t shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="min-w-0">
            {selectedSeats.length > 0 ? (
              <>
                <p className="text-sm text-gray-500">
                  {selectedSeats.length} seat{selectedSeats.length > 1 ? "s" : ""}:{" "}
                  <span className="font-semibold text-gray-800">{selectedSeats.join(", ")}</span>
                </p>
                <p className="text-lg font-bold text-gray-900">{formatPrice(total)}</p>
              </>
            ) : (
              <p className="text-gray-500">Tap available seats to select them</p>
            )}
            {paymentError && (
              <p className="text-sm text-red-600" role="alert">{paymentError}</p>
            )}
          </div>
          {!isPaying && (
            <button
              type="button"
              onClick={startPayment}
              disabled={selectedSeats.length === 0 || isStartingPayment}
              className="flex-shrink-0 bg-rose-500 hover:bg-rose-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold py-3 px-6 rounded-lg transition-colors"
            >
              {isStartingPayment
                ? "Starting payment…"
                : selectedSeats.length
                  ? `Pay ${formatPrice(total)}`
                  : "Select seats"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShowPage;
