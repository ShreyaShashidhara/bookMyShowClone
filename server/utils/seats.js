// Seat layout shared by the booking API. Keep in sync with
// client/src/utils/seats.js.
//
// Seats are laid out in rows of SEATS_PER_ROW. Rows are lettered A, B, C...
// and a seat's label is its number within the row followed by the row letter,
// e.g. "1A", "15A", "3B" (the format already used in existing show data).

export const SEATS_PER_ROW = 15;
export const MAX_SEATS_PER_BOOKING = 10;

const rowLetter = (rowIndex) => String.fromCharCode(65 + rowIndex);

export const getSeatLabels = (totalSeats) => {
  const total = Math.max(0, Math.floor(Number(totalSeats) || 0));
  return Array.from({ length: total }, (_, index) => {
    const row = Math.floor(index / SEATS_PER_ROW);
    const number = (index % SEATS_PER_ROW) + 1;
    return `${number}${rowLetter(row)}`;
  });
};

// Returns { seats } with a cleaned, de-duplicated list, or { error } explaining
// why the selection can't be booked for this show.
export const validateSeatSelection = (show, seatNumbers) => {
  if (!Array.isArray(seatNumbers) || seatNumbers.length === 0) {
    return { error: "Select at least one seat" };
  }

  const seats = [...new Set(seatNumbers.map((seat) => String(seat).trim().toUpperCase()))];
  if (seats.length > MAX_SEATS_PER_BOOKING) {
    return { error: `You can book up to ${MAX_SEATS_PER_BOOKING} seats at a time` };
  }

  const validSeats = new Set(getSeatLabels(show.totalSeats));
  const invalid = seats.filter((seat) => !validSeats.has(seat));
  if (invalid.length > 0) {
    return { error: `These seats don't exist for this show: ${invalid.join(", ")}` };
  }

  const booked = new Set(show.bookedSeats || []);
  const taken = seats.filter((seat) => booked.has(seat));
  if (taken.length > 0) {
    return { error: `These seats are already booked: ${taken.join(", ")}` };
  }

  return { seats };
};
