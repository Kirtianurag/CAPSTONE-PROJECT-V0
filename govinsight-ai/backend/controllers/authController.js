const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const { createAuditLog } = require('../services/auditService');
const { notifyRoleStakeholders } = require('../services/notificationService');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'govinsight_jwt_secret_key_change_in_production', { expiresIn: process.env.JWT_EXPIRE || '7d' });
};

const DEMO_USERS = {
  'admin@govinsight.in': { _id: '66d000000000000000000001', name: 'Rahul Kumar', email: 'admin@govinsight.in', role: 'admin', department: 'IT Administration', isActive: true },
  'officer@govinsight.in': { _id: '66d000000000000000000002', name: 'Suresh Patel', email: 'officer@govinsight.in', role: 'officer', department: 'NHAI', isActive: true },
  'investigator@govinsight.in': { _id: '66d000000000000000000003', name: 'Priya Sharma', email: 'investigator@govinsight.in', role: 'investigator', department: 'CBI', isActive: true },
  'auditor@govinsight.in': { _id: '66d000000000000000000004', name: 'Amit Verma', email: 'auditor@govinsight.in', role: 'auditor', department: 'CAG', isActive: true },
  'vendor@govinsight.in': { _id: '66d000000000000000000006', name: 'Vikram Singh', email: 'vendor@govinsight.in', role: 'vendor', department: 'Bharat Infra Pvt Ltd', isActive: true },
  'public@govinsight.in': { _id: '66d000000000000000000005', name: 'Public User', email: 'public@govinsight.in', role: 'public', department: 'General', isActive: true }
};

// In-memory cache to ensure newly registered users can always log in even in fallback mode
const REGISTERED_USERS_CACHE = new Map();
const RESET_TOKENS_CACHE = new Map();

function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken).trim()).digest('hex');
}

