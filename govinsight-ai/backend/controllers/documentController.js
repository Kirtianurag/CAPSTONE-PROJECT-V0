const mongoose = require('mongoose');
const Document = require('../models/Document');
const Project = require('../models/Project');
const Payment = require('../models/Payment');
const Investigation = require('../models/Investigation');
const Evidence = require('../models/Evidence');
const User = require('../models/User');
const Notification = require('../models/Notification');
const multer = require('multer');
const path = require('path');
const { analyzeDocument } = require('../services/aiService');
const { createAuditLog } = require('../services/auditService');
const { notifyRoleStakeholders, getVendorUserIds, getProjectStakeholderIds } = require('../services/notificationService');
const { resolveVendorRecord } = require('./projectController');
const { syncProjectContractMetrics } = require('../services/contractSyncService');

const CATEGORY_TO_DOCTYPE = {
  sanction_order: 'Project Report',
  boq: 'Project Report',
  uc: 'Completion Certificate',
  bill: 'Bill',
  invoice: 'Invoice',
  inspection: 'Progress Report',
  vendor_report: 'Vendor Document'
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});

const upload = multer({ storage, limits: { fileSize: 25 * 1024 * 1024 }, fileFilter: (req, file, cb) => {
  const allowed = ['.pdf', '.png', '.jpg', '.jpeg', '.doc', '.docx', '.txt'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) cb(null, true);
  else cb(new Error('File type not supported'));
}});

exports.upload = upload.single('file');

