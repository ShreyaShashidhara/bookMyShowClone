import dotenv from 'dotenv';
import express from 'express';
import UserRoutes from './routes/user.route.js'; 
import TheatreRoutes from './routes/theatre.route.js';
import MovieRoutes from './routes/movie.route.js';
import BookingRoutes from './routes/booking.route.js';
import ShowRoutes from './routes/show.route.js';
import connectToDB from './database/mongoDb.js';
import cors from 'cors';
import nodemailer from 'nodemailer';
import http from 'http';
import { Server } from 'socket.io';

dotenv.config({ path: './config/.env' });

const mailUser = process.env.GMAIL_USER;
const mailPass = process.env.GMAIL_APP_PASSWORD;

export const transporter = mailUser && mailPass
  ? nodemailer.createTransport({
      service: "gmail",
      // Fail fast instead of hanging for minutes if SMTP is unreachable
      // (Render's free plan blocks outbound SMTP ports).
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
      auth: {
        user: mailUser,
        pass: mailPass,
      },
    })
  : null;

if (!mailUser || !mailPass) {
  console.warn('Gmail credentials not configured. Email sending is disabled.');
}

const app = express();

// CLIENT_URL may hold one origin or a comma-separated list
// (e.g. "https://your-site.netlify.app,http://localhost:3000").
// When unset, any origin is allowed (convenient locally, not for production).
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const clientOrigin = allowedOrigins.length > 0 ? allowedOrigins : true;

if (allowedOrigins.length === 0) {
  console.warn('CLIENT_URL is not set. CORS allows requests from any origin.');
}

app.use(cors({ origin: clientOrigin }));

app.use(express.json());

// Health check used by Render to know the service is up
app.get('/healthz', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// APIs
app.use('/api/user', UserRoutes);
app.use('/api/theatre', TheatreRoutes);
app.use('/api/movie', MovieRoutes);
app.use('/api/show', ShowRoutes);
app.use('/api/booking', BookingRoutes);


app.use((req, res) => {
  res.status(404).send("Page Not Found!");
});

const PORT = process.env.PORT || process.env.port || 5010;
// app.listen(PORT, () => {
//     console.log(`Server started at http://localhost:${PORT}`);
//     connectToDB();
// })

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
      origin: clientOrigin
    }
  });

io.on('connection', (socket) => {
    console.log(socket.id);
    socket.on('message', (msg) => {
        console.log(msg);
        io.emit('message', msg);
    })
    socket.on('message2', (msg) => {
        console.log(msg);
        io.emit('message2', msg);
    })
})

const startServer = async () => {
  try {
    await connectToDB();
    server.listen(PORT, () => {
      console.log(`Server started at http://localhost:${PORT}`);
    });
  } catch (error) {
    if (!(error instanceof Error && error.message.startsWith("MongoDB connection failed:"))) {
      console.error("Server startup failed:", error instanceof Error ? error.message : error);
    }
    console.error('Server startup aborted because MongoDB could not be reached.');
    process.exitCode = 1;
  }
};

startServer();