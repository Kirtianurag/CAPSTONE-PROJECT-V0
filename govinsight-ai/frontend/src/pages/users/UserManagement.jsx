import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, Shield, User, CheckCircle2, Ban } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';
import { useFeedback } from '../../context/FeedbackContext.jsx';

const demoUsers = [
  { _id: '1', name: 'Rahul Kumar', email: 'admin@govinsight.in', role: 'admin', department: 'IT Administration', isActive: true, createdAt: '2024-01-15' },
  { _id: '2', name: 'Suresh Patel', email: 'officer@govinsight.in', role: 'officer', department: 'NHAI', isActive: true, createdAt: '2024-02-20' },
  { _id: '3', name: 'Priya Sharma', email: 'investigator@govinsight.in', role: 'investigator', department: 'CBI', isActive: true, createdAt: '2024-03-10' },
  { _id: '4', name: 'Amit Verma', email: 'auditor@govinsight.in', role: 'auditor', department: 'CAG', isActive: true, createdAt: '2024-04-05' },
  { _id: '5', name: 'Public User', email: 'public@govinsight.in', role: 'public', department: 'General', isActive: true, createdAt: '2024-05-01' }
];

const roleColor = {
  admin: 'bg-blue-50 text-blue-700 border-blue-200',
  officer: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  investigator: 'bg-amber-50 text-amber-800 border-amber-200',
  auditor: 'bg-purple-50 text-purple-700 border-purple-200',
  vendor: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  public: 'bg-slate-100 text-slate-700 border-slate-200'
};

