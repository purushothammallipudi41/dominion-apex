const express = require('express');
const router = express.Router();
const SupportTicket = require('../models/SupportTicket');
const User = require('../models/User');

// Basic XSS Sanitization Mock
const sanitize = (str) => {
    return str.replace(/</g, "&lt;").replace(/>/g, "&gt;");
};

// @route   POST /api/support/submit-ticket
// @desc    Submit a new customer support ticket
router.post('/submit-ticket', async (req, res) => {
    const { userId, category, subject, message, clientMetadata } = req.body;
    
    try {
        const user = await User.findById(userId);
        if (!user) return res.status(404).send('User not found');

        const ticket = new SupportTicket({
            userId,
            username: user.username || 'Commander',
            category,
            subject: sanitize(subject),
            message: sanitize(message),
            clientMetadata
        });

        await ticket.save();
        res.status(201).json({ msg: 'Ticket submitted successfully', ticketId: ticket._id });
    } catch (err) {
        console.error('[Support] Submission Error:', err);
        res.status(500).send('Server error');
    }
});

// @route   GET /api/support/tickets
// @desc    Get all OPEN and IN_REVIEW tickets (Admin only ideally)
router.get('/tickets', async (req, res) => {
    try {
        const tickets = await SupportTicket.find({ status: { $ne: 'RESOLVED' } }).sort({ createdAt: -1 });
        res.json(tickets);
    } catch (err) {
        res.status(500).send('Server error');
    }
});

module.exports = router;
创新
