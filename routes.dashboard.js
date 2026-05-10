// backend/routes/dashboard.js
const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Event = require('../models/Event');

// Get dashboard data
router.get('/', auth, async (req, res) => {
  try {
    const upcomingBookings = await Booking.find({ 
      user: req.user._id,
      status: 'confirmed'
    })
    .populate('event')
    .sort({ bookedAt: -1 });
    
    const favoriteEvents = await Event.find({
      _id: { $in: req.user.favorites }
    });
    
    const notifications = req.user.notifications || [];
    
    const stats = {
      totalBookings: upcomingBookings.length,
      totalSpent: upcomingBookings.reduce((sum, b) => sum + b.finalAmount, 0),
      upcomingEvents: upcomingBookings.filter(b => new Date(b.event.date) > new Date()).length
    };
    
    // AI Recommendations based on past bookings
    const userCategories = await Booking.find({ user: req.user._id })
      .populate('event')
      .then(bookings => bookings.map(b => b.event?.category).filter(Boolean));
    const categoryCount = {};
    userCategories.forEach(cat => { categoryCount[cat] = (categoryCount[cat] || 0) + 1; });
    const topCategory = Object.keys(categoryCount).sort((a,b) => categoryCount[b] - categoryCount[a])[0];
    
    let recommendations = [];
    if (topCategory) {
      recommendations = await Event.find({ 
        category: topCategory,
        _id: { $nin: upcomingBookings.map(b => b.event?._id) },
        status: 'upcoming'
      }).limit(5);
    }
    
    res.json({
      stats,
      upcomingBookings,
      favoriteEvents,
      notifications,
      recommendations
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { name, profilePicture } = req.body;
    req.user.name = name || req.user.name;
    if (profilePicture) req.user.profilePicture = profilePicture;
    await req.user.save();
    res.json({ user: req.user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add to favorites
router.post('/favorites/:eventId', auth, async (req, res) => {
  try {
    const eventId = req.params.eventId;
    if (!req.user.favorites.includes(eventId)) {
      req.user.favorites.push(eventId);
      await req.user.save();
    }
    res.json({ favorites: req.user.favorites });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Remove from favorites
router.delete('/favorites/:eventId', auth, async (req, res) => {
  try {
    req.user.favorites = req.user.favorites.filter(id => id.toString() !== req.params.eventId);
    await req.user.save();
    res.json({ favorites: req.user.favorites });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mark notification as read
router.put('/notifications/:id/read', auth, async (req, res) => {
  try {
    const notification = req.user.notifications.id(req.params.id);
    if (notification) {
      notification.read = true;
      await req.user.save();
    }
    res.json({ notifications: req.user.notifications });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;