import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Cpu,
  Globe,
  GraduationCap,
  HeartHandshake,
  Lock,
  MessageSquare,
  Mic,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useSettingsStore } from '../stores/useSettingsStore';
import { ISL_DICTIONARY } from '../data/islDictionary';

export const LandingPage: React.FC = () => {
  const { accessibility } = useSettingsStore();
  const [workflowTab, setWorkflowTab] = useState<'sign_to_speech' | 'speech_to_sign'>('sign_to_speech');
  const shouldAnimate = !accessibility.reducedMotion;

  const signToSpeechSteps = [
    { step: '1. Camera Input', desc: 'Webcam captures hands locally in-browser.' },
    { step: '2. Landmark Extraction', desc: 'MediaPipe extracts 21-point normalized 3D hand joints.' },
    { step: '3. AI Classification', desc: 'ONNX / calibrated model scores temporal sequences.' },
    { step: '4. Confidence Gate', desc: 'Low-confidence or unknown signs trigger clarification.' },
    { step: '5. ISL Sentence Builder', desc: 'SOV tokens (e.g., I + WATER + WANT) form natural text.' },
    { step: '6. Confirm & Speak', desc: 'User confirms before English, Telugu, or Hindi TTS.' },
  ];

  const speechToSignSteps = [
    { step: '1. Speech / Text Input', desc: 'Hearing speaker speaks via mic or types a message.' },
    { step: '2. Text Processing', desc: 'Normalizes filler words and extracts core concepts.' },
    { step: '3. ISL Phrase Matching', desc: 'Maps concepts to ISL glosses & WH-final grammar.' },
    { step: '4. Verified Demonstration', desc: 'Plays reviewed sign guides or experimental 3D prototype.' },
    { step: '5. Honest Fallback', desc: 'Unsupported words display as captions—never fabricated.' },
  ];

  const activeSteps = workflowTab === 'sign_to_speech' ? signToSpeechSteps : speechToSignSteps;

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/60 bg-gradient-to-b from-indigo-950/30 via-transparent to-transparent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={shouldAnimate ? { opacity: 0, y: 16 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Indian Sign Language (ISL) • English • Telugu • Hindi</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              Every Sign Matters.{' '}
              <span className="text-indigo-400">Every Voice Deserves to Be Heard.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-400 max-w-2xl leading-relaxed">
              SignBridge AI is a real-time, two-way communication platform connecting Deaf and hearing
              individuals through confidence-aware AI sign recognition, ISL grammar-aware sentence
              construction, multilingual voice synthesis, and verified reverse sign demonstrations.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/translate"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/20 transition-colors"
              >
                <Activity className="w-4 h-4" />
                <span>Start Live Translation</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to="/conversation"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-white font-semibold text-sm transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-indigo-400" />
                <span>Start Conversation</span>
              </Link>

              <Link
                to="/emergency"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-semibold text-sm transition-colors"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Emergency Board</span>
              </Link>
            </div>
          </motion.div>

          {/* Hero Live Architecture Preview Card */}
          <motion.div
            initial={shouldAnimate ? { opacity: 0, scale: 0.97 } : false}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="lg:col-span-5 rounded-2xl border border-slate-700/70 bg-slate-900/80 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                ISL Grammar-Aware Pipeline
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                Local-First Privacy
              </span>
            </div>

            <div className="space-y-3 text-sm">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-xs text-slate-400 mb-1">Recognized ISL Tokens (SOV)</div>
                <div className="flex flex-wrap gap-2 font-mono text-xs">
                  <span className="px-2.5 py-1 rounded bg-indigo-500/20 text-indigo-200">I</span>
                  <span className="px-2.5 py-1 rounded bg-indigo-500/20 text-indigo-200">WATER</span>
                  <span className="px-2.5 py-1 rounded bg-indigo-500/20 text-indigo-200">WANT</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-xs text-slate-400 mb-1">Confirmed Spoken Outputs</div>
                <div className="space-y-1 text-slate-100">
                  <p>
                    <strong className="text-indigo-300">EN:</strong> I want some water.
                  </p>
                  <p>
                    <strong className="text-indigo-300">TE:</strong> నాకు కొంచెం నీళ్ళు కావాలి.
                  </p>
                  <p>
                    <strong className="text-indigo-300">HI:</strong> मुझे थोड़ा पानी चाहिए।
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="font-bold text-white text-base">{ISL_DICTIONARY.length}</div>
                <div className="text-slate-400">ISL Glosses</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="font-bold text-white text-base">3</div>
                <div className="text-slate-400">Languages</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="font-bold text-white text-base">PWA</div>
                <div className="text-slate-400">Offline Ready</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Interactive Workflow Visualization */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold">Two-Way Communication Workflow</h2>
            <p className="text-sm text-slate-400 mt-1">
              Explore how SignBridge AI bridges visual sign language and spoken/written languages.
            </p>
          </div>
          <div className="inline-flex rounded-xl p-1 bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setWorkflowTab('sign_to_speech')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                workflowTab === 'sign_to_speech'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Sign → Speech
            </button>
            <button
              type="button"
              onClick={() => setWorkflowTab('speech_to_sign')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                workflowTab === 'speech_to_sign'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Speech → Sign
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeSteps.map((item) => (
            <div
              key={item.step}
              className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-2"
            >
              <div className="text-sm font-bold text-indigo-300">{item.step}</div>
              <p className="text-sm text-slate-300">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Core Capabilities & Scenarios */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold">Designed for Real-World Impact</h2>
          <p className="text-sm text-slate-400 mt-1">
            Built for public service desks, hospitals, classrooms, and everyday conversations.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: ShieldCheck,
              title: 'Confidence-Aware AI',
              desc: 'Never speaks unconfirmed low-confidence guesses. Shows top-3 predictions and requests clarification.',
            },
            {
              icon: Volume2,
              title: 'Multilingual Voice',
              desc: 'Speaks confirmed sentences in English, Telugu, and Hindi with explicit voice-availability checks.',
            },
            {
              icon: GraduationCap,
              title: 'AI Learning Coach',
              desc: 'Interactive ISL lessons with live landmark DTW motion similarity feedback.',
            },
            {
              icon: Lock,
              title: 'Local-First Privacy',
              desc: 'Webcam frames stay on-device. Conversation history is session-only unless you opt in.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-base">{feat.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Architecture & Limitations */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-4">
          <div className="flex items-center gap-2 text-indigo-300 font-semibold text-sm">
            <Cpu className="w-4 h-4" />
            <span>Technology Architecture</span>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li>• <strong>Computer Vision:</strong> MediaPipe Hand &amp; Pose Landmarker (in-browser WASM/GPU)</li>
            <li>• <strong>AI Inference:</strong> Modular ONNX Runtime Web + Personalized KNN/DTW Calibration</li>
            <li>• <strong>Training Pipeline:</strong> Python, NumPy, scikit-learn, signer-split validation</li>
            <li>• <strong>Backend:</strong> FastAPI + Pydantic + SQLite (opt-in feedback &amp; optional Gemini refinement)</li>
            <li>• <strong>Offline PWA:</strong> Service Worker + IndexedDB local storage</li>
          </ul>
        </div>

        <div className="p-6 rounded-2xl border border-amber-500/30 bg-amber-950/20 space-y-4">
          <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm">
            <HeartHandshake className="w-4 h-4" />
            <span>Supported Vocabulary &amp; Scientific Honesty</span>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            SignBridge AI currently includes a starter vocabulary of <strong>{ISL_DICTIONARY.length} ISL glosses</strong>{' '}
            and 9 emergency phrases. MediaPipe extracts hand landmarks only—it is not a full sign language
            translator by itself. Without a trained ONNX model loaded in <code className="text-amber-200">/public/models/</code>,
            you can use <strong>Personal AI Calibration</strong> to train your own signs locally in seconds or
            enable the explicitly labeled <strong>Demo Simulation Mode</strong> in Settings.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link to="/dictionary" className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 hover:underline">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Browse ISL Dictionary</span>
            </Link>
            <Link to="/calibration" className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 hover:underline">
              <Mic className="w-3.5 h-3.5" />
              <span>Calibrate Personal Signs</span>
            </Link>
            <Link to="/about" className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 hover:underline">
              <Globe className="w-3.5 h-3.5" />
              <span>Read Full Impact &amp; Limitations</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
