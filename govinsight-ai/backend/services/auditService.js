const os = require('os');
const mongoose = require('mongoose');
const AuditLog = require('../models/AuditLog');

function normalizeIp(rawIp) {
  if (!rawIp) return '';
  let ip = String(rawIp).split(',')[0].trim();
  if (ip === '::1' || ip === '0:0:0:0:0:0:0:1') return '127.0.0.1';
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  return ip;
}

function isLoopbackIp(ip) {
  const norm = normalizeIp(ip);
  return !norm || norm === '127.0.0.1' || norm === 'localhost';
}

function getHostLanIp() {
  const interfaces = os.networkInterfaces();
  const candidates = [];
  for (const [name, addrs] of Object.entries(interfaces)) {
    for (const addr of addrs || []) {
      if (addr.family === 'IPv4' && !addr.internal && addr.address) {
        const lower = name.toLowerCase();
        const isVirtual = lower.includes('vethernet') || lower.includes('vmware') || lower.includes('virtualbox') || lower.includes('wsl') || lower.includes('docker');
        const isPreferred = lower.includes('wi-fi') || lower.includes('wifi') || lower.includes('ethernet') || lower.includes('wlan');
        candidates.push({ address: addr.address, score: (isPreferred ? 2 : 0) - (isVirtual ? 3 : 0) });
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.address || '127.0.0.1';
}

function extractClientIp(req) {
  if (!req) return getHostLanIp();
  const forwarded = req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'];
  const raw = forwarded || req.ip || req.socket?.remoteAddress || req.connection?.remoteAddress || '';
  const norm = normalizeIp(raw);
  if (!norm || isLoopbackIp(norm)) {
    return getHostLanIp();
  }
  return norm;
}

function buildAuditDescription({ action, entity, entityName, description, details, user }) {
  if (description && String(description).trim()) return String(description).trim();
  if (details && String(details).trim()) return String(details).trim();
  const readableAction = String(action || 'ACTIVITY').replace(/_/g, ' ').toLowerCase();
  const actor = user?.name || 'User';
  const target = entityName ? ` (${entityName})` : '';
  return `${actor} performed ${readableAction} on ${entity || 'System'}${target}`;
}

const createAuditLog = async ({
  req,
  user,
  action,
  entity,
  entityId,
  entityName,
  previousValue,
  newValue,
  description,
  details,
  ipAddress,
  ip
}) => {
  try {
    if (mongoose.connection.readyState !== 1) return;
    const explicitIp = normalizeIp(ipAddress || ip);
    const resolvedIp = (explicitIp && !isLoopbackIp(explicitIp)) ? explicitIp : extractClientIp(req);
    const resolvedUserAgent = req?.headers?.['user-agent'] ? String(req.headers['user-agent']).slice(0, 200) : undefined;
    const resolvedDescription = buildAuditDescription({ action, entity, entityName, description, details, user });

    await AuditLog.create({
      user: user?._id || user,
      userName: user?.name || 'System',
      userRole: user?.role || 'system',
      action,
      entity,
      entityId,
      entityName,
      previousValue,
      newValue,
      description: resolvedDescription,
      ipAddress: resolvedIp,
      userAgent: resolvedUserAgent
    });
  } catch (error) {
    console.error('Audit log creation error:', error.message);
  }
};

module.exports = { createAuditLog, extractClientIp, normalizeIp, isLoopbackIp, getHostLanIp, buildAuditDescription };
