// Seat layout shared with the booking API. Keep in sync with
// server/utils/seats.js.
//
// Rows of SEATS_PER_ROW, lettered A, B, C...; a seat's label is its number in
// the row followed by the row letter, e.g. "1A", "15A", "3B".

export const SEATS_PER_ROW = 15;
export const MAX_SEATS_PER_BOOKING = 10;

// Seats after this many in a row sit across an aisle.
export const AISLE_AFTER = 7;

const rowLetter = (rowIndex) => String.fromCharCode(65 + rowIndex);

// [{ row: "A", seats: [{ label: "1A", number: 1 }, ...] }, ...]
export const getSeatRows = (totalSeats) => {
  const total = Math.max(0, Math.floor(Number(totalSeats) || 0));
  const rows = [];
  for (let index = 0; index < total; index += 1) {
    const rowIndex = Math.floor(index / SEATS_PER_ROW);
    const number = (index % SEATS_PER_ROW) + 1;
    if (!rows[rowIndex]) {
      rows[rowIndex] = { row: rowLetter(rowIndex), seats: [] };
    }
    rows[rowIndex].seats.push({ label: `${number}${rowLetter(rowIndex)}`, number });
  }
  return rows;
};

// Sort labels like "10A", "2B", "3A" by row, then seat number.
export const sortSeatLabels = (labels) =>
  [...labels].sort((a, b) => {
    const rowA = a.slice(-1);
    const rowB = b.slice(-1);
    if (rowA !== rowB) return rowA.localeCompare(rowB);
    return parseInt(a, 10) - parseInt(b, 10);
  });