async function ensureVendorProfileForUser({
  name,
  email,
  department,
  companyName,
  registrationNumber,
  gstNumber,
  vendorType,
  vendorMode,
  state,
  phone,
  vendor
}) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const explicitReg = String(registrationNumber || '').trim();
  const rawCompany = String(companyName || department || '').trim();
  const isGenericPlaceholder = /^infrastructure contractor/i.test(rawCompany);
  const resolvedCompanyName = isGenericPlaceholder ? '' : rawCompany;

  if (mongoose.connection.readyState !== 1) {
    if (vendorMode === 'existing' && !vendor) {
      const err = new Error('Please select an existing registered contractor company');
      err.statusCode = 400;
      throw err;
    }
    if (vendorMode === 'new' && !resolvedCompanyName) {
      const err = new Error('Please enter your company / contractor firm name');
      err.statusCode = 400;
      throw err;
    }
    return {
      vendorId: vendor && mongoose.Types.ObjectId.isValid(vendor) ? vendor : undefined,
      companyName: resolvedCompanyName || `${name} Enterprises`
    };
  }

  // Case 1: User selected an explicit Vendor record ID
  if (vendor) {
    if (!mongoose.Types.ObjectId.isValid(vendor)) {
      const err = new Error('Invalid vendor company ID');
      err.statusCode = 400;
      throw err;
    }
    const chosen = await Vendor.findById(vendor);
    if (!chosen) {
      const err = new Error('Selected contractor company was not found');
      err.statusCode = 404;
      throw err;
    }
    if (chosen.blacklisted || chosen.isActive === false) {
      const err = new Error(`Contractor "${chosen.name}" is blacklisted or inactive`);
      err.statusCode = 400;
      throw err;
    }
    return { vendorId: chosen._id, companyName: chosen.name, vendorDoc: chosen };
  }

  if (vendorMode === 'existing') {
    if (explicitReg) {
      const escapedReg = explicitReg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const byReg = await Vendor.findOne({ registrationNumber: new RegExp(`^${escapedReg}$`, 'i') });
      if (byReg) {
        if (byReg.blacklisted || byReg.isActive === false) {
          const err = new Error(`Contractor "${byReg.name}" is blacklisted or inactive`);
          err.statusCode = 400;
          throw err;
        }
        return { vendorId: byReg._id, companyName: byReg.name, vendorDoc: byReg };
      }
    }
    const err = new Error('Please choose a registered contractor firm from the directory');
    err.statusCode = 400;
    throw err;
  }

  // Case 2: Match existing vendor by registrationNumber, email, or exact case-insensitive firm name
  const lookupClauses = [];
  if (explicitReg) {
    const escapedReg = explicitReg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    lookupClauses.push({ registrationNumber: new RegExp(`^${escapedReg}$`, 'i') });
  }
  if (normalizedEmail) lookupClauses.push({ email: normalizedEmail });
  if (resolvedCompanyName) {
    const escapedName = resolvedCompanyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    lookupClauses.push({ name: new RegExp(`^${escapedName}$`, 'i') });
  }

  if (lookupClauses.length > 0) {
    const existing = await Vendor.findOne({ $or: lookupClauses });
    if (existing) {
      if (existing.blacklisted || existing.isActive === false) {
        const err = new Error(`Contractor "${existing.name}" is blacklisted or inactive`);
        err.statusCode = 400;
        throw err;
      }
      return { vendorId: existing._id, companyName: existing.name, vendorDoc: existing };
    }
  }

  // Case 3: Register a new contractor firm
  const finalCompanyName = resolvedCompanyName || `${name} Enterprises`;
  const allowedVendorTypes = ['Construction', 'Infrastructure', 'Water Supply', 'Energy', 'IT Services', 'Consulting', 'Supplies', 'Equipment', 'Other'];
  const finalType = allowedVendorTypes.includes(vendorType) ? vendorType : 'Construction';
  const regCode = explicitReg || `VEND-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

  const createdVendor = await Vendor.create({
    name: finalCompanyName,
    registrationNumber: regCode,
    type: finalType,
    contactPerson: name,
    email: normalizedEmail,
    phone: phone || '',
    gstNumber: gstNumber ? String(gstNumber).trim().toUpperCase() : undefined,
    state: state && !/all india/i.test(state) ? state : 'Maharashtra',
    isActive: true
  });

  await notifyRoleStakeholders({
    actor: { name, role: 'vendor' },
    roles: ['admin', 'officer'],
    type: 'vendor',
    title: `New Contractor Onboarded: ${createdVendor.name}`,
    message: `${name} registered vendor firm "${createdVendor.name}" (${createdVendor.registrationNumber}).`,
    entityType: 'Vendor',
    entityId: createdVendor._id,
    actionLink: '/vendors',
    icon: 'building'
  });

  return { vendorId: createdVendor._id, companyName: createdVendor.name, vendorDoc: createdVendor };
}

exports.ensureVendorProfileForUser = ensureVendorProfileForUser;

exports.register = async (req, res) => {
  try {
    const {
      name, email, password, role, department, companyName,
      registrationNumber, gstNumber, vendorType, vendorMode,
      state, district, phone
    } = req.body;
    const allowSelfRole = process.env.ALLOW_PUBLIC_ROLE_SELECTION !== 'false';
    const assignedRole = allowSelfRole ? (role || 'public') : 'public';

    let existingUser = null;
    try {
      if (mongoose.connection.readyState === 1) {
        existingUser = await User.findOne({ email }).maxTimeMS(3000);
      }
    } catch (e) {}

    if (existingUser || REGISTERED_USERS_CACHE.has(email?.toLowerCase())) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    let linkedVendorInfo = null;
    if (assignedRole === 'vendor') {
      try {
        linkedVendorInfo = await ensureVendorProfileForUser({
          name,
          email,
          department,
          companyName,
          registrationNumber,
          gstNumber,
          vendorType,
          vendorMode,
          state,
          phone,
          vendor: req.body?.vendor
        });
      } catch (valErr) {
        return res.status(valErr.statusCode || 400).json({ success: false, message: valErr.message });
      }
    }

    const effectiveDepartment = linkedVendorInfo?.companyName || companyName || department;

    let user = null;
    try {
      if (mongoose.connection.readyState === 1) {
        user = await User.create({
          name,
          email,
          password,
          role: assignedRole,
          department: effectiveDepartment,
          state,
          district,
          phone,
          ...(linkedVendorInfo?.vendorId ? { vendor: linkedVendorInfo.vendorId } : {})
        });
        if (user.vendor) await user.populate('vendor', 'name registrationNumber type');
      } else {
        throw new Error('Mongo offline');
      }
    } catch (e) {
      user = {
        _id: '66d' + Math.random().toString(16).slice(2, 10).padEnd(21, '0'),
        name,
        email,
        role: assignedRole,
        department: effectiveDepartment || 'General',
        ...(linkedVendorInfo?.vendorId ? { vendor: linkedVendorInfo.vendorId } : {}),
        state: state || 'All India',
        district: district || '',
        phone: phone || '',
        isActive: true
      };
    }

    // Cache in-memory for resilience
    REGISTERED_USERS_CACHE.set(email.toLowerCase(), {
      user: {
        _id: user._id,
        name: user.name || name,
        email: user.email || email,
        role: user.role || assignedRole,
        department: user.department || effectiveDepartment,
        ...(linkedVendorInfo?.vendorId ? { vendor: linkedVendorInfo.vendorId } : {}),
        isActive: true
      },
      password
    });

    const token = generateToken(user._id);

    try {
      await createAuditLog({
        req,
        user,
        action: 'USER_REGISTERED',
        entity: 'User',
        entityId: user._id,
        entityName: user.name || name,
        description: `Registered new ${assignedRole} account: ${email}`
      });
    } catch (e) {}

    res.status(201).json({ success: true, data: { user, token } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    let user = null;
    try {
      if (mongoose.connection.readyState === 1) {
        user = await User.findOne({ email }).maxTimeMS(3000);
      }
    } catch (dbErr) {
      console.warn('MongoDB query warning, using demo auth fallback:', dbErr.message);
    }

    if (!user) {
      // Check in-memory registered cache
      const cached = REGISTERED_USERS_CACHE.get(email.toLowerCase());
      if (cached && cached.password === password) {
        const token = generateToken(cached.user._id);
        return res.json({ success: true, data: { user: cached.user, token } });
      }

      // Check demo accounts
      const demo = DEMO_USERS[email.toLowerCase()];
      if (demo && (password === 'password123' || password === 'admin123')) {
        const token = generateToken(demo._id);
        return res.json({ success: true, data: { user: demo, token } });
      }
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Account is deactivated' });
    }

    try {
      user.lastLogin = new Date();
      await user.save();
    } catch (e) {}

    const token = generateToken(user._id);

    try {
      await createAuditLog({
        req,
        user,
        action: 'USER_LOGIN',
        entity: 'User',
        entityId: user._id,
        entityName: user.name,
        description: `User ${user.name} (${email}) signed in as ${user.role}`
      });
    } catch (e) {}

    res.json({ success: true, data: { user, token } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    res.json({ success: true, data: req.user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, department, state, district } = req.body;
    const updates = { name, phone, department, state, district };
    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(req.user._id)) {
      const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
      if (user) return res.json({ success: true, data: user });
    }
    res.json({ success: true, data: { ...req.user, ...updates } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters long' });
    }

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(req.user._id)) {
      const user = await User.findById(req.user._id);
      if (user) {
        if (!currentPassword || !(await user.comparePassword(currentPassword))) {
          return res.status(401).json({ success: false, message: 'Current password is incorrect' });
        }
        user.password = newPassword;
        await user.save();
        try {
          await createAuditLog({
            req,
            user: req.user,
            action: 'PASSWORD_CHANGED',
            entity: 'User',
            entityId: user._id,
            entityName: user.name || user.email,
            description: `User ${user.email} updated account password`
          });
        } catch {}
        return res.json({ success: true, message: 'Password updated successfully' });
      }
    }

    // Fallback in-memory session cache update
    const emailKey = req.user?.email?.toLowerCase();
    if (emailKey && REGISTERED_USERS_CACHE.has(emailKey)) {
      const entry = REGISTERED_USERS_CACHE.get(emailKey);
      if (currentPassword && entry.password !== currentPassword) {
        return res.status(401).json({ success: false, message: 'Current password is incorrect' });
      }
      entry.password = newPassword;
      return res.json({ success: true, message: 'Password updated cleanly (session cache)' });
    }

    return res.status(400).json({ success: false, message: 'Demo fallback accounts cannot change password without MongoDB persistence' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createUserByAdmin = async (req, res) => {
  try {
    const {
      name, email, password, role, department, companyName,
      registrationNumber, gstNumber, vendorType, vendorMode,
      state, district, phone
    } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'name, email, and password are required' });
    }
    const existing = mongoose.connection.readyState === 1 ? await User.findOne({ email: email.toLowerCase() }) : null;
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }
    const targetRole = role || 'officer';
    let linkedVendorInfo = null;
    if (targetRole === 'vendor') {
      try {
        linkedVendorInfo = await ensureVendorProfileForUser({
          name,
          email,
          department,
          companyName,
          registrationNumber,
          gstNumber,
          vendorType,
          vendorMode,
          state,
          phone,
          vendor: req.body?.vendor
        });
      } catch (valErr) {
        return res.status(valErr.statusCode || 400).json({ success: false, message: valErr.message });
      }
    }
    const created = await User.create({
      name,
      email,
      password,
      role: targetRole,
      department: linkedVendorInfo?.companyName || companyName || department,
      state,
      district,
      phone,
      ...(linkedVendorInfo?.vendorId ? { vendor: linkedVendorInfo.vendorId } : {})
    });
    if (created.vendor) await created.populate('vendor', 'name registrationNumber');
    try {
      await createAuditLog({
        req,
        user: req.user,
        action: 'USER_CREATED',
        entity: 'User',
        entityId: created._id,
        entityName: created.name,
        description: `Admin created ${created.role} account: ${created.email}`
      });
    } catch {}
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin'],
      userIds: [created._id],
      type: 'system',
      title: `Account Provisioned: ${created.name}`,
      message: `${req.user?.name || 'Admin'} created a ${created.role} account for ${created.email}.`,
      entityType: 'User',
      entityId: created._id,
      actionLink: '/users',
      icon: 'user'
    });
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const { role, page = 1, limit = 50 } = req.query;
    const query = {};
    if (role) query.role = role;
    
    const users = await User.find(query)
      .select('-password')
      .populate('vendor', 'name registrationNumber isActive blacklisted')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await User.countDocuments(query);
    
    res.json({ success: true, data: users, pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { role, isActive, department, state, district, vendor } = req.body;
    const updates = {};
    if (role !== undefined) updates.role = role;
    if (isActive !== undefined) updates.isActive = isActive;
    if (department !== undefined) updates.department = department;
    if (state !== undefined) updates.state = state;
    if (district !== undefined) updates.district = district;

    if ('vendor' in req.body) {
      if (vendor === null || vendor === '') {
        updates.vendor = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(vendor)) {
          return res.status(400).json({ success: false, message: 'Invalid vendor company ID' });
        }
        const vendorDoc = await Vendor.findById(vendor);
        if (!vendorDoc) return res.status(404).json({ success: false, message: 'Vendor company not found' });
        if (vendorDoc.blacklisted || vendorDoc.isActive === false) {
          return res.status(400).json({ success: false, message: `Contractor "${vendorDoc.name}" is blacklisted or inactive` });
        }
        updates.vendor = vendorDoc._id;
        if (department === undefined) updates.department = vendorDoc.name;
      }
    }

    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
      .select('-password')
      .populate('vendor', 'name registrationNumber isActive blacklisted');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    await createAuditLog({
      req,
      user: req.user,
      action: 'USER_UPDATED',
      entity: 'User',
      entityId: user._id,
      entityName: user.name || user.email,
      description: `Updated user ${user.email} (role: ${user.role}, active: ${user.isActive}${user.vendor?.name ? `, vendor: ${user.vendor.name}` : ''})`
    });

    await notifyRoleStakeholders({
      actor: req.user,
      roles: ['admin'],
      userIds: [user._id],
      type: 'system',
      title: `Account Updated: ${user.name || user.email}`,
      message: `${req.user?.name || 'Admin'} updated account status (role=${user.role}, active=${user.isActive}${user.vendor?.name ? `, firm=${user.vendor.name}` : ''}).`,
      entityType: 'User',
      entityId: user._id,
      icon: 'user'
    });

    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    await createAuditLog({
      req,
      user: req.user,
      action: 'USER_DELETED',
      entity: 'User',
      entityId: user._id,
      entityName: user.name || user.email,
      description: `Deleted user account: ${user.email}`
    });

    res.json({ success: true, message: 'User deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return res.status(400).json({ success: false, message: 'Valid email address is required' });
    }

    const rawToken = crypto.randomBytes(16).toString('hex');
    const hashed = hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    let accountFound = false;

    if (mongoose.connection.readyState === 1) {
      const user = await User.findOne({ email }).maxTimeMS(3000);
      if (user) {
        accountFound = true;
        user.resetPasswordToken = hashed;
        user.resetPasswordExpires = expiresAt;
        await user.save();

        try {
          await createAuditLog({
            req,
            user,
            action: 'PASSWORD_RESET_REQUESTED',
            entity: 'User',
            entityId: user._id,
            entityName: user.name || email,
            description: `Password reset token generated for ${email}`
          });
        } catch {}
      }
    } else if (REGISTERED_USERS_CACHE.has(email)) {
      accountFound = true;
      RESET_TOKENS_CACHE.set(email, { hashed, expiresAt: expiresAt.getTime() });
    }

    const payload = {
      success: true,
      message: 'If an account exists for that email, reset instructions have been issued.'
    };
    if (accountFound && process.env.NODE_ENV !== 'production' && !process.env.SMTP_HOST) {
      payload.data = { resetToken: rawToken, expiresInMinutes: 15 };
    }
    res.json(payload);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const token = String(req.body?.token || '').trim();
    const newPassword = String(req.body?.newPassword || '');

    if (!email || !token) {
      return res.status(400).json({ success: false, message: 'Email and reset token are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters long' });
    }

    const hashed = hashResetToken(token);

    if (mongoose.connection.readyState === 1) {
      const user = await User.findOne({
        email,
        resetPasswordToken: hashed,
        resetPasswordExpires: { $gt: new Date() }
      }).maxTimeMS(3000);

      if (!user) {
        return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
      }

      user.password = newPassword;
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();

      try {
        await createAuditLog({
          req,
          user,
          action: 'PASSWORD_RESET',
          entity: 'User',
          entityId: user._id,
          entityName: user.name || email,
          description: `Password reset completed via recovery token for ${email}`
        });
      } catch {}

      return res.json({ success: true, message: 'Password reset successfully. You can now sign in.' });
    }

    const cachedToken = RESET_TOKENS_CACHE.get(email);
    const cachedUser = REGISTERED_USERS_CACHE.get(email);
    if (cachedToken && cachedUser && cachedToken.hashed === hashed && cachedToken.expiresAt > Date.now()) {
      cachedUser.password = newPassword;
      RESET_TOKENS_CACHE.delete(email);
      return res.json({ success: true, message: 'Password reset successfully. You can now sign in.' });
    }

    return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.REGISTERED_USERS_CACHE = REGISTERED_USERS_CACHE;
