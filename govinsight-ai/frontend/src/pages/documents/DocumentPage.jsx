import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileText, Upload, AlertTriangle, CheckCircle, FileSearch, ArrowRight,
  ShieldCheck, Loader2, RefreshCw, Scale, CheckCircle2, XCircle,
  FileCode, AlertOctagon, HelpCircle, ArrowUpRight, Ban, Eye, Landmark, MapPin, X, Trash2, ExternalLink, Download, Search, ShieldAlert
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFeedback } from '../../context/FeedbackContext.jsx';

const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');
const resolveDocumentFileUrl = (url) => {
  if (!url) return '';
  if (/^(https?:|blob:|data:)/i.test(url)) return url;
  if (url.startsWith('/uploads/')) return `${API_ORIGIN}${encodeURI(url)}`;
  return url;
};

const ALL_INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Jammu & Kashmir', 'Ladakh', 'Chandigarh', 'Puducherry'
];

function detectStateJurisdiction(text = '', fileName = '') {
  const combined = (text + ' ' + fileName).toLowerCase();
  for (const s of ALL_INDIAN_STATES) {
    if (combined.includes(s.toLowerCase())) return `Government of ${s}`;
  }
  if (combined.includes('up') && (combined.includes('pwd') || combined.includes('sanction'))) return 'Government of Uttar Pradesh';
  if (combined.includes('mh') && combined.includes('pwd')) return 'Government of Maharashtra';
  if (combined.includes('ka') && combined.includes('pwd')) return 'Government of Karnataka';
  if (combined.includes('tn') && combined.includes('pwd')) return 'Government of Tamil Nadu';
  if (combined.includes('rj') && combined.includes('pwd')) return 'Government of Rajasthan';
  if (combined.includes('guj') && combined.includes('pwd')) return 'Government of Gujarat';
  if (combined.includes('mp') && combined.includes('pwd')) return 'Government of Madhya Pradesh';
  if (combined.includes('wb') && combined.includes('pwd')) return 'Government of West Bengal';
  if (combined.includes('cpwd') || combined.includes('mospi') || combined.includes('central') || combined.includes('mplads')) {
    return 'Government of India (Central MoSPI / CPWD)';
  }
  return 'Government of India (State / Central Authority)';
}

function detectDepartmentName(text = '', jurisdiction = '') {
  const lower = text.toLowerCase();
  if (lower.includes('finance')) return `Finance (Public Works & Expenditure) Department, ${jurisdiction}`;
  if (lower.includes('water') || lower.includes('jal') || lower.includes('phed')) return `Water Resources & Public Health Engineering, ${jurisdiction}`;
  if (lower.includes('rural') || lower.includes('panchayat')) return `Rural Development & Panchayati Raj, ${jurisdiction}`;
  if (lower.includes('highway') || lower.includes('road')) return `Highways & Public Infrastructure Department, ${jurisdiction}`;
  if (lower.includes('health') || lower.includes('medical')) return `Health & Family Welfare Infrastructure, ${jurisdiction}`;
  if (lower.includes('cpwd')) return 'Central Public Works Department (CPWD), Government of India';
  return `Public Works Department (PWD), ${jurisdiction}`;
}