export default function UserManagement() {
  const feedback = useFeedback();
  const [users, setUsers] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '', email: '', password: '', role: 'officer', department: '', vendor: '', registrationNumber: ''
  });

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    try {
      const [usersRes, vendorsRes] = await Promise.allSettled([
        api.get('/auth/users'),
        api.get('/vendors?limit=100')
      ]);
      if (usersRes.status === 'fulfilled') setUsers(usersRes.value.data?.data || []);
      else setUsers(demoUsers);
      if (vendorsRes.status === 'fulfilled') setVendors(vendorsRes.value.data?.data || []);
    } catch {
      setUsers(demoUsers);
    } finally {
      setLoading(false);
    }
  };

  const createUser = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: newUser.name,
        email: newUser.email,
        password: newUser.password,
        role: newUser.role,
        department: newUser.department,
        ...(newUser.role === 'vendor' ? {
          vendor: newUser.vendor || undefined,
          companyName: !newUser.vendor ? newUser.department : undefined,
          registrationNumber: !newUser.vendor && newUser.registrationNumber.trim() ? newUser.registrationNumber.trim() : undefined
        } : {})
      };
      await api.post('/auth/users', payload);
      setShowCreate(false);
      setNewUser({ name: '', email: '', password: '', role: 'officer', department: '', vendor: '', registrationNumber: '' });
      feedback.success('User account created.');
      loadUsers();
    } catch (err) {
      feedback.error(err.response?.data?.message || 'Failed to create user');
    }
  };

  const handleVendorLinkChange = async (targetUser, nextVendorId) => {
    try {
      const res = await api.put(`/auth/users/${targetUser._id}`, { vendor: nextVendorId || null });
      const updated = res.data?.data;
      setUsers(prev => prev.map(u => (u._id === targetUser._id ? { ...u, vendor: updated?.vendor || null, department: updated?.department || u.department } : u)));
      feedback.success(updated?.vendor?.name ? `Linked account to ${updated.vendor.name}.` : 'Unlinked vendor firm.');
    } catch (err) {
      feedback.error(err.response?.data?.message || 'Failed to update vendor company link');
    }
  };

  const handleRoleChange = async (targetUser, nextRole) => {
    try {
      await api.put(`/auth/users/${targetUser._id}`, { role: nextRole });
      setUsers(prev => prev.map(u => (u._id === targetUser._id ? { ...u, role: nextRole } : u)));
      feedback.success(`Updated role to ${nextRole}.`);
    } catch (err) {
      feedback.error(err.response?.data?.message || 'Failed to update user role');
    }
  };

  const handleToggleActive = async (targetUser) => {
    const nextState = !targetUser.isActive;
    try {
      await api.put(`/auth/users/${targetUser._id}`, { isActive: nextState });
      setUsers(prev => prev.map(u => (u._id === targetUser._id ? { ...u, isActive: nextState } : u)));
      feedback.info(`Account ${nextState ? 'activated' : 'deactivated'}.`);
    } catch (err) {
      feedback.error(err.response?.data?.message || 'Failed to toggle user status');
    }
  };

  const handleDeleteUser = async (targetUser) => {
    const ok = await feedback.confirm({
      title: 'Delete User Account',
      message: `Delete user "${targetUser.name}" (${targetUser.email})? This action cannot be undone.`,
      confirmText: 'Delete User',
      tone: 'danger'
    });
    if (!ok) return;
    try {
      await api.delete(`/auth/users/${targetUser._id}`);
      setUsers(prev => prev.filter(u => u._id !== targetUser._id));
      feedback.success(`Removed user ${targetUser.email}.`);
    } catch (err) {
      feedback.error(err.response?.data?.message || 'Failed to delete user');
    }
  };

  return (
    <DashboardLayout light={true}>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight">User Management</h1>
            <p className="text-sm text-slate-600 font-medium mt-1">Manage platform accounts, RBAC roles, and access status.</p>
          </div>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl flex items-center gap-2 text-xs w-fit shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add User
          </button>
        </div>

        {/* Create form */}
        {showCreate && (
          <motion.form initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} onSubmit={createUser} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
            <h3 className="text-base font-display font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-600" /> Create New User Account
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Name</label>
                <input value={newUser.name} onChange={e => setNewUser(p => ({ ...p, name: e.target.value }))} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600" required />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                <input type="email" value={newUser.email} onChange={e => setNewUser(p => ({ ...p, email: e.target.value }))} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600" required />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
                <input type="password" value={newUser.password} onChange={e => setNewUser(p => ({ ...p, password: e.target.value }))} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600" required minLength={6} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Role</label>
                <select value={newUser.role} onChange={e => setNewUser(p => ({ ...p, role: e.target.value, vendor: '' }))} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600">
                  <option value="officer">Officer</option>
                  <option value="investigator">Investigator</option>
                  <option value="auditor">Auditor</option>
                  <option value="vendor">Vendor / Contractor</option>
                  <option value="admin">Admin</option>
                  <option value="public">Public</option>
                </select>
              </div>
              {newUser.role === 'vendor' ? (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Registered Contractor Company</label>
                    <select
                      value={newUser.vendor}
                      onChange={e => {
                        const chosen = vendors.find(v => v._id === e.target.value);
                        setNewUser(p => ({ ...p, vendor: e.target.value, department: chosen ? chosen.name : p.department }));
                      }}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                    >
                      <option value="">Register New Firm Below...</option>
                      {vendors.map(v => (
                        <option key={v._id} value={v._id} disabled={Boolean(v.blacklisted)}>
                          {v.name} ({v.registrationNumber}){v.blacklisted ? ' — Blacklisted' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  {!newUser.vendor && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">New Company Legal Name</label>
                        <input
                          value={newUser.department}
                          onChange={e => setNewUser(p => ({ ...p, department: e.target.value }))}
                          placeholder="e.g. Apex Civil Works Pvt Ltd"
                          required
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Registration No. (Optional)</label>
                        <input
                          value={newUser.registrationNumber}
                          onChange={e => setNewUser(p => ({ ...p, registrationNumber: e.target.value }))}
                          placeholder="e.g. INFRA-MH-2026-1042"
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                        />
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Department</label>
                  <input value={newUser.department} onChange={e => setNewUser(p => ({ ...p, department: e.target.value }))} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600" />
                </div>
              )}
            </div>
            <div className="flex gap-2.5">
              <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold cursor-pointer">Create User</button>
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold cursor-pointer">Cancel</button>
            </div>
          </motion.form>
        )}

        {/* User table */}
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-10 h-10 border-4 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" />
          </div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs uppercase tracking-wider text-slate-600">
                    <th className="text-left p-4 font-bold">User</th>
                    <th className="text-left p-4 font-bold">Email</th>
                    <th className="text-left p-4 font-bold">Role</th>
                    <th className="text-left p-4 font-bold">Department</th>
                    <th className="text-left p-4 font-bold">Status</th>
                    <th className="text-left p-4 font-bold">Joined</th>
                    <th className="text-right p-4 font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map(u => {
                    const isPersisted = /^[a-f\d]{24}$/i.test(String(u._id || ''));
                    return (
                      <tr key={u._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-xs">
                              <User className="w-4 h-4 text-white" />
                            </div>
                            <span className="text-slate-900 font-bold text-xs sm:text-sm">{u.name}</span>
                          </div>
                        </td>
                        <td className="p-4 text-slate-600 text-xs font-medium">{u.email}</td>
                        <td className="p-4">
                          {isPersisted ? (
                            <select
                              value={u.role}
                              onChange={e => handleRoleChange(u, e.target.value)}
                              className={`text-xs font-bold px-2.5 py-1 rounded-full border capitalize cursor-pointer ${roleColor[u.role] || roleColor.public}`}
                            >
                              {['admin', 'officer', 'investigator', 'auditor', 'vendor', 'public'].map(r => (
                                <option key={r} value={r}>{r}</option>
                              ))}
                            </select>
                          ) : (
                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full border capitalize ${roleColor[u.role] || ''}`}>
                              {u.role}
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-slate-600 text-xs font-medium">
                          {isPersisted && u.role === 'vendor' && vendors.length > 0 ? (
                            <select
                              value={u.vendor?._id || u.vendor || ''}
                              onChange={e => handleVendorLinkChange(u, e.target.value)}
                              className="max-w-[210px] px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer"
                            >
                              <option value="">Unlinked Contractor Firm</option>
                              {vendors.map(v => (
                                <option key={v._id} value={v._id} disabled={Boolean(v.blacklisted)}>
                                  {v.name} ({v.registrationNumber})
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span>{u.vendor?.name || u.department || '-'}</span>
                          )}
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border ${u.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'
                            }`}>
                            {u.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="p-4 text-slate-500 text-xs">{u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN') : '-'}</td>
                        <td className="p-4 text-right">
                          {isPersisted && (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleActive(u)}
                                title={u.isActive ? 'Deactivate Account' : 'Activate Account'}
                                className={`p-1.5 rounded-lg border text-xs cursor-pointer ${u.isActive ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  }`}
                              >
                                {u.isActive ? <Ban className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u)}
                                title="Delete Account"
                                className="p-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}
