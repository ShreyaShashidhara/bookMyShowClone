import Booking from "../model/booking.model.js";
import User from "../model/user.model.js";
import Stripe from "stripe";
import Show from "../model/show.model.js";
import { getMailProvider, sendEmail } from "../services/mailer.js";
import { validateSeatSelection } from "../utils/seats.js";

const getStripeClient = () => {
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY || process.env.stripe_secret_key;

  if (!stripeSecretKey) {
    throw new Error("Stripe is not configured. Set STRIPE_SECRET_KEY in server/config/.env");
  }

  return new Stripe(stripeSecretKey);
};


const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);

const sendBookingConfirmationEmail = async (userId, booking) => {
  if (!getMailProvider()) {
    return;
  }

  try {
    const user = await User.findById(userId).select("name email");
    if (!user?.email) {
      throw new Error("Booking customer email address was not found");
    }

    const show = await Show.findById(booking.show).populate(["movie", "theatre"]);
    const movie = show?.movie?.title || "your movie";
    const theatre = show?.theatre ? `${show.theatre.name}, ${show.theatre.location}` : "-";
    const when = show ? `${new Date(show.date).toDateString()} at ${show.time}` : "-";
    const seats = booking.seatNumbers?.length
      ? booking.seatNumbers.join(", ")
      : `${booking.seats} seat(s)`;
    const total = show ? `₹${(Number(show.ticketPrice) * booking.seats).toFixed(2)}` : "-";

    const rows = [
      ["Movie", movie],
      ["Theatre", theatre],
      ["Show", when],
      ["Seats", seats],
      ["Amount paid", total],
      ["Booking ID", booking.id],
    ];

    await sendEmail({
      to: user.email,
      subject: `Your tickets for ${movie} are confirmed`,
      text: `Hello ${user.name},\n\nYour booking is confirmed.\n\n${rows
        .map(([label, value]) => `${label}: ${value}`)
        .join("\n")}\n\nEnjoy the show!`,
      html: `<p>Hello ${escapeHtml(user.name)},</p><p>Your booking is confirmed.</p><table cellpadding="4">${rows
        .map(([label, value]) => `<tr><td><strong>${escapeHtml(label)}</strong></td><td>${escapeHtml(value)}</td></tr>`)
        .join("")}</table><p>Enjoy the show!</p>`,
    });
    console.log(`Confirmation email sent for booking ${booking.id}`);
  } catch (emailError) {
    console.error(`Booking ${booking.id} saved, but confirmation email failed:`, emailError.message);
  }
};

// Body: { showId, seatNumbers: ["3B", "4B"] }. The price always comes from the
// show in the database, never from the request.
export const getPaymentClientSecret = async (req, res) => {
  try {
    const stripe = getStripeClient();
    const { showId, seatNumbers } = req.body || {};

    const show = await Show.findById(showId);
    if (!show) {
      return res.status(404).send({ success: false, message: "Show not found" });
    }

    const ticketPrice = Number(show.ticketPrice);
    if (!Number.isFinite(ticketPrice) || ticketPrice <= 0) {
      return res.status(400).send({ success: false, message: "This show has no valid ticket price" });
    }

    const { seats, error } = validateSeatSelection(show, seatNumbers);
    if (error) {
      return res.status(409).send({ success: false, message: error });
    }

    const amount = Math.round(seats.length * ticketPrice * 100);

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: "inr",
      payment_method_types: ["card"],
      metadata: {
        showId: String(show._id),
        seats: String(seats.length),
        seatNumbers: seats.join(","),
        userId: String(req.user?.id || ""),
      },
    });

    res.send({
      clientSecret: paymentIntent.client_secret,
    });
  } catch (e) {
    res.status(500).send({
      success: false,
      message: e.message,
    });
  }
};

export const createBooking = async (req, res) => {
  try {
    const stripe = getStripeClient();
    // UserId > req.user (jwt token)
    // Transaction Id > req.transactionId (get transaction details from /make-payment)
    // Seats > req.seats (verify if selected seats are really available, updated bookedSeats in Show collection)
    // showId > req.showId

    const bookingDetails = req.body;
    const userId = req.user?.id || req.user?.userId;

    if (!userId) {
      return res.status(401).send({
        success: false,
        message: "User authentication is required to create a booking",
      });
    }

    const existingBooking = await Booking.findOne({ transactionId: bookingDetails.transactionId });
    if (existingBooking) {
      return res.status(200).send({
        success: true,
        message: "Booking already exists for this transaction",
      });
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(
      bookingDetails.transactionId
    );
    if (paymentIntent.status !== "succeeded") {
      return res.status(400).send({
        success: false,
        message: "Payment has not succeeded",
      });
    }

    const { metadata } = paymentIntent;
    if (metadata.userId && metadata.userId !== String(userId)) {
      return res.status(403).send({
        success: false,
        message: "This payment belongs to a different account",
      });
    }

    const seatNumbers = metadata.seatNumbers ? metadata.seatNumbers.split(",") : [];

    if (seatNumbers.length > 0) {
      // Reserve the seats in a single atomic update: it only succeeds if none
      // of them were booked by someone else since the payment started.
      const reservation = await Show.updateOne(
        { _id: metadata.showId, bookedSeats: { $nin: seatNumbers } },
        { $push: { bookedSeats: { $each: seatNumbers } } }
      );

      if (reservation.modifiedCount === 0) {
        // A retry of this same confirmation may have just succeeded.
        const alreadyBooked = await Booking.findOne({ transactionId: paymentIntent.id });
        if (alreadyBooked) {
          return res.status(200).send({
            success: true,
            message: "Booking already exists for this transaction",
          });
        }

        await stripe.refunds.create({ payment_intent: paymentIntent.id });
        console.warn(`Seats ${seatNumbers.join(",")} were taken before payment ${paymentIntent.id} confirmed; refunded.`);
        return res.status(409).send({
          success: false,
          message: "Sorry, someone else just booked one of those seats. Your payment has been refunded; please pick different seats.",
        });
      }
    }

    const booking = new Booking({
      user: userId,
      seats: Number(metadata.seats) || seatNumbers.length,
      seatNumbers,
      show: metadata.showId,
      transactionId: paymentIntent.id,
    });
    await booking.save();

    // Reply as soon as the booking is saved. The confirmation email is sent
    // afterwards so a slow or blocked mail server can't hold up the response.
    res.send({
      success: true,
      message: "Booking is confirm",
    });

    sendBookingConfirmationEmail(userId, booking);

  } catch (e) {
    if (e.code === 11000 && e.keyPattern?.transactionId) {
      return res.status(200).send({
        success: true,
        message: "Booking already exists for this transaction",
      });
    }
    console.log(e);
    res.status(500).send({
      success: false,
      message: e.message,
    });
  }
};

export const getBookingDetail = async (req, res) => {
  try {
    // Customers see only their own bookings; admins see everyone's.
    const filter = req.user?.isAdmin === true ? {} : { user: req.user?.id };
    const bookingDetail = await Booking.find(filter)
      .populate("user", "name email")
      .populate({
        path: "show",
        model: "shows",
        populate: {
          path: "movie",
          model: "movie",
        },
      })
      .populate({
        path: "show",
        model: "shows",
        populate: {
          path: "theatre",
          model: "theatres",
        },
      });
    res.send(bookingDetail);
  } catch (e) {
    res.status(500).send({
      success: false,
      message: e.message,
    });
  }
};