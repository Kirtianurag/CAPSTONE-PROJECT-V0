import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, FolderOpen, MapPin, BarChart3, Search,
  Bell, FileText, Users, Settings, LogOut, ChevronLeft, ChevronRight,
  Menu, X, AlertTriangle, ClipboardList, User, Globe, Building2, Printer, Sliders, FileSearch
} from 'lucide-react';
import GovBuildingLogo from '../components/common/GovBuildingLogo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

const roleNavItems = {
  admin: [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard/admin' },
    { icon: FolderOpen, label: 'Projects', path: '/projects' },
    { icon: MapPin, label: 'Risk Map', path: '/risk-map' },
    { icon: AlertTriangle, label: 'Alerts', path: '/alerts' },
    { icon: Search, label: 'Investigations', path: '/investigations' },
    { icon: Building2, label: 'Vendors', path: '/vendors' },
    { icon: FileSearch, label: 'Documents', path: '/documents' },
    { icon: BarChart3, label: 'Analytics', path: '/analytics' },
    { icon: Printer, label: 'Reports', path: '/reports' },
    { icon: Bell, label: 'Notifications', path: '/notifications' },
    { icon: ClipboardList, label: 'Audit Logs', path: '/audit-logs' },
    { icon: Users, label: 'Users', path: '/users' },
    { icon: Sliders, label: 'Settings', path: '/settings' },
  ],
  officer: [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard/officer' },
    { icon: FolderOpen, label: 'Projects', path: '/projects' },
    { icon: MapPin, label: 'Risk Map', path: '/risk-map' },
    { icon: AlertTriangle, label: 'Alerts', path: '/alerts' },
    { icon: Search, label: 'Investigations', path: '/investigations' },
    { icon: Building2, label: 'Vendors', path: '/vendors' },
    { icon: FileSearch, label: 'Documents', path: '/documents' },
    { icon: Printer, label: 'Reports', path: '/reports' },
    { icon: Bell, label: 'Notifications', path: '/notifications' },
  ],
  investigator: [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard/investigator' },
    { icon: Search, label: 'Investigations', path: '/investigations' },
    { icon: AlertTriangle, label: 'Alerts', path: '/alerts' },
    { icon: FileSearch, label: 'Documents', path: '/documents' },
    { icon: Printer, label: 'Reports', path: '/reports' },
    { icon: Bell, label: 'Notifications', path: '/notifications' },
  ],
  auditor: [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard/auditor' },
    { icon: FolderOpen, label: 'Projects', path: '/projects' },
    { icon: MapPin, label: 'Risk Map', path: '/risk-map' },
    { icon: AlertTriangle, label: 'Alerts', path: '/alerts' },
    { icon: FileSearch, label: 'Documents', path: '/documents' },
    { icon: BarChart3, label: 'Analytics', path: '/analytics' },
    { icon: Printer, label: 'Reports', path: '/reports' },
    { icon: ClipboardList, label: 'Audit Logs', path: '/audit-logs' },
    { icon: Bell, label: 'Notifications', path: '/notifications' },
  ],
  vendor: [
    { icon: LayoutDashboard, label: 'Vendor Portal', path: '/dashboard/vendor' },
    { icon: FolderOpen, label: 'My Contracts', path: '/projects' },
    { icon: FileSearch, label: 'Bills & Documents', path: '/documents' },
    { icon: Bell, label: 'Notifications', path: '/notifications' },
  ]
};

