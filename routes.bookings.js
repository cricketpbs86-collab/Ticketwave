// backend/routes/bookings.js
const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const QRCode = require('qrcode');
const PDFDocument = require('pdfkit');
const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Create booking (after payment)
router.post('/', auth, async (req, res) => {
  try {
    const { eventId, tickets, totalAmount, discountAmount, finalAmount, paymentMethod, paymentId, couponCode } = req.body;
    
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    
    // Book seats
    const bookedTickets = [];
    for (const ticket of tickets) {
      const seat = event.seats.id(ticket.seatId);
      if (!seat || seat.isBooked) {
        return res.status(400).json({ error: `Seat ${ticket.seatNumber} is no longer available` });
      }
      seat.isBooked = true;
      seat.bookedBy = req.user._id;
      
      // Generate QR code for each ticket
      const qrData = JSON.stringify({
        bookingId: null, // Will update after save
        seatNumber: ticket.seatNumber,
        eventId: eventId,
        userId: req.user._id
      });
      const qrCodeImage = await QRCode.toDataURL(qrData);
      
      bookedTickets.push({
        tier: ticket.tier,
        seatId: ticket.seatId,
        seatNumber: ticket.seatNumber,
        price: ticket.price,
        qrCode: qrCodeImage
      });
    }
    
    await event.save();
    
    const booking = new Booking({
      user: req.user._id,
      event: eventId,
      tickets: bookedTickets,
      totalAmount,
      discountAmount,
      finalAmount,
      paymentMethod,
      paymentId,
      couponCode,
      paymentStatus: 'completed',
      status: 'confirmed'
    });
    
    await booking.save();
    
    // Update ticket QR codes with actual booking ID
    for (let i = 0; i < booking.tickets.length; i++) {
      const ticket = booking.tickets[i];
      const qrData = JSON.stringify({
        bookingId: booking._id,
        ticketId: ticket._id,
        seatNumber: ticket.seatNumber,
        eventId: eventId
      });
      const qrCodeImage = await QRCode.toDataURL(qrData);
      ticket.qrCode = qrCodeImage;
    }
    await booking.save();
    
    // Update event stats
    event.totalBookings += tickets.length;
    event.totalRevenue += finalAmount;
    await event.save();
    
    // Generate PDF ticket
    const pdfPath = await generateTicketPDF(booking, event, req.user);
    booking.pdfTicketUrl = pdfPath;
    await booking.save();
    
    // Send email confirmation
    await sendBookingConfirmation(booking, event, req.user);
    
    // Real-time notification via socket
    const io = req.app.get('io');
    io.to(`event_${eventId}`).emit('booking-made', {
      eventId,
      totalBookings: event.totalBookings
    });
    
    res.status(201).json({
      booking,
      message: 'Booking confirmed successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// Get user bookings
router.get('/my-bookings', auth, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('event')
      .sort({ bookedAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single booking
router.get('/:id', auth, async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id })
      .populate('event');
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    res.json(booking);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Cancel booking
router.put('/:id/cancel', auth, async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking already cancelled' });
    }
    
    booking.status = 'cancelled';
    await booking.save();
    
    // Free up seats
    const event = await Event.findById(booking.event);
    for (const ticket of booking.tickets) {
      const seat = event.seats.id(ticket.seatId);
      if (seat) {
        seat.isBooked = false;
        seat.bookedBy = null;
      }
    }
    event.totalBookings -= booking.tickets.length;
    event.totalRevenue -= booking.finalAmount;
    await event.save();
    
    res.json({ message: 'Booking cancelled successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

async function generateTicketPDF(booking, event, user) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape' });
    const fileName = `ticket_${booking.bookingReference}.pdf`;
    const filePath = path.join(__dirname, '../uploads', fileName);
    const stream = fs.createWriteStream(filePath);
    
    doc.pipe(stream);
    
    // Design ticket PDF
    doc.rect(0, 0, doc.page.width, doc.page.height).fill('#0a0a2a');
    doc.fontSize(30).fillColor('#00ffff').text('TICKETWAVE', 50, 50);
    doc.fontSize(20).fillColor('#ffffff').text(event.title, 50, 100);
    doc.fontSize(14).fillColor('#cccccc').text(`Date: ${new Date(event.date).toLocaleDateString()}`, 50, 150);
    doc.fontSize(14).text(`Venue: ${event.venue.name}`, 50, 180);
    doc.fontSize(14).text(`Booking Ref: ${booking.bookingReference}`, 50, 210);
    
    let yPos = 280;
    doc.fontSize(16).fillColor('#00ffff').text('TICKETS:', 50, yPos);
    yPos += 30;
    booking.tickets.forEach((ticket, i) => {
      doc.fontSize(12).fillColor('#ffffff').text(`${ticket.tier.toUpperCase()} - Seat ${ticket.seatNumber}`, 50, yPos + (i * 25));
    });
    
    // Add QR code
    if (booking.tickets[0]?.qrCode) {
      const base64Data = booking.tickets[0].qrCode.replace(/^data:image\/png;base64,/, '');
      const qrBuffer = Buffer.from(base64Data, 'base64');
      doc.image(qrBuffer, doc.page.width - 150, 50, { width: 100 });
    }
    
    doc.end();
    
    stream.on('finish', () => resolve(`/uploads/${fileName}`));
    stream.on('error', reject);
  });
}

async function sendBookingConfirmation(booking, event, user) {
  const ticketsList = booking.tickets.map(t => `${t.tier.toUpperCase()} - Seat ${t.seatNumber}`).join(', ');
  
  await transporter.sendMail({
    to: user.email,
    subject: `TicketWave Booking Confirmation - ${booking.bookingReference}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #00ffff;">TicketWave</h1>
        <h2>Booking Confirmed!</h2>
        <p>Hello ${user.name},</p>
        <p>Your booking for <strong>${event.title}</strong> has been confirmed.</p>
        <h3>Booking Details:</h3>
        <ul>
          <li>Booking Reference: ${booking.bookingReference}</li>
          <li>Event: ${event.title}</li>
          <li>Date: ${new Date(event.date).toLocaleString()}</li>
          <li>Venue: ${event.venue.name}</li>
          <li>Tickets: ${ticketsList}</li>
          <li>Total Paid: $${booking.finalAmount}</li>
        </ul>
        <p>Your QR tickets are attached. You can also download them from your dashboard.</p>
        <a href="${process.env.FRONTEND_URL}/dashboard" style="background: #00ffff; color: #000; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View My Tickets</a>
        <p>Thank you for choosing TicketWave!</p>
      </div>
    `,
    attachments: booking.tickets.map((ticket, i) => ({
      filename: `ticket_${booking.bookingReference}_${i+1}.png`,
      content: ticket.qrCode.split(',')[1],
      encoding: 'base64'
    }))
  });
}

module.exports = router;