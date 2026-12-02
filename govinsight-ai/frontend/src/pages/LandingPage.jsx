import React, { useState, useEffect, useRef } from 'react';
import { motion, useScroll, useTransform, useInView, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  Shield, Eye, Brain, MapPin, FileSearch, BarChart3, AlertTriangle,
  CheckCircle, CheckCircle2, Camera, TrendingUp, Users, IndianRupee, Activity, ArrowRight,
  ChevronRight, Zap, Search, FileText, Scale, Lock, Globe,
  Menu, X, ExternalLink, ChevronDown, Target, Building2, ShieldCheck, Database, Lightbulb,
  ClipboardList, Check, ShieldAlert, Clock, Cpu, FileCheck, Share2, RefreshCw, CheckSquare, Layers, FolderPlus
} from 'lucide-react';

import DashboardMockup from '../components/landing/DashboardMockup.jsx';

/* ========================================
   NAVBAR
   ======================================== */
function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);

      // Determine active section for scroll spy
      const sections = ['home', 'about', 'features', 'how-it-works', 'impact', 'contact'];
      let current = 'home';

      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const rect = element.getBoundingClientRect();
          // If the top of the element is within the upper half of the viewport
          if (rect.top <= window.innerHeight / 2 && rect.bottom >= 100) {
            current = section;
          }
        }
      }
      setActiveSection(current);
    };

    window.addEventListener('scroll', handleScroll);
    // Initial check
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Home', href: '#home' },
    { name: 'About', href: '#about' },
    { name: 'Features', href: '#features' },
    { name: 'How It Works', href: '#how-it-works' },
    { name: 'Impact', href: '#impact' },
    { name: 'Contact', href: '#contact' }
  ];

  return (
    <nav className={`fixed top-0 left-0 right-0 z-[9999] transition-all duration-300 ${scrolled ? 'bg-white/95 backdrop-blur-md shadow-sm border-b border-gray-100' : 'bg-transparent'
      }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-center justify-center">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#1E3A8A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 21h18"></path><path d="M4 21v-7"></path><path d="M8 21v-7"></path><path d="M12 21v-7"></path><path d="M16 21v-7"></path><path d="M20 21v-7"></path><path d="M3 14h18"></path><path d="M2 10l10-5 10 5"></path>
              </svg>
            </div>
            <div>
              <div className="flex items-baseline">
                <span className="text-xl font-display font-bold text-gray-900 tracking-tight">GovInsight </span>
                <span className="text-xl font-display font-bold text-emerald-600 ml-1">AI</span>
              </div>
              <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-widest mt-0.5">Transparent Projects. Stronger India.</p>
            </div>
          </div>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-8">
            {navLinks.map(link => {
              const isActive = activeSection === link.href.substring(1);
              return (
                <a key={link.name} href={link.href}
                  className={`text-xs uppercase tracking-wider font-semibold transition-all duration-200 pb-1 border-b-2 ${isActive
                    ? 'text-royal-600 border-royal-600'
                    : 'text-gray-600 border-transparent hover:text-royal-600 hover:border-gray-300'
                    }`}>
                  {link.name}
                </a>
              );
            })}
          </div>

          {/* Right */}
          <div className="hidden lg:flex items-center gap-4">
            <Link to="/login" className="text-sm font-semibold text-gray-800 hover:text-royal-700 transition-colors border-2 border-gray-200 hover:border-royal-200 rounded-lg px-4 py-2 flex items-center gap-2 bg-white">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
              Login
            </Link>
            <Link to="/login" className="bg-[#0b1b36] hover:bg-royal-900 text-white text-sm font-semibold rounded-lg px-5 py-2.5 transition-colors">
              Get Started
            </Link>
          </div>

          {/* Mobile toggle */}
          <button onClick={() => setMobileOpen(!mobileOpen)} className="lg:hidden text-gray-700 p-2">
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-white border-t border-gray-100 shadow-xl overflow-hidden"
          >
            <div className="px-4 py-6 space-y-4">
              {navLinks.map(link => {
                const isActive = activeSection === link.href.substring(1);
                return (
                  <a key={link.name} href={link.href} onClick={() => setMobileOpen(false)}
                    className={`block py-2 text-xs uppercase tracking-wider font-semibold border-l-4 pl-3 transition-colors ${isActive ? 'text-royal-600 border-royal-600 bg-royal-50' : 'text-gray-600 border-transparent hover:text-royal-600 hover:border-gray-200'
                      }`}>
                    {link.name}
                  </a>
                );
              })}
              <div className="pt-4 border-t border-gray-100 flex flex-col gap-3">
                <Link to="/login" className="block text-center text-gray-700 font-semibold py-2.5 border border-gray-300 rounded-lg">Login</Link>
                <Link to="/login" className="block text-center bg-[#0b1b36] text-white font-semibold rounded-lg py-2.5">Get Started</Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

/* ========================================
   HERO SECTION
   ======================================== */
function HeroSection() {
  const taglines = [
    "Accountability today. A stronger India tomorrow.",
    "AI-driven transparency for every Indian state.",
    "Tracking public funds. Building a better Bharat.",
    "Detecting anomalies. Protecting national infrastructure.",
    "Data-backed insights for India's digital governance."
  ];
  const [currentTagline, setCurrentTagline] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTagline((prev) => (prev + 1) % taglines.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section id="home" className="relative min-h-[90vh] flex items-center pt-24 pb-16 overflow-hidden bg-white">
      {/* Background Image (Parliament) */}
      <div className="absolute inset-0 z-0">
        <img
          src="/images/parliament_bg.png"
          alt="Parliament Background"
          className="w-full h-full object-cover opacity-[0.85]"
        />
        {/* Soft gradient overlay to ensure text readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-white/50" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          {/* Text Content */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="max-w-xl"
          >
            <motion.h2
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="text-[13px] font-bold text-gray-600 uppercase tracking-widest mb-4"
            >
              AI-Powered Government Project Monitoring
            </motion.h2>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              className="text-5xl lg:text-[4.5rem] font-display font-extrabold text-[#1a233a] leading-[1.1] mb-6 tracking-tight"
            >
              Smarter Oversight for a <span className="text-[#10b981]">Better Tomorrow</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className="text-lg text-gray-600 mb-10 leading-relaxed font-medium max-w-[90%]"
            >
              GovInsight AI helps government departments monitor development projects, detect anomalies, and ensure transparent use of public funds — powered by data and AI.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="flex flex-wrap items-center gap-4 mb-12"
            >
              <Link to="/login" className="bg-[#0b1b36] hover:bg-[#1a2c52] text-white text-base font-semibold rounded-lg px-7 py-3.5 flex items-center gap-2 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5">
                Get Started <ArrowRight className="w-5 h-5" />
              </Link>
              <a href="#how-it-works" className="bg-white hover:bg-gray-50 border-2 border-gray-200 text-[#0b1b36] text-base font-bold rounded-lg px-7 py-3.5 flex items-center gap-2 transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5">
                <div className="w-6 h-6 rounded-full bg-[#0b1b36] flex items-center justify-center text-white">
                  <svg className="w-3 h-3 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                </div>
                Watch Demo
              </a>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8, duration: 0.6 }}
              className="border-l-4 border-emerald-500 pl-4 py-1 h-[28px] flex items-center"
            >
              <AnimatePresence mode="wait">
                <motion.p
                  key={currentTagline}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.5 }}
                  className="text-gray-700 font-semibold italic text-[15px]"
                >
                  "{taglines[currentTagline]}"
                </motion.p>
              </AnimatePresence>
            </motion.div>
          </motion.div>

          {/* Right side kept clean as requested */}
          <div className="hidden lg:block" />
        </div>
      </div>
    </section>
  );
}

/* ========================================
   ABOUT SECTION (New Theme)
   ======================================== */
function AboutSection() {
  const stats = [
    { value: 1248, suffix: '+', label: 'Projects Monitored', icon: Building2 },
    { value: 42.6, suffix: ' Cr', prefix: '₹', label: 'Budget Tracked', icon: Database },
    { value: 87, suffix: '%', label: 'AI Detection Performance', icon: ShieldCheck },
    { value: 28, suffix: '', label: 'States Covered', icon: MapPin }
  ];

  const coreValues = [
    { icon: Shield, title: 'Transparency', desc: 'Open, auditable insights for all stakeholders.', color: 'text-blue-600', bg: 'bg-blue-50' },
    { icon: Users, title: 'Accountability', desc: 'Data-driven monitoring for responsible governance.', color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { icon: Lightbulb, title: 'Innovation', desc: 'Using AI to solve real public sector challenges.', color: 'text-orange-500', bg: 'bg-orange-50' },
    { icon: Users, title: 'People-Centric', desc: 'Better public services for a stronger India.', color: 'text-rose-500', bg: 'bg-rose-50' }
  ];

  return (
    <div id="about" className="relative bg-white pt-32 pb-32 z-20 overflow-hidden min-h-screen flex flex-col justify-center">
      {/* Top curved edge (subtle curve) */}
      <div className="absolute top-0 left-0 w-full overflow-hidden leading-none z-0 transform -translate-y-[99%]">
        <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="w-full h-[60px] fill-white">
          <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0V95.8C59.71,118.5,140.48,136.24,223.71,114.47,258.12,105.4,289.87,83.9,321.39,56.44Z"></path>
        </svg>
      </div>

      {/* Central Ashoka Chakra Watermark */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 overflow-hidden">
        <svg className="w-[800px] h-[800px] lg:w-[1400px] lg:h-[1400px] text-royal-900 opacity-[0.03] lg:-translate-y-10" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="1 2" opacity="0.5" />
          <circle cx="50" cy="50" r="8" fill="none" stroke="currentColor" strokeWidth="1" />
          {Array.from({ length: 24 }).map((_, i) => (
            <g key={i} transform={`rotate(${i * 15} 50 50)`}>
              <path d="M 50 50 L 48.5 20 L 50 2 L 51.5 20 Z" fill="currentColor" stroke="none" />
            </g>
          ))}
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* Mission, Vision, and Stats Row */}
        <div className="grid lg:grid-cols-12 gap-8 mb-20 items-center">

          {/* Left: Mission & Vision */}
          <div className="lg:col-span-6 grid sm:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="bg-white p-6 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 transition-shadow hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)]"
            >
              <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                  {/* Target rings */}
                  <circle cx="12" cy="12" r="10" />
                  <circle cx="12" cy="12" r="6" />
                  <circle cx="12" cy="12" r="2" />
                  {/* Dart shaft hitting center */}
                  <path d="M22 2L13.5 10.5" strokeWidth="2.5" />
                  {/* Dart flights (feathers) */}
                  <polygon points="22 2 16 5 19 8 22 2" fill="currentColor" stroke="none" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Our Mission</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                To enable transparent, efficient and accountable governance using the power of data and AI.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="bg-white p-6 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 transition-shadow hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)]"
            >
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-4">
                <Eye className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Our Vision</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                A future where every public project delivers real impact for every citizen.
              </p>
            </motion.div>
          </div>

          {/* Right: Stats */}
          <div className="lg:col-span-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
              {stats.map((stat, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.95 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="text-center"
                >
                  <div className="w-10 h-10 mx-auto mb-3 bg-blue-50 text-blue-600 flex items-center justify-center rounded-lg">
                    <stat.icon className="w-5 h-5" />
                  </div>
                  <h4 className="text-2xl font-black text-gray-900 mb-1">
                    <AnimatedCounter end={stat.value} suffix={stat.suffix} prefix={stat.prefix || ''} />
                  </h4>
                  <p className="text-[11px] text-gray-500 font-semibold uppercase tracking-wider">{stat.label}</p>
                </motion.div>
              ))}
            </div>

            <div className="flex items-center justify-center gap-4">
              <div className="h-[2px] w-12 bg-gradient-to-r from-orange-400 to-transparent flex-1 rounded-l-full" />
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em]">Data for a Better India</span>
              <div className="h-[2px] w-12 bg-gradient-to-l from-emerald-500 to-transparent flex-1 rounded-r-full" />
            </div>
          </div>
        </div>

        {/* Core Values Row */}
        <div>
          <div className="mb-10">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Our Core Values</h2>
            <p className="text-gray-500 text-sm">These principles guide everything we do at GovInsight AI.</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {coreValues.map((val, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 + i * 0.1 }}
                className="flex items-start gap-4"
              >
                <div className={`w-12 h-12 rounded-2xl ${val.bg} ${val.color} flex items-center justify-center flex-shrink-0`}>
                  <val.icon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 mb-1">{val.title}</h4>
                  <p className="text-sm text-gray-600 leading-relaxed">{val.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}


/* ========================================
   ANIMATED COUNTER
   ======================================== */
function AnimatedCounter({ end, suffix = '', prefix = '', duration = 2 }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });

  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const increment = end / (duration * 60);
    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 1000 / 60);
    return () => clearInterval(timer);
  }, [inView, end, duration]);

  return (
    <span ref={ref}>
      {prefix}{typeof end === 'number' && end % 1 !== 0 ? count.toFixed(1) : count}{suffix}
    </span>
  );
}

/* ========================================
   TRUST / IMPACT SECTION
   ======================================== */
function ImpactSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });

  const impacts = [
    { icon: AlertTriangle, title: 'Early Detection of Irregularities', desc: 'AI identifies unusual patterns before they escalate', color: 'text-red-500 bg-red-50' },
    { icon: IndianRupee, title: 'Efficient Use of Public Funds', desc: 'Track and verify every rupee of government spending', color: 'text-emerald-500 bg-emerald-50' },
    { icon: Eye, title: 'Transparent Governance', desc: 'Open, auditable project monitoring for all stakeholders', color: 'text-blue-500 bg-blue-50' },
    { icon: Zap, title: 'Faster Investigations', desc: 'Structured workflow from detection to resolution', color: 'text-amber-500 bg-amber-50' },
    { icon: BarChart3, title: 'Data-Driven Decisions', desc: 'Evidence-based insights rather than guesswork', color: 'text-purple-500 bg-purple-50' },
    { icon: Scale, title: 'Accountability & Trust', desc: 'Build public confidence through transparent oversight', color: 'text-rose-500 bg-rose-50' }
  ];

  return (
    <section id="impact" className="py-20 lg:py-32 relative bg-[#f8fafc] border-t border-slate-200/60 overflow-hidden" ref={ref}>

      {/* Government and Public Handshake Background Image */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <img
          src="/images/gov_public_handshake_bg.png"
          alt="Government and Public Handshake Background"
          className="w-full h-full object-cover object-center opacity-35 filter contrast-115 saturate-130 mix-blend-multiply"
        />
        {/* Soft edge blending gradients to mix seamlessly into background */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#f8fafc] via-[#f8fafc]/25 to-[#f8fafc]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#f8fafc]/80 via-transparent to-[#f8fafc]/80" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 z-10">

        {/* Stats bar */}
        {/* Impact cards */}
        <div className="text-center mb-16">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-4xl font-display font-extrabold text-gray-900 mb-4 tracking-tight"
          >
            Building <span className="text-emerald-600">Trust</span> in Governance
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-lg text-gray-600 max-w-2xl mx-auto"
          >
            Every feature of GovInsight AI is designed to strengthen transparency and accountability in public projects.
          </motion.p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {impacts.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.1 * i }}
              className="bg-white p-8 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgb(0,0,0,0.03)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all group"
            >
              <div className={`w-14 h-14 rounded-xl ${item.color} flex items-center justify-center mb-5 
                group-hover:scale-110 transition-transform duration-300`}>
                <item.icon className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">{item.title}</h3>
              <p className="text-gray-600 text-[14px] leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ========================================
   FEATURE FOCUS SECTION (AI Risk Flowchart)
   ======================================== */
function FeatureFocusSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });

  const features = [
    'Detects unusual spending patterns',
    'Identifies project delays and stalled work',
    'Analyzes vendor relationships',
    'Provides explainable risk scores',
    'Helps prioritize investigations'
  ];

  const dataSources = [
    { icon: IndianRupee, text: 'Financial Data', color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
    { icon: FileText, text: 'Project Documents', color: 'text-blue-600 bg-blue-50 border-blue-100' },
    { icon: ClipboardList, text: 'Progress Reports', color: 'text-orange-500 bg-orange-50 border-orange-100' },
    { icon: Users, text: 'Vendor Information', color: 'text-pink-500 bg-pink-50 border-pink-100' },
    { icon: MapPin, text: 'Geospatial Data', color: 'text-purple-600 bg-purple-50 border-purple-100' }
  ];

  return (
    <section id="features" className="py-24 relative bg-[#f8fafc] overflow-hidden" ref={ref}>
      {/* India Map Background */}
      <div className="absolute inset-0 z-0 overflow-hidden opacity-10 flex items-center justify-center pointer-events-none">
        <img src="/images/india_map.png" alt="India Map" className="w-[100%] h-[100%] object-contain mix-blend-multiply filter invert" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 z-10">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-24 items-center">

          {/* Left Column: Text & Features */}
          <div>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.1 }}
              className="text-4xl lg:text-5xl font-display font-black text-[#1a2b4b] mb-6 leading-tight tracking-tight"
            >
              AI-Powered <span className="text-emerald-600">Risk Detection</span>
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.2 }}
              className="text-gray-600 text-lg mb-8 leading-relaxed"
            >
              Our AI models analyze multiple data sources to identify high-risk projects before issues escalate, helping government departments take timely action.
            </motion.p>

            <div className="space-y-4 mb-10">
              {features.map((feature, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={inView ? { opacity: 1, x: 0 } : {}}
                  transition={{ delay: 0.3 + i * 0.1 }}
                  className="flex items-center gap-3"
                >
                  <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                  <span className="text-gray-700 font-medium">{feature}</span>
                </motion.div>
              ))}
            </div>

          </div>

          {/* Right Column: Flowchart */}
          <div className="relative py-10 lg:py-0">
            {/* SVG Connecting Lines Background */}
            <div className="absolute inset-0 z-0 hidden lg:block pointer-events-none">
              <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                {/* Lines from left column to center */}
                <motion.path initial={{ pathLength: 0 }} animate={inView ? { pathLength: 1 } : {}} transition={{ duration: 1.5, delay: 0.5 }} d="M 33 15 C 41 15, 42 50, 50 50" fill="none" stroke="#10b981" strokeWidth="0.5" strokeDasharray="1 1" />
                <motion.path initial={{ pathLength: 0 }} animate={inView ? { pathLength: 1 } : {}} transition={{ duration: 1.5, delay: 0.6 }} d="M 33 32 C 41 32, 42 50, 50 50" fill="none" stroke="#3b82f6" strokeWidth="0.5" strokeDasharray="1 1" />
                <motion.path initial={{ pathLength: 0 }} animate={inView ? { pathLength: 1 } : {}} transition={{ duration: 1.5, delay: 0.7 }} d="M 33 50 L 50 50" fill="none" stroke="#f97316" strokeWidth="0.5" strokeDasharray="1 1" />
                <motion.path initial={{ pathLength: 0 }} animate={inView ? { pathLength: 1 } : {}} transition={{ duration: 1.5, delay: 0.8 }} d="M 33 68 C 41 68, 42 50, 50 50" fill="none" stroke="#ec4899" strokeWidth="0.5" strokeDasharray="1 1" />
                <motion.path initial={{ pathLength: 0 }} animate={inView ? { pathLength: 1 } : {}} transition={{ duration: 1.5, delay: 0.9 }} d="M 33 85 C 41 85, 42 50, 50 50" fill="none" stroke="#a855f7" strokeWidth="0.5" strokeDasharray="1 1" />

                {/* Lines from center to right column */}
                <motion.path initial={{ pathLength: 0 }} animate={inView ? { pathLength: 1 } : {}} transition={{ duration: 1.5, delay: 1 }} d="M 50 50 C 58 50, 59 25, 66 25" fill="none" stroke="#10b981" strokeWidth="0.5" strokeDasharray="1 1" />
                <motion.path initial={{ pathLength: 0 }} animate={inView ? { pathLength: 1 } : {}} transition={{ duration: 1.5, delay: 1.1 }} d="M 50 50 L 66 50" fill="none" stroke="#10b981" strokeWidth="0.5" strokeDasharray="1 1" />
                <motion.path initial={{ pathLength: 0 }} animate={inView ? { pathLength: 1 } : {}} transition={{ duration: 1.5, delay: 1.2 }} d="M 50 50 C 58 50, 59 75, 66 75" fill="none" stroke="#10b981" strokeWidth="0.5" strokeDasharray="1 1" />
              </svg>
            </div>

            <div className="flex flex-col lg:flex-row items-center gap-6 relative z-10 w-full h-full justify-between">

              {/* Column 1: Multiple Data Sources */}
              <div className="flex flex-col justify-between h-full gap-3 w-full lg:w-[32%]">
                <h4 className="text-[11px] font-bold text-gray-800 uppercase tracking-wider mb-2 text-center lg:text-left">Multiple Data Sources</h4>
                {dataSources.map((ds, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={inView ? { opacity: 1, x: 0 } : {}}
                    transition={{ delay: 0.4 + (i * 0.1) }}
                    className="bg-white px-3 py-2.5 rounded-xl shadow-[0_2px_10px_rgb(0,0,0,0.03)] border border-gray-100 flex items-center gap-3 relative z-10 hover:border-gray-300 transition-colors"
                  >
                    <div className={`w-8 h-8 rounded-lg ${ds.color} border flex items-center justify-center flex-shrink-0`}>
                      <ds.icon className="w-4 h-4" />
                    </div>
                    <span className="text-[13px] font-bold text-gray-700">{ds.text}</span>
                  </motion.div>
                ))}
              </div>

              {/* Column 2: AI Analysis */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={inView ? { opacity: 1, scale: 1 } : {}}
                transition={{ delay: 0.9, type: 'spring' }}
                className="w-full lg:w-[26%] flex justify-center py-8 lg:py-0 relative z-20 shrink-0"
              >
                <div className="bg-[#eef2ff] border-2 border-blue-100 p-6 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] flex flex-col items-center justify-center text-center gap-2 w-32 h-32 relative">
                  {/* Subtle pulsing background */}
                  <div className="absolute inset-0 bg-blue-400 rounded-2xl blur-lg opacity-[0.15] animate-pulse" />
                  <Brain className="w-10 h-10 text-[#4f46e5] relative z-10 stroke-[1.5]" />
                  <span className="font-bold text-[#3730a3] text-sm leading-tight relative z-10">AI<br />Analysis</span>
                </div>
              </motion.div>

              {/* Column 3: Actionable Insights */}
              <div className="flex flex-col justify-between h-full gap-4 w-full lg:w-[42%]">
                <h4 className="text-[11px] font-bold text-gray-800 uppercase tracking-wider mb-1 text-center lg:text-left">Actionable Insights</h4>

                {/* Risk Score */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={inView ? { opacity: 1, x: 0 } : {}}
                  transition={{ delay: 1.1 }}
                  className="bg-white p-4 rounded-xl shadow-[0_2px_15px_rgb(0,0,0,0.04)] border border-gray-100 relative"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-5 h-5 rounded-full bg-red-50 flex items-center justify-center">
                      <AlertTriangle className="w-3 h-3 text-red-500 stroke-[3]" />
                    </div>
                    <span className="font-bold text-gray-800 text-sm">Risk Score</span>
                    <span className="ml-auto font-black text-red-500 text-sm">87 <span className="text-gray-400 text-xs font-semibold">/ 100</span></span>
                  </div>
                  <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden mt-3">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={inView ? { width: '87%' } : {}}
                      transition={{ delay: 1.5, duration: 1 }}
                      className="h-full bg-gradient-to-r from-orange-400 to-red-500 rounded-full"
                    />
                  </div>
                </motion.div>

                {/* Key Issues */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={inView ? { opacity: 1, x: 0 } : {}}
                  transition={{ delay: 1.2 }}
                  className="bg-white p-4 rounded-xl shadow-[0_2px_15px_rgb(0,0,0,0.04)] border border-gray-100"
                >
                  <h5 className="font-bold text-gray-800 text-[13px] mb-2">Key Issues</h5>
                  <ul className="space-y-1.5">
                    <li className="flex items-start gap-2 text-xs text-gray-600 font-medium">
                      <span className="text-red-500 mt-[1px]">•</span> High expenditure vs progress
                    </li>
                    <li className="flex items-start gap-2 text-xs text-gray-600 font-medium">
                      <span className="text-red-500 mt-[1px]">•</span> Project delay detected
                    </li>
                    <li className="flex items-start gap-2 text-xs text-gray-600 font-medium">
                      <span className="text-red-500 mt-[1px]">•</span> Unusual vendor payments
                    </li>
                  </ul>
                </motion.div>

                {/* Recommended Action */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={inView ? { opacity: 1, x: 0 } : {}}
                  transition={{ delay: 1.3 }}
                  className="bg-emerald-50/70 p-4 rounded-xl shadow-sm border border-emerald-100"
                >
                  <h5 className="font-bold text-gray-800 text-[13px] mb-1.5">Recommended Action</h5>
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center">
                      <Check className="w-3 h-3 text-white stroke-[3]" />
                    </div>
                    <span className="text-emerald-700 text-sm font-bold">Requires investigation</span>
                  </div>
                </motion.div>

              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

/* ========================================
   HOW IT WORKS
   ======================================== */
/* ========================================
   HOW IT WORKS (From Data to a Stronger India)
   ======================================== */
function HowItWorks() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });

  const steps = [
    {
      num: '01',
      title: 'COLLECT',
      desc: 'Gather project, vendor, payment, milestone and document data from multiple government sources.',
      circleBg: 'bg-[#2563eb]',
      circleShadow: 'shadow-blue-500/30',
      tagBg: 'bg-[#f0f6ff]',
      iconColor: 'text-[#2563eb]',
      illustration: (
        <div className="w-24 h-24 relative flex items-center justify-center">
          <div className="absolute inset-0 bg-blue-100/60 rounded-2xl filter blur-xl transform scale-90" />
          <svg className="w-20 h-20 relative z-10" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="25" y="18" width="36" height="46" rx="4" fill="#60A5FA" opacity="0.4" />
            <rect x="30" y="24" width="36" height="46" rx="4" fill="#3B82F6" opacity="0.7" />
            <line x1="36" y1="32" x2="58" y2="32" stroke="white" strokeWidth="2" strokeLinecap="round" />
            <line x1="36" y1="38" x2="52" y2="38" stroke="white" strokeWidth="2" strokeLinecap="round" />
            <path d="M20 42C20 38.6863 22.6863 36 26 36H40L46 42H74C77.3137 42 80 44.6863 80 48V76C80 79.3137 77.3137 82 74 82H26C22.6863 82 20 79.3137 20 76V42Z" fill="url(#blueFolderGrad)" />
            <g transform="translate(52, 22)">
              <circle cx="18" cy="18" r="14" fill="#2563EB" />
              <path d="M18 24V14M18 14L14 18M18 14L22 18" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <defs>
              <linearGradient id="blueFolderGrad" x1="20" y1="36" x2="80" y2="82" gradientUnits="userSpaceOnUse">
                <stop stopColor="#3B82F6" />
                <stop offset="1" stopColor="#1D4ED8" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      ),
      tags: [
        { label: 'Project Details', icon: FileText },
        { label: 'Financial Data', icon: IndianRupee },
        { label: 'Documents (OCR)', icon: FileSearch },
        { label: 'Vendor Information', icon: Building2 }
      ]
    },
    {
      num: '02',
      title: 'MONITOR',
      desc: 'Track project progress, expenditure, milestones and timelines in real-time.',
      circleBg: 'bg-[#059669]',
      circleShadow: 'shadow-emerald-500/30',
      tagBg: 'bg-[#ecfdf5]',
      iconColor: 'text-[#059669]',
      illustration: (
        <div className="w-24 h-24 relative flex items-center justify-center">
          <div className="absolute inset-0 bg-emerald-100/60 rounded-2xl filter blur-xl transform scale-90" />
          <svg className="w-20 h-20 relative z-10" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="16" y="20" width="60" height="42" rx="6" fill="#0F172A" />
            <rect x="20" y="24" width="52" height="34" rx="4" fill="#1E293B" />
            <path d="M40 62L36 76H56L52 62" fill="#475569" />
            <rect x="30" y="76" width="32" height="4" rx="2" fill="#334155" />
            <rect x="24" y="28" width="20" height="12" rx="2" fill="#3B82F6" opacity="0.8" />
            <rect x="48" y="28" width="20" height="12" rx="2" fill="#10B981" opacity="0.8" />
            <path d="M24 50L34 44L44 48L54 40L68 46" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <g transform="translate(44, 34)">
              <circle cx="20" cy="20" r="13" stroke="#1D4ED8" strokeWidth="4" fill="white" fillOpacity="0.2" />
              <path d="M29 29L39 39" stroke="#1D4ED8" strokeWidth="4.5" strokeLinecap="round" />
              <path d="M15 20L19 16L25 22" stroke="#10B981" strokeWidth="2" strokeLinecap="round" />
            </g>
          </svg>
        </div>
      ),
      tags: [
        { label: 'Progress Tracking', icon: Target },
        { label: 'Budget Monitoring', icon: TrendingUp },
        { label: 'Milestone Updates', icon: CheckSquare },
        { label: 'Geo-location Mapping', icon: MapPin }
      ]
    },
    {
      num: '03',
      title: 'DETECT',
      desc: 'AI/ML models identify unusual patterns, anomalies and potential risks.',
      circleBg: 'bg-[#7c3aed]',
      circleShadow: 'shadow-purple-500/30',
      tagBg: 'bg-[#f5f3ff]',
      iconColor: 'text-[#7c3aed]',
      illustration: (
        <div className="w-24 h-24 relative flex items-center justify-center">
          <div className="absolute inset-0 bg-purple-100/60 rounded-2xl filter blur-xl transform scale-90" />
          <svg className="w-20 h-20 relative z-10" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M20 30H32M20 50H32M20 70H32M80 30H68M80 50H68M80 70H68" stroke="#A78BFA" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M30 20V32M50 20V32M70 20V32M30 80V68M50 80V68M70 80V68" stroke="#A78BFA" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="28" y="28" width="44" height="44" rx="10" fill="url(#purpleChipGrad)" />
            <rect x="34" y="34" width="32" height="32" rx="6" fill="#6D28D9" />
            <text x="50" y="56" textAnchor="middle" fill="white" fontSize="20" fontWeight="900" fontFamily="sans-serif" letterSpacing="1">AI</text>
            <defs>
              <linearGradient id="purpleChipGrad" x1="28" y1="28" x2="72" y2="72" gradientUnits="userSpaceOnUse">
                <stop stopColor="#8B5CF6" />
                <stop offset="1" stopColor="#6D28D9" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      ),
      tags: [
        { label: 'Anomaly Detection', icon: AlertTriangle },
        { label: 'Risk Scoring', icon: ShieldAlert },
        { label: 'Delay Prediction', icon: Clock },
        { label: 'Pattern Analysis', icon: Cpu }
      ]
    },
    {
      num: '04',
      title: 'INVESTIGATE',
      desc: 'Flagged projects are reviewed by authorized officials with supporting evidence.',
      circleBg: 'bg-[#ea580c]',
      circleShadow: 'shadow-orange-500/30',
      tagBg: 'bg-[#fff7ed]',
      iconColor: 'text-[#ea580c]',
      illustration: (
        <div className="w-24 h-24 relative flex items-center justify-center">
          <div className="absolute inset-0 bg-orange-100/60 rounded-2xl filter blur-xl transform scale-90" />
          <svg className="w-20 h-20 relative z-10" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="24" y="18" width="42" height="54" rx="4" fill="#FED7AA" />
            <rect x="30" y="24" width="42" height="54" rx="4" fill="white" stroke="#F97316" strokeWidth="2" />
            <line x1="36" y1="34" x2="62" y2="34" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="36" y1="42" x2="56" y2="42" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="36" y1="50" x2="48" y2="50" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="40" cy="64" r="5" fill="#3B82F6" />
            <path d="M33 73C33 69.134 36.134 66 40 66C43.866 66 47 69.134 47 73" stroke="#3B82F6" strokeWidth="2" />
            <g transform="translate(42, 32)">
              <circle cx="20" cy="20" r="14" stroke="#1E293B" strokeWidth="4" fill="white" fillOpacity="0.3" />
              <path d="M30 30L42 42" stroke="#1E293B" strokeWidth="5" strokeLinecap="round" />
            </g>
          </svg>
        </div>
      ),
      tags: [
        { label: 'Case Creation', icon: FolderPlus },
        { label: 'Evidence Collection', icon: ClipboardList },
        { label: 'Investigation Workflow', icon: Share2 },
        { label: 'Collaboration Tools', icon: Users }
      ]
    },
    {
      num: '05',
      title: 'RESOLVE',
      desc: 'Investigation findings, decisions and resolution actions are recorded for accountability.',
      circleBg: 'bg-[#16a34a]',
      circleShadow: 'shadow-emerald-600/30',
      tagBg: 'bg-[#f0fdf4]',
      iconColor: 'text-[#16a34a]',
      illustration: (
        <div className="w-24 h-24 relative flex items-center justify-center">
          <div className="absolute inset-0 bg-emerald-100/60 rounded-2xl filter blur-xl transform scale-90" />
          <svg className="w-20 h-20 relative z-10" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="24" y="20" width="40" height="52" rx="4" fill="#A7F3D0" />
            <rect x="30" y="26" width="40" height="52" rx="4" fill="white" stroke="#10B981" strokeWidth="2" />
            <line x1="36" y1="36" x2="60" y2="36" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="36" y1="44" x2="54" y2="44" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="36" y1="52" x2="48" y2="52" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
            <g transform="translate(46, 42)">
              <circle cx="20" cy="20" r="16" fill="#16A34A" />
              <path d="M13 20L18 25L27 15" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </svg>
        </div>
      ),
      tags: [
        { label: 'Decision Recording', icon: FileCheck },
        { label: 'Status Updates', icon: RefreshCw },
        { label: 'Audit Trail', icon: ShieldCheck },
        { label: 'Final Resolution', icon: CheckCircle2 }
      ]
    }
  ];

  return (
    <section id="how-it-works" className="py-20 lg:py-28 relative bg-[#f4f8fc] border-t border-b border-slate-200/60 overflow-hidden" ref={ref}>

      {/* Full-size Cover Image of Indian National Flag Seamlessly Mixed with Background */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <img
          src="/images/indian_flag_bg.png"
          alt="Indian National Flag Background"
          className="w-full h-full object-cover object-center opacity-25 filter contrast-110 saturate-125 mix-blend-multiply"
        />
        {/* Soft edge blending gradients to mix 100% seamlessly into section background #f4f8fc */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#f4f8fc] via-transparent to-[#f4f8fc]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#f4f8fc] via-transparent to-[#f4f8fc]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-5xl font-display font-extrabold text-slate-900 tracking-tight mb-4"
          >
            From Data to a <span className="text-[#059669]">Stronger India</span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: 0.2 }}
            className="text-base md:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto font-medium"
          >
            GovInsight AI transforms government project data into actionable insights through a simple and powerful process — helping build transparent, efficient and accountable governance.
          </motion.p>
        </div>

        {/* 5-Step Stepper Ribbon Header (Horizontal Line & Connected Circles) */}
        <div className="hidden lg:block relative max-w-6xl mx-auto mb-8">
          {/* Connecting Line */}
          <div className="absolute top-1/2 left-[8%] right-[8%] h-0.5 -translate-y-1/2 border-b-2 border-dashed border-slate-300 z-0" />

          {/* 5 Number Circles Grid */}
          <div className="grid grid-cols-5 gap-4 relative z-10 text-center">
            {steps.map((s, idx) => (
              <div key={idx} className="flex items-center justify-center relative">
                <div className={`w-11 h-11 rounded-full ${s.circleBg} text-white font-black text-base flex items-center justify-center shadow-lg ${s.circleShadow} border-4 border-white transition-transform hover:scale-110`}>
                  {s.num}
                </div>
                {/* Arrow between nodes */}
                {idx < steps.length - 1 && (
                  <div className="absolute -right-3 top-1/2 -translate-y-1/2 text-slate-400 z-20">
                    <ChevronRight className="w-4 h-4 stroke-[3]" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 5 Process Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-5 items-stretch">
          {steps.map((step, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="bg-white rounded-2xl p-5 lg:p-6 border border-slate-200/80 shadow-[0_4px_25px_rgb(0,0,0,0.03)] hover:shadow-xl transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1"
            >
              <div>
                {/* Card Top Illustration */}
                <div className="flex justify-center mb-4 transition-transform group-hover:scale-105 duration-300">
                  {step.illustration}
                </div>

                {/* Mobile Step Badge */}
                <div className="lg:hidden text-center mb-2">
                  <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold text-white ${step.circleBg}`}>
                    STEP {step.num}
                  </span>
                </div>

                {/* Card Title */}
                <h3 className="text-center text-lg lg:text-xl font-extrabold text-slate-900 tracking-wider mb-2 font-display">
                  {step.title}
                </h3>

                {/* Card Description */}
                <p className="text-center text-slate-600 text-xs lg:text-[13px] leading-relaxed mb-6 min-h-[58px] font-normal">
                  {step.desc}
                </p>
              </div>

              {/* Bottom Feature Tags Box */}
              <div className={`${step.tagBg} rounded-xl p-3 space-y-2.5 border border-slate-100/80`}>
                {step.tags.map((tag, tIdx) => {
                  const TagIcon = tag.icon;
                  return (
                    <div key={tIdx} className="flex items-center gap-2 text-xs font-medium text-slate-700">
                      <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${step.iconColor}`}>
                        <TagIcon className="w-3.5 h-3.5" />
                      </div>
                      <span className="truncate">{tag.label}</span>
                    </div>
                  );
                })}
              </div>

            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}

/* ========================================
   AI INTELLIGENCE SECTION
   ======================================== */
function AISection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });
  const navigate = useNavigate();

  const handleStartInvestigation = () => {
    navigate('/login', {
      state: {
        role: 'Investigator',
        email: 'investigator@govinsight.in'
      }
    });
  };

  const capabilities = [
    { icon: AlertTriangle, title: 'Anomaly Detection', desc: 'Detect unusual project costs, payments, timelines and spending patterns using Isolation Forest algorithm.' },
    { icon: TrendingUp, title: 'Risk Scoring', desc: 'Generate a project risk score from 0-100 using Random Forest classification with explainable factors.' },
    { icon: Activity, title: 'Delay Prediction', desc: 'Predict potential project delays based on current progress, budget burn rate, and historical patterns.' },
    { icon: IndianRupee, title: 'Payment vs Progress', desc: 'Identify cases where expenditure significantly exceeds physical progress.' },
    { icon: Users, title: 'Vendor Pattern Analysis', desc: 'Identify unusual vendor-related patterns across multiple projects.' },
    { icon: FileSearch, title: 'Document Analysis', desc: 'Extract relevant information from uploaded documents using OCR technology.' }
  ];

  return (
    <section id="ai" className="py-20 lg:py-32 relative bg-white border-t border-gray-100" ref={ref}>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-start">
          {/* Left - Capabilities */}
          <div>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              className="text-4xl font-display font-extrabold text-gray-900 mb-4 tracking-tight"
            >
              AI That Doesn't Just Flag —{' '}
              <span className="text-emerald-600">It Explains</span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.1 }}
              className="text-lg text-gray-600 mb-10"
            >
              Our machine learning models don't just detect anomalies — they provide clear, explainable reasons for every risk assessment.
            </motion.p>

            <div className="grid sm:grid-cols-2 gap-4">
              {capabilities.map((cap, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: 0.2 + i * 0.08 }}
                  className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all duration-300 group"
                >
                  <cap.icon className="w-8 h-8 text-emerald-500 mb-3 group-hover:text-emerald-600 transition-colors" />
                  <h4 className="text-sm font-bold text-gray-900 mb-1">{cap.title}</h4>
                  <p className="text-xs text-gray-600 leading-relaxed">{cap.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Right - Risk Score Card Demo */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ delay: 0.4, duration: 0.7 }}
            className="lg:sticky lg:top-24"
          >
            <div className="bg-white p-8 rounded-2xl border border-red-200 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-40 h-40 bg-red-50 rounded-full blur-3xl opacity-50" />
              <div className="relative">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-display font-bold text-gray-900">AI Risk Analysis</h3>
                  <span className="bg-red-100 text-red-600 px-3 py-1 rounded-full text-xs font-bold tracking-widest border border-red-200">DEMO</span>
                </div>

                {/* Risk Score */}
                <div className="flex items-center gap-6 mb-8">
                  <div className="relative w-28 h-28">
                    <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="42" fill="none" stroke="#f3f4f6" strokeWidth="8" />
                      <circle cx="50" cy="50" r="42" fill="none" stroke="url(#riskGrad)" strokeWidth="8"
                        strokeDasharray={`${87 * 2.64} ${264 - 87 * 2.64}`} strokeLinecap="round" />
                      <defs>
                        <linearGradient id="riskGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#EF4444" />
                          <stop offset="100%" stopColor="#F59E0B" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <span className="text-3xl font-display font-bold text-gray-900">87</span>
                        <span className="text-sm text-gray-500 block">/100</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="text-2xl font-display font-bold text-red-500 mb-1">HIGH RISK</p>
                    <p className="text-sm text-gray-500 font-medium">Requires Investigation</p>
                  </div>
                </div>

                {/* Reasons */}
                <div className="space-y-3 mb-6">
                  <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Risk Factors</h4>
                  {[
                    '76% budget utilized, physical progress only 31%',
                    'Project delayed by 89 days beyond expected completion',
                    'Spending pattern deviates from similar projects',
                    'Vendor associated with multiple flagged projects'
                  ].map((reason, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm bg-gray-50 p-2 rounded-md border border-gray-100">
                      <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                      <span className="text-gray-700">{reason}</span>
                    </div>
                  ))}
                </div>

                {/* Recommendation */}
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
                  <p className="text-sm text-amber-700 font-bold mb-1">Recommended Action</p>
                  <p className="text-xs text-gray-700">Review expenditure records and supporting documents. Compare vendor invoices with reported progress.</p>
                </div>

                <button
                  onClick={handleStartInvestigation}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg cursor-pointer"
                >
                  <Search className="w-4 h-4" /> Start Investigation
                </button>
              </div>
            </div>

            <p className="text-xs text-gray-500 text-center mt-4 italic">
              * This is a demonstration. AI analysis identifies patterns that require investigation, not confirmed irregularities.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}



/* ========================================
   FOOTER
   ======================================== */
function Footer() {
  return (
    <footer id="contact" className="relative border-t border-white/5">
      {/* Tricolor bar */}
      <div className="h-1 bg-gradient-to-r from-saffron-500 via-white to-indian-green" />

      <div className="bg-navy-950 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-12">
            {/* Brand */}
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex flex-col items-center justify-center">
                  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 21h18"></path><path d="M4 21v-7"></path><path d="M8 21v-7"></path><path d="M12 21v-7"></path><path d="M16 21v-7"></path><path d="M20 21v-7"></path><path d="M3 14h18"></path><path d="M2 10l10-5 10 5"></path>
                  </svg>
                </div>
                <div>
                  <div className="flex items-baseline">
                    <span className="text-xl font-display font-bold text-white tracking-tight">GovInsight</span>
                    <span className="text-xl font-display font-bold text-emerald-400 ml-1.5">AI</span>
                  </div>
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mt-0.5">TRANSPARENT PROJECTS. STRONGER INDIA.</p>
                </div>
              </div>
              <p className="text-gray-400 text-sm leading-relaxed max-w-md mt-4">
                AI-powered government project monitoring and anomaly detection platform. Supporting transparent governance through data-driven intelligence.
              </p>
            </div>

            {/* Links */}
            <div>
              <h4 className="text-sm font-semibold text-white mb-4 uppercase tracking-wider">PLATFORM</h4>
              <div className="space-y-3">
                {['ABOUT', 'FEATURES', 'HOW IT WORKS', 'IMPACT'].map(link => (
                  <a key={link} href={`#${link.toLowerCase().replace(/ /g, '-')}`}
                    className="block text-sm text-gray-400 hover:text-white transition-colors">{link}</a>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-white mb-4 uppercase tracking-wider">LEGAL</h4>
              <div className="space-y-3">
                {['PRIVACY POLICY', 'TERMS OF SERVICE', 'DATA SECURITY', 'CONTACT'].map(link => (
                  <a key={link} href="#" className="block text-sm text-gray-400 hover:text-white transition-colors">{link}</a>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-white/5 text-sm text-gray-500">
            <p>© 2026 GovInsight AI</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ========================================
   DARK CTA SECTION
   ======================================== */
function DarkCTA() {
  return (
    <section className="bg-[#0b1b36] py-20 relative overflow-hidden">
      <div className="relative max-w-4xl mx-auto px-4 text-center z-10">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-3xl lg:text-4xl font-display font-bold text-white mb-4 uppercase tracking-wide"
        >
          TECHNOLOGY FOR <span className="text-emerald-400">TRANSPARENT GOVERNANCE</span>
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="text-gray-300 font-medium tracking-wider text-base lg:text-lg uppercase"
        >
          EFFICIENT PROJECTS. ACCOUNTABLE SYSTEMS. A STRONGER INDIA.
        </motion.p>
      </div>
    </section>
  );
}

/* ========================================
   MAIN LANDING PAGE
   ======================================== */
export default function LandingPage() {
  return (
    <div className="bg-white min-h-screen">
      <Navbar />
      <HeroSection />
      <AboutSection />

      <FeatureFocusSection />
      <HowItWorks />
      <ImpactSection />
      <AISection />

      <DarkCTA />
      <Footer />
    </div>
  );
}
