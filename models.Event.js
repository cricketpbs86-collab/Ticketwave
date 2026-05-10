// backend/models/Event.js
const mongoose = require('mongoose');

const seatSchema = new mongoose.Schema({
  row: String,
  number: Number,
  tier: {
    type: String,
    enum: ['vip', 'premium', 'standard'],
    required: true
  },
  price: Number,
  isBooked: {
    type: Boolean,
    default: false
  },
  bookedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking'
  }
});

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['concert', 'dj-party', 'cricket', 'school', 'exhibition', 'seminar', 'movie', 'festival']
  },
  bannerImage: {
    type: String,
    required: true
  },
  galleryImages: [String],
  venue: {
    name: String,
    address: String,
    city: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  date: {
    type: Date,
    required: true
  },
  endDate: Date,
  time: String,
  ticketTiers: {
    vip: {
      price: Number,
      quantity: Number,
      available: Number
    },
    premium: {
      price: Number,
      quantity: Number,
      available: Number
    },
    standard: {
      price: Number,
      quantity: Number,
      available: Number
    }
  },
  seats: [seatSchema],
  status: {
    type: String,
    enum: ['live', 'upcoming', 'sold-out', 'cancelled'],
    default: 'upcoming'
  },
  isTrending: {
    type: Boolean,
    default: false
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  totalBookings: {
    type: Number,
    default: 0
  },
  totalRevenue: {
    type: Number,
    default: 0
  },
  organizer: {
    name: String,
    email: String,
    phone: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

eventSchema.index({ title: 'text', description: 'text' });
eventSchema.index({ date: 1, category: 1 });

module.exports = mongoose.model('Event', eventSchema);