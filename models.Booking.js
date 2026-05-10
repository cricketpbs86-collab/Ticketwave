// backend/models/Booking.js
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  tickets: [{
    tier: String,
    seatId: mongoose.Schema.Types.ObjectId,
    seatNumber: String,
    price: Number,
    qrCode: String
  }],
  totalAmount: {
    type: Number,
    required: true
  },
  couponCode: String,
  discountAmount: {
    type: Number,
    default: 0
  },
  finalAmount: {
    type: Number,
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    enum: ['stripe', 'paypal', 'payhere', 'genie'],
    required: true
  },
  paymentId: String,
  bookingReference: {
    type: String,
    unique: true
  },
  qrCodeImage: String,
  pdfTicketUrl: String,
  status: {
    type: String,
    enum: ['confirmed', 'cancelled', 'pending'],
    default: 'pending'
  },
  reminderSent: {
    type: Boolean,
    default: false
  },
  bookedAt: {
    type: Date,
    default: Date.now
  }
});

bookingSchema.pre('save', function(next) {
  if (!this.bookingReference) {
    this.bookingReference = 'TW' + Date.now() + Math.random().toString(36).substring(2, 8).toUpperCase();
  }
  next();
});

module.exports = mongoose.model('Booking', bookingSchema);