const mongoose = require('mongoose');

const AppStoreReviewSchema = new mongoose.Schema({
    reviewId: { type: String, required: true, unique: true },
    platform: { type: String, enum: ['ANDROID', 'IOS'], required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    author: { type: String, required: true },
    title: { type: String },
    body: { type: String, required: true },
    sentimentScore: { 
        type: String, 
        enum: ['POSITIVE', 'NEUTRAL', 'NEGATIVE_CRITICAL'], 
        default: 'NEUTRAL' 
    },
    timestamp: { type: Date, required: true }
}, { timestamps: true });

module.exports = mongoose.model('AppStoreReview', AppStoreReviewSchema);

