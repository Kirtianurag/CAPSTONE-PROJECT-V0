import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bell, Check, CheckCheck, AlertTriangle, Info, Shield,
  FileText, Search, IndianRupee, Building2, CheckCircle2, RefreshCw, ArrowUpRight
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

const demoNotifications = [
  { _id: '1', title: 'High-Risk Alert: NH-44 Highway Extension', message: 'AI risk score increased to 87/100. Budget utilization at 76% with only 31% physical progress.', type: 'anomaly', read: false, createdAt: '2024-09-12T10:30:00Z' },
  { _id: '2', title: 'Investigation Assigned: INV-00002', message: 'You have been assigned to investigate vendor pattern anomaly on Solar Power Plant.', type: 'investigation', read: false, createdAt: '2024-09-11T14:00:00Z' },
  { _id: '3', title: 'Project Status Updated: Metro Rail Phase III', message: 'Status changed from "In Progress" to "Delayed" by Officer.', type: 'project', read: true, createdAt: '2024-09-10T09:15:00Z' },
  { _id: '4', title: 'New Document Uploaded', message: 'Site inspection report uploaded for Irrigation Canal Project.', type: 'document', read: true, createdAt: '2024-09-09T16:45:00Z' },
  { _id: '5', title: 'Anomaly Detected: Drinking Water Pipeline', message: 'Critical budget overrun detected. 91% budget utilized with 25% progress.', type: 'anomaly', read: false, createdAt: '2024-09-08T11:00:00Z' },
  { _id: '6', title: 'Investigation Resolved: INV-00004', message: 'Investigation INV-00004 has been marked as resolved.', type: 'investigation', read: true, createdAt: '2024-09-05T13:30:00Z' },
];

const typeIcon = {
  anomaly: AlertTriangle,
  alert: AlertTriangle,
  warning: AlertTriangle,
  investigation: Search,
  project: FileText,
  document: FileText,
  payment: IndianRupee,
  vendor: Building2,
  success: CheckCircle2,
  system: Shield,
  info: Info
};

const typeColor = {
  anomaly: 'text-rose-600 bg-rose-50 border border-rose-100',
  alert: 'text-rose-600 bg-rose-50 border border-rose-100',
  warning: 'text-amber-600 bg-amber-50 border border-amber-100',
  investigation: 'text-amber-600 bg-amber-50 border border-amber-100',
  project: 'text-blue-600 bg-blue-50 border border-blue-100',
  document: 'text-purple-600 bg-purple-50 border border-purple-100',
  payment: 'text-emerald-600 bg-emerald-50 border border-emerald-100',
  vendor: 'text-indigo-600 bg-indigo-50 border border-indigo-100',
  success: 'text-emerald-600 bg-emerald-50 border border-emerald-100',
  system: 'text-slate-600 bg-slate-100 border border-slate-200',
  info: 'text-cyan-600 bg-cyan-50 border border-cyan-100'
};

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');

  const loadNotifs = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await api.get('/notifications');
      setNotifications(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch {
      if (!silent) setNotifications(prev => (prev.length ? prev : demoNotifications));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadNotifs();
    const interval = setInterval(() => loadNotifs(true), 15000);
    const onFocus = () => loadNotifs(true);
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadNotifs]);

  const markRead = async (id) => {
    try { await api.put(`/notifications/${id}/read`); }
    catch {}
    setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
    window.dispatchEvent(new Event('notifications:updated'));
  };

  const markAllRead = async () => {
    try { await api.put('/notifications/read-all'); }
    catch {}
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    window.dispatchEvent(new Event('notifications:updated'));
  };

  const filtered = filter === 'all'
    ? notifications
    : filter === 'unread'
    ? notifications.filter(n => !n.read)
    : filter === 'anomaly'
    ? notifications.filter(n => ['anomaly', 'alert', 'warning'].includes(n.type))
    : notifications.filter(n => n.type === filter);
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <DashboardLayout light={true}>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight">Notifications</h1>
              {unreadCount > 0 && (
                <span className="bg-blue-50 text-blue-700 text-xs px-2.5 py-0.5 rounded-full border border-blue-200 font-bold">
                  {unreadCount} Unread
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 font-medium">
              Cross-role activity feed covering project actions, payments, document reviews, alerts, and investigations.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => loadNotifs()}
              disabled={refreshing}
              className="px-3 py-2 bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
            </button>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="px-3.5 py-2 bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold shadow-2xs flex items-center gap-2 transition-colors cursor-pointer"
              >
                <CheckCheck className="w-4 h-4 text-blue-600" /> Mark All Read
              </button>
            )}
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 flex-wrap">
          {[
            ['all', 'All'],
            ['unread', 'Unread'],
            ['anomaly', 'Alerts & Anomalies'],
            ['investigation', 'Investigations'],
            ['project', 'Projects'],
            ['payment', 'Payments'],
            ['document', 'Documents'],
            ['vendor', 'Vendors'],
          ].map(([v, l]) => (
            <button
              key={v}
              onClick={() => setFilter(v)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filter === v
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        {/* Notifications List */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center shadow-xs">
            <Bell className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900">No Notifications Found</h3>
            <p className="text-xs text-slate-500 mt-1">You are all caught up on cross-role alerts, reviews, and project milestones.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((n, i) => {
              const Icon = typeIcon[n.type] || Info;
              return (
                <motion.div
                  key={n._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className={`relative overflow-hidden rounded-2xl border border-slate-200 p-5 flex items-start gap-4 transition-all duration-200 shadow-sm hover:shadow-md ${
                    !n.read ? 'bg-blue-50/30 pl-6' : 'bg-white'
                  }`}
                >
                  {!n.read && (
                    <span className="absolute left-0 top-0 bottom-0 w-1.5 bg-blue-600" aria-hidden="true" />
                  )}
                  <div className={`w-10 h-10 mt-0.5 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm ${typeColor[n.type] || typeColor.info}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className={`text-sm font-bold ${n.read ? 'text-slate-700' : 'text-slate-900'}`}>
                        {n.title}
                      </p>
                      {(n.actorName || n.actorRole) && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200 capitalize">
                          {n.actorName || 'System'}{n.actorRole ? ` · ${n.actorRole}` : ''}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed font-normal">
                      {n.message}
                    </p>
                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                      <p className="text-[11px] text-slate-400 font-medium">
                        {new Date(n.createdAt).toLocaleString('en-IN', {
                          day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                        })}
                      </p>
                      {typeof n.actionLink === 'string' && n.actionLink.startsWith('/') && (
                        <Link
                          to={n.actionLink}
                          onClick={() => { if (!n.read) markRead(n._id); }}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700 hover:underline"
                        >
                          Open Record <ArrowUpRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                  {!n.read && (
                    <button
                      onClick={() => markRead(n._id)}
                      className="text-slate-400 hover:text-blue-600 transition-colors flex-shrink-0 p-1 hover:bg-slate-100 rounded-lg cursor-pointer"
                      title="Mark as read"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
