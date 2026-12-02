const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  amount: { type: Number, required: true },
  date: { type: Date, required: true },
  purpose: { type: String, required: true, trim: true },
  invoiceNumber: { type: String, trim: true },
  paymentMode: {
    type: String,
    enum: ['Bank Transfer', 'Cheque', 'RTGS', 'NEFT', 'Other'],
    default: 'Bank Transfer'
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Processed', 'Rejected'],
    default: 'Pending'
  },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  remarks: { type: String, trim: true }
}, { timestamps: true });

paymentSchema.index({ project: 1 });
paymentSchema.index({ vendor: 1 });
paymentSchema.index({ date: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
