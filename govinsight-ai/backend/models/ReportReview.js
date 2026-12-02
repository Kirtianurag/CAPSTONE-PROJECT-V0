const mongoose = require('mongoose');

const reportReviewSchema = new mongoose.Schema({
  reviewId: { type: String, required: true, unique: true, trim: true },
  reportType: {
    type: String,
    enum: ['project-risk', 'investigations', 'state-audit'],
    default: 'project-risk'
  },
  stateScope: { type: String, trim: true, default: 'All' },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  projectLabel: { type: String, trim: true },
  flawSummary: { type: String, required: true, trim: true },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assignedOfficer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: {
    type: String,
    enum: ['Pending Officer Review', 'Officer Responded', 'Closed'],
    default: 'Pending Officer Review'
  },
  officerFindingStatus: {
    type: String,
    enum: ['Pending', 'Verified & Accurate', 'Flaw Confirmed & Corrected', 'Escalation Recommended'],
    default: 'Pending'
  },
  officerResponse: { type: String, trim: true, default: '' },
  respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  respondedAt: { type: Date },
  closedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  closedAt: { type: Date }
}, { timestamps: true });

reportReviewSchema.index({ status: 1, createdAt: -1 });
reportReviewSchema.index({ assignedOfficer: 1 });

module.exports = mongoose.model('ReportReview', reportReviewSchema);
