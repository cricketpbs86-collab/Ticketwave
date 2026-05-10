// backend/routes/admin.js
const express = require('express');
const router = express.Router();
const { adminAuth } = require('../middleware/auth');
const Event = require('../models/Event');
const User = require('../models/User');
const Booking = require('../models/Booking');
const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');

// Cloudinary config
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'ticketwave/events',
    allowed_formats: ['jpg', 'png', 'jpeg', 'webp']
  }
});

const upload = multer({ storage });

// Get dashboard stats
router.get('/stats', adminAuth, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalEvents = await Event.countDocuments();
    const totalBookings = await Booking.countDocuments({ paymentStatus: 'completed' });
    const totalRevenue = await Booking.aggregate([
      { $match: { paymentStatus: 'completed' } },
      { $group: { _id: null, total: { $sum: '$finalAmount' } } }
    ]);
    
    const recentBookings = await Booking.find()
      .populate('user', 'name email')
      .populate('event', 'title')
      .sort({ bookedAt: -1 })
      .limit(10);
    
    const eventsByCategory = await Event.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    
    const revenueByMonth = await Booking.aggregate([
      { $match: { paymentStatus: 'completed' } },
      {
        $group: {
          _id: { $month: '$bookedAt' },
          total: { $sum: '$finalAmount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    res.json({
      totalUsers,
      totalEvents,
      totalBookings,
      totalRevenue: totalRevenue[0]?.total || 0,
      recentBookings,
      eventsByCategory,
      revenueByMonth
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create event
router.post('/events', adminAuth, upload.single('bannerImage'), async (req, res) => {
  try {
    const eventData = JSON.parse(req.body.eventData);
    
    // Generate seats based on ticket tiers
    const seats = [];
    const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    let seatCounter = 1;
    
    // VIP seats: Rows A-B
    for (let row of rows.slice(0, 2)) {
      for (let i = 1; i <= 10; i++) {
        seats.push({
          row,
          number: i,
          tier: 'vip',
          price: eventData.ticketTiers.vip.price,
          isBooked: false
        });
        seatCounter++;
      }
    }
    
    // Premium seats: Rows C-E
    for (let row of rows.slice(2, 5)) {
      for (let i = 1; i <= 12; i++) {
        seats.push({
          row,
          number: i,
          tier: 'premium',
          price: eventData.ticketTiers.premium.price,
          isBooked: false
        });
        seatCounter++;
      }
    }
    
    // Standard seats: Rows F-H
    for (let row of rows.slice(5, 8)) {
      for (let i = 1; i <= 15; i++) {
        seats.push({
          row,
          number: i,
          tier: 'standard',
          price: eventData.ticketTiers.standard.price,
          isBooked: false
        });
        seatCounter++;
      }
    }
    
    const event = new Event({
      ...eventData,
      bannerImage: req.file?.path || eventData.bannerImage,
      seats,
      ticketTiers: {
        vip: { ...eventData.ticketTiers.vip, available: eventData.ticketTiers.vip.quantity },
        premium: { ...eventData.ticketTiers.premium, available: eventData.ticketTiers.premium.quantity },
        standard: { ...eventData.ticketTiers.standard, available: eventData.ticketTiers.standard.quantity }
      }
    });
    
    await event.save();
    res.status(201).json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// Update event
router.put('/events/:id', adminAuth, upload.single('bannerImage'), async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    
    const updateData = JSON.parse(req.body.eventData || '{}');
    if (req.file) {
      updateData.bannerImage = req.file.path;
    }
    
    Object.assign(event, updateData);
    await event.save();
    res.json(event);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete event
router.delete('/events/:id', adminAuth, async (req, res) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all users
router.get('/users', adminAuth, async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update user role
router.put('/users/:id/role', adminAuth, async (req, res) => {
  try {
    const { role } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all bookings
router.get('/bookings', adminAuth, async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('user', 'name email')
      .populate('event', 'title')
      .sort({ bookedAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Export reports
router.get('/export/revenue', adminAuth, async (req, res) => {
  try {
    const bookings = await Booking.find({ paymentStatus: 'completed' })
      .populate('event', 'title')
      .select('bookingReference finalAmount paymentMethod bookedAt');
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;