exports.uploadDocument = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

    // Resolve target project
    let targetProjectId = req.body.project || req.body.projectId;
    let projectDoc = null;
    if (targetProjectId && mongoose.Types.ObjectId.isValid(targetProjectId)) {
      projectDoc = await Project.findById(targetProjectId);
    }
    if (!projectDoc && targetProjectId) {
      projectDoc = await Project.findOne({ projectId: targetProjectId });
    }
    if (!projectDoc && req.user?.role === 'vendor') {
      const vendorDoc = await resolveVendorRecord(req.user);
      if (vendorDoc) {
        projectDoc = await Project.findOne({ vendor: vendorDoc._id });
      }
    }
    if (!projectDoc && req.user?.role !== 'vendor') {
      projectDoc = await Project.findOne();
    }

    // Resolve user
    let userId = req.user ? req.user._id : null;
    if (!userId) {
      const existingUser = await User.findOne();
      userId = existingUser ? existingUser._id : new mongoose.Types.ObjectId();
    }

    // Perform OCR / AI analysis
    let ocrResult = {};
    try {
      ocrResult = await analyzeDocument(req.file.path, {
        expectedAmount: req.body.expectedAmount,
        expectedVendor: req.body.expectedVendor,
        targetJurisdiction: req.body.jurisdiction || req.body.targetJurisdiction,
        documentCategory: req.body.documentCategory,
        projectId: req.body.projectId || req.body.project
      });
    } catch (e) {
      ocrResult = {
        isValidGovernmentDocument: false,
        documentClassification: "Parse Error",
        validationStatus: "FAILED",
        discrepancyDetected: true,
        discrepancyNotes: ["Error processing document content."]
      };
    }

    let doc = null;
    const claimedAmtNum = Number(req.body.claimedAmount);
    const reportedProgNum = Number(req.body.reportedProgress);
    const mergedExtracted = {
      ...(ocrResult.extractedData || {}),
      isValidGovernmentDocument: Boolean(ocrResult.isValidGovernmentDocument),
      documentCategory: req.body.documentCategory || ocrResult.extractedData?.documentCategory || 'sanction_order',
      documentClassification: ocrResult.documentClassification,
      validationStatus: ocrResult.validationStatus,
      discrepancyDetected: Boolean(ocrResult.discrepancyDetected),
      discrepancyNotes: Array.isArray(ocrResult.discrepancyNotes) ? ocrResult.discrepancyNotes : [],
      ...(Number.isFinite(claimedAmtNum) && claimedAmtNum > 0 ? { claimedAmount: Math.round(claimedAmtNum) } : {}),
      ...(req.body.reportedProgress !== undefined && req.body.reportedProgress !== '' && Number.isFinite(reportedProgNum)
        ? { reportedProgress: Math.max(0, Math.min(100, reportedProgNum)) }
        : {}),
      ...(req.body.invoiceNumber ? { invoiceNumber: String(req.body.invoiceNumber).trim() } : {})
    };

    const resolvedDocType = req.body.documentType
      || CATEGORY_TO_DOCTYPE[req.body.documentCategory]
      || (req.user?.role === 'vendor' ? 'Vendor Document' : (ocrResult.isValidGovernmentDocument ? 'Project Report' : 'Other'));

    try {
      doc = await Document.create({
        project: projectDoc ? projectDoc._id : new mongoose.Types.ObjectId(),
        fileName: req.file.filename,
        originalName: req.file.originalname,
        fileUrl: `/uploads/${req.file.filename}`,
        fileType: path.extname(req.file.originalname).toLowerCase(),
        fileSize: req.file.size,
        documentType: resolvedDocType,
        uploadedBy: userId,
        ocrText: ocrResult.textSnippet || '',
        ocrStatus: ocrResult.status === 'success' ? 'Completed' : 'Processing',
        extractedData: mergedExtracted
      });
    } catch (dbErr) {
      console.warn("Document DB save non-fatal error:", dbErr.message);
    }

    try {
      await createAuditLog({
        req,
        user: req.user || userId,
        action: 'DOCUMENT_UPLOADED',
        entity: 'Document',
        entityId: doc ? doc._id : new mongoose.Types.ObjectId(),
        entityName: req.file.originalname,
        description: `Uploaded ${req.file.originalname}${projectDoc?.projectId ? ` for ${projectDoc.projectId}` : ''} — ${ocrResult.documentClassification || 'Document'} (${ocrResult.validationStatus || 'PROCESSED'})`
      });
    } catch (auditErr) {
      // non-fatal
    }

    const stakeholders = await getProjectStakeholderIds(projectDoc);
    const docActionLink = doc?._id ? `/documents?docId=${doc._id}` : '/documents';
    await notifyRoleStakeholders({
      actor: req.user,
      roles: ocrResult.discrepancyDetected ? ['admin', 'officer', 'auditor', 'investigator'] : ['admin', 'officer', 'auditor'],
      userIds: stakeholders,
      type: ocrResult.discrepancyDetected ? 'warning' : 'document',
      title: `Document Uploaded: ${req.file.originalname}`,
      message: `${req.user?.name || 'User'} (${req.user?.role || 'staff'}) submitted ${ocrResult.documentClassification || 'document'} — ${ocrResult.discrepancyDetected ? 'Discrepancy Flagged by AI OCR' : 'Ready for verification'}.`,
      entityType: 'Document',
      entityId: doc?._id,
      actionLink: docActionLink,
      icon: 'file'
    });

    res.status(200).json({
      success: true,
      data: {
        ...(doc ? doc.toObject() : {}),
        ...ocrResult,
        filename: req.file.originalname
      }
    });
  } catch (error) {
    console.error("uploadDocument error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDocuments = async (req, res) => {
  try {
    const { project, documentType, page = 1, limit = 20 } = req.query;
    const query = {};
    if (project) query.project = project;
    if (documentType) query.documentType = documentType;

    if (req.user?.role === 'vendor') {
      const vendorDoc = await resolveVendorRecord(req.user);
      const vendorProjects = vendorDoc ? await Project.find({ vendor: vendorDoc._id }).select('_id') : [];
      const vendorProjectIds = vendorProjects.map(p => p._id);
      query.$or = [
        { uploadedBy: req.user._id },
        ...(vendorProjectIds.length > 0 ? [{ project: { $in: vendorProjectIds } }] : [])
      ];
    }

    const docs = await Document.find(query)
      .populate('project', 'name projectId')
      .populate('uploadedBy', 'name role')
      .populate('reviewedBy', 'name role')
      .populate('investigation', 'investigationId status priority')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await Document.countDocuments(query);

    res.json({ success: true, data: docs, pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDocument = async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id)
      .populate('project')
      .populate('uploadedBy', 'name role department')
      .populate('reviewedBy', 'name role')
      .populate('investigation', 'investigationId status priority assignedTo');
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });
    res.json({ success: true, data: doc });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

async function escalateDocumentToInvestigation(doc, { actor, req, reason, assignedTo } = {}) {
  if (!doc || mongoose.connection.readyState !== 1) return null;

  if (doc.investigation && mongoose.Types.ObjectId.isValid(doc.investigation)) {
    const existing = await Investigation.findById(doc.investigation);
    if (existing) return existing;
  }

  let projectDoc = doc.project ? await Project.findById(doc.project) : null;
  if (!projectDoc) projectDoc = await Project.findOne();
  if (!projectDoc) return null;

  let investigatorId = assignedTo && mongoose.Types.ObjectId.isValid(assignedTo) ? assignedTo : null;
  if (!investigatorId) {
    const defaultInv = await User.findOne({ role: 'investigator', isActive: { $ne: false } })
      .select('_id')
      .sort('createdAt');
    if (defaultInv) investigatorId = defaultInv._id;
  }

  const uploaderUser = doc.uploadedBy
    ? await User.findById(doc.uploadedBy).select('name role department')
    : null;
  const uploaderLabel = uploaderUser
    ? `${uploaderUser.name} (${uploaderUser.role || 'vendor'}${uploaderUser.department ? ` · ${uploaderUser.department}` : ''})`
    : 'Submitted Account';

  const count = await Investigation.countDocuments();
  const investigationId = `INV-${String(count + 1).padStart(5, '0')}`;
  const docName = doc.originalName || doc.fileName || 'Submitted Document';
  const extData = doc.extractedData || {};
  const claimParts = [];
  if (Number(extData.claimedAmount) > 0) {
    claimParts.push(`Claimed Bill: ₹${(Number(extData.claimedAmount) / 10000000).toFixed(2)} Cr`);
  }
  if (extData.reportedProgress !== undefined && extData.reportedProgress !== null) {
    claimParts.push(`Reported Progress: ${extData.reportedProgress}%`);
  }
  if (extData.sanctionAmount != null) {
    claimParts.push(`OCR Detected Amount: ₹${(Number(extData.sanctionAmount) / 10000000).toFixed(2)} Cr`);
  }
  const claimSummary = claimParts.length > 0 ? ` [${claimParts.join(' · ')}]` : '';
  const finalReason = String(reason || doc.reviewNotes || 'Rejected during officer verification; requires forensic fact-check').trim();

  const actorId = actor?._id && mongoose.Types.ObjectId.isValid(actor._id)
    ? actor._id
    : projectDoc.assignedOfficer || doc.uploadedBy;

  const investigation = await Investigation.create({
    investigationId,
    project: projectDoc._id,
    title: `Rejected Submission Verification — ${docName}`,
    description: `Transferred by ${actor?.name || 'Officer'} (${actor?.role || 'officer'}) to verify authenticity and accuracy of rejected document "${docName}" uploaded by ${uploaderLabel}.${claimSummary} Rejection Reason: ${finalReason}`,
    status: 'Open',
    priority: 'HIGH',
    ...(investigatorId ? { assignedTo: investigatorId } : {}),
    createdBy: actorId,
    timeline: [
      {
        action: 'Investigation Created',
        description: `Transferred rejected document "${docName}" from Officer Review to Investigator`,
        user: actorId
      }
    ]
  });

  const fileExt = String(doc.fileType || path.extname(docName)).toLowerCase();
  const evType = fileExt === '.pdf'
    ? 'Financial Record'
    : ['.jpg', '.jpeg', '.png', '.webp'].includes(fileExt)
    ? 'Photo'
    : 'Document';

  const evidence = await Evidence.create({
    investigation: investigation._id,
    type: evType,
    title: `Disputed Upload: ${docName}`,
    description: `Uploaded by ${uploaderLabel}. Verify document details against site & financial records.${claimSummary} Review Note: ${finalReason}`,
    fileUrl: doc.fileUrl,
    fileName: docName,
    fileSize: doc.fileSize,
    uploadedBy: actorId
  });

  investigation.evidence.push(evidence._id);
  investigation.timeline.push({
    action: 'Evidence attached',
    description: `Attached disputed file "${docName}" for investigator verification`,
    user: actorId
  });
  await investigation.save();

  doc.investigation = investigation._id;
  await doc.save();

  try {
    await createAuditLog({
      req,
      user: actor,
      action: 'DOCUMENT_TRANSFERRED_TO_INVESTIGATOR',
      entity: 'Investigation',
      entityId: investigation._id,
      entityName: investigationId,
      description: `Transferred rejected document "${docName}" (${doc._id}) to Investigator case ${investigationId}`
    });
  } catch {}

  await notifyRoleStakeholders({
    actor,
    roles: ['admin', 'auditor'],
    userIds: [investigatorId, projectDoc.assignedOfficer],
    type: 'investigation',
    title: `Verify Rejected Vendor Document: ${investigationId}`,
    message: `${actor?.name || 'Officer'} rejected "${docName}" and transferred it to Investigation (${investigationId}) to verify whether the submitted information is accurate.`,
    entityType: 'Investigation',
    entityId: investigation._id,
    actionLink: `/investigations/${investigation._id}`,
    icon: 'search'
  });

  return investigation;
}

const VALID_REVIEW_DECISIONS = {
  approved: 'Approved',
  flagged: 'Flagged',
  rejected: 'Rejected'
};

exports.reviewDocument = async (req, res) => {
  try {
    const normalizedDecision = VALID_REVIEW_DECISIONS[String(req.body?.decision || '').trim().toLowerCase()];
    if (!normalizedDecision) {
      return res.status(400).json({ success: false, message: 'Valid decision (Approved, Flagged, Rejected) is required' });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable' });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid document ID' });
    }

    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });
    const wasApprovedBefore = doc.reviewStatus === 'Approved';

    const projectRef = req.body?.projectId || req.body?.project;
    if (projectRef) {
      let matchedProject = null;
      if (mongoose.Types.ObjectId.isValid(projectRef)) {
        matchedProject = await Project.findById(projectRef);
      }
      if (!matchedProject) {
        matchedProject = await Project.findOne({ projectId: String(projectRef).trim() });
      }
      if (matchedProject) doc.project = matchedProject._id;
    }

    doc.reviewStatus = normalizedDecision;
    doc.reviewNotes = String(req.body?.notes || '').trim();
    if (req.user?._id && mongoose.Types.ObjectId.isValid(req.user._id)) {
      doc.reviewedBy = req.user._id;
    }
    doc.reviewedAt = new Date();

    let updatedProject = null;
    let recordedPayment = null;

    if (normalizedDecision === 'Approved' && !wasApprovedBefore && doc.project) {
      const ext = doc.extractedData || {};
      const isBillOrProgressDoc = ['Bill', 'Invoice', 'Completion Certificate', 'Vendor Document', 'Progress Report'].includes(doc.documentType)
        || ['uc', 'bill', 'invoice', 'inspection', 'vendor_report'].includes(ext.documentCategory);

      const rawApprovedAmt = req.body?.approvedAmount !== undefined && req.body?.approvedAmount !== ''
        ? Number(req.body.approvedAmount)
        : (Number(ext.claimedAmount) > 0
          ? Number(ext.claimedAmount)
          : (isBillOrProgressDoc && Number(ext.sanctionAmount) > 0 ? Number(ext.sanctionAmount) : 0));
      const approvedAmount = Number.isFinite(rawApprovedAmt) && rawApprovedAmt > 0 ? Math.round(rawApprovedAmt) : 0;

      const rawProg = req.body?.certifiedProgress !== undefined && req.body?.certifiedProgress !== ''
        ? req.body.certifiedProgress
        : ext.reportedProgress;
      const certifiedProgress = rawProg !== undefined && rawProg !== null && rawProg !== '' && Number.isFinite(Number(rawProg))
        ? Math.max(0, Math.min(100, Number(rawProg)))
        : undefined;

      if (approvedAmount > 0 || certifiedProgress !== undefined) {
        updatedProject = await syncProjectContractMetrics(doc.project, {
          addedAmount: approvedAmount,
          paymentAmount: approvedAmount,
          reportedProgress: certifiedProgress
        });

        if (approvedAmount > 0 && updatedProject?.vendor) {
          recordedPayment = await Payment.create({
            project: updatedProject._id,
            vendor: updatedProject.vendor,
            amount: approvedAmount,
            date: new Date(),
            purpose: `Approved Report / Bill: ${doc.originalName || doc.fileName}`,
            invoiceNumber: ext.invoiceNumber || `DOC-${String(doc._id).slice(-6).toUpperCase()}`,
            paymentMode: 'RTGS',
            status: 'Processed',
            verifiedBy: req.user?._id && mongoose.Types.ObjectId.isValid(req.user._id) ? req.user._id : undefined,
            remarks: doc.reviewNotes || 'Verified & disbursed via Document Approval'
          });
        }

        doc.extractedData = {
          ...ext,
          approvedAmount,
          ...(certifiedProgress !== undefined ? { certifiedProgress } : {}),
          contractSyncedAt: new Date().toISOString()
        };
        doc.markModified('extractedData');
      }
    }

    await doc.save();

    // When rejected by officer (or explicit transfer requested), automatically transfer to Investigator for verification
    let transferredInvestigation = null;
    const uploaderUser = doc.uploadedBy && mongoose.Types.ObjectId.isValid(doc.uploadedBy)
      ? await User.findById(doc.uploadedBy).select('role')
      : null;
    const shouldTransfer = normalizedDecision === 'Rejected' && (
      req.body?.transferToInvestigator === true ||
      (req.body?.transferToInvestigator !== false && uploaderUser?.role === 'vendor')
    );

    if (shouldTransfer || (normalizedDecision === 'Flagged' && req.body?.transferToInvestigator === true)) {
      transferredInvestigation = await escalateDocumentToInvestigation(doc, {
        actor: req.user,
        req,
        reason: doc.reviewNotes || `Document ${normalizedDecision.toLowerCase()} during review — verify authenticity`,
        assignedTo: req.body?.assignedTo
      });
    }

    try {
      await createAuditLog({
        req,
        user: req.user,
        action: 'DOCUMENT_REVIEWED',
        entity: 'Document',
        entityId: doc._id,
        entityName: doc.originalName || doc.fileName,
        description: `Marked "${doc.originalName || doc.fileName}" as ${normalizedDecision}${updatedProject ? ` & synced project contract (spent=₹${(updatedProject.amountSpent / 10000000).toFixed(2)} Cr, progress=${updatedProject.physicalProgress}%)` : ''}${transferredInvestigation ? ` & transferred to ${transferredInvestigation.investigationId}` : ''}${doc.reviewNotes ? `: ${doc.reviewNotes}` : ''}`
      });
    } catch {}

    const populated = await Document.findById(doc._id)
      .populate('project', 'name projectId assignedOfficer vendor approvedBudget amountSpent physicalProgress status riskScore riskLevel')
      .populate('uploadedBy', 'name role')
      .populate('reviewedBy', 'name role')
      .populate('investigation', 'investigationId status priority assignedTo');

    const vendorUsers = await getVendorUserIds(populated?.project?.vendor);
    await notifyRoleStakeholders({
      actor: req.user,
      roles: normalizedDecision === 'Flagged' || normalizedDecision === 'Rejected'
        ? ['admin', 'officer', 'auditor']
        : ['admin', 'auditor'],
      userIds: [doc.uploadedBy, populated?.project?.assignedOfficer, ...vendorUsers],
      type: normalizedDecision === 'Approved' ? 'document' : 'warning',
      title: updatedProject
        ? `Bill Approved & Contract Updated: ${populated?.project?.projectId || doc.originalName}`
        : `Document ${normalizedDecision}: ${doc.originalName || doc.fileName}`,
      message: `${req.user?.name || 'Reviewer'} (${req.user?.role}) marked document as ${normalizedDecision}.${updatedProject ? ` Contract updated: ₹${(updatedProject.amountSpent / 10000000).toFixed(2)} Cr spent (${updatedProject.physicalProgress}% progress).` : ''}${transferredInvestigation ? ` Escalated to Investigation ${transferredInvestigation.investigationId}.` : ''}${doc.reviewNotes ? ` Note: ${doc.reviewNotes}` : ''}`,
      entityType: 'Document',
      entityId: doc._id,
      actionLink: `/documents?docId=${doc._id}`,
      icon: 'file'
    });

    res.json({
      success: true,
      data: populated,
      ...(transferredInvestigation ? { investigation: transferredInvestigation } : {}),
      ...(updatedProject ? {
        projectSummary: {
          _id: updatedProject._id,
          projectId: updatedProject.projectId,
          amountSpent: updatedProject.amountSpent,
          physicalProgress: updatedProject.physicalProgress,
          riskScore: updatedProject.riskScore,
          riskLevel: updatedProject.riskLevel,
          status: updatedProject.status
        }
      } : {}),
      ...(recordedPayment ? { payment: recordedPayment } : {})
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.escalateDocument = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable' });
    }
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid document ID' });
    }

    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });

    if (doc.reviewStatus === 'Pending') {
      doc.reviewStatus = 'Rejected';
    }
    if (req.body?.notes) {
      doc.reviewNotes = String(req.body.notes).trim();
    }
    if (req.user?._id && mongoose.Types.ObjectId.isValid(req.user._id)) {
      doc.reviewedBy = req.user._id;
    }
    doc.reviewedAt = doc.reviewedAt || new Date();
    await doc.save();

    const investigation = await escalateDocumentToInvestigation(doc, {
      actor: req.user,
      req,
      reason: req.body?.notes || doc.reviewNotes,
      assignedTo: req.body?.assignedTo
    });
    if (!investigation) {
      return res.status(400).json({ success: false, message: 'Unable to link document to an investigation project' });
    }

    const populatedDoc = await Document.findById(doc._id)
      .populate('project', 'name projectId')
      .populate('uploadedBy', 'name role')
      .populate('reviewedBy', 'name role')
      .populate('investigation', 'investigationId status priority assignedTo');

    res.status(201).json({
      success: true,
      data: populatedDoc,
      investigation
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
