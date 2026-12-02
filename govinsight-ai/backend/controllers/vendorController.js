const mongoose = require('mongoose');
const Vendor = require('../models/Vendor');
const { createAuditLog } = require('../services/auditService');
const { notifyRoleStakeholders, getVendorUserIds } = require('../services/notificationService');

exports.getVendorDirectory = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, data: [] });
    }
    const vendors = await Vendor.find({ isActive: { $ne: false }, blacklisted: { $ne: true } })
      .select('_id name registrationNumber type state')
      .sort('name')
      .limit(200);
    res.json({ success: true, data: vendors });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getVendors = async (req, res) => {
  try {
    const { search, type, riskLevel, page = 1, limit = 20 } = req.query;
    const query = {};
    if (type) query.type = type;
    if (riskLevel) query.riskLevel = riskLevel;
    if (search) query.$or = [{ name: { $regex: search, $options: 'i' } }, { registrationNumber: { $regex: search, $options: 'i' } }];

    const vendors = await Vendor.find(query).populate('projects', 'name projectId status').sort('-updatedAt').skip((page - 1) * limit).limit(parseInt(limit));
    const total = await Vendor.countDocuments(query);

    res.json({ success: true, data: vendors, pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getVendor = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id).populate('projects');
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found' });
    res.json({ success: true, data: vendor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createVendor = async (req, res) => {
  try {
    const vendor = await Vendor.create(req.body);
    await createAuditLog({
      req,
      user: req.user,
      action: 'VENDOR_CREATED',
      entity: 'Vendor',
      entityId: vendor._id,
      entityName: vendor.name,
      description: `Registered vendor ${vendor.name} (${vendor.registrationNumber || 'N/A'})`
    });
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['officer', 'auditor'],
      type: 'vendor',
      title: `New Vendor Registered: ${vendor.name}`,
      message: `${req.user?.name || 'Admin'} added contractor ${vendor.name} (${vendor.type || 'Infrastructure'}).`,
      entityType: 'Vendor',
      entityId: vendor._id,
      actionLink: '/vendors',
      icon: 'building'
    });
    res.status(201).json({ success: true, data: vendor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateVendor = async (req, res) => {
  try {
    const vendor = await Vendor.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found' });
    await createAuditLog({
      req,
      user: req.user,
      action: 'VENDOR_UPDATED',
      entity: 'Vendor',
      entityId: vendor._id,
      entityName: vendor.name,
      description: `Updated vendor profile: ${vendor.name}`
    });
    const vendorUsers = await getVendorUserIds(vendor._id);
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['officer', 'auditor'],
      userIds: vendorUsers,
      type: 'vendor',
      title: `Vendor Updated: ${vendor.name}`,
      message: `${req.user?.name || 'Admin'} updated contractor details for ${vendor.name}.`,
      entityType: 'Vendor',
      entityId: vendor._id,
      actionLink: '/vendors',
      icon: 'building'
    });
    res.json({ success: true, data: vendor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteVendor = async (req, res) => {
  try {
    const vendor = await Vendor.findByIdAndDelete(req.params.id);
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found' });
    await createAuditLog({
      req,
      user: req.user,
      action: 'VENDOR_DELETED',
      entity: 'Vendor',
      entityId: vendor._id,
      entityName: vendor.name,
      description: `Deleted vendor: ${vendor.name}`
    });
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['officer', 'auditor'],
      type: 'warning',
      title: `Vendor Removed: ${vendor.name}`,
      message: `${req.user?.name || 'Admin'} removed vendor registry record for ${vendor.name}.`,
      entityType: 'Vendor',
      icon: 'building'
    });
    res.json({ success: true, message: 'Vendor deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
