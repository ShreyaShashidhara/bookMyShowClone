import mongoose, { model, Schema } from "mongoose";

const bookingSchema = new Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    transactionId: {
      type: String,
      required: true,
      unique: true
    },
    seats: {
      type: Number,
      required: true,
    },
    // Seat labels such as "3B". Older bookings made before seat selection
    // existed only have the seat count above.
    seatNumbers: {
      type: [String],
      default: [],
    },
    show: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "shows",
      required: true,
    },
  },
  { timestamps: true }
);

const Booking = model("bookings", bookingSchema);

export default Booking;