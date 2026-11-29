// Adds demo movies, theatres and upcoming shows.
//
//   node scripts/seed-demo-data.js            (uses MONGODB_URI from config/.env)
//
// Safe to re-run: movies are matched by title, theatres by name and shows by
// movie + theatre + date + time, so nothing is duplicated. Existing shows keep
// their bookedSeats, so real bookings are never overwritten.
//
// Env:
//   POSTER_BASE_URL  where client/public/posters is served
//                    (default: the Netlify site)
//   SEED_OWNER_ID    user id that owns the new theatres (default: first admin)

import dotenv from "dotenv";
import mongoose from "mongoose";
import Movie from "../model/movie.model.js";
import Theatre from "../model/theatre.model.js";
import Show from "../model/show.model.js";
import User from "../model/user.model.js";
import { getSeatLabels } from "../utils/seats.js";

dotenv.config({ path: "./config/.env", quiet: true });

const POSTER_BASE_URL = (process.env.POSTER_BASE_URL || "https://bookmyshow-clone-movies.netlify.app/posters").replace(/\/+$/, "");

// Runtimes are approximate; posters are original artwork (client/public/posters).
const MOVIES = [
  {
    title: "Avengers: Doomsday",
    slug: "avengers-doomsday",
    description: "Earth's mightiest heroes reunite to face a threat unlike any they have met before, in the next chapter of the Marvel saga.",
    duration: 150,
    genre: ["Action", "Adventure", "Sci-Fi"],
    language: ["English", "Hindi", "Tamil", "Telugu"],
    releaseDate: "2026-12-17",
  },
  {
    title: "Ramayana: Part 1",
    slug: "ramayana-part-1",
    description: "The first part of a large-scale retelling of the timeless epic of Rama, Sita and the battle against Ravana.",
    duration: 165,
    genre: ["Drama", "Fantasy", "Adventure"],
    language: ["Hindi", "Kannada", "Tamil", "Telugu", "Malayalam"],
    releaseDate: "2026-11-05",
  },
  {
    title: "Toy Story 5",
    slug: "toy-story-5",
    description: "Woody, Buzz and the gang meet a new kind of rival when the toys come face to face with the world of gadgets.",
    duration: 100,
    genre: ["Animation", "Comedy", "Family"],
    language: ["English", "Hindi"],
    releaseDate: "2026-06-19",
  },
  {
    title: "The Odyssey",
    slug: "the-odyssey",
    description: "A sweeping adaptation of Homer's epic: one warrior's long and perilous voyage home after the Trojan War.",
    duration: 160,
    genre: ["Adventure", "Drama", "Fantasy"],
    language: ["English"],
    releaseDate: "2026-07-17",
  },
  {
    title: "Moana (2026)",
    slug: "moana-2026",
    description: "A live-action retelling of the voyager who sails beyond the reef to save her island and her people.",
    duration: 115,
    genre: ["Adventure", "Family", "Musical"],
    language: ["English", "Hindi", "Tamil"],
    releaseDate: "2026-07-10",
  },
  {
    title: "Dune: Part Three",
    slug: "dune-part-three",
    description: "The saga of Paul Atreides continues as the consequences of his rise ripple across the known universe.",
    duration: 165,
    genre: ["Sci-Fi", "Adventure", "Drama"],
    language: ["English", "Hindi"],
    releaseDate: "2026-12-18",
  },
  {
    title: "Project Hail Mary",
    slug: "project-hail-mary",
    description: "A lone astronaut wakes up far from Earth with no memory, and slowly realises he may be humanity's last hope.",
    duration: 155,
    genre: ["Sci-Fi", "Adventure", "Drama"],
    language: ["English", "Hindi"],
    releaseDate: "2026-03-20",
  },
  {
    title: "The Super Mario Galaxy Movie",
    slug: "super-mario-galaxy-movie",
    description: "The beloved plumber and his friends blast off on a new adventure among the stars.",
    duration: 95,
    genre: ["Animation", "Adventure", "Family"],
    language: ["English", "Hindi", "Tamil", "Telugu"],
    releaseDate: "2026-04-03",
  },
  {
    title: "The Mandalorian and Grogu",
    slug: "mandalorian-and-grogu",
    description: "The lone bounty hunter and his small companion take on a dangerous new mission across the galaxy.",
    duration: 130,
    genre: ["Sci-Fi", "Adventure", "Action"],
    language: ["English", "Hindi", "Tamil", "Telugu"],
    releaseDate: "2026-05-22",
  },
  {
    title: "Supergirl (2026)",
    slug: "supergirl-2026",
    description: "Kara Zor-El sets out on an interstellar journey that tests what kind of hero she wants to be.",
    duration: 120,
    genre: ["Action", "Adventure", "Sci-Fi"],
    language: ["English", "Hindi"],
    releaseDate: "2026-06-26",
  },
  {
    title: "Michael (2026)",
    slug: "michael-2026",
    description: "A biographical drama tracing the life, music and legacy of one of the most influential entertainers of all time.",
    duration: 140,
    genre: ["Biography", "Musical", "Drama"],
    language: ["English"],
    releaseDate: "2026-04-24",
  },
  {
    title: "The Hunger Games: Sunrise on the Reaping",
    slug: "hunger-games-sunrise-on-the-reaping",
    description: "Decades before Katniss, a young tribute from District 12 is thrown into the brutal 50th Hunger Games.",
    duration: 140,
    genre: ["Action", "Adventure", "Sci-Fi"],
    language: ["English", "Hindi"],
    releaseDate: "2026-11-20",
  },
  {
    title: "Jumanji: Open World",
    slug: "jumanji-open-world",
    description: "The gang is pulled back into the game, and this time the jungle has no edges.",
    duration: 115,
    genre: ["Adventure", "Comedy", "Action"],
    language: ["English", "Hindi", "Tamil", "Telugu"],
    releaseDate: "2026-12-25",
  },
  {
    title: "The Paradise",
    slug: "the-paradise",
    description: "Set in 1980s Secunderabad, a gritty tale of power, loyalty and survival on the city's streets.",
    duration: 150,
    genre: ["Action", "Drama", "Crime"],
    language: ["Telugu", "Hindi", "Tamil"],
    releaseDate: "2026-09-24",
  },
  {
    title: "Peddi (2026)",
    slug: "peddi-2026",
    description: "A rustic sports drama about a fiercely determined villager who takes on the odds to make his mark.",
    duration: 155,
    genre: ["Action", "Drama", "Sport"],
    language: ["Telugu", "Hindi", "Tamil", "Kannada", "Malayalam"],
    releaseDate: "2026-03-27",
  },
  {
    title: "Street Fighter (2026)",
    slug: "street-fighter-2026",
    description: "The world's greatest fighters collide in a high-stakes tournament where every round counts.",
    duration: 110,
    genre: ["Action", "Adventure"],
    language: ["English", "Hindi"],
    releaseDate: "2026-10-16",
  },
];

const NEW_THEATRES = [
  { name: "Galaxy Multiplex", location: "Whitefield Bangalore", phone: "9000000001", email: "galaxy@example.com" },
  { name: "Starlight Cinemas", location: "Indiranagar Bangalore", phone: "9000000002", email: "starlight@example.com" },
  { name: "Lakeview Cinemas", location: "Hebbal Bangalore", phone: "9000000003", email: "lakeview@example.com" },
];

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

// Store show dates as midnight India time, matching the existing data.
const indiaMidnight = (isoDate) => new Date(`${isoDate}T00:00:00+05:30`);

const main = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected to database "${mongoose.connection.db.databaseName}"`);

  const owner = process.env.SEED_OWNER_ID
    ? await User.findById(process.env.SEED_OWNER_ID)
    : await User.findOne({ isAdmin: true }).sort({ createdAt: 1 });
  if (!owner) throw new Error("No owner user found (set SEED_OWNER_ID or create an admin user)");

  // Movies
  for (const { slug, ...movie } of MOVIES) {
    await Movie.findOneAndUpdate(
      { title: movie.title },
      { $set: { ...movie, poster: `${POSTER_BASE_URL}/${slug}.svg`, releaseDate: new Date(movie.releaseDate) } },
      { upsert: true, returnDocument: "after", runValidators: true }
    );
  }
  console.log(`Movies upserted: ${MOVIES.length}`);

  // Theatres
  for (const theatre of NEW_THEATRES) {
    await Theatre.findOneAndUpdate(
      { name: theatre.name },
      { $set: { ...theatre, isActive: true }, $setOnInsert: { owner: owner._id } },
      { upsert: true, returnDocument: "after", runValidators: true }
    );
  }
  console.log(`Theatres upserted: ${NEW_THEATRES.length}`);

  // Upcoming shows for every movie in active theatres
  const movies = await Movie.find().sort({ createdAt: 1 });
  const theatres = await Theatre.find({ isActive: true }).sort({ createdAt: 1 });
  const today = new Date().toISOString().slice(0, 10);
  let created = 0;
  let existing = 0;

  for (const [movieIndex, movie] of movies.entries()) {
    const released = movie.releaseDate.toISOString().slice(0, 10);
    const firstDay = released > today ? released : addDays(today, 1);

    // Three theatres per movie, rotating so every theatre gets a mix.
    const movieTheatres = [0, 1, 2].map((i) => theatres[(movieIndex * 2 + i) % theatres.length]);

    for (let day = 0; day < 3; day += 1) {
      const date = addDays(firstDay, day);
      for (const [theatreIndex, theatre] of movieTheatres.entries()) {
        const rand = seeded(`${movie._id}-${theatre._id}-${date}`);
        // Two of the four slots, varying by theatre and day.
        const slots = SLOTS.filter((_, i) => (i + theatreIndex + day) % 2 === 0);
        const totalSeats = theatreIndex === 0 ? 75 : 60;
        const ticketPrice = [180, 250, 320, 420][(movieIndex + theatreIndex) % 4];

        for (const slot of slots) {
          // Pre-book a few seats so the seat map shows a realistic mix.
          const labels = getSeatLabels(totalSeats);
          const bookedSeats = labels.filter(() => rand() < 0.18);

          const result = await Show.updateOne(
            { movie: movie._id, theatre: theatre._id, date: indiaMidnight(date), time: slot.time },
            {
              $set: { name: slot.name, totalSeats, ticketPrice },
              $setOnInsert: { bookedSeats },
            },
            { upsert: true }
          );
          if (result.upsertedCount) created += 1;
          else existing += 1;
        }
      }
    }
  }
  console.log(`Shows: ${created} created, ${existing} already existed`);

  await mongoose.disconnect();
};

main().catch(async (error) => {
  console.error("Seeding failed:", error.message);
  await mongoose.disconnect();
  process.exit(1);
});
