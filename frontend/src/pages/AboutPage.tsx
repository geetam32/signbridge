import React from 'react';
import { Cpu, Globe, HeartHandshake, ShieldCheck } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">About SignBridge AI &amp; Social Impact</h1>
        <p className="text-slate-400 text-sm">
          Every Sign Matters. Every Voice Deserves to Be Heard.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-3">
        <div className="flex items-center gap-2 text-indigo-300 font-semibold">
          <HeartHandshake className="w-5 h-5" />
          <h2>Why SignBridge AI Exists</h2>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          Millions of Deaf and hard-of-hearing individuals in India use Indian Sign Language (ISL) as their
          primary language, yet public service desks, hospitals, schools, and transit hubs rarely have
          qualified interpreters on site. SignBridge AI is built as a respectful, assistive bridge—not a
          replacement for human interpreters—combining real-time vision landmarks, confidence-gated AI,
          and multilingual voice synthesis.
        </p>
      </section>

      <section className="grid md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-3">
          <div className="flex items-center gap-2 text-indigo-300 font-semibold">
            <Globe className="w-5 h-5" />
            <h2>ISL Grammar Is Not Word-for-Word English</h2>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            ISL follows its own linguistic grammar, frequently using Subject-Object-Verb (SOV) order
            and placing WH-question words at the end (e.g., <code>BATHROOM + WHERE</code> or{' '}
            <code>I + WATER + WANT</code>). SignBridge AI preserves the original recognized glosses
            for transparency while constructing natural English, Telugu, and Hindi sentences.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-3">
          <div className="flex items-center gap-2 text-emerald-300 font-semibold">
            <ShieldCheck className="w-5 h-5" />
            <h2>Scientific Honesty &amp; Current Limitations</h2>
          </div>
          <ul className="text-sm text-slate-300 space-y-1.5">
            <li>• MediaPipe extracts hand/pose landmarks; it is not a translation model on its own.</li>
            <li>• Without an ONNX model trained on a reviewed ISL dataset, live recognition uses your local Personal Calibration samples or explicit Demo Simulation Mode.</li>
            <li>• The Three.js 3D avatar is explicitly labeled experimental until validated by ISL-fluent reviewers.</li>
          </ul>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-3">
        <div className="flex items-center gap-2 text-indigo-300 font-semibold">
          <Cpu className="w-5 h-5" />
          <h2>3-Minute Hackathon Demonstration Script</h2>
        </div>
        <ol className="text-sm text-slate-300 space-y-1.5 list-decimal list-inside">
          <li>Open <strong>Live Translator</strong> (or <strong>Two-Way Chat</strong>) as a Deaf student at a public service desk.</li>
          <li>Sign or simulate <code>I + WATER + WANT</code>; observe ISL SOV sentence construction into &quot;I want some water.&quot;</li>
          <li>Click <strong>Confirm Sentence</strong>, then <strong>Speak</strong> in English or Telugu.</li>
          <li>On the Hearing Person&apos;s side, speak or type a reply and view the ISL demonstration sequence.</li>
          <li>Demonstrate <strong>Unknown Sign Rejection</strong> (nothing spoken when confidence is low).</li>
          <li>Open the <strong>Emergency Board</strong> and toggle offline mode to show PWA resilience.</li>
        </ol>
      </section>
    </div>
  );
};
