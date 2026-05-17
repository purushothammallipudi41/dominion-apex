const InGameMail = require('../models/InGameMail');
const User = require('../models/User');

async function sendGameAlert(recipientId, category, title, body, metadata = {}, io) {
    try {
        const mail = new InGameMail({
            recipientId,
            category,
            title,
            body,
            metadata
        });
        await mail.save();

        if (io) {
            io.to(`user_\${recipientId}`).emit('realtime_alert_toast', {
                category,
                title,
                body,
                metadata,
                createdAt: mail.createdAt
            });
        }
    } catch (err) {
        console.error('[AlertManager] Failed to send game alert:', err);
    }
}

async function sendAllianceAlert(allianceTag, category, title, body, metadata = {}, io) {
    try {
        // Bulk insert for all members is better for scale, but let's just insert one shared doc
        // Or insert one per user so they can track "read" status individually.
        const members = await User.find({ allianceTag }, '_id');
        
        const mails = members.map(member => ({
            recipientId: member._id,
            allianceTag,
            category,
            title,
            body,
            metadata,
            createdAt: new Date()
        }));

        if (mails.length > 0) {
            await InGameMail.insertMany(mails);
        }

        if (io) {
            io.to(`alliance_\${allianceTag}`).emit('realtime_alert_toast', {
                category,
                title,
                body,
                metadata,
                createdAt: new Date()
            });
        }
    } catch (err) {
        console.error('[AlertManager] Failed to send alliance alert:', err);
    }
}

module.exports = {
    sendGameAlert,
    sendAllianceAlert
};

