const mongoose = require('mongoose');

const milestoneSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  expectedDate: { type: Date, required: true },
  completionDate: { type: Date },
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Completed', 'Delayed', 'Cancelled'],
    default: 'Pending'
  },
  progress: { type: Number, default: 0, min: 0, max: 100 },
  remarks: { type: String, trim: true }
}, { timestamps: true });

milestoneSchema.index({ project: 1 });

module.exports = mongoose.model('Milestone', milestoneSchema);
