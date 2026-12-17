import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useOutlet } from 'react-router-dom';
import { LayoutGroup, MotionConfig, motion } from 'framer-motion';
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
  Moon,
  Settings,
  Sliders,
  Sun,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useSettingsStore } from '../../stores/useSettingsStore';
import type { SupportedLanguage } from '../../types/sign';
import { SectionTransition } from '../animations/SectionTransition';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Compass },
  { to: '/translate', label: 'Live Translator', icon: Activity },
  { to: '/conversation', label: 'Two-Way Chat', icon: MessageSquare },
  { to: '/tutor', label: 'Sign Academy', icon: GraduationCap },
  { to: '/dictionary', label: 'Dictionary', icon: BookOpen },
  { to: '/emergency', label: 'Emergency', icon: AlertTriangle, urgent: true },
  { to: '/calibration', label: 'Calibration', icon: Sliders },
  { to: '/history', label: 'History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/about', label: 'About', icon: Info },
];

export const AppLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const outlet = useOutlet();
  const {
    signLanguage,
    setSignLanguage,
    accessibility,
    updateAccessibility,
    speech,
    isOnline,
    setOnline,
    setLanguage,
  } = useSettingsStore();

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
      ? 'theme-dark obsidian-canvas text-[#FFFFFF]'
      : accessibility.theme === 'high-contrast'
        ? 'theme-high-contrast bg-black text-white'
        : 'theme-light obsidian-canvas text-[#202020]';

  useEffect(() => {
    const body = document.body;
    const html = document.documentElement;
    body.classList.remove(
      'theme-dark',
      'theme-light',
      'obsidian-canvas',
      'crimson-canvas',
      'theme-high-contrast',
    );
    if (accessibility.theme === 'dark') {
      body.classList.add('theme-dark', 'obsidian-canvas');
      html.style.backgroundColor = '#101010';
    } else if (accessibility.theme === 'high-contrast') {
      body.classList.add('theme-high-contrast');
      html.style.backgroundColor = '#000000';
    } else {
      body.classList.add('theme-light', 'obsidian-canvas');
      html.style.backgroundColor = '#F7F5EF';
    }
    try {
      window.localStorage.setItem('signbridge-theme', accessibility.theme);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [accessibility.theme]);

  const toggleThemeMode = () => {
    const nextTheme = accessibility.theme === 'light' ? 'dark' : 'light';
    updateAccessibility({ theme: nextTheme });
  };

  const fontClass = `font-scale-${accessibility.fontSize}`;

  return (
    <MotionConfig reducedMotion={accessibility.reducedMotion ? 'always' : 'user'}>
      <div
        className={`min-h-screen w-full overflow-x-clip flex flex-col transition-colors duration-300 ${themeClass} ${fontClass}`}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#D6A84F] focus:text-[#101010] focus:font-semibold"
        >
          Skip to main content
        </a>

        <header
          className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-300 ${
            accessibility.theme === 'high-contrast'
              ? 'bg-black border-white'
              : accessibility.theme === 'dark'
                ? 'bg-[#101010]/85 border-[#34312B]'
                : 'bg-[#F7F5EF]/90 border-[#E5DED0]'
          }`}
        >
          <div className="max-w-[1560px] mx-auto px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/"
                className="flex items-center gap-2 font-bold transition-transform duration-200 hover:scale-[1.02]"
                aria-label="SignBridge AI Home"
              >
                <span className="brand-logo w-8 h-8 rounded-xl bg-gradient-to-br from-[#B88932] via-[#D6A84F] to-[#EAD9A6] text-[#101010] flex items-center justify-center shadow-[0_0_16px_rgba(214,168,79,0.35)] text-[15px] font-extrabold">
                  SB
                </span>
                <span className="brand-logo hidden sm:inline text-[18px] tracking-tight leading-none whitespace-nowrap text-[var(--text-primary)]">
                  SignBridge <span className="text-[var(--accent-primary)]">AI</span>
                </span>
              </Link>
            </div>

            <LayoutGroup id="primary-nav-tabs">
              <nav aria-label="Primary navigation" className="hidden lg:flex flex-1 min-w-0 flex-wrap items-center justify-center gap-0.5 xl:gap-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        `relative px-2 py-1 rounded-lg text-[11.5px] tracking-[0.01em] font-medium flex items-center gap-1 whitespace-nowrap no-underline transition-colors duration-200 ${
                          item.urgent
                            ? isActive
                              ? 'text-white font-semibold'
                              : accessibility.theme === 'light'
                                ? 'text-rose-600 hover:bg-rose-500/10'
                                : 'text-rose-400 hover:bg-rose-500/10'
                            : isActive
                              ? accessibility.theme === 'light'
                                ? 'text-[#101010] font-semibold'
                                : 'text-[#FFFFFF] font-semibold'
                              : accessibility.theme === 'light'
                                ? 'text-[#69645B] hover:text-[#202020] hover:bg-[#F0EDE5]'
                                : 'text-[#B8B3A9] hover:text-[#FFFFFF] hover:bg-[#202020]/80'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <motion.span
                              layoutId="activeTab"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className={`absolute inset-0 rounded-lg border-b-2 ${
                                item.urgent
                                  ? 'bg-rose-600 border-rose-300 shadow-[0_4px_14px_-4px_rgba(225,29,72,0.5)]'
                                  : accessibility.theme === 'light'
                                    ? 'bg-gradient-to-r from-[#B88932] to-[#EAD9A6] border-[#B88932] shadow-[0_4px_14px_-4px_rgba(184,137,50,0.45)]'
                                    : 'bg-[#202020] border-[#D6A84F] shadow-[0_4px_16px_-4px_rgba(214,168,79,0.35)]'
                              }`}
                            />
                          )}
                          <Icon
                            className={`relative z-10 w-3.5 h-3.5 shrink-0 ${
                              isActive && !item.urgent && accessibility.theme !== 'light'
                                ? 'text-[#D6A84F]'
                                : ''
                            }`}
                            aria-hidden="true"
                          />
                          <span className="relative z-10">{item.label}</span>
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </LayoutGroup>

            <div className="flex items-center gap-1.5 shrink-0">
              <div
                role="group"
                aria-label="Sign language mode"
                className="inline-flex rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] p-0.5 text-[11px] font-semibold"
              >
                {(['isl', 'asl'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setSignLanguage(mode)}
                    aria-pressed={signLanguage === mode}
                    className={`px-1.5 py-1 rounded-md uppercase transition-all ${
                      signLanguage === mode
                        ? 'bg-gradient-to-r from-[#B88932] to-[#EAD9A6] text-[#101010] font-bold shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={toggleThemeMode}
                aria-label={
                  accessibility.theme === 'light' ? 'Switch to Dark mode' : 'Switch to Light mode'
                }
                title={
                  accessibility.theme === 'light' ? 'Switch to Dark mode' : 'Switch to Light mode'
                }
                className="p-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)] transition-colors"
              >
                {accessibility.theme === 'light' ? (
                  <Moon className="w-4 h-4 text-[#B88932]" aria-hidden="true" />
                ) : (
                  <Sun className="w-4 h-4 text-[#D6A84F]" aria-hidden="true" />
                )}
              </button>

            <label htmlFor="global-lang-select" className="sr-only">
              Output Language
            </label>
            <select
              id="global-lang-select"
              value={speech.language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="max-w-[96px] text-xs font-medium rounded-lg px-2 py-1.5 border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]"
              aria-label="Select spoken and written output language"
            >
              <option value="en">English (EN)</option>
              <option value="te">తెలుగు (TE)</option>
              <option value="hi">हिन्दी (HI)</option>
            </select>

            <span
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-medium border ${
                isOnline
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-500'
              }`}
              title={isOnline ? 'Online mode' : 'Offline PWA mode'}
            >
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span className="hidden 2xl:inline">{isOnline ? 'Online' : 'Offline'}</span>
            </span>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)]"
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
            className="lg:hidden border-t border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-3 grid grid-cols-2 sm:grid-cols-3 gap-2"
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
                    `px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${
                      item.urgent
                        ? 'bg-rose-600/15 text-rose-500 border border-rose-500/30'
                        : isActive
                          ? 'bg-gradient-to-r from-[#B88932] to-[#EAD9A6] text-[#101010] font-semibold'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]'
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
        <SectionTransition sectionKey={location.pathname}>
          {outlet ? React.cloneElement(outlet, { key: location.pathname }) : null}
        </SectionTransition>
      </main>

      <footer className="border-t border-[var(--border-color)] bg-[var(--bg-card)]/90 text-[var(--text-secondary)] py-7 text-[13px] transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            <strong className="text-[var(--text-primary)]">
              SignBridge <span className="text-[var(--accent-primary)]">AI</span>
            </strong>{' '}
            — Every Sign Matters. Every Voice Deserves to Be Heard.
          </p>
          <p>
            Local-first landmark processing • WCAG 2.2 AA targeted • ISL Focus + ASL Primary Support
          </p>
        </div>
      </footer>
    </div>
    </MotionConfig>
  );
};
