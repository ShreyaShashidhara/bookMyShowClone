// Adds daily shows for every existing movie, from tomorrow (or its release
// date, if later) through END_DATE.
//
//   node scripts/extend-shows.js              (uses MONGODB_URI from config/.env)
//   END_DATE=2027-02-15 node scripts/extend-shows.js
//
// Only inserts: movies and theatres are left alone, and a show that already
// exists (same movie + theatre + date + time) is not touched, so real
// bookings are never overwritten. Safe to re-run.

import dotenv from "dotenv";
import mongoose from "mongoose";
import Movie from "../model/movie.model.js";
import Theatre from "../model/theatre.model.js";
import Show from "../model/show.model.js";
import { getSeatLabels } from "../utils/seats.js";

dotenv.config({ path: "./config/.env", quiet: true });

const END_DATE = process.env.END_DATE || "2027-01-31";
const THEATRES_PER_MOVIE = 3;

const SLOTS = [
  { name: "Morning", time: "10:00 AM" },
  { name: "Matinee", time: "01:30 PM" },
  { name: "Evening", time: "06:30 PM" },
  { name: "Night", time: "09:45 PM" },
];

// Deterministic pseudo-random numbers so re-running picks the same values.
const seeded = (seedText) => {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
};

const addDays = (isoDate, days) => {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

// Show dates are stored as midnight India time, matching the existing data.
const indiaMidnight = (isoDate) => new Date(`${isoDate}T00:00:00+05:30`);
const indiaToday = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

const main = async () => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(END_DATE)) throw new Error(`END_DATE must be YYYY-MM-DD, got "${END_DATE}"`);

  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected to database "${mongoose.connection.db.databaseName}"`);

  const movies = await Movie.find().sort({ createdAt: 1 });
  const theatres = await Theatre.find({ isActive: true }).sort({ createdAt: 1 });
  if (!theatres.length) throw new Error("No active theatres");

  const tomorrow = addDays(indiaToday(), 1);
  let created = 0;
  let existing = 0;

  for (const [movieIndex, movie] of movies.entries()) {
    const released = movie.releaseDate ? movie.releaseDate.toISOString().slice(0, 10) : tomorrow;
    const firstDay = released > tomorrow ? released : tomorrow;
    if (firstDay > END_DATE) {
      console.log(`- ${movie.title}: releases ${released}, after ${END_DATE}; skipped`);
      continue;
    }

    // Same rotation as seed-demo-data.js so its shows line up with these.
    const count = Math.min(THEATRES_PER_MOVIE, theatres.length);
    const movieTheatres = Array.from({ length: count }, (_, i) => theatres[(movieIndex * 2 + i) % theatres.length]);

    const ops = [];
    for (let day = 0, date = firstDay; date <= END_DATE; day += 1, date = addDays(firstDay, day)) {
      for (const [theatreIndex, theatre] of movieTheatres.entries()) {
        const rand = seeded(`${movie._id}-${theatre._id}-${date}`);
        // Two of the four slots, alternating by theatre and day.
        const slots = SLOTS.filter((_, i) => (i + theatreIndex + day) % 2 === 0);
        const totalSeats = theatreIndex === 0 ? 75 : 60;
        const ticketPrice = [180, 250, 320, 420][(movieIndex + theatreIndex) % 4];
        // Pre-book a few seats on the first week only, lighter further out.
        const bookedRate = day < 7 ? 0.18 : 0.06;

        for (const slot of slots) {
          const bookedSeats = getSeatLabels(totalSeats).filter(() => rand() < bookedRate);
          ops.push({
            updateOne: {
              filter: { movie: movie._id, theatre: theatre._id, date: indiaMidnight(date), time: slot.time },
              update: {
                $setOnInsert: { name: slot.name, totalSeats, ticketPrice, bookedSeats, createdAt: new Date(), updatedAt: new Date() },
              },
              upsert: true,
            },
          });
        }
      }
    }

    const result = await Show.bulkWrite(ops, { ordered: false, timestamps: false });
    created += result.upsertedCount;
    existing += ops.length - result.upsertedCount;
    console.log(`- ${movie.title}: ${result.upsertedCount} new, ${ops.length - result.upsertedCount} existing (${firstDay} → ${END_DATE})`);
  }

  console.log(`Shows: ${created} created, ${existing} already existed`);
  await mongoose.disconnect();
};

main().catch(async (error) => {
  console.error("Failed:", error.message);
  await mongoose.disconnect();
  process.exit(1);
});
