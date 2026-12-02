/**
 * GovInsight AI — Seed Data Script
 * Seeds the database with demo users, projects, vendors, payments, milestones, anomalies, and investigations.
 * Run: node seed/seedData.js
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const User = require('../models/User');
const Project = require('../models/Project');
const Vendor = require('../models/Vendor');
const Milestone = require('../models/Milestone');
const Payment = require('../models/Payment');
const Anomaly = require('../models/Anomaly');
const Investigation = require('../models/Investigation');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/govinsight';

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await Promise.all([
      User.deleteMany({}), Project.deleteMany({}), Vendor.deleteMany({}),
      Milestone.deleteMany({}), Payment.deleteMany({}), Anomaly.deleteMany({}),
      Investigation.deleteMany({}), AuditLog.deleteMany({}), Notification.deleteMany({})
    ]);

    // === VENDORS ===
    console.log('🏢 Creating vendors...');
    const vendors = await Vendor.insertMany([
      { name: 'Bharat Infra Pvt Ltd', registrationNumber: 'INFRA-MH-2019-4421', type: 'Construction', contactPerson: 'Vikram Singh', email: 'vikram@bharatinfra.in', phone: '+91 9988776655', address: '45 MG Road, Mumbai', state: 'Maharashtra', totalProjectsAwarded: 5, totalContractValue: 45000000000, isBlacklisted: false, performanceRating: 3.2 },
      { name: 'National Construction Corp', registrationNumber: 'NCC-KA-2018-2234', type: 'Construction', contactPerson: 'Anand Rao', email: 'anand@ncc.in', phone: '+91 9988776656', address: '12 Brigade Road, Bengaluru', state: 'Karnataka', totalProjectsAwarded: 3, totalContractValue: 25000000000, isBlacklisted: false, performanceRating: 4.1 },
      { name: 'Green Energy Solutions', registrationNumber: 'GES-RJ-2020-1100', type: 'Other', contactPerson: 'Meena Kumari', email: 'meena@greenenergy.in', phone: '+91 9988776657', address: '78 Station Road, Jodhpur', state: 'Rajasthan', totalProjectsAwarded: 2, totalContractValue: 22000000000, isBlacklisted: false, performanceRating: 3.8 },
      { name: 'Aqua Systems India', registrationNumber: 'ASI-TN-2019-3344', type: 'Construction', contactPerson: 'Lakshmi Narayanan', email: 'lakshmi@aquasystems.in', phone: '+91 9988776658', address: '34 Anna Salai, Chennai', state: 'Tamil Nadu', totalProjectsAwarded: 4, totalContractValue: 18000000000, isBlacklisted: false, performanceRating: 4.3 },
      { name: 'Metro Builders Ltd', registrationNumber: 'MBL-DL-2017-5500', type: 'Construction', contactPerson: 'Rajesh Gupta', email: 'rajesh@metrobuilders.in', phone: '+91 9988776659', address: 'Connaught Place, Delhi', state: 'Delhi', totalProjectsAwarded: 6, totalContractValue: 80000000000, isBlacklisted: false, performanceRating: 3.5 }
    ]);

    // === USERS ===
    console.log('👥 Creating users...');
    const passwordHash = await bcrypt.hash('password123', 10);
    const users = await User.insertMany([
      { name: 'Rahul Kumar', email: 'admin@govinsight.in', password: passwordHash, role: 'admin', department: 'IT Administration', phone: '+91 9876543210', isActive: true },
      { name: 'Suresh Patel', email: 'officer@govinsight.in', password: passwordHash, role: 'officer', department: 'NHAI', phone: '+91 9876543211', isActive: true },
      { name: 'Priya Sharma', email: 'investigator@govinsight.in', password: passwordHash, role: 'investigator', department: 'CBI', phone: '+91 9876543212', isActive: true },
      { name: 'Amit Verma', email: 'auditor@govinsight.in', password: passwordHash, role: 'auditor', department: 'CAG', phone: '+91 9876543213', isActive: true },
      { name: 'Vikram Singh', email: 'vendor@govinsight.in', password: passwordHash, role: 'vendor', department: 'Bharat Infra Pvt Ltd', state: 'Maharashtra', vendor: vendors[0]._id, phone: '+91 9988776655', isActive: true },
      { name: 'Public User', email: 'public@govinsight.in', password: passwordHash, role: 'public', department: 'General', phone: '+91 9876543214', isActive: true }
    ]);
    const admin = users[0], officer = users[1], investigator = users[2], vendorUser = users[4];

    // === PROJECTS ===
    console.log('📁 Creating projects...');
    const projects = await Project.insertMany([
      {
        projectId: 'GOV-2024-001', name: 'NH-44 Highway Extension', description: 'Extension of National Highway 44 from Nagpur bypass to Wardha junction covering 85km of 4-lane highway construction.',
        department: 'NHAI', state: 'Maharashtra', district: 'Nagpur', location: 'Nagpur-Wardha Corridor', latitude: 21.1458, longitude: 79.0882,
        projectType: 'Road Construction', approvedBudget: 12500000000, amountSpent: 9500000000, physicalProgress: 31, expectedProgress: 72,
        startDate: new Date('2023-01-15'), expectedCompletion: new Date('2024-06-30'), status: 'Delayed',
        riskScore: 87, riskLevel: 'HIGH', vendor: vendors[0]._id, createdBy: officer._id, assignedOfficer: officer._id
      },
      {
        projectId: 'GOV-2024-002', name: 'Smart City Water Network', description: 'Comprehensive water supply network for Bengaluru smart city project.',
        department: 'Urban Development', state: 'Karnataka', district: 'Bengaluru', location: 'Bengaluru Urban', latitude: 12.9716, longitude: 77.5946,
        projectType: 'Water Supply', approvedBudget: 8500000000, amountSpent: 4200000000, physicalProgress: 55, expectedProgress: 60,
        startDate: new Date('2023-06-01'), expectedCompletion: new Date('2025-06-01'), status: 'In Progress',
        riskScore: 35, riskLevel: 'LOW', vendor: vendors[1]._id, createdBy: officer._id, assignedOfficer: officer._id
      },
      {
        projectId: 'GOV-2024-003', name: 'Solar Power Plant Phase II', description: 'Phase II of Jodhpur solar power plant with 200MW capacity addition.',
        department: 'Ministry of Energy', state: 'Rajasthan', district: 'Jodhpur', location: 'Jodhpur Solar Park', latitude: 26.2389, longitude: 73.0243,
        projectType: 'Energy', approvedBudget: 20000000000, amountSpent: 14500000000, physicalProgress: 48, expectedProgress: 65,
        startDate: new Date('2023-03-01'), expectedCompletion: new Date('2025-03-01'), status: 'Delayed',
        riskScore: 72, riskLevel: 'HIGH', vendor: vendors[2]._id, createdBy: officer._id, assignedOfficer: officer._id
      },
      {
        projectId: 'GOV-2024-004', name: 'District Hospital Upgrade', description: 'Comprehensive upgrade of district hospital with new ICU, OPD, and diagnostic facilities.',
        department: 'Ministry of Health', state: 'Tamil Nadu', district: 'Madurai', location: 'Madurai Medical Hub', latitude: 9.9252, longitude: 78.1198,
        projectType: 'Healthcare', approvedBudget: 4500000000, amountSpent: 2800000000, physicalProgress: 67, expectedProgress: 70,
        startDate: new Date('2023-04-15'), expectedCompletion: new Date('2025-04-15'), status: 'In Progress',
        riskScore: 28, riskLevel: 'LOW', vendor: vendors[3]._id, createdBy: officer._id, assignedOfficer: officer._id
      },
      {
        projectId: 'GOV-2024-005', name: 'Rural Road Connectivity (PMGSY)', description: 'Construction of all-weather roads connecting 45 villages in Lucknow district.',
        department: 'PMGSY', state: 'Uttar Pradesh', district: 'Lucknow', location: 'Lucknow Rural', latitude: 26.8467, longitude: 80.9462,
        projectType: 'Road Construction', approvedBudget: 6000000000, amountSpent: 5200000000, physicalProgress: 40, expectedProgress: 55,
        startDate: new Date('2023-02-01'), expectedCompletion: new Date('2024-12-31'), status: 'In Progress',
        riskScore: 65, riskLevel: 'MEDIUM', vendor: vendors[0]._id, createdBy: officer._id, assignedOfficer: officer._id
      },
      {
        projectId: 'GOV-2024-006', name: 'Metro Rail Phase III', description: 'Extension of Delhi Metro Yellow Line with 12 new stations.',
        department: 'DMRC', state: 'Delhi', district: 'New Delhi', location: 'Delhi NCR', latitude: 28.6139, longitude: 77.2090,
        projectType: 'Infrastructure', approvedBudget: 50000000000, amountSpent: 32000000000, physicalProgress: 58, expectedProgress: 65,
        startDate: new Date('2022-06-01'), expectedCompletion: new Date('2025-12-31'), status: 'In Progress',
        riskScore: 45, riskLevel: 'MEDIUM', vendor: vendors[4]._id, createdBy: officer._id, assignedOfficer: officer._id
      },
      {
        projectId: 'GOV-2024-007', name: 'Irrigation Canal Project', description: 'New irrigation canal system for agricultural districts in Punjab.',
        department: 'Water Resources', state: 'Punjab', district: 'Ludhiana', location: 'Ludhiana-Patiala Canal', latitude: 30.9010, longitude: 75.8573,
        projectType: 'Water Supply', approvedBudget: 9000000000, amountSpent: 7800000000, physicalProgress: 35, expectedProgress: 60,
        startDate: new Date('2023-01-01'), expectedCompletion: new Date('2024-12-31'), status: 'Delayed',
        riskScore: 82, riskLevel: 'HIGH', vendor: vendors[3]._id, createdBy: officer._id, assignedOfficer: officer._id
      },
      {
        projectId: 'GOV-2024-008', name: 'School Digital Infrastructure', description: 'Digital classrooms and internet connectivity for 500 government schools.',
        department: 'Education Ministry', state: 'Kerala', district: 'Thiruvananthapuram', location: 'Kerala State', latitude: 8.5241, longitude: 76.9366,
        projectType: 'Education', approvedBudget: 3000000000, amountSpent: 2200000000, physicalProgress: 80, expectedProgress: 75,
        startDate: new Date('2023-07-01'), expectedCompletion: new Date('2025-01-01'), status: 'In Progress',
        riskScore: 18, riskLevel: 'LOW', vendor: vendors[1]._id, createdBy: officer._id, assignedOfficer: officer._id
      },
      {
        projectId: 'GOV-2024-009', name: 'Hooghly Bridge Construction', description: 'New bridge over Hooghly River connecting Kolkata to Howrah.',
        department: 'PWD', state: 'West Bengal', district: 'Kolkata', location: 'Hooghly River', latitude: 22.5726, longitude: 88.3639,
        projectType: 'Infrastructure', approvedBudget: 15000000000, amountSpent: 11000000000, physicalProgress: 42, expectedProgress: 55,
        startDate: new Date('2022-11-01'), expectedCompletion: new Date('2025-06-30'), status: 'In Progress',
        riskScore: 68, riskLevel: 'MEDIUM', vendor: vendors[4]._id, createdBy: officer._id, assignedOfficer: officer._id
      },
      {
        projectId: 'GOV-2024-010', name: 'Affordable Housing Scheme (PMAY)', description: 'Construction of 5000 affordable housing units under PMAY scheme.',
        department: 'PMAY', state: 'Gujarat', district: 'Ahmedabad', location: 'Ahmedabad Urban', latitude: 23.0225, longitude: 72.5714,
        projectType: 'Housing', approvedBudget: 20000000000, amountSpent: 9500000000, physicalProgress: 50, expectedProgress: 50,
        startDate: new Date('2023-01-15'), expectedCompletion: new Date('2025-12-31'), status: 'In Progress',
        riskScore: 32, riskLevel: 'LOW', vendor: vendors[0]._id, createdBy: officer._id, assignedOfficer: officer._id
      },
      {
        projectId: 'GOV-2024-011', name: 'Drinking Water Pipeline', description: 'Main water pipeline from dam to Bhopal city covering 120km.',
        department: 'Jal Shakti', state: 'Madhya Pradesh', district: 'Bhopal', location: 'Bhopal-Dam Corridor', latitude: 23.2599, longitude: 77.4126,
        projectType: 'Water Supply', approvedBudget: 7500000000, amountSpent: 6800000000, physicalProgress: 25, expectedProgress: 55,
        startDate: new Date('2023-03-15'), expectedCompletion: new Date('2024-09-30'), status: 'Delayed',
        riskScore: 85, riskLevel: 'HIGH', vendor: vendors[3]._id, createdBy: officer._id, assignedOfficer: officer._id
      },
      {
        projectId: 'GOV-2024-012', name: 'Industrial Park Development', description: 'IT and manufacturing industrial park with modern infrastructure.',
        department: 'Industries Ministry', state: 'Telangana', district: 'Hyderabad', location: 'Hyderabad IT Corridor', latitude: 17.3850, longitude: 78.4867,
        projectType: 'Infrastructure', approvedBudget: 35000000000, amountSpent: 18000000000, physicalProgress: 55, expectedProgress: 50,
        startDate: new Date('2022-10-01'), expectedCompletion: new Date('2025-10-01'), status: 'In Progress',
        riskScore: 40, riskLevel: 'MEDIUM', vendor: vendors[4]._id, createdBy: officer._id, assignedOfficer: officer._id
      }
    ]);

    // === MILESTONES ===
    console.log('📍 Creating milestones...');
    const milestones = await Milestone.insertMany([
      { project: projects[0]._id, title: 'Land Clearance & Utility Relocation (85 km)', description: 'Right-of-way clearing and HT power line shifting along Nagpur-Wardha stretch.', expectedDate: new Date('2023-08-30'), completionDate: new Date('2023-09-12'), status: 'Completed', progress: 100, remarks: 'Signed off by NHAI Field Engineer' },
      { project: projects[0]._id, title: 'Sub-Base Compaction & Culvert Works', description: 'Earthwork grading and reinforced drainage box culverts across 42 locations.', expectedDate: new Date('2024-02-15'), status: 'Delayed', progress: 45, remarks: 'Aggregate procurement backlog reported' },
      { project: projects[0]._id, title: 'Bituminous Wearing Course & Toll Plaza', description: '4-lane bituminous surfacing and ETC toll gates.', expectedDate: new Date('2024-06-30'), status: 'Pending', progress: 10 },
      { project: projects[4]._id, title: 'Rural Road Earthwork & GSB Layer', description: '30 km granular sub-base compaction across 45 villages.', expectedDate: new Date('2024-05-01'), completionDate: new Date('2024-05-18'), status: 'Completed', progress: 100 },
      { project: projects[4]._id, title: 'Blacktopping & Shoulder Drainage', description: 'PMGSY Bituminous carpeting and village junctions.', expectedDate: new Date('2024-11-30'), status: 'In Progress', progress: 40 },
      { project: projects[9]._id, title: 'Structural Superstructure Towers A–D', description: 'RCC framing completion for 2,800 PMAY dwelling units.', expectedDate: new Date('2025-03-31'), status: 'In Progress', progress: 62 }
    ]);

    // === PAYMENTS ===
    console.log('💳 Creating payments...');
    const payments = await Payment.insertMany([
      { project: projects[0]._id, vendor: vendors[0]._id, amount: 4200000000, date: new Date('2023-10-15'), purpose: 'Mobilization Advance & Corridor Clearance Tranche I', invoiceNumber: 'INV-BI-2023-104', paymentMode: 'RTGS', status: 'Processed', verifiedBy: officer._id },
      { project: projects[0]._id, vendor: vendors[0]._id, amount: 3800000000, date: new Date('2024-02-20'), purpose: 'Earthwork & Culvert RA Bill #4', invoiceNumber: 'INV-BI-2024-018', paymentMode: 'RTGS', status: 'Processed', verifiedBy: officer._id },
      { project: projects[0]._id, vendor: vendors[0]._id, amount: 1500000000, date: new Date('2024-08-05'), purpose: 'Asphalt Batch Plant & Highway Surface Claim RA-5', invoiceNumber: 'INV-BI-2024-071', paymentMode: 'Bank Transfer', status: 'Pending' },
      { project: projects[4]._id, vendor: vendors[0]._id, amount: 3100000000, date: new Date('2024-03-11'), purpose: 'GSB Aggregate Supply & Grading Settlement', invoiceNumber: 'INV-BI-2024-033', paymentMode: 'NEFT', status: 'Approved', verifiedBy: officer._id },
      { project: projects[9]._id, vendor: vendors[0]._id, amount: 4800000000, date: new Date('2024-06-18'), purpose: 'PMAY Towers A-D Structural Steel & Precast Tranche', invoiceNumber: 'INV-BI-2024-059', paymentMode: 'RTGS', status: 'Processed', verifiedBy: officer._id },
      { project: projects[1]._id, vendor: vendors[1]._id, amount: 2400000000, date: new Date('2024-04-12'), purpose: 'HDPE Trunk Main Supply & Pressure Test Tranche', invoiceNumber: 'INV-NCC-2024-012', paymentMode: 'RTGS', status: 'Processed', verifiedBy: officer._id }
    ]);

    // === ANOMALIES ===
    console.log('⚠️  Creating anomalies...');
    const anomalies = await Anomaly.insertMany([
      { project: projects[0]._id, type: 'Cost Overrun', severity: 'HIGH', description: 'Budget utilization at 76% while physical progress is only 31%', riskScore: 87, detectedBy: 'AI', aiConfidence: 0.92, reasons: ['Budget-progress mismatch', 'Significant delay', 'Vendor pattern'], status: 'Confirmed' },
      { project: projects[2]._id, type: 'Progress Discrepancy', severity: 'HIGH', description: 'Spending at 72.5% but progress at only 48%', riskScore: 72, detectedBy: 'AI', aiConfidence: 0.85, reasons: ['Budget-progress mismatch', 'Vendor risk'], status: 'Under Review' },
      { project: projects[4]._id, type: 'Payment Irregularity', severity: 'MEDIUM', description: 'Spending rate significantly higher than progress rate', riskScore: 65, detectedBy: 'AI', aiConfidence: 0.78, reasons: ['High spend rate', 'Slow progress'], status: 'Under Review' },
      { project: projects[6]._id, type: 'Cost Overrun', severity: 'HIGH', description: 'Critical budget overrun — 87% budget used for 35% work', riskScore: 82, detectedBy: 'AI', aiConfidence: 0.90, reasons: ['Severe budget-progress gap', 'Nearing budget exhaustion'], status: 'Confirmed' },
      { project: projects[10]._id, type: 'Cost Overrun', severity: 'HIGH', description: '91% budget utilized with only 25% physical progress', riskScore: 85, detectedBy: 'AI', aiConfidence: 0.95, reasons: ['Critical budget exhaustion', 'Minimal progress', 'Severe delay'], status: 'Confirmed' },
      { project: projects[8]._id, type: 'Timeline Anomaly', severity: 'MEDIUM', description: 'Project behind schedule by approximately 45 days', riskScore: 68, detectedBy: 'AI', aiConfidence: 0.72, reasons: ['Moderate delay', 'Spending ahead of progress'], status: 'Under Review' }
    ]);

    // === INVESTIGATIONS ===
    console.log('🔍 Creating investigations...');
    await Investigation.insertMany([
      { investigationId: 'INV-00001', title: 'Cost Overrun Investigation — NH-44 Highway', description: 'Investigating significant budget overrun on NH-44 extension.', project: projects[0]._id, anomaly: anomalies[0]._id, status: 'Under Review', priority: 'HIGH', createdBy: admin._id, assignedTo: investigator._id, decision: 'Pending', remarks: [{ user: admin._id, text: 'Initial review shows significant discrepancy.', timestamp: new Date('2024-09-10') }, { user: investigator._id, text: 'Requested vendor invoices for last 6 months.', timestamp: new Date('2024-09-11') }], timeline: [{ action: 'Investigation Created', description: 'Case opened based on AI risk analysis', timestamp: new Date('2024-09-10'), user: admin._id }] },
      { investigationId: 'INV-00002', title: 'Vendor Pattern Anomaly — Solar Plant', description: 'Investigating vendor-related anomalies on Solar Power Plant.', project: projects[2]._id, anomaly: anomalies[1]._id, status: 'Evidence Collection', priority: 'HIGH', createdBy: officer._id, assignedTo: investigator._id, decision: 'Pending', remarks: [{ user: officer._id, text: 'Vendor has multiple flagged projects.', timestamp: new Date('2024-09-08') }], timeline: [{ action: 'Investigation Created', description: 'Case opened', timestamp: new Date('2024-09-08'), user: officer._id }] },
      { investigationId: 'INV-00003', title: 'Budget Discrepancy — Irrigation Canal', description: 'Investigating budget overrun on Punjab irrigation canal project.', project: projects[6]._id, anomaly: anomalies[3]._id, status: 'Open', priority: 'MEDIUM', createdBy: admin._id, assignedTo: null, decision: 'Pending', remarks: [], timeline: [{ action: 'Investigation Created', description: 'Case opened', timestamp: new Date('2024-09-06'), user: admin._id }] },
      { investigationId: 'INV-00004', title: 'Progress Report Review — Water Pipeline', description: 'Review of progress reporting accuracy for Bhopal water pipeline.', project: projects[10]._id, anomaly: anomalies[4]._id, status: 'Resolved', priority: 'LOW', createdBy: officer._id, assignedTo: investigator._id, decision: 'Irregularity Confirmed', remarks: [{ user: investigator._id, text: 'After review, found delayed vendor payments causing slowdown.', timestamp: new Date('2024-09-01') }], timeline: [{ action: 'Investigation Created', timestamp: new Date('2024-08-20'), user: officer._id }, { action: 'Resolved', description: 'Corrective action taken', timestamp: new Date('2024-09-01'), user: investigator._id }] }
    ]);

    // === NOTIFICATIONS ===
    console.log('🔔 Creating notifications...');
    await Notification.insertMany([
      { user: admin._id, title: 'High-Risk Alert: NH-44 Highway Extension', message: 'AI risk score increased to 87/100. Budget utilization at 76% with only 31% physical progress.', type: 'anomaly', read: false },
      { user: investigator._id, title: 'Investigation Assigned: INV-00002', message: 'You have been assigned to investigate vendor pattern anomaly on Solar Power Plant.', type: 'investigation', read: false },
      { user: officer._id, title: 'Project Status Updated: Metro Rail Phase III', message: 'Status changed to "Delayed" based on timeline review.', type: 'info', read: true },
      { user: admin._id, title: 'Anomaly Detected: Drinking Water Pipeline', message: 'Critical budget overrun detected. 91% budget utilized with 25% progress.', type: 'anomaly', read: false },
      { user: investigator._id, title: 'Investigation Resolved: INV-00004', message: 'Investigation INV-00004 has been marked as resolved.', type: 'investigation', read: true },
      { user: vendorUser._id, title: 'Compliance Notice: NH-44 Highway Extension', message: 'Milestone progress lag flagged by AI Engine. Submit updated Utilization Certificate and site bill RA-5 evidence.', type: 'warning', read: false },
      { user: vendorUser._id, title: 'Invoice Verified: INV-BI-2024-033', message: '₹310.0 Cr disbursement approved for Rural Road Connectivity (PMGSY).', type: 'success', read: false }
    ]);

    // === AUDIT LOGS ===
    console.log('📋 Creating audit logs...');
    await AuditLog.insertMany([
      { action: 'USER_LOGIN', entity: 'User', entityId: admin._id, entityName: 'Rahul Kumar', user: admin._id, userName: admin.name, userRole: admin.role, description: 'Admin Rahul Kumar signed in successfully', ipAddress: '192.168.1.10', createdAt: new Date() },
      { action: 'PROJECT_CREATED', entity: 'Project', entityId: projects[0]._id, entityName: 'NH-44 Highway Extension', user: officer._id, userName: officer.name, userRole: officer.role, description: 'Created project GOV-2024-001 (NH-44 Highway Extension)', ipAddress: '192.168.1.20', createdAt: new Date(Date.now() - 86400000) },
      { action: 'AI_ANALYSIS', entity: 'Project', entityId: projects[0]._id, entityName: 'NH-44 Highway Extension', user: admin._id, userName: admin.name, userRole: admin.role, description: 'AI risk analysis completed for NH-44 Highway Extension (Score: 87/100)', ipAddress: '127.0.0.1', createdAt: new Date(Date.now() - 172800000) },
      { action: 'INVESTIGATION_CREATED', entity: 'Investigation', entityName: 'INV-00001', user: admin._id, userName: admin.name, userRole: admin.role, description: 'Opened investigation INV-00001 for NH-44 Highway Extension', ipAddress: '192.168.1.10', createdAt: new Date(Date.now() - 259200000) },
    ]);

    console.log('');
    console.log('═══════════════════════════════════════════');
    console.log('  ✅ GovInsight AI — Database Seeded!');
    console.log('═══════════════════════════════════════════');
    console.log(`  Users:          ${users.length}`);
    console.log(`  Vendors:        ${vendors.length}`);
    console.log(`  Projects:       ${projects.length}`);
    console.log(`  Milestones:     ${milestones.length}`);
    console.log(`  Payments:       ${payments.length}`);
    console.log(`  Anomalies:      ${anomalies.length}`);
    console.log(`  Investigations: 4`);
    console.log(`  Notifications:  7`);
    console.log(`  Audit Logs:     4`);
    console.log('═══════════════════════════════════════════');
    console.log('');
    console.log('  Demo Accounts (password: password123):');
    console.log('  • Admin:        admin@govinsight.in');
    console.log('  • Officer:      officer@govinsight.in');
    console.log('  • Investigator: investigator@govinsight.in');
    console.log('  • Auditor:      auditor@govinsight.in');
    console.log('  • Vendor:       vendor@govinsight.in');
    console.log('  • Public:       public@govinsight.in');
    console.log('');

  } catch (error) {
    console.error('❌ Seed failed:', error.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

seed();
