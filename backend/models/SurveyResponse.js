const mongoose = require('mongoose');

const SurveyResponseSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    surveyId: { type: String, required: true },
    answers: [{
        questionId: { type: String, required: true },
        selectedValue: { type: Number, required: true }
    }],
    isRewarded: { type: Boolean, default: false },
    timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

// Prevent duplicate submissions per user per survey
SurveyResponseSchema.index({ userId: 1, surveyId: 1 }, { unique: true });

module.exports = mongoose.model('SurveyResponse', SurveyResponseSchema);

