const PushExperiment = require('../models/PushExperiment');

// 4. AUTOMATED WINNER ANNOUNCEMENT
async function evaluateExperimentWinner(experimentId) {
    try {
        const exp = await PushExperiment.findOne({ experimentId });
        if (!exp || exp.status === 'CONCLUDED') return;

        const rateA = exp.metrics.sentA > 0 ? exp.metrics.openedA / exp.metrics.sentA : 0;
        const rateB = exp.metrics.sentB > 0 ? exp.metrics.openedB / exp.metrics.sentB : 0;

        const winner = rateB > rateA ? 'variantB' : 'variantA';
        const winningText = exp.variants[winner];

        exp.status = 'CONCLUDED';
        await exp.save();

        console.log(`[PushTest] Experiment ${experimentId} CONCLUDED.`);
        console.log(`[PushTest] Winner: ${winner} with ${Math.round(winningText === 'variantB' ? rateB : rateA * 100)}% open rate.`);
        
        // In a real system, you would overwrite the baseline config here.
        // For this RTS, we'll log it as a winning event.
    } catch (err) {
        console.error('[PushTest] Evaluation failure:', err);
    }
}

module.exports = {
    evaluateExperimentWinner
};

