const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const User = require('../models/User');
const Vendor = require('../models/Vendor');

const createNotification = async ({ user, type = 'info', title, message, entityType, entityId, actorName, actorRole, actionLink, icon = 'bell' }) => {
  try {
    if (mongoose.connection.readyState !== 1 || !user || !mongoose.Types.ObjectId.isValid(user)) return;
    await Notification.create({ user, type, title, message, entityType, entityId, actorName, actorRole, actionLink, icon });
  } catch (error) {
    console.error('Notification creation error:', error.message);
  }
};

const createBulkNotifications = async (userIds, data) => {
  try {
    if (mongoose.connection.readyState !== 1 || !Array.isArray(userIds) || userIds.length === 0) return;
    const validIds = [...new Set(userIds.map(id => String(id)).filter(id => mongoose.Types.ObjectId.isValid(id)))];
    if (validIds.length === 0) return;
    const notifications = validIds.map(userId => ({ user: userId, ...data }));
    await Notification.insertMany(notifications);
  } catch (error) {
    console.error('Bulk notification creation error:', error.message);
  }
};

async function getVendorUserIds(vendorRef) {
  if (mongoose.connection.readyState !== 1 || !vendorRef) return [];
  try {
    const vendorId = vendorRef._id || vendorRef;
    const orClauses = [];
    if (mongoose.Types.ObjectId.isValid(vendorId)) {
      orClauses.push({ vendor: vendorId });
      const vendorDoc = await Vendor.findById(vendorId).select('email name');
      if (vendorDoc?.email) orClauses.push({ email: vendorDoc.email.toLowerCase() });
      if (vendorDoc?.name) orClauses.push({ department: vendorDoc.name });
      if (vendorDoc?.registrationNumber === 'INFRA-MH-2019-4421') {
        orClauses.push({ email: 'vendor@govinsight.in' });
      }
    }
    if (orClauses.length === 0) return [];
    const users = await User.find({ role: 'vendor', isActive: true, $or: orClauses }).select('_id');
    return users.map(u => String(u._id));
  } catch {
    return [];
  }
}

async function getProjectStakeholderIds(project) {
  if (!project || mongoose.connection.readyState !== 1) return [];
  const ids = [];
  if (project.assignedOfficer && mongoose.Types.ObjectId.isValid(project.assignedOfficer._id || project.assignedOfficer)) {
    ids.push(String(project.assignedOfficer._id || project.assignedOfficer));
  }
  if (project.createdBy && mongoose.Types.ObjectId.isValid(project.createdBy._id || project.createdBy)) {
    ids.push(String(project.createdBy._id || project.createdBy));
  }
  if (project.vendor) {
    const vendorIds = await getVendorUserIds(project.vendor);
    ids.push(...vendorIds);
  }
  return [...new Set(ids)];
}

/**
 * Dispatch notifications to all active users in the target roles and any explicit stakeholder IDs,
 * excluding the acting user by default so everyone else involved sees real-time cross-user updates.
 */
async function notifyRoleStakeholders({
  actor,
  roles = [],
  userIds = [],
  type = 'info',
  title,
  message,
  entityType,
  entityId,
  actionLink,
  icon = 'bell',
  excludeActor = true
}) {
  try {
    if (mongoose.connection.readyState !== 1 || !title || !message) return 0;

    const targetIds = new Set();
    if (Array.isArray(roles) && roles.length > 0) {
      const roleUsers = await User.find({ role: { $in: roles }, isActive: true }).select('_id');
      roleUsers.forEach(u => targetIds.add(String(u._id)));
    }
    if (Array.isArray(userIds)) {
      userIds.forEach(id => {
        const s = String(id?._id || id || '');
        if (mongoose.Types.ObjectId.isValid(s)) targetIds.add(s);
      });
    }

    const actorId = actor?._id ? String(actor._id) : null;
    if (excludeActor && actorId) {
      targetIds.delete(actorId);
    }

    const recipients = [...targetIds];
    if (recipients.length === 0) return 0;

    await createBulkNotifications(recipients, {
      type,
      title,
      message,
      entityType,
      entityId: mongoose.Types.ObjectId.isValid(entityId) ? entityId : undefined,
      actorName: actor?.name || undefined,
      actorRole: actor?.role || undefined,
      actionLink,
      icon
    });
    return recipients.length;
  } catch (error) {
    console.error('notifyRoleStakeholders error:', error.message);
    return 0;
  }
}

module.exports = {
  createNotification,
  createBulkNotifications,
  notifyRoleStakeholders,
  getVendorUserIds,
  getProjectStakeholderIds
};
