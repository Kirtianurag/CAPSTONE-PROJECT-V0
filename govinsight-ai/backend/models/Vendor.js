const mongoose = require('mongoose');

const vendorSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  registrationNumber: { type: String, required: true, unique: true, trim: true },
  type: {
    type: String,
    enum: ['Construction', 'Infrastructure', 'Water Supply', 'Energy', 'IT Services', 'Consulting', 'Supplies', 'Equipment', 'Other'],
    required: true
  },
  contactPerson: { type: String, trim: true },
  email: { type: String, trim: true },
  phone: { type: String, trim: true },
  address: { type: String, trim: true },
  state: { type: String, trim: true },
  gstNumber: { type: String, trim: true },
  panNumber: { type: String, trim: true },
  projects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Project' }],
  totalContractValue: { type: Number, default: 0 },
  totalPaymentsReceived: { type: Number, default: 0 },
  riskScore: { type: Number, default: 0, min: 0, max: 100 },
  riskLevel: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH'],
    default: 'LOW'
  },
  isActive: { type: Boolean, default: true },
  blacklisted: { type: Boolean, default: false }
}, { timestamps: true });

vendorSchema.index({ riskLevel: 1 });

module.exports = mongoose.model('Vendor', vendorSchema);
