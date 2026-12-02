const mongoose = require('mongoose');

const evidenceSchema = new mongoose.Schema({
  investigation: { type: mongoose.Schema.Types.ObjectId, ref: 'Investigation', required: true },
  type: {
    type: String,
    enum: ['Document', 'Photo', 'Statement', 'Financial Record', 'Communication', 'Other'],
    required: true
  },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  fileUrl: { type: String },
  fileName: { type: String, trim: true },
  mimeType: { type: String, trim: true },
  fileSize: { type: Number },
  geoTag: {
    latitude: { type: Number },
    longitude: { type: Number },
    capturedAt: { type: Date },
    locationLabel: { type: String, trim: true },
    source: { type: String, enum: ['EXIF', 'GPS', 'MANUAL', 'PROJECT_SITE'], default: 'EXIF' }
  },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

evidenceSchema.index({ investigation: 1 });

module.exports = mongoose.model('Evidence', evidenceSchema);
