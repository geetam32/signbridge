import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Compass,
  GraduationCap,
  History,
  Info,
  Menu,
  MessageSquare,
  Settings,
  Sliders,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useSettingsStore } from '../../stores/useSettingsStore';
import type { SupportedLanguage } from '../../types/sign';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Compass },
  { to: '/translate', label: 'Live Translator', icon: Activity },
  { to: '/conversation', label: 'Two-Way Chat', icon: MessageSquare },
  { to: '/tutor', label: 'AI Tutor', icon: GraduationCap },
  { to: '/dictionary', label: 'Dictionary', icon: BookOpen },
  { to: '/emergency', label: 'Emergency', icon: AlertTriangle, urgent: true },
  { to: '/calibration', label: 'Calibration', icon: Sliders },
  { to: '/history', label: 'History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/about', label: 'About', icon: Info },
];

export const AppLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { accessibility, speech, isOnline, setOnline, setLanguage } = useSettingsStore();

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setOnline]);

  const themeClass =
    accessibility.theme === 'dark'
      ? 'theme-dark bg-[#090d16] text-slate-100'
      : accessibility.theme === 'high-contrast'
        ? 'theme-high-contrast bg-black text-white'
        : 'bg-slate-50 text-slate-900';

  const fontClass = `font-scale-${accessibility.fontSize}`;

  return (
    <div className={`min-h-screen flex flex-col ${themeClass} ${fontClass}`}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-indigo-600 focus:text-white focus:font-semibold"
      >
        Skip to main content
      </a>

      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md ${
          accessibility.theme === 'high-contrast'
            ? 'bg-black border-white'
            : accessibility.theme === 'dark'
              ? 'bg-[#090d16]/90 border-slate-800'
              : 'bg-white/90 border-slate-200'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="flex items-center gap-2.5 font-bold text-lg tracking-tight"
              aria-label="SignBridge AI Home"
            >
              <span className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm font-extrabold">
                SB
              </span>
              <span className="hidden sm:inline">SignBridge AI</span>
            </Link>
          </div>

          <nav aria-label="Primary navigation" className="hidden xl:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `px-2.5 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors ${
                      item.urgent
                        ? isActive
                          ? 'bg-rose-600 text-white'
                          : 'text-rose-400 hover:bg-rose-500/10'
                        : isActive
                          ? 'bg-indigo-600 text-white'
                          : accessibility.theme === 'light'
                            ? 'text-slate-700 hover:bg-slate-100'
                            : 'text-slate-300 hover:bg-slate-800'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <label htmlFor="global-lang-select" className="sr-only">
              Output Language
            </label>
            <select
              id="global-lang-select"
              value={speech.language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className={`text-xs font-medium rounded-lg px-2.5 py-1.5 border ${
                accessibility.theme === 'light'
                  ? 'bg-white border-slate-300 text-slate-900'
                  : 'bg-slate-900 border-slate-700 text-slate-100'
              }`}
              aria-label="Select spoken and written output language"
            >
              <option value="en">English (EN)</option>
              <option value="te">తెలుగు (TE)</option>
              <option value="hi">हिन्दी (HI)</option>
            </select>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                isOnline
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-400'
              }`}
              title={isOnline ? 'Online mode' : 'Offline PWA mode'}
            >
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline'}</span>
            </span>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="xl:hidden p-2 rounded-lg border border-slate-700/50 hover:bg-slate-800/40"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className={`xl:hidden border-t px-4 py-3 grid grid-cols-2 sm:grid-cols-3 gap-2 ${
              accessibility.theme === 'light'
                ? 'bg-white border-slate-200'
                : 'bg-slate-950 border-slate-800'
            }`}
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2 ${
                      item.urgent
                        ? 'bg-rose-600/15 text-rose-400 border border-rose-500/30'
                        : isActive
                          ? 'bg-indigo-600 text-white'
                          : 'hover:bg-slate-800/40'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        )}
      </header>

      <main id="main-content" className="flex-1 w-full">
        <Outlet />
      </main>

      <footer
        className={`border-t py-6 text-xs ${
          accessibility.theme === 'light'
            ? 'border-slate-200 text-slate-600 bg-white'
            : 'border-slate-800 text-slate-400 bg-[#070a12]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            <strong>SignBridge AI</strong> — Every Sign Matters. Every Voice Deserves to Be Heard.
          </p>
          <p>
            Local-first landmark processing • WCAG 2.2 AA targeted • ISL + English / Telugu / Hindi
          </p>
        </div>
      </footer>
    </div>
  );
};
