import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Camera,
  Cpu,
  Globe,
  GraduationCap,
  HeartHandshake,
  MessageSquareText,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { ASL_DICTIONARY } from '../data/aslDictionary';
import { SectionStaggerItem } from '../components/animations/SectionTransition';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <SectionStaggerItem>
        <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-primary)] text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Dual Mode · ISL Focus &amp; ASL Primary Recognition</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
              About SignBridge AI &amp; Architecture
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-3xl">
              Every Sign Matters. Every Voice Deserves to Be Heard. SignBridge AI is a local-first,
              two-way sign language platform centering <strong className="text-[var(--text-primary)]">Indian Sign Language (ISL)</strong>{' '}
              video reference libraries alongside <strong className="text-[var(--text-primary)]">American Sign Language (ASL)</strong>{' '}
              real-time vision landmarks, grammar construction, and a unified 360° 3D signer avatar.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/85 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[var(--accent-primary)] font-semibold">Vocabulary</p>
              <p className="text-lg font-bold text-[var(--text-primary)]">27 ISL + {ASL_DICTIONARY.length} ASL</p>
              <p className="text-[11px] text-[var(--text-secondary)]">Drive A–Z videos &amp; 3D signs</p>
            </div>
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/85 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[var(--accent-primary)] font-semibold">3D Signer</p>
              <p className="text-lg font-bold text-[var(--text-primary)]">360° Interactive</p>
              <p className="text-[11px] text-[var(--text-secondary)]">Signing &amp; full-body views</p>
            </div>
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/85 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[var(--accent-primary)] font-semibold">Privacy</p>
              <p className="text-lg font-bold text-[var(--text-primary)]">Local-First</p>
              <p className="text-[11px] text-[var(--text-secondary)]">In-browser MediaPipe AI</p>
            </div>
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/85 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[var(--accent-primary)] font-semibold">Accessibility</p>
              <p className="text-lg font-bold text-[var(--text-primary)]">WCAG 2.2 AA</p>
              <p className="text-[11px] text-[var(--text-secondary)]">EN, TE &amp; HI speech output</p>
            </div>
          </div>
        </div>
      </SectionStaggerItem>

      <SectionStaggerItem>
        <section className="glass-card rounded-3xl p-6 sm:p-7 space-y-3">
          <div className="flex items-center gap-2 text-[var(--accent-primary)] font-semibold">
            <HeartHandshake className="w-5 h-5" />
            <h2 className="text-xl font-bold text-[var(--text-primary)]">Why SignBridge AI Exists</h2>
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Deaf and hard-of-hearing individuals across North America use American Sign Language (ASL) as their
            primary language, yet public service desks, hospitals, schools, and transit hubs rarely have
            qualified interpreters on site. SignBridge AI is built as a respectful, assistive bridge—not a
            replacement for human interpreters—combining real-time vision landmarks, confidence-gated AI,
            authentic ASL grammar construction, and spoken output.
          </p>
        </section>
      </SectionStaggerItem>

      <SectionStaggerItem>
        <section className="grid md:grid-cols-2 gap-6">
          <div className="glass-card rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-[var(--accent-primary)] font-semibold">
              <Globe className="w-5 h-5" />
              <h2 className="text-xl font-bold text-[var(--text-primary)]">ASL Grammar Is Not Word-for-Word English</h2>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              ASL has its own distinct grammar, often using Topic-Comment structure, Time-Topic-Comment order,
              WH-final questions (e.g., <code className="text-[var(--text-primary)]">BATHROOM + WHERE</code> or{' '}
              <code className="text-[var(--text-primary)]">I + WATER + WANT</code>), and facial non-manual markers.
              SignBridge AI preserves recognized ASL glosses for transparency while constructing natural spoken
              English, Telugu, or Hindi sentences.
            </p>
          </div>

          <div className="glass-card rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-emerald-500 font-semibold">
              <ShieldCheck className="w-5 h-5" />
              <h2 className="text-xl font-bold text-[var(--text-primary)]">Scientific Honesty &amp; Current Scope</h2>
            </div>
            <ul className="text-sm text-[var(--text-secondary)] space-y-2 leading-relaxed">
              <li>
                • MediaPipe extracts 21-point hand, pose, and face landmarks locally; landmarks are fed into
                geometric classifiers, DTW personal calibration, or optional ONNX models rather than raw video uploads.
              </li>
              <li>
                • Low-confidence frames surface explicit unknown-sign protection so unverified predictions are
                never spoken automatically.
              </li>
              <li>
                • The unified Three.js 3D SignBridge signer provides 360° visual sign &amp; assistant playback
                and remains continuously refined alongside ASL-fluent review.
              </li>
            </ul>
          </div>
        </section>
      </SectionStaggerItem>

      <SectionStaggerItem>
        <section className="glass-card rounded-3xl p-6 sm:p-7 space-y-5">
          <div className="flex items-center gap-2 text-[var(--accent-primary)] font-semibold">
            <Cpu className="w-5 h-5" />
            <h2 className="text-xl font-bold text-[var(--text-primary)]">3-Minute Demonstration Guide</h2>
          </div>
          <ol className="text-sm text-[var(--text-secondary)] space-y-2 list-decimal list-inside leading-relaxed">
            <li>Open <strong className="text-[var(--text-primary)]">Live Translator</strong> (or <strong className="text-[var(--text-primary)]">Two-Way Chat</strong>) as a Deaf signer at a public service desk.</li>
            <li>Sign or simulate <code className="text-[var(--text-primary)]">I + WATER + WANT</code>; observe ASL Topic-Comment construction into &quot;I want some water.&quot;</li>
            <li>Click <strong className="text-[var(--text-primary)]">Confirm Sentence</strong>, then <strong className="text-[var(--text-primary)]">Speak</strong> in EN, TE, or HI.</li>
            <li>On the Hearing Person&apos;s side, speak or type a reply to play sequential 360° 3D ASL demonstrations.</li>
            <li>Test <strong className="text-[var(--text-primary)]">Unknown Sign Rejection</strong> and open <strong className="text-[var(--text-primary)]">ASL Academy</strong> to inspect lessons in 360° view.</li>
            <li>Open the <strong className="text-[var(--text-primary)]">Emergency Board</strong> to verify zero-latency offline phrase communication.</li>
          </ol>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <Link
              to="/translate"
              className="btn-gold-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all"
            >
              <Camera className="w-3.5 h-3.5" />
              Live Translator
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/conversation"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs font-semibold transition-colors"
            >
              <MessageSquareText className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Two-Way Chat
            </Link>
            <Link
              to="/tutor"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs font-semibold transition-colors"
            >
              <GraduationCap className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              ASL Academy
            </Link>
            <Link
              to="/dictionary"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs font-semibold transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Dictionary
            </Link>
            <Link
              to="/calibration"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs font-semibold transition-colors"
            >
              <Sliders className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Calibration
            </Link>
            <Link
              to="/emergency"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 text-xs font-semibold transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Emergency
            </Link>
          </div>
        </section>
      </SectionStaggerItem>
    </div>
  );
};
