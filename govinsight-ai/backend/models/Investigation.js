const mongoose = require('mongoose');

const investigationSchema = new mongoose.Schema({
  investigationId: { type: String, required: true, unique: true },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  anomaly: { type: mongoose.Schema.Types.ObjectId, ref: 'Anomaly' },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  status: {
    type: String,
    enum: ['Open', 'Under Review', 'Evidence Collection', 'Escalated', 'Resolved', 'False Positive'],
    default: 'Open'
  },
  priority: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    default: 'MEDIUM'
  },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  evidence: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Evidence' }],
  remarks: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    text: String,
    timestamp: { type: Date, default: Date.now }
  }],
  timeline: [{
    action: String,
    description: String,
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now }
  }],
  decision: {
    type: String,
    enum: ['Pending', 'Irregularity Confirmed', 'No Irregularity Found', 'Requires Further Review', 'Escalated'],
    default: 'Pending'
  },
  decisionRemarks: { type: String, trim: true },
  resolvedAt: { type: Date }
}, { timestamps: true });

investigationSchema.index({ project: 1 });
investigationSchema.index({ status: 1 });
investigationSchema.index({ assignedTo: 1 });
investigationSchema.index({ priority: 1 });

module.exports = mongoose.model('Investigation', investigationSchema);