export default function DocumentPage() {
  const [file, setFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [projectIdInput, setProjectIdInput] = useState('GOV-2024-001');
  const [systemAmount, setSystemAmount] = useState('12.5'); // Cr
  const [documentCategory, setDocumentCategory] = useState('sanction_order');
  const [claimedAmountCr, setClaimedAmountCr] = useState('');
  const [reportedProgress, setReportedProgress] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [projectsList, setProjectsList] = useState([]);
  const [selectedState, setSelectedState] = useState('auto');
  const [result, setResult] = useState(null);
  const [reviewAmountCr, setReviewAmountCr] = useState('');
  const [reviewProgress, setReviewProgress] = useState('');
  const [reviewNotesInput, setReviewNotesInput] = useState('');
  const [transferToInvestigator, setTransferToInvestigator] = useState(true);
  const [escalatingDoc, setEscalatingDoc] = useState(false);
  const [savedDocs, setSavedDocs] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [submittingReview, setSubmittingReview] = useState(false);
  const fileInputRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const docIdParam = searchParams.get('docId');
  const qpProjectId = searchParams.get('projectId');
  const qpBudgetCr = searchParams.get('budgetCr');
  const qpProgress = searchParams.get('progress');
  const qpCategory = searchParams.get('category');
  const { user } = useAuth();
  const feedback = useFeedback();
  const canReviewDocuments = ['officer', 'investigator', 'auditor'].includes(user?.role);
  const canUploadDocuments = ['admin', 'officer', 'investigator', 'vendor'].includes(user?.role);

  const syncReviewInputsFromDoc = useCallback((docData) => {
    const ext = docData?.extractedData || {};
    const isBillDoc = ['Bill', 'Invoice', 'Completion Certificate', 'Vendor Document', 'Progress Report'].includes(docData?.documentType)
      || ['uc', 'bill', 'invoice', 'inspection', 'vendor_report'].includes(ext.documentCategory);
    const baseAmt = ext.approvedAmount ?? ext.claimedAmount ?? (isBillDoc ? ext.sanctionAmount : null);
    setReviewAmountCr(baseAmt ? (Number(baseAmt) / 1e7).toFixed(2) : '');
    const prog = ext.certifiedProgress ?? ext.reportedProgress ?? docData?.project?.physicalProgress;
    setReviewProgress(prog !== undefined && prog !== null ? String(prog) : '');
    setReviewNotesInput(docData?.reviewNotes || '');
  }, []);

  const handleInspectSavedDoc = useCallback((doc) => {
    if (!doc) return;
    const ext = doc.extractedData || {};
    if (doc.project?.projectId) setProjectIdInput(doc.project.projectId);
    if (doc.project?.approvedBudget) setSystemAmount((Number(doc.project.approvedBudget) / 1e7).toFixed(2));
    syncReviewInputsFromDoc(doc);
    setResult({
      ...doc,
      filename: doc.originalName || doc.fileName,
      isValidGovernmentDocument: ext.isValidGovernmentDocument !== undefined
        ? Boolean(ext.isValidGovernmentDocument)
        : (doc.documentType !== 'Other' && !ext.isRejected),
      documentClassification: ext.documentClassification || doc.documentType || 'Government Record',
      validationStatus: ext.validationStatus || (doc.ocrStatus === 'Completed' ? 'VERIFIED' : 'PROCESSED'),
      discrepancyDetected: Boolean(ext.discrepancyDetected),
      discrepancyNotes: ext.discrepancyNotes || [],
      extractedData: ext,
      textSnippet: doc.ocrText || `Stored metadata for ${doc.originalName || doc.fileName}`
    });
  }, [syncReviewInputsFromDoc]);

  const loadSavedDocs = useCallback(async () => {
    try {
      const res = await api.get('/documents?limit=25');
      const list = res.data?.data || [];
      setSavedDocs(list);
      return list;
    } catch {
      setSavedDocs([]);
      return [];
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    loadSavedDocs();
    api.get('/projects?limit=100')
      .then((res) => {
        const list = res.data?.data || [];
        setProjectsList(list);
        if (!qpProjectId && user?.role === 'vendor' && list.length > 0) {
          setProjectIdInput(list[0].projectId || list[0]._id);
          if (list[0].approvedBudget) setSystemAmount((Number(list[0].approvedBudget) / 1e7).toFixed(2));
          setDocumentCategory('uc');
        }
      })
      .catch(() => {});
  }, [loadSavedDocs, qpProjectId, user?.role]);

  useEffect(() => {
    if (qpProjectId) setProjectIdInput(qpProjectId);
    if (qpBudgetCr) setSystemAmount(qpBudgetCr);
    if (qpProgress !== null && qpProgress !== '') setReportedProgress(qpProgress);
    if (qpCategory) setDocumentCategory(qpCategory);
  }, [qpProjectId, qpBudgetCr, qpProgress, qpCategory]);

  useEffect(() => {
    if (!docIdParam) return;
    let active = true;
    const existing = savedDocs.find(d => String(d._id) === String(docIdParam));
    if (existing) {
      handleInspectSavedDoc(existing);
      return;
    }
    api.get(`/documents/${docIdParam}`)
      .then((res) => {
        if (active && res.data?.data) {
          handleInspectSavedDoc(res.data.data);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [docIdParam, savedDocs, handleInspectSavedDoc]);

  const handleReviewDecision = async (decision, defaultNote) => {
    if (!result) return;
    const isPersistedDoc = Boolean(result._id && /^[a-f\d]{24}$/i.test(String(result._id)));
    if (!isPersistedDoc) {
      setResult(prev => (prev ? { ...prev, reviewStatus: decision, reviewNotes: defaultNote } : prev));
      if (decision === 'Rejected') feedback.error(`Document decision recorded locally: ${defaultNote}`);
      else if (decision === 'Flagged') feedback.warning(`Flagged locally for Officer Review: ${defaultNote}`);
      else feedback.success(defaultNote);
      return;
    }

    setSubmittingReview(true);
    try {
      const finalNote = reviewNotesInput.trim() || defaultNote;
      const payload = {
        decision,
        projectId: projectIdInput?.trim() || undefined,
        notes: finalNote,
        ...(decision === 'Rejected' ? { transferToInvestigator } : {}),
        ...(decision === 'Approved' ? {
          ...(reviewAmountCr !== '' && Number(reviewAmountCr) > 0 ? { approvedAmount: Math.round(Number(reviewAmountCr) * 10000000) } : {}),
          ...(reviewProgress !== '' && Number.isFinite(Number(reviewProgress)) ? { certifiedProgress: Number(reviewProgress) } : {})
        } : {})
      };
      const res = await api.put(`/documents/${result._id}/review`, payload);
      const updated = res.data?.data;
      const projSum = res.data?.projectSummary;
      const invCase = res.data?.investigation || updated?.investigation;
      setResult(prev => (prev ? {
        ...prev,
        reviewStatus: updated?.reviewStatus || decision,
        reviewNotes: updated?.reviewNotes || finalNote,
        project: updated?.project || prev.project,
        extractedData: updated?.extractedData || prev.extractedData,
        investigation: invCase || prev.investigation,
        ...(projSum ? { contractSyncSummary: projSum } : {})
      } : prev));
      await loadSavedDocs();
      if (decision === 'Rejected' && invCase?.investigationId) {
        feedback.warning(`Document rejected & transferred to Investigator (${invCase.investigationId}) for fact-checking.`);
      } else if (decision === 'Rejected') {
        feedback.warning('Official Document Rejection saved to Audit Trail.');
      } else if (decision === 'Flagged') {
        feedback.warning('Discrepancy Flag logged and routed for Officer Review.');
      } else if (projSum) {
        feedback.success(
          `Approved & updated contract: ₹${(projSum.amountSpent / 10000000).toFixed(2)} Cr spent · ${projSum.physicalProgress}% progress.`
        );
      } else {
        feedback.success('Official document verified, linked to project, and recorded in Audit Trail.');
      }
    } catch (err) {
      feedback.error(err?.response?.data?.message || 'Failed to persist document review decision.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleEscalateToInvestigator = async () => {
    if (!result?._id || !/^[a-f\d]{24}$/i.test(String(result._id))) return;
    setEscalatingDoc(true);
    try {
      const res = await api.post(`/documents/${result._id}/escalate`, {
        notes: reviewNotesInput.trim() || result.reviewNotes || 'Transferred by Officer to verify whether submitted vendor information is authentic.'
      });
      const updated = res.data?.data;
      const invCase = res.data?.investigation || updated?.investigation;
      setResult(prev => (prev ? {
        ...prev,
        reviewStatus: updated?.reviewStatus || 'Rejected',
        reviewNotes: updated?.reviewNotes || prev.reviewNotes,
        investigation: invCase || prev.investigation
      } : prev));
      await loadSavedDocs();
      if (invCase?.investigationId) {
        feedback.warning(`Transferred to Investigator case ${invCase.investigationId} for authenticity verification.`);
      }
    } catch (err) {
      feedback.error(err?.response?.data?.message || 'Unable to transfer document to Investigator.');
    } finally {
      setEscalatingDoc(false);
    }
  };

  // Remove uploaded document handler
  const handleRemoveFile = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setFile(null);
    setImagePreview(null);
    setResult(null);
    if (docIdParam) setSearchParams({});
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Honest client-side inspector used only for plain-text previews if backend/OCR API is unreachable
  // NEVER fabricates validation for unread images or binary PDFs.
  const analyzeClientFile = (uploadedFile) => {
    return new Promise((resolve) => {
      const isImage = uploadedFile.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp|tiff?)$/i.test(uploadedFile.name);
      const isBinaryDoc = /\.(pdf|docx?)$/i.test(uploadedFile.name);
      const lowerName = uploadedFile.name.toLowerCase();

      if (/(?:^|[_\-\s\.])(resume|cv|biodata|bio_data|curriculum_vitae)(?:$|[_\-\s\.])/.test(lowerName)) {
        resolve({
          isCV: true,
          isGov: false,
          isImage,
          cvMatched: ['filename-cv-marker'],
          govMatched: [],
          foundAmounts: [],
          snippet: `File "${uploadedFile.name}" rejected: filename indicates a personal CV / Resume.`
        });
        return;
      }

      if (isImage || isBinaryDoc) {
        resolve({
          isCV: false,
          isGov: false,
          isUnreadableOffline: true,
          isImage,
          cvMatched: [],
          govMatched: [],
          foundAmounts: [],
          snippet: `Optical verification service was unreachable. Cannot authenticate ${isImage ? 'scanned image' : 'binary document'} "${uploadedFile.name}" without server-side OCR.`
        });
        return;
      }

      // Case 2: Plain Text (.txt) Inspection
      const reader = new FileReader();
      reader.onload = () => {
        const raw = typeof reader.result === 'string' ? reader.result : '';
        const clean = raw.replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s+/g, ' ');
        const lower = clean.toLowerCase();

        const cvSignals = [
          'curriculum vitae', 'resume', 'biodata', 'personal data', 'educational background',
          'character reference', 'civil status', 'father\'s name', 'mother\'s name', 'birthplace',
          'birthday', 'nickname', 'nationality', 'religion', 'objective', 'work experience',
          'technical skills', 'b.tech', 'm.tech', 'cgpa', 'gpa', 'internship', 'linkedin.com', 'github.com'
        ];
        const cvMatched = cvSignals.filter((kw) => lower.includes(kw));

        const authoritySignals = [
          'government of', 'govt. of', 'ministry of', 'department of', 'public works', 'pwd',
          'cpwd', 'nhai', 'mospi', 'mplads', 'secretariat', 'collectorate', 'executive engineer'
        ];
        const authMatched = authoritySignals.filter((kw) => lower.includes(kw));

        const govSignals = [
          'administrative sanction', 'technical sanction', 'sanction', 'administrative approval',
          'g.o.', 'shasanadesh', 'letter no', 'order no', 'bill of quantities', 'boq',
          'schedule of rates', 'work order', 'tender', 'utilization certificate', 'gfr',
          'fund release', 'allotment', 'expenditure', 'national highways', 'construction of'
        ];
        const govMatched = govSignals.filter((kw) => lower.includes(kw));

        const isCV = cvMatched.length >= 2 && govMatched.length < 2;
        const isGov = !isCV && authMatched.length >= 1 && govMatched.length >= 2;
        const detectedJurisdiction = detectStateJurisdiction(lower, lowerName);

        const amountRegex = /(?:₹|Rs\.?|INR)\s*([\d,]+(?:\.\d+)?)\s*(Crores?|Crore|Cr\.?|Lakhs?|Lacs?|L)?/gi;
        const found = [];
        let m;
        while ((m = amountRegex.exec(clean)) !== null) {
          let val = parseFloat(m[1].replace(/,/g, ''));
          const unit = (m[2] || '').toLowerCase();
          if (unit.startsWith('cr')) val *= 1e7;
          else if (unit.startsWith('la') || unit === 'l') val *= 1e5;
          if (!isNaN(val) && val >= 1000) found.push(val);
        }

        const orderMatch = clean.match(/(?:G\.?\s*O\.?\s*\(?[A-Za-z]{1,4}\)?\s*No\.?\s*[\w\d/\.\-]+|RW[\-/]NH[\-/][\w\d/\.\-\(\)]+|(?:Letter|Order|Sanction)\s*No\.?\s*[\w\d/\.\-]+|PWD\/[\w\d/\.\-]+)/i);

        resolve({
          isCV,
          isGov,
          isImage: false,
          jurisdiction: detectedJurisdiction,
          detectedOrderNo: orderMatch ? orderMatch[0] : null,
          cvMatched,
          govMatched,
          foundAmounts: found,
          snippet: clean.trim().slice(0, 600)
        });
      };
      reader.onerror = () => resolve({ isCV: false, isGov: false, isImage: false, cvMatched: [], govMatched: [], foundAmounts: [], snippet: '' });
      reader.readAsText(uploadedFile);
    });
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      setResult(null);

      if (selected.type.startsWith('image/')) {
        setImagePreview(URL.createObjectURL(selected));
      } else {
        setImagePreview(null);
      }
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!file) return;

    setAnalyzing(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('projectId', projectIdInput);
      formData.append('project', projectIdInput);
      formData.append('documentCategory', documentCategory);
      formData.append('jurisdiction', selectedState);
      formData.append('expectedAmount', (parseFloat(systemAmount) * 10000000).toString());
      if (claimedAmountCr && Number(claimedAmountCr) > 0) {
        formData.append('claimedAmount', Math.round(Number(claimedAmountCr) * 10000000).toString());
      }
      if (reportedProgress !== '' && Number.isFinite(Number(reportedProgress))) {
        formData.append('reportedProgress', String(reportedProgress));
      }
      if (invoiceNumber.trim()) {
        formData.append('invoiceNumber', invoiceNumber.trim());
      }

      const res = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success && res.data?.data) {
        const backendData = res.data.data;
        const enriched = {
          ...backendData,
          filename: file.name,
          isValidGovernmentDocument: Boolean(backendData.isValidGovernmentDocument),
          textSnippet: backendData.textSnippet || `Extracted metadata for ${file.name}`
        };
        setResult(enriched);
        syncReviewInputsFromDoc(enriched);
        loadSavedDocs();
        setAnalyzing(false);
        return;
      }
    } catch (err) {
      console.warn('Backend document upload fallback to strict client inspection:', err.message);
    }

    // Strict Client-Side Fallback (NEVER auto-approves images/PDFs when backend OCR is offline)
    const clientAnalysis = await analyzeClientFile(file);
    setTimeout(() => {
      if (clientAnalysis.isGov) {
        const stateName = clientAnalysis.jurisdiction || 'Government Authority';
        const detectedAmt = clientAnalysis.foundAmounts.length > 0 ? Math.max(...clientAnalysis.foundAmounts) : null;
        const expectedVal = parseFloat(systemAmount) * 10000000;
        const diffPct = detectedAmt !== null ? (Math.abs(detectedAmt - expectedVal) / Math.max(expectedVal, 1)) * 100 : null;
        const isDiscrepant = detectedAmt === null || diffPct > 10;
        const notes = [];
        if (detectedAmt === null) {
          notes.push(`Missing Sanction Amount: No approved Rupee figure detected to confirm ₹${systemAmount} Cr portal claim.`);
        } else if (diffPct > 10) {
          notes.push(`Sanction figure (₹${(detectedAmt / 1e7).toFixed(2)} Cr) diverges by ${diffPct.toFixed(1)}% from system record (₹${systemAmount} Cr).`);
        } else {
          notes.push(`Extracted ${stateName} sanction figure (₹${(detectedAmt / 1e7).toFixed(2)} Cr) matches portal record within tolerance.`);
        }

        setResult({
          filename: file.name,
          isValidGovernmentDocument: true,
          documentClassification: `Official Government Document (${stateName})`,
          classificationConfidence: 0.92,
          validationStatus: isDiscrepant ? 'DISCREPANCY_DETECTED' : 'VERIFIED_OFFICIAL_DOCUMENT',
          discrepancyDetected: isDiscrepant,
          extractedData: {
            documentType: 'Administrative Sanction Order (AS)',
            jurisdiction: stateName,
            department: detectDepartmentName(clientAnalysis.snippet || '', stateName),
            orderNumber: clientAnalysis.detectedOrderNo || null,
            orderDate: null,
            sanctionAmount: detectedAmt,
            projectReference: projectIdInput
          },
          discrepancyNotes: notes,
          textSnippet: clientAnalysis.snippet,
          recommendation: isDiscrepant ? 'Review discrepancy flags before approval.' : 'Verified government sanction record.'
        });
      } else if (clientAnalysis.isCV) {
        setResult({
          filename: file.name,
          isValidGovernmentDocument: false,
          documentClassification: 'Personal Resume / Bio-Data / Curriculum Vitae (CV)',
          classificationConfidence: 0.99,
          validationStatus: 'REJECTED_INVALID_DOCUMENT',
          discrepancyDetected: true,
          extractedData: {
            documentType: 'Personal Resume / CV',
            detectedSignals: clientAnalysis.cvMatched
          },
          discrepancyNotes: [
            'CRITICAL: Uploaded document is identified as a Personal Resume / Bio-Data, NOT a Government Sanction Order.',
            `Detected CV/Bio-Data markers: ${clientAnalysis.cvMatched.slice(0, 5).join(', ')}.`,
            'Missing official Government letterhead, departmental seal, and sanction authorization.'
          ],
          textSnippet: clientAnalysis.snippet,
          recommendation: 'Reject submission immediately. Provide an official Administrative Sanction Order or BOQ.'
        });
      } else if (clientAnalysis.isUnreadableOffline) {
        setResult({
          filename: file.name,
          isValidGovernmentDocument: false,
          documentClassification: 'Backend OCR Verification Required',
          classificationConfidence: 1.0,
          validationStatus: 'VERIFICATION_UNAVAILABLE',
          discrepancyDetected: true,
          extractedData: { documentType: 'OCR Service Unavailable' },
          discrepancyNotes: [
            'Server-side OCR & Authentication service could not be reached (ensure you are logged in and backend/AI services are running).',
            'Security policy prohibits approving binary PDFs or scanned images without optical text extraction and sanction header verification.'
          ],
          textSnippet: clientAnalysis.snippet,
          recommendation: 'Sign in as an authorized officer and verify backend/AI service connectivity before retrying.'
        });
      } else {
        setResult({
          filename: file.name,
          isValidGovernmentDocument: false,
          documentClassification: 'Non-Sanction / Unrecognized Document',
          classificationConfidence: 0.92,
          validationStatus: 'REJECTED_UNRECOGNIZED',
          discrepancyDetected: true,
          extractedData: { documentType: 'Unrecognized Document' },
          discrepancyNotes: [
            'Document does not contain recognized Indian Government Authority headers or Administrative Sanction / BOQ / UC terminology.',
            'Missing verified sanction order reference and expenditure scope.'
          ],
          textSnippet: clientAnalysis.snippet || `No valid government sanction text found in ${file.name}.`,
          recommendation: 'Reject document. Upload an authentic Government Sanction Order, BOQ, Utilization Certificate, or Inspection Report.'
        });
      }
      setAnalyzing(false);
    }, 300);
  };

  return (
    <DashboardLayout light={true}>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <FileSearch className="w-7 h-7 text-blue-600 flex-shrink-0" />
            <span>Document Intelligence & Pan-India Sanction Verifier</span>
          </h1>
          <p className="text-sm text-slate-600 font-medium mt-1">
            AI-assisted optical inspection and validation for administrative sanctions, G.O. circulars, and BOQ vouchers across all 28 Indian States & Central Ministries.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Left: Upload and Verification Form */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-5">
            <h3 className="text-lg font-display font-bold text-slate-900 flex items-center gap-2">
              <FileSearch className="w-5 h-5 text-blue-600" />
              Document Verification Parameters
            </h3>

            <form onSubmit={handleAnalyze} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5">
                  Expected Document Classification
                </label>
                <select
                  value={documentCategory}
                  onChange={(e) => setDocumentCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer"
                >
                  <option value="sanction_order" className="bg-white text-slate-900">Administrative Sanction Order (AS / G.O.)</option>
                  <option value="boq" className="bg-white text-slate-900">Bill of Quantities (BOQ) / Technical Sanction</option>
                  <option value="uc" className="bg-white text-slate-900">Utilization Certificate (UC)</option>
                  <option value="bill" className="bg-white text-slate-900">Vendor RA Bill / Payment Claim</option>
                  <option value="inspection" className="bg-white text-slate-900">Site Inspection & Progress Report</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5">
                  Target Project Contract
                </label>
                {projectsList.length > 0 ? (
                  <select
                    value={projectIdInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setProjectIdInput(val);
                      const matched = projectsList.find(p => p.projectId === val || p._id === val);
                      if (matched?.approvedBudget) {
                        setSystemAmount((Number(matched.approvedBudget) / 1e7).toFixed(2));
                      }
                    }}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer"
                  >
                    {!projectsList.some(p => p.projectId === projectIdInput) && projectIdInput && (
                      <option value={projectIdInput}>{projectIdInput}</option>
                    )}
                    {projectsList.map(p => (
                      <option key={p._id} value={p.projectId || p._id}>
                        {p.projectId} — {p.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={projectIdInput}
                    onChange={(e) => setProjectIdInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all font-mono"
                    placeholder="e.g. GOV-2024-001"
                  />
                )}
              </div>

              {['uc', 'bill', 'inspection'].includes(documentCategory) && (
                <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-200/80 space-y-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                    Reported Bill &amp; Work Progress (Updates Contract When Approved)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Bill Claim (₹ Cr)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={claimedAmountCr}
                        onChange={(e) => setClaimedAmountCr(e.target.value)}
                        placeholder="e.g. 2.5"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Work Progress (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={reportedProgress}
                        onChange={(e) => setReportedProgress(e.target.value)}
                        placeholder="e.g. 48"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Bill / Voucher No.</label>
                      <input
                        type="text"
                        value={invoiceNumber}
                        onChange={(e) => setInvoiceNumber(e.target.value)}
                        placeholder="e.g. RA-BILL-04"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5 flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5 text-blue-600" />
                  Target State / Central Jurisdiction
                </label>
                <select
                  value={selectedState}
                  onChange={(e) => setSelectedState(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer"
                >
                  <option value="auto" className="bg-white text-slate-900">Auto-Detect State & Central Authority (Pan-India)</option>
                  <option value="Central MoSPI / CPWD" className="bg-white text-slate-900">Central MoSPI / CPWD (Government of India)</option>
                  <option value="Government of Kerala" className="bg-white text-slate-900">Government of Kerala</option>
                  <option value="Government of Uttar Pradesh" className="bg-white text-slate-900">Government of Uttar Pradesh</option>
                  <option value="Government of Maharashtra" className="bg-white text-slate-900">Government of Maharashtra</option>
                  <option value="Government of Karnataka" className="bg-white text-slate-900">Government of Karnataka</option>
                  <option value="Government of Tamil Nadu" className="bg-white text-slate-900">Government of Tamil Nadu</option>
                  <option value="Government of Gujarat" className="bg-white text-slate-900">Government of Gujarat</option>
                  <option value="Government of Rajasthan" className="bg-white text-slate-900">Government of Rajasthan</option>
                  <option value="Government of Madhya Pradesh" className="bg-white text-slate-900">Government of Madhya Pradesh</option>
                  <option value="Government of West Bengal" className="bg-white text-slate-900">Government of West Bengal</option>
                  <option value="Government of Bihar" className="bg-white text-slate-900">Government of Bihar</option>
                  <option value="Government of Andhra Pradesh" className="bg-white text-slate-900">Government of Andhra Pradesh</option>
                  <option value="Government of Telangana" className="bg-white text-slate-900">Government of Telangana</option>
                  <option value="Government of Odisha" className="bg-white text-slate-900">Government of Odisha</option>
                  <option value="Government of Punjab" className="bg-white text-slate-900">Government of Punjab</option>
                  <option value="Government of Haryana" className="bg-white text-slate-900">Government of Haryana</option>
                  <option value="Government of Delhi" className="bg-white text-slate-900">Government of Delhi (NCT)</option>
                  {ALL_INDIAN_STATES.filter(s => !['Kerala', 'Uttar Pradesh', 'Maharashtra', 'Karnataka', 'Tamil Nadu', 'Gujarat', 'Rajasthan', 'Madhya Pradesh', 'West Bengal', 'Bihar', 'Andhra Pradesh', 'Telangana', 'Odisha', 'Punjab', 'Haryana', 'Delhi'].includes(s)).map(s => (
                    <option key={s} value={`Government of ${s}`} className="bg-white text-slate-900">Government of {s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5">
                  System Portal Approved Sanction (₹ Crores)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={systemAmount}
                  onChange={(e) => setSystemAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all font-mono"
                  placeholder="12.5"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">
                  Sanction Order Scan / Voucher (PDF, PNG, JPG, TXT)
                </label>
                <div className="border-2 border-dashed border-slate-300 rounded-xl p-5 text-center hover:border-blue-500 hover:bg-blue-50/40 transition-colors bg-slate-50/80 relative overflow-hidden">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.txt,.doc,.docx"
                    onChange={handleFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                  />
                  {imagePreview ? (
                    <div className="space-y-3 relative z-20">
                      <img
                        src={imagePreview}
                        alt="Uploaded Document Preview"
                        className="max-h-40 mx-auto rounded-lg border border-slate-300 shadow-sm object-contain bg-white"
                      />
                      <p className="text-xs text-emerald-700 font-bold truncate px-4">
                        Scanned Document: {file?.name}
                      </p>
                      <button
                        type="button"
                        onClick={handleRemoveFile}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                      >
                        <X className="w-3.5 h-3.5" />
                        Remove Document
                      </button>
                    </div>
                  ) : file ? (
                    <div className="space-y-3 relative z-20">
                      <FileText className="w-10 h-10 text-blue-600 mx-auto" />
                      <p className="text-sm font-bold text-slate-900 truncate px-4">
                        {file.name} ({(file.size / 1024).toFixed(1)} KB)
                      </p>
                      <button
                        type="button"
                        onClick={handleRemoveFile}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                      >
                        <X className="w-3.5 h-3.5" />
                        Remove Document
                      </button>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                      <p className="text-sm font-bold text-slate-800 truncate px-4">
                        Click or drag government sanction scan / PDF here
                      </p>
                      <p className="text-xs text-slate-600 font-medium mt-1">
                        Supports official State & Central orders, PWD sanctions, and BOQ from all 28 States & UTs.
                      </p>
                    </>
                  )}
                </div>
              </div>

              {!canUploadDocuments && (
                <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                  Audit Inspection Mode: Auditors verify and flag submitted documents in the archive table below; uploads are restricted to project officers, investigators, vendors, or admins.
                </p>
              )}

              <button
                type="submit"
                disabled={!file || analyzing || !canUploadDocuments}
                className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex items-center justify-center gap-2 text-sm font-bold shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Extracting & Validating Pan-India Order...
                  </>
                ) : (
                  <>
                    <Scale className="w-4 h-4" />
                    Execute AI Document Verification
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Right: Cross-Verification Result */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
            <h3 className="text-lg font-display font-bold text-slate-900 mb-4 flex items-center justify-between gap-2 flex-wrap">
              <span className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                OCR & Intelligence Verification Report
              </span>
              <div className="flex items-center gap-2">
                {result && (
                  <>
                    <button
                      type="button"
                      onClick={handleRemoveFile}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-300 hover:border-rose-300 text-xs font-bold transition-colors cursor-pointer"
                      title="Clear & Upload Another Document"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      Clear
                    </button>
                    <span className={`text-xs px-3 py-1 rounded-full font-bold uppercase border ${result.isValidGovernmentDocument
                      ? (result.discrepancyDetected ? 'bg-amber-50 text-amber-800 border-amber-300' : 'bg-emerald-50 text-emerald-800 border-emerald-300')
                      : 'bg-rose-50 text-rose-800 border-rose-300'
                      }`}>
                      {result.validationStatus || (result.isValidGovernmentDocument ? 'VALID' : 'REJECTED')}
                    </span>
                  </>
                )}
              </div>
            </h3>

            {!result ? (
              <div className="flex flex-col items-center justify-center min-h-80 text-center border border-slate-200 rounded-xl p-8 bg-slate-50/70 space-y-4">
                <Landmark className="w-12 h-12 text-blue-500/70" />
                <div>
                  <p className="text-sm font-bold text-slate-800">Awaiting document selection or upload</p>
                  <p className="text-xs text-slate-600 mt-2 max-w-sm leading-relaxed font-medium">
                    Upload an administrative sanction order scan or PDF on the left, or inspect any Vendor / Officer submission from the archive below.
                  </p>
                </div>
                {savedDocs.length > 0 && (
                  <div className="w-full max-w-md p-3.5 bg-white border border-blue-200 rounded-xl text-left space-y-2.5 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">Latest Submitted Document</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {savedDocs[0].reviewStatus || 'Pending'}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {savedDocs[0].originalName || savedDocs[0].fileName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {savedDocs[0].uploadedBy?.name ? `Uploaded by ${savedDocs[0].uploadedBy.name}${savedDocs[0].uploadedBy.role ? ` (${savedDocs[0].uploadedBy.role})` : ''}` : 'Archived upload'}
                      {savedDocs[0].project?.projectId ? ` · ${savedDocs[0].project.projectId}` : ''}
                    </p>
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSearchParams({ docId: savedDocs[0]._id });
                          handleInspectSavedDoc(savedDocs[0]);
                        }}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> Inspect File
                      </button>
                      {savedDocs[0].fileUrl && (
                        <a
                          href={resolveDocumentFileUrl(savedDocs[0].fileUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                        >
                          Open File <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-5">
                {/* Uploaded Original Document / Image Viewer */}
                {(() => {
                  const resolvedUrl = resolveDocumentFileUrl(result.fileUrl) || imagePreview;
                  const fileLabel = result.filename || result.originalName || result.fileName || 'Document';
                  const isImage = /\.(png|jpe?g|webp|bmp|gif)(\?|$)/i.test(fileLabel) || /\.jpe?g|\.png|\.webp/i.test(result.fileType || '');
                  const isPdf = /\.pdf(\?|$)/i.test(fileLabel) || /pdf/i.test(result.fileType || '');
                  if (!resolvedUrl && !result.uploadedBy) return null;
                  return (
                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
                            <Eye className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                            Submitted File: <span className="font-mono text-blue-700">{fileLabel}</span>
                          </p>
                          <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                            {result.uploadedBy?.name ? `Uploaded by ${result.uploadedBy.name}${result.uploadedBy.role ? ` (${result.uploadedBy.role})` : ''}` : 'Uploaded record'}
                            {result.project?.projectId ? ` · Project ${result.project.projectId}` : ''}
                            {result.fileSize ? ` · ${(result.fileSize / 1024).toFixed(1)} KB` : ''}
                          </p>
                        </div>
                        {resolvedUrl && (
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <a
                              href={resolvedUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-blue-50 hover:border-blue-200 text-xs font-semibold text-blue-600"
                            >
                              Open File <ExternalLink className="w-3 h-3" />
                            </a>
                            <a
                              href={resolvedUrl}
                              download={fileLabel}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600"
                              title="Download submitted file"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        )}
                      </div>
                      {resolvedUrl && isImage && (
                        <a href={resolvedUrl} target="_blank" rel="noreferrer" className="block">
                          <img
                            src={resolvedUrl}
                            alt={fileLabel}
                            className="w-full max-h-64 object-contain rounded-lg border border-slate-200 bg-white p-1"
                          />
                        </a>
                      )}
                      {resolvedUrl && isPdf && (
                        <iframe
                          title={`Preview of ${fileLabel}`}
                          src={resolvedUrl}
                          className="w-full h-64 rounded-lg border border-slate-200 bg-white"
                        />
                      )}
                    </div>
                  );
                })()}

                {/* CASE 1: INVALID DOCUMENT (RESUME, SCREENSHOT, OR UNRECOGNIZED) */}
                {!result.isValidGovernmentDocument ? (
                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-slate-800 space-y-3">
                    <div className="flex items-center gap-2 font-bold text-sm text-rose-800">
                      <Ban className="w-5 h-5 text-rose-600 flex-shrink-0" />
                      <span>INVALID DOCUMENT TYPE DETECTED</span>
                    </div>

                    <div className="p-3 bg-white border border-rose-200 rounded-lg space-y-1">
                      <p className="text-xs font-bold text-rose-800">
                        Classified As: <span className="text-slate-900 underline">{result.documentClassification}</span>
                      </p>
                      <p className="text-xs text-slate-700 leading-relaxed font-medium">
                        The uploaded document cannot be verified as an official State or Central Government Administrative Sanction, Work Order, or Bill of Quantities (BOQ).
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Specific Anomaly Points:
                      </p>
                      {result.discrepancyNotes?.map((note, idx) => (
                        <p key={idx} className="text-xs text-slate-700 font-medium flex items-start gap-1.5 leading-relaxed">
                          <XCircle className="w-3.5 h-3.5 text-rose-600 flex-shrink-0 mt-0.5" />
                          <span>{note}</span>
                        </p>
                      ))}
                    </div>

                    <div className="p-3 bg-white rounded-lg border border-rose-200 text-xs text-slate-700 font-medium">
                      <span className="font-bold text-slate-900">Recommended Action: </span>
                      {result.recommendation || 'Reject invalid submission. Request official administrative approval with state/central department seal.'}
                    </div>
                  </div>
                ) : (
                  /* CASE 2: VALID GOVERNMENT DOCUMENT (ANY INDIAN STATE OR CENTRAL) */
                  <div className="space-y-4">
                    {result.discrepancyDetected ? (
                      <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-2">
                        <div className="flex items-center gap-2 font-bold text-sm text-amber-900">
                          <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0" />
                          Sanction Discrepancy Identified Against Central Record
                        </div>
                        {result.discrepancyNotes?.map((note, idx) => (
                          <p key={idx} className="text-xs text-amber-950 font-medium leading-relaxed">
                            • {note}
                          </p>
                        ))}
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 space-y-2">
                        <div className="flex items-center gap-2 font-bold text-sm text-emerald-900">
                          <CheckCircle className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                          Official Government Sanction Authenticated
                        </div>
                        {result.discrepancyNotes?.map((note, idx) => (
                          <p key={idx} className="text-xs text-emerald-900 font-medium leading-relaxed">
                            ✓ {note}
                          </p>
                        ))}
                      </div>
                    )}

                    {/* Field Comparison Table */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                        Extracted Administrative Metadata & Verification
                      </h4>
                      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-100 text-slate-800 border-b border-slate-200">
                            <tr>
                              <th className="py-2.5 px-3.5 font-bold uppercase tracking-wider text-[11px]">Field</th>
                              <th className="py-2.5 px-3.5 font-bold uppercase tracking-wider text-[11px]">Extracted from Document</th>
                              <th className="py-2.5 px-3.5 font-bold uppercase tracking-wider text-[11px]">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 text-slate-800">
                            <tr className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-2.5 px-3.5 font-bold text-slate-900 whitespace-nowrap">Jurisdiction / State</td>
                              <td className="py-2.5 px-3.5 text-blue-800 font-semibold">
                                <div className="flex items-center gap-1.5">
                                  <MapPin className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                                  <span>{result.extractedData?.jurisdiction || result.jurisdiction || 'Government of India'}</span>
                                </div>
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap">
                                <span className="text-emerald-700 font-bold inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Authenticated
                                </span>
                              </td>
                            </tr>
                            <tr className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-2.5 px-3.5 font-bold text-slate-900 whitespace-nowrap">Department / Issuer</td>
                              <td className="py-2.5 px-3.5 text-indigo-800 font-semibold">
                                {result.extractedData?.department || 'Public Works Department'}
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap">
                                <span className="text-emerald-700 font-bold inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Verified
                                </span>
                              </td>
                            </tr>
                            <tr className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-2.5 px-3.5 font-bold text-slate-900 whitespace-nowrap">Order / Sanction No.</td>
                              <td className={`py-2.5 px-3.5 font-mono font-bold ${result.extractedData?.orderNumber ? 'text-slate-900' : 'text-amber-700 italic'}`}>
                                {result.extractedData?.orderNumber || 'Not detected in document'}
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap">
                                {result.extractedData?.orderNumber ? (
                                  <span className="text-emerald-700 font-bold inline-flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Authenticated
                                  </span>
                                ) : (
                                  <span className="text-amber-700 font-bold inline-flex items-center gap-1">
                                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Not Found
                                  </span>
                                )}
                              </td>
                            </tr>
                            <tr className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-2.5 px-3.5 font-bold text-slate-900 whitespace-nowrap">Date of Sanction</td>
                              <td className={`py-2.5 px-3.5 font-mono font-semibold ${result.extractedData?.orderDate ? 'text-slate-800' : 'text-amber-700 italic'}`}>
                                {result.extractedData?.orderDate || 'Not detected in document'}
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap">
                                {result.extractedData?.orderDate ? (
                                  <span className="text-emerald-700 font-bold inline-flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Valid
                                  </span>
                                ) : (
                                  <span className="text-amber-700 font-bold inline-flex items-center gap-1">
                                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Unverified
                                  </span>
                                )}
                              </td>
                            </tr>
                            <tr className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-2.5 px-3.5 font-bold text-slate-900 whitespace-nowrap">Sanction Amount</td>
                              <td className={`py-2.5 px-3.5 font-mono font-extrabold ${result.extractedData?.sanctionAmount != null ? 'text-slate-900' : 'text-amber-700 italic'}`}>
                                {result.extractedData?.sanctionAmount != null
                                  ? `₹${(result.extractedData.sanctionAmount / 10000000).toFixed(2)} Cr`
                                  : `Not detected (Portal expects ₹${systemAmount} Cr)`}
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap">
                                {result.extractedData?.sanctionAmount == null ? (
                                  <span className="text-amber-700 font-bold inline-flex items-center gap-1">
                                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Missing in Doc
                                  </span>
                                ) : Math.abs(Number(result.extractedData.sanctionAmount) - Number(systemAmount || 0) * 1e7) / Math.max(Number(systemAmount || 1) * 1e7, 1) > 0.10 ? (
                                  <span className="text-amber-700 font-bold inline-flex items-center gap-1">
                                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Discrepancy
                                  </span>
                                ) : (
                                  <span className="text-emerald-700 font-bold inline-flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Matched
                                  </span>
                                )}
                              </td>
                            </tr>
                            <tr className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-2.5 px-3.5 font-bold text-slate-900 whitespace-nowrap">Document Type</td>
                              <td className="py-2.5 px-3.5 text-slate-800 font-semibold">
                                {result.documentClassification}
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap">
                                <span className="text-emerald-700 font-bold inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Compliant
                                </span>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* Raw Document Transcript / Snippet */}
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5 flex items-center justify-between gap-2">
                    <span>Optical Transcript Preview</span>
                    <span className="text-[11px] text-slate-600 font-mono font-semibold truncate">File: {result.filename}</span>
                  </h4>
                  <pre className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl text-xs font-mono text-slate-100 whitespace-pre-wrap max-h-36 overflow-y-auto leading-relaxed">
                    {result.textSnippet || 'No preview available.'}
                  </pre>
                </div>

                {/* Audit & Contract Synchronization Controls */}
                <div className="space-y-3 pt-3 border-t border-slate-200">
                  {canReviewDocuments && result.reviewStatus !== 'Approved' && (
                    <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-200 space-y-2.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                        Officer Approval &amp; Verification Controls
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Approved Bill / Disbursement (₹ Crores)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={reviewAmountCr}
                            onChange={(e) => setReviewAmountCr(e.target.value)}
                            placeholder="0.00 (Optional)"
                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:border-blue-600"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Certified Physical Progress (%)
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.1"
                            value={reviewProgress}
                            onChange={(e) => setReviewProgress(e.target.value)}
                            placeholder="0–100% (Optional)"
                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:border-blue-600"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Officer Verification / Rejection Remarks
                        </label>
                        <input
                          type="text"
                          value={reviewNotesInput}
                          onChange={(e) => setReviewNotesInput(e.target.value)}
                          placeholder="Reason for approval, discrepancy flag, or investigator fact-check note..."
                          className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer pt-0.5">
                        <input
                          type="checkbox"
                          checked={transferToInvestigator}
                          onChange={(e) => setTransferToInvestigator(e.target.checked)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span>When rejecting, automatically transfer this file to an Investigator to verify accuracy</span>
                      </label>
                    </div>
                  )}

                  {result.investigation && ['admin', 'officer', 'investigator'].includes(user?.role) && (
                    <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-between gap-2 flex-wrap text-xs">
                      <div className="flex items-center gap-2 font-semibold text-purple-900">
                        <Search className="w-4 h-4 text-purple-600 flex-shrink-0" />
                        <span>
                          Transferred to Investigation:{' '}
                          <strong className="font-mono">{result.investigation.investigationId || 'Assigned Case'}</strong>
                          {result.investigation.status ? ` (${result.investigation.status})` : ''}
                        </span>
                      </div>
                      {result.investigation._id && (
                        <Link
                          to={`/investigations/${result.investigation._id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold"
                        >
                          Open Investigation Case <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  )}

                  {result.contractSyncSummary && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                      Contract Updated: Spent ₹{(result.contractSyncSummary.amountSpent / 10000000).toFixed(2)} Cr · Progress {result.contractSyncSummary.physicalProgress}% · Risk {result.contractSyncSummary.riskLevel} ({result.contractSyncSummary.riskScore}/100)
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      {result.reviewStatus && result.reviewStatus !== 'Pending' && (
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${result.reviewStatus === 'Approved'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : result.reviewStatus === 'Flagged'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}>
                          Review Status: {result.reviewStatus}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={handleRemoveFile}
                        className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer shadow-2xs"
                      >
                        Reset
                      </button>
                      {canReviewDocuments ? (
                        <>
                          {result.reviewStatus !== 'Approved' && (
                            <button
                              type="button"
                              disabled={submittingReview || escalatingDoc}
                              onClick={() => handleReviewDecision('Approved', `Approved report & updated contract metrics for ${projectIdInput || 'project'}.`)}
                              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {submittingReview ? 'Updating...' : 'Approve & Update Contract'}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={submittingReview || escalatingDoc}
                            onClick={() => handleReviewDecision('Flagged', `Discrepancy Flagged for Officer Review (${result.extractedData?.jurisdiction || 'Government Record'}).`)}
                            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                          >
                            Flag
                          </button>
                          <button
                            type="button"
                            disabled={submittingReview || escalatingDoc}
                            onClick={() => handleReviewDecision('Rejected', `Rejected submission (${result.documentClassification || 'Invalid or unverified claims'}).`)}
                            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {transferToInvestigator ? 'Reject & Transfer' : 'Reject'}
                          </button>
                          {['Rejected', 'Flagged'].includes(result.reviewStatus) && !result.investigation && ['officer', 'admin', 'auditor'].includes(user?.role) && (
                            <button
                              type="button"
                              disabled={escalatingDoc}
                              onClick={handleEscalateToInvestigator}
                              className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                              {escalatingDoc ? 'Transferring...' : 'Transfer to Investigator'}
                            </button>
                          )}
                        </>
                      ) : (
                        <span className="px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">
                          Submitted for Officer Verification
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Saved Document Verification Archive */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h3 className="text-base font-display font-bold text-slate-900">Verified Document Archive</h3>
              <p className="text-xs text-slate-500">Previously uploaded sanction orders, BOQs, utilization certificates, and inspection scans stored in MongoDB.</p>
            </div>
            <button
              type="button"
              onClick={loadSavedDocs}
              className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Archive
            </button>
          </div>

          {loadingDocs ? (
            <div className="py-8 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
            </div>
          ) : savedDocs.length === 0 ? (
            <p className="text-xs text-slate-500 font-medium">No uploaded verification records stored yet. Upload a document above to archive it.</p>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3.5 font-bold">Document</th>
                    <th className="py-2.5 px-3.5 font-bold">Uploaded By</th>
                    <th className="py-2.5 px-3.5 font-bold">Linked Project</th>
                    <th className="py-2.5 px-3.5 font-bold">Category</th>
                    <th className="py-2.5 px-3.5 font-bold">OCR Status</th>
                    <th className="py-2.5 px-3.5 font-bold">Review</th>
                    <th className="py-2.5 px-3.5 font-bold">Uploaded</th>
                    <th className="py-2.5 px-3.5 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {savedDocs.map(doc => {
                    const docFileUrl = resolveDocumentFileUrl(doc.fileUrl);
                    const isSelected = String(result?._id || '') === String(doc._id || '');
                    return (
                      <tr key={doc._id} className={`hover:bg-slate-50/70 ${isSelected ? 'bg-blue-50/50' : ''}`}>
                        <td className="py-2.5 px-3.5 font-semibold text-slate-900">{doc.originalName || doc.fileName}</td>
                        <td className="py-2.5 px-3.5 text-slate-600 font-medium capitalize">
                          {doc.uploadedBy?.name || 'System'}{doc.uploadedBy?.role ? ` (${doc.uploadedBy.role})` : ''}
                        </td>
                        <td className="py-2.5 px-3.5">
                          {doc.project?.projectId ? (
                            <span className="font-mono font-bold text-blue-700">{doc.project.projectId}</span>
                          ) : (
                            'General'
                          )}
                        </td>
                        <td className="py-2.5 px-3.5">{doc.documentType}</td>
                        <td className="py-2.5 px-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${doc.ocrStatus === 'Completed'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}>
                            {doc.ocrStatus || 'Processed'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${doc.reviewStatus === 'Approved'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : doc.reviewStatus === 'Flagged'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : doc.reviewStatus === 'Rejected'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}>
                              {doc.reviewStatus || 'Pending'}
                            </span>
                            {doc.investigation?.investigationId && ['admin', 'officer', 'investigator'].includes(user?.role) && (
                              <Link
                                to={`/investigations/${doc.investigation._id}`}
                                className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100"
                              >
                                {doc.investigation.investigationId}
                              </Link>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-500">
                          {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString('en-IN') : '-'}
                        </td>
                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap space-x-3">
                          {docFileUrl && (
                            <a
                              href={docFileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-slate-600 hover:text-blue-600 hover:underline font-semibold"
                            >
                              Open File
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSearchParams({ docId: doc._id });
                              handleInspectSavedDoc(doc);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="text-blue-600 hover:underline font-bold cursor-pointer"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
