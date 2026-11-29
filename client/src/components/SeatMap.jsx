import React from "react";
import { AISLE_AFTER, getSeatRows } from "../utils/seats";

const seatClasses = {
  available:
    "bg-white border-emerald-500 text-emerald-700 hover:bg-emerald-50 cursor-pointer",
  selected:
    "bg-emerald-500 border-emerald-600 text-white shadow-md scale-105 cursor-pointer",
  booked:
    "bg-gray-300 border-gray-300 text-gray-500 cursor-not-allowed line-through",
};

const LegendItem = ({ status, label }) => (
  <div className="flex items-center gap-2">
    <span
      className={`inline-block w-5 h-5 rounded-t-md border-2 ${seatClasses[status]}`}
      aria-hidden="true"
    />
    <span className="text-sm text-gray-600">{label}</span>
  </div>
);

export const SeatLegend = () => (
  <div className="flex flex-wrap justify-center gap-6">
    <LegendItem status="available" label="Available" />
    <LegendItem status="selected" label="Your selection" />
    <LegendItem status="booked" label="Booked" />
  </div>
);

// totalSeats: number of seats in the show
// bookedSeats: labels already taken
// selectedSeats: labels the user has picked
// onToggle(label): called when an available or selected seat is clicked
// disabled: locks the map (e.g. while paying)
const SeatMap = ({ totalSeats, bookedSeats = [], selectedSeats = [], onToggle, disabled = false }) => {
  const rows = getSeatRows(totalSeats);
  const booked = new Set(bookedSeats);
  const selected = new Set(selectedSeats);

  return (
    <div className="w-full">
      <p className="sm:hidden text-center text-xs text-gray-400 mb-2">Swipe sideways to see all seats →</p>
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto w-max">
          {rows.map(({ row, seats }) => (
            <div key={row} className="flex items-center gap-1.5 mb-1.5">
              <span className="w-6 text-sm font-semibold text-gray-500 text-right mr-2">{row}</span>
              {seats.map(({ label, number }) => {
                const status = booked.has(label)
                  ? "booked"
                  : selected.has(label)
                    ? "selected"
                    : "available";
                return (
                  <React.Fragment key={label}>
                    <button
                      type="button"
                      onClick={() => onToggle?.(label)}
                      disabled={disabled || status === "booked"}
                      aria-pressed={status === "selected"}
                      aria-label={`Seat ${label}, ${status === "selected" ? "selected" : status}`}
                      title={`Seat ${label}`}
                      className={`w-8 h-8 rounded-t-lg border-2 text-xs font-semibold transition-all duration-150 disabled:opacity-90 ${seatClasses[status]} ${
                        disabled && status !== "booked" ? "cursor-default hover:bg-inherit" : ""
                      }`}
                    >
                      {number}
                    </button>
                    {number === AISLE_AFTER && <span className="w-5" aria-hidden="true" />}
                  </React.Fragment>
                );
              })}
              <span className="w-6 text-sm font-semibold text-gray-500 ml-2">{row}</span>
            </div>
          ))}

          <div className="mt-6 flex flex-col items-center">
            <div className="h-2 w-4/5 rounded-full bg-gradient-to-r from-indigo-200 via-indigo-400 to-indigo-200 shadow-[0_6px_20px_rgba(99,102,241,0.45)]" />
            <span className="mt-2 text-xs tracking-[0.3em] text-gray-400">SCREEN THIS WAY</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SeatMap;