export default function DashboardLayout({ children, light = true }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileTab, setProfileTab] = useState('profile');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const { user, logout, updateProfile } = useAuth();
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    department: user?.department || '',
    state: user?.state || '',
    district: user?.district || '',
    phone: user?.phone || ''
  });
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    let active = true;
    const fetchUnread = () => {
      api.get('/notifications')
        .then((res) => {
          if (!active || !Array.isArray(res.data?.data)) return;
          const count = res.data.data.filter(n => !n.read).length;
          setUnreadCount(count);
        })
        .catch(() => {
          if (active) setUnreadCount(0);
        });
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 15000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') fetchUnread();
    };
    window.addEventListener('focus', fetchUnread);
    window.addEventListener('notifications:updated', fetchUnread);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('focus', fetchUnread);
      window.removeEventListener('notifications:updated', fetchUnread);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user, location.pathname]);

  const openProfileModal = () => {
    setProfileForm({
      name: user?.name || '',
      department: user?.department || '',
      state: user?.state || '',
      district: user?.district || '',
      phone: user?.phone || ''
    });
    setProfileTab('profile');
    setProfileSaved(false);
    setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setPwError('');
    setPwSuccess('');
    setProfileOpen(true);
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      await updateProfile(profileForm);
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2500);
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');
    if (pwForm.newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }
    setPwSaving(true);
    try {
      const res = await api.put('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword
      });
      setPwSuccess(res.data?.message || 'Password updated successfully.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwError(err?.response?.data?.message || 'Failed to update password.');
    } finally {
      setPwSaving(false);
    }
  };

  const navItems = roleNavItems[user?.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className={`min-h-screen ${light ? 'bg-slate-50 text-slate-800' : 'bg-navy-950 text-white'} flex font-sans`}>
      {/* Sidebar - Desktop */}
      <aside className={`hidden lg:flex flex-col ${collapsed ? 'w-20' : 'w-64'} ${light ? 'bg-white border-r border-slate-200/90 shadow-[1px_0_3px_rgba(0,0,0,0.03)]' : 'bg-navy-900/50 border-r border-white/5'
        } transition-all duration-300 fixed h-full z-40`}>
        {/* Logo */}
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3 px-6'} h-16 ${light ? 'border-b border-slate-200/80 bg-white' : 'border-b border-white/5'
          }`}>
          <GovBuildingLogo className={`w-7 h-7 ${light ? 'text-[#1E3A8A]' : 'text-[#60a5fa]'} flex-shrink-0`} />
          {!collapsed && (
            <div>
              <span className={`text-sm font-display font-bold ${light ? 'text-slate-900' : 'text-white'}`}>GovInsight</span>
              <span className="text-sm font-display font-bold text-saffron-500 ml-0.5">AI</span>
            </div>
          )}
        </div>

        {/* Nav items */}
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                  ${active
                    ? light
                      ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-200/80 shadow-xs'
                      : 'bg-royal-500/20 text-white border border-royal-500/30'
                    : light
                      ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  } ${collapsed ? 'justify-center' : ''}`}
                title={collapsed ? item.label : ''}
              >
                <item.icon className={`w-5 h-5 flex-shrink-0 ${active ? (light ? 'text-blue-600' : 'text-royal-400') : (light ? 'text-slate-400 group-hover:text-slate-600' : '')
                  }`} />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={`p-3 border-t ${light ? 'border-slate-200/80 text-slate-400 hover:text-slate-700 hover:bg-slate-50' : 'border-white/5 text-gray-500 hover:text-white'
            } transition-colors flex justify-center`}
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </button>

        {/* User section */}
        <div className={`p-4 border-t ${light ? 'border-slate-200/80 bg-slate-50/50' : 'border-white/5'} ${collapsed ? 'text-center' : ''}`}>
          {!collapsed && (
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-xs">
                <User className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-semibold truncate ${light ? 'text-slate-900' : 'text-white'}`}>{user?.name}</p>
                <p className={`text-xs capitalize ${light ? 'text-slate-500' : 'text-gray-500'}`}>{user?.role}</p>
              </div>
            </div>
          )}
          <button onClick={handleLogout}
            className={`flex items-center gap-2 text-sm ${light ? 'text-slate-500 hover:text-red-600' : 'text-gray-500 hover:text-red-400'
              } transition-colors ${collapsed ? 'justify-center w-full' : 'ml-2.5'}`}>
            <LogOut className="w-4 h-4" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25 }}
              className={`fixed left-0 top-0 bottom-0 w-72 ${light ? 'bg-white text-slate-800 border-r border-slate-200' : 'bg-navy-900 text-white'
                } z-50 lg:hidden p-4 shadow-xl`}
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <GovBuildingLogo className={`w-7 h-7 ${light ? 'text-[#1E3A8A]' : 'text-[#60a5fa]'} flex-shrink-0`} />
                  <span className={`text-sm font-display font-bold ${light ? 'text-slate-900' : 'text-white'}`}>GovInsight<span className="text-saffron-500"> AI</span></span>
                </div>
                <button onClick={() => setMobileOpen(false)} className={light ? 'text-slate-500' : 'text-gray-400'}><X className="w-5 h-5" /></button>
              </div>

              <nav className="space-y-1">
                {navItems.map((item) => {
                  const active = location.pathname === item.path;
                  return (
                    <Link key={item.path} to={item.path} onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all
                        ${active
                          ? light
                            ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-200'
                            : 'bg-royal-500/20 text-white'
                          : light
                            ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                            : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
                      <item.icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="absolute bottom-4 left-4 right-4">
                <button onClick={handleLogout} className={`flex items-center gap-2 text-sm ${light ? 'text-slate-500 hover:text-red-600' : 'text-gray-500 hover:text-red-400'} ml-2.5`}>
                  <LogOut className="w-4 h-4" /><span>Logout</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className={`flex-1 ${collapsed ? 'lg:ml-20' : 'lg:ml-64'} transition-all duration-300`}>
        {/* Top bar */}
        <header className={`sticky top-0 z-30 ${light ? 'bg-white/90 backdrop-blur-xl border-b border-slate-200/80 shadow-xs' : 'bg-navy-950/80 backdrop-blur-xl border-b border-white/5'
          } h-16 flex items-center px-4 lg:px-8`}>
          <button onClick={() => setMobileOpen(true)} className={`lg:hidden mr-4 ${light ? 'text-slate-600' : 'text-gray-400'}`}>
            <Menu className="w-6 h-6" />
          </button>



          <div className="flex-1" />

          <div className="flex items-center gap-4">
            <Link to="/notifications" className={`relative transition-colors ${light ? 'text-slate-500 hover:text-slate-800' : 'text-gray-400 hover:text-white'}`} title={unreadCount > 0 ? `${unreadCount} unread notifications` : 'Notifications'}>
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 bg-red-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={openProfileModal}
              className="flex items-center gap-2.5 text-left hover:opacity-85 transition-opacity cursor-pointer"
              title="Edit My Profile"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-xs">
                <User className="w-4 h-4 text-white" />
              </div>
              <div className="hidden sm:block">
                <p className={`text-sm font-semibold leading-tight ${light ? 'text-slate-900' : 'text-white'}`}>{user?.name}</p>
                <p className={`text-[11px] capitalize ${light ? 'text-slate-500' : 'text-gray-500'}`}>{user?.role}</p>
              </div>
            </button>
          </div>
        </header>

        {/* User Profile Modal */}
        {profileOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Account Settings</h3>
                  <p className="text-xs text-slate-500">{user?.email} · <span className="capitalize font-semibold">{user?.role}</span></p>
                </div>
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex gap-2 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setProfileTab('profile')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${profileTab === 'profile' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Profile Details
                </button>
                <button
                  type="button"
                  onClick={() => setProfileTab('password')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${profileTab === 'password' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Change Password
                </button>
              </div>

              {profileTab === 'profile' ? (
                <form onSubmit={handleProfileSubmit} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                    <input
                      value={profileForm.name}
                      onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))}
                      required
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Department / Authority</label>
                    <input
                      value={profileForm.department}
                      onChange={e => setProfileForm(f => ({ ...f, department: e.target.value }))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">State</label>
                      <input
                        value={profileForm.state}
                        onChange={e => setProfileForm(f => ({ ...f, state: e.target.value }))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">District</label>
                      <input
                        value={profileForm.district}
                        onChange={e => setProfileForm(f => ({ ...f, district: e.target.value }))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Phone</label>
                    <input
                      value={profileForm.phone}
                      onChange={e => setProfileForm(f => ({ ...f, phone: e.target.value }))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  {profileSaved && (
                    <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                      Profile updated successfully.
                    </p>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setProfileOpen(false)}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      {profileSaving ? 'Saving...' : 'Save Profile'}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handlePasswordSubmit} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Current Password</label>
                    <input
                      type="password"
                      required
                      value={pwForm.currentPassword}
                      onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">New Password</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={pwForm.newPassword}
                      onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Confirm New Password</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={pwForm.confirmPassword}
                      onChange={e => setPwForm(f => ({ ...f, confirmPassword: e.target.value }))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  {pwError && (
                    <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                      {pwError}
                    </p>
                  )}
                  {pwSuccess && (
                    <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                      {pwSuccess}
                    </p>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setProfileOpen(false)}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={pwSaving}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      {pwSaving ? 'Updating...' : 'Update Password'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Page content */}
        <main className={`p-4 lg:p-8 ${light ? 'bg-slate-50 min-h-[calc(100vh-4rem)]' : ''}`}>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
