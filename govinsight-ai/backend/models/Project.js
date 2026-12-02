const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  projectId: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  department: { type: String, required: true, trim: true },
  state: { type: String, required: true, trim: true },
  district: { type: String, required: true, trim: true },
  location: { type: String, trim: true },
  latitude: { type: Number },
  longitude: { type: Number },
  projectType: {
    type: String,
    enum: ['Infrastructure', 'Healthcare', 'Education', 'Water Supply', 'Road Construction', 'Housing', 'Sanitation', 'Energy', 'Agriculture', 'Digital Infrastructure', 'Other'],
    required: true
  },
  approvedBudget: { type: Number, required: true },
  amountSpent: { type: Number, default: 0 },
  physicalProgress: { type: Number, default: 0, min: 0, max: 100 },
  expectedProgress: { type: Number, default: 0, min: 0, max: 100 },
  startDate: { type: Date, required: true },
  expectedCompletion: { type: Date, required: true },
  actualCompletion: { type: Date },
  status: {
    type: String,
    enum: ['Planned', 'In Progress', 'Delayed', 'Completed', 'Under Review'],
    default: 'Planned'
  },
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
  assignedOfficer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  riskScore: { type: Number, default: 0, min: 0, max: 100 },
  riskLevel: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    default: 'LOW'
  },
  lastAiAnalysis: { type: Date },
  riskFactors: [{
    factor: String,
    points: Number,
    severity: String,
    detail: String
  }],
  aiRecommendations: [String],
  anomalyCount: { type: Number, default: 0 },
  isPublic: { type: Boolean, default: true },
  tags: [String],
  dataSource: { type: String, trim: true, default: 'portal-entry' },
  sourceUrl: { type: String, trim: true },
  metricsSource: {
    type: String,
    enum: ['verified-portal', 'ogd-reported', 'csv-import', 'metadata-only'],
    default: 'verified-portal'
  },
  verifiedDisbursement: { type: Boolean, default: true }
}, { timestamps: true });

projectSchema.index({ state: 1 });
projectSchema.index({ district: 1 });
projectSchema.index({ status: 1 });
projectSchema.index({ riskLevel: 1 });
projectSchema.index({ vendor: 1 });
projectSchema.index({ assignedOfficer: 1 });
projectSchema.index({ projectType: 1 });

module.exports = mongoose.model('Project', projectSchema);
