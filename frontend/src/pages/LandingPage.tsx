import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Cpu,
  GraduationCap,
  HeartHandshake,
  Mic,
  Send,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { ASL_DICTIONARY } from '../data/aslDictionary';
import { HeroCalibration } from '../components/animations/HeroCalibration';
import { SectionStaggerItem } from '../components/animations/SectionTransition';

const FLOATING_PARTICLES = [
  { top: '12%', left: '8%', size: 5, delay: '0s' },
  { top: '26%', left: '42%', size: 4, delay: '1.2s' },
  { top: '68%', left: '14%', size: 6, delay: '2.1s' },
  { top: '18%', left: '88%', size: 5, delay: '0.8s' },
  { top: '76%', left: '62%', size: 4, delay: '1.8s' },
  { top: '48%', left: '92%', size: 5, delay: '2.8s' },
];

export const LandingPage: React.FC = () => {
  const [feedbackName, setFeedbackName] = useState('');
  const [feedbackSign, setFeedbackSign] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackConsented, setFeedbackConsented] = useState(true);
  const [feedbackStatus, setFeedbackStatus] = useState<string | null>(null);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [consentedCount, setConsentedCount] = useState<number | null>(null);

  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

  useEffect(() => {
    fetch(`${apiBase}/api/feedback/stats`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.consented_feedback_count === 'number') {
          setConsentedCount(data.consented_feedback_count);
        }
      })
      .catch(() => {
        // Backend stats optional when running offline
      });
  }, [apiBase]);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackMessage.trim()) return;
    setSubmittingFeedback(true);
    setFeedbackStatus(null);
    try {
      const response = await fetch(`${apiBase}/api/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consented: feedbackConsented,
          recognized_tokens: feedbackSign.trim() ? [feedbackSign.trim().toUpperCase()] : ['GENERAL_FEEDBACK'],
          suggested_sentence: feedbackName.trim() || 'Community Contributor',
          corrected_sentence: feedbackMessage.trim(),
          language: 'en',
        }),
      });
      if (!response.ok) {
        throw new Error('Failed to submit feedback');
      }
      const data = await response.json();
      setFeedbackStatus(
        data.stored
          ? 'Thank you! Your consented ASL feedback was recorded.'
          : 'Received (not stored because consent was unchecked).'
      );
      setFeedbackMessage('');
      setFeedbackSign('');
      if (data.stored && typeof consentedCount === 'number') {
        setConsentedCount(consentedCount + 1);
      }
    } catch {
      setFeedbackStatus('Unable to reach the feedback server right now. Check that FastAPI is running on port 8000.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  return (
    <div className="space-y-12 pb-10">
      {/* 1. Hero Section - SignBridge AI */}
      <section className="relative overflow-hidden max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-6">
        {/* Animated Obsidian Gold Radial Background Aura + Floating Particles */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 w-[540px] h-[540px] rounded-full blur-3xl animate-hero-aura"
          style={{
            background:
              'radial-gradient(circle, rgba(214, 168, 79, 0.2) 0%, rgba(184, 137, 50, 0.1) 45%, transparent 72%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 right-8 w-[420px] h-[420px] rounded-full blur-3xl animate-hero-aura"
          style={{
            animationDelay: '3.5s',
            background: 'radial-gradient(circle, rgba(234, 217, 166, 0.16) 0%, transparent 70%)',
          }}
        />
        {FLOATING_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full bg-[#D6A84F]/70 animate-float-particle"
            style={{
              top: p.top,
              left: p.left,
              width: p.size,
              height: p.size,
              animationDelay: p.delay,
              boxShadow: '0 0 10px rgba(214, 168, 79, 0.6)',
            }}
          />
        ))}

        <HeroCalibration signCount={ASL_DICTIONARY.length} />
      </section>

      {/* 2. Start ASL Translation */}
      <SectionStaggerItem>
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.4 }}
        className="max-w-7xl mx-auto px-4 sm:px-6"
      >
        <div className="glass-card rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
              02 · Real-Time Studio
            </span>
            <h2 className="text-2xl font-bold text-[var(--text-primary)]">Start ASL Translation</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Open the camera studio to sign ASL words, sentences, numbers (1–10), and official one-handed
              ASL A–Z fingerspelling with confidence scoring, unknown-sign protection, and correction reporting.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/translate"
              className="btn-gold-primary inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold transition-all duration-300"
            >
              <Camera className="w-4 h-4" />
              Launch Live Translator
            </Link>
            <Link
              to="/calibration"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] text-sm font-medium transition-all duration-300"
            >
              Calibrate Camera
            </Link>
          </div>
        </div>
      </motion.section>
      </SectionStaggerItem>

      {/* 3. ASL to Text & Speech + 4. Text & Speech to ASL */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        <div className="glass-card rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--accent-primary)]">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs uppercase tracking-wider text-[var(--accent-primary)] font-semibold">03 · Deaf to Hearing</span>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">ASL to Text &amp; Speech</h2>
            </div>
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            MediaPipe Hand, Pose, and Face landmarks run locally in your browser. Static and dynamic ASL glosses
            are ordered using ASL Topic-Comment / WH-final grammar rules and spoken aloud via Speech Synthesis.
          </p>
          <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              Shows live confidence meter and explicit unknown-sign message below threshold
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              Recognizes facial non-manual markers alongside static &amp; dynamic ASL handshapes
            </li>
          </ul>
          <Link to="/translate" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline transition-colors">
            Open ASL to Text &amp; Speech <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--accent-primary)]">
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs uppercase tracking-wider text-[var(--accent-primary)] font-semibold">04 · Hearing to Deaf</span>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">Text &amp; Speech to ASL</h2>
            </div>
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Type or speak in the Two-Way Live Communication workspace. SignBridge AI structures the phrase
            into authentic ASL gloss sequence order (WH-final &amp; Topic-Comment), removes English filler words,
            and plays sequential 3D ASL demonstrations.
          </p>
          <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              Never fabricates word-for-word English guesses; flags unsupported words honestly
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              WebSocket live room synchronization for remote two-way conversations
            </li>
          </ul>
          <Link to="/conversation" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline transition-colors">
            Open Text &amp; Speech to ASL <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </motion.section>

      {/* 5. Learn American Sign Language + 6. ASL Dictionary */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        <div className="glass-card rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--accent-primary)]">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs uppercase tracking-wider text-[var(--accent-primary)] font-semibold">05 · Guided Curriculum</span>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">Learn American Sign Language</h2>
            </div>
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Explore the ASL Learning Academy featuring one-handed ASL A–Z fingerspelling, ASL numbers 1–10,
            everyday phrases, emergency signs, ASL sentence construction drills, and interactive quizzes.
          </p>
          <Link
            to="/tutor"
            className="btn-gold-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300"
          >
            Enter ASL Academy <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--accent-primary)]">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs uppercase tracking-wider text-[var(--accent-primary)] font-semibold">06 · Dual Dictionary</span>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">ISL Video Library &amp; ASL Dictionary</h2>
            </div>
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Browse the searchable A–Z Indian Sign Language (ISL) Google Drive video library (27 folders)
            alongside {ASL_DICTIONARY.length} American Sign Language (ASL) signs with 360° 3D posture playback.
          </p>
          <Link
            to="/dictionary"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] text-sm font-semibold transition-all duration-300"
          >
            Browse ISL &amp; ASL Dictionary <ArrowRight className="w-4 h-4 text-[var(--accent-primary)]" />
          </Link>
        </div>
      </motion.section>

      {/* 7. How It Works */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4 }}
        className="max-w-7xl mx-auto px-4 sm:px-6"
      >
        <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <span className="text-xs uppercase tracking-wider text-[var(--accent-primary)] font-semibold">07 · Architecture</span>
            <h2 className="text-2xl font-bold text-[var(--text-primary)]">How It Works</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              {
                step: '01',
                title: 'Capture Landmarks',
                desc: 'MediaPipe extracts 21-point hand landmarks, upper-body pose anchors, and face blendshapes locally.',
              },
              {
                step: '02',
                title: 'Classify ASL Signs',
                desc: 'Temporal smoothing and ONNX/geometric classifiers match authentic ASL signs and one-handed A–Z.',
              },
              {
                step: '03',
                title: 'Apply ASL Grammar',
                desc: 'Tokens are ordered via ASL Topic-Comment & WH-final syntax into natural English sentences.',
              },
              {
                step: '04',
                title: 'Speak & Sync Live',
                desc: 'Output is spoken via Web Speech API and optionally synced across rooms via FastAPI WebSockets.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/85 p-4 space-y-2 transition-all duration-300 hover:border-[var(--accent-primary)]/60"
              >
                <span className="text-xs font-bold text-[var(--accent-primary)]">STEP {item.step}</span>
                <h3 className="text-lg leading-tight font-semibold text-[var(--text-primary)]">{item.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 8. About the Project */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4 }}
        className="max-w-7xl mx-auto px-4 sm:px-6"
      >
        <div className="glass-card rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
          <div className="space-y-3">
            <span className="text-xs uppercase tracking-wider text-[var(--accent-primary)] font-semibold">08 · Mission &amp; Ethics</span>
            <h2 className="text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
              <HeartHandshake className="w-6 h-6 text-[var(--accent-primary)]" />
              About the Project
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              SignBridge AI focuses on <strong className="text-[var(--text-primary)]">Indian Sign Language (ISL)</strong>{' '}
              through a curated A–Z Drive video library while running{' '}
              <strong className="text-[var(--text-primary)]">American Sign Language (ASL)</strong> as its primary
              real-time MediaPipe recognition, fingerspelling, and 3D signer engine.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/about" className="text-sm font-semibold text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1 transition-colors">
                Read Technical Honesty &amp; Architecture <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/85 p-4 space-y-1.5">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              <h3 className="text-lg leading-tight font-semibold text-[var(--text-primary)]">No Fabricated Accuracy</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Includes reproducible training scripts for reviewed ASL datasets (e.g., WLASL / MS-ASL) and transparent confidence reporting.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/85 p-4 space-y-1.5">
              <Cpu className="w-5 h-5 text-[var(--accent-primary)]" />
              <h3 className="text-lg leading-tight font-semibold text-[var(--text-primary)]">Privacy First</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Webcam frames stay in-browser. Only consented text corrections or feedback are saved when opted in.
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 9. Contact and Feedback */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4 }}
        className="max-w-7xl mx-auto px-4 sm:px-6"
      >
        <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs uppercase tracking-wider text-[var(--accent-primary)] font-semibold">
                09 · Community Validation
              </span>
              <h2 className="text-2xl font-bold text-[var(--text-primary)]">Contact and Feedback</h2>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                Report ASL variations, sign corrections, or accessibility suggestions to help improve SignBridge AI.
              </p>
            </div>
            {consentedCount !== null && (
              <span className="px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] text-xs text-[var(--text-primary)]">
                Community feedback entries saved: <strong>{consentedCount}</strong>
              </span>
            )}
          </div>

          <form onSubmit={handleFeedbackSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              value={feedbackName}
              onChange={(e) => setFeedbackName(e.target.value)}
              placeholder="Your name or organization (optional)"
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70"
            />
            <input
              type="text"
              value={feedbackSign}
              onChange={(e) => setFeedbackSign(e.target.value)}
              placeholder="ASL sign / context (e.g., THANK_YOU - Standard ASL)"
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70"
            />
            <textarea
              rows={3}
              value={feedbackMessage}
              onChange={(e) => setFeedbackMessage(e.target.value)}
              placeholder="Describe the ASL sign correction, grammar suggestion, or feedback..."
              required
              className="md:col-span-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70"
            />
            <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-4">
              <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={feedbackConsented}
                  onChange={(e) => setFeedbackConsented(e.target.checked)}
                />
                <span>I consent to storing this text feedback to improve ASL accuracy</span>
              </label>

              <motion.button
                whileHover={{ y: -1, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={submittingFeedback}
                className="btn-gold-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl disabled:opacity-60 text-sm font-semibold transition-all duration-300"
              >
                <Send className="w-4 h-4" />
                {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
              </motion.button>
            </div>
            {feedbackStatus && (
              <p className="md:col-span-2 text-xs text-[var(--text-primary)] bg-[var(--bg-secondary)] border border-[var(--accent-primary)]/40 rounded-xl px-3.5 py-2">
                {feedbackStatus}
              </p>
            )}
          </form>
        </div>
      </motion.section>
    </div>
  );
};
