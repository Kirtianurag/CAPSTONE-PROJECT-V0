const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  fileName: { type: String, required: true, trim: true },
  originalName: { type: String, trim: true },
  fileUrl: { type: String, required: true },
  fileType: { type: String, trim: true },
  fileSize: { type: Number },
  documentType: {
    type: String,
    enum: ['Invoice', 'Bill', 'Project Report', 'Completion Certificate', 'Vendor Document', 'Progress Report', 'Contract', 'Other'],
    required: true
  },
  ocrText: { type: String, default: '' },
  ocrStatus: {
    type: String,
    enum: ['Pending', 'Processing', 'Completed', 'Failed', 'Not Applicable'],
    default: 'Pending'
  },
  extractedData: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  reviewStatus: {
    type: String,
    enum: ['Pending', 'Approved', 'Flagged', 'Rejected'],
    default: 'Pending'
  },
  reviewNotes: { type: String, trim: true, default: '' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date },
  investigation: { type: mongoose.Schema.Types.ObjectId, ref: 'Investigation' },
  inconsistencies: [{
    type: { type: String },
    description: String,
    severity: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'] }
  }],
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

documentSchema.index({ project: 1 });

module.exports = mongoose.model('Document', documentSchema);
