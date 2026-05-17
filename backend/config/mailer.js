const nodemailer = require('nodemailer');

// 1. COMPONENT DISPATCHER CONFIGURATION
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.dominion-apex.com',
    port: 587,
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER || 'diagnostics@dominion-apex.com',
        pass: process.env.SMTP_PASS || 'DEV_MOCK_PASS'
    }
});

module.exports = transporter;

