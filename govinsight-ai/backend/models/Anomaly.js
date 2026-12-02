const mongoose = require('mongoose');

const anomalySchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  type: {
    type: String,
    enum: ['Cost Overrun', 'Payment Irregularity', 'Progress Discrepancy', 'Timeline Anomaly', 'Vendor Pattern', 'Document Inconsistency', 'Budget Anomaly', 'Other'],
    required: true
  },
  severity: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    required: true
  },
  description: { type: String, required: true, trim: true },
  reasons: [{ type: String }],
  detectedAt: { type: Date, default: Date.now },
  aiConfidence: { type: Number, min: 0, max: 100 },
  status: {
    type: String,
    enum: ['New', 'Under Review', 'Confirmed', 'False Positive', 'Resolved'],
    default: 'New'
  },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewRemarks: { type: String, trim: true },
  metrics: {
    budgetUtilization: Number,
    progressGap: Number,
    delayDays: Number,
    paymentIrregularityScore: Number
  }
}, { timestamps: true });

anomalySchema.index({ project: 1 });
anomalySchema.index({ severity: 1 });
anomalySchema.index({ status: 1 });
anomalySchema.index({ detectedAt: -1 });

module.exports = mongoose.model('Anomaly', anomalySchema);
