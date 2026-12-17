import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, HelpCircle, RotateCcw, Sparkles } from 'lucide-react';
import { CATEGORY_LABELS, ASL_DICTIONARY } from '../data/aslDictionary';
import { WebcamSignCanvas } from '../components/camera/WebcamSignCanvas';
import { SignDemonstrationPlayer } from '../components/sign/SignDemonstrationPlayer';
import { computeDtwDistance, extractFrameFeatureVector } from '../services/ai/landmarkProcessor';
import { buildSentenceFromTokens } from '../services/sentenceBuilder';
import { indexedDbService } from '../services/indexedDbService';
import type { FrameLandmarks, SignCategory } from '../types/sign';
import { useSettingsStore } from '../stores/useSettingsStore';

interface QuizQuestion {
  id: string;
  prompt: string;
  signId?: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

const ASL_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    prompt: 'How are letters A–Z fingerspelled in official American Sign Language (ASL)?',
    options: [
      'One-handed manual alphabet for all 26 letters (with dynamic J & Z motion)',
      'Two-handed fingerspelling for all 26 letters',
      'Mouth shapes only without hands',
    ],
    answerIndex: 0,
    explanation: 'Official ASL uses a one-handed manual alphabet for all 26 letters A–Z, with motion for J and Z.',
  },
  {
    id: 'q2',
    prompt: 'Which ASL token order correctly asks "Where is the bathroom?" with furrowed brows?',
    options: ['WHERE + IS + BATHROOM', 'BATHROOM + WHERE', 'IS + BATHROOM + WHERE'],
    answerIndex: 1,
    explanation: 'In ASL WH-question grammar, WH-signs (WHAT, WHERE) typically appear at the end of the sentence with lowered/furrowed eyebrows.',
  },
  {
    id: 'q3',
    prompt: 'Watch the 3D sign avatar and identify this ASL sign:',
    signId: 'asl-water',
    options: ['WATER', 'SORRY', 'HELLO'],
    answerIndex: 0,
    explanation: 'WATER in ASL taps an ASL "W" handshape (index, middle, ring fingers up) gently against the chin.',
  },
  {
    id: 'q4',
    prompt: 'Which ASL token sequence demonstrates Topic-Comment order for "I want some water"?',
    options: ['WANT + I + WATER', 'WATER + I + WANT (or I + WATER + WANT)', 'IS + WATER + WANT'],
    answerIndex: 1,
    explanation: 'ASL frequently uses Topic-Comment grammar (WATER, I WANT) or subject-object-verb/SVO without English filler words like "is" or "some".',
  },
  {
    id: 'q5',
    prompt: 'Watch the 3D sign avatar and identify this ASL sign:',
    signId: 'asl-thank-you',
    options: ['PAIN', 'THANK_YOU', 'BUS'],
    answerIndex: 1,
    explanation: 'THANK_YOU starts with flat fingertips touching the chin and moving forward and slightly down.',
  },
];

const SENTENCE_MODULES = [
  { id: 'sent-water', title: 'Requesting Water (Topic-Comment)', tokens: ['WATER', 'I', 'WANT'] },
  { id: 'sent-bathroom', title: 'Asking Location (WH-Final)', tokens: ['BATHROOM', 'WHERE'] },
  { id: 'sent-know', title: 'Confirming Knowledge', tokens: ['I', 'KNOW'] },
  { id: 'sent-help', title: 'Emergency Assistance', tokens: ['I', 'HELP', 'NEED'] },
];

export const AiTutorPage: React.FC = () => {
  const [academyTab, setAcademyTab] = useState<'lessons' | 'sentences' | 'quiz'>('lessons');
  const [category, setCategory] = useState<'all' | SignCategory>('alphabets');
  const [selectedId, setSelectedId] = useState<string>('asl-a');
  const [selectedSentenceIdx, setSelectedSentenceIdx] = useState(0);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [practiceScore, setPracticeScore] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string>('Start camera to practice hand positioning.');

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const bufferRef = useRef<number[][]>([]);
  const { speech } = useSettingsStore();

  useEffect(() => {
    indexedDbService
      .getPreference<string[]>('tutor_completed', [])
      .then(setCompletedIds)
      .catch(() => {});
  }, []);

  const filtered = ASL_DICTIONARY.filter(
    (s) => category === 'all' || s.category === category
  );
  const currentSign = ASL_DICTIONARY.find((s) => s.id === selectedId) || filtered[0] || ASL_DICTIONARY[0];

  const handlePracticeFrame = useCallback(
    async (frame: FrameLandmarks | null) => {
      if (!frame || frame.handedness.length === 0) {
        setFeedback('Position your hand(s) clearly in frame to begin.');
        return;
      }

      if (currentSign.twoHanded && frame.handedness.length < 2) {
        setFeedback(`This is a two-handed ASL sign (${currentSign.gloss}). Show both hands.`);
        return;
      }

      const vec = extractFrameFeatureVector(frame);
      bufferRef.current.push(vec);
      if (bufferRef.current.length > 20) bufferRef.current.shift();

      if (bufferRef.current.length >= 10) {
        const samples = await indexedDbService.getAllCalibrationSamples();
        const matching = samples.filter((s) => s.gloss === currentSign.gloss);

        if (matching.length > 0) {
          const dist = computeDtwDistance(bufferRef.current, matching[0].sequenceFrames);
          const sim = Math.max(0, Math.min(100, Math.round(Math.exp(-dist * 2.2) * 100)));
          setPracticeScore(sim);
          setFeedback(
            sim >= 70
              ? `Motion similarity: ${sim}% (compared against your calibrated ASL reference).`
              : `Motion similarity: ${sim}%. Adjust timing and hand shape, then retry.`
          );
          if (sim >= 70 && !completedIds.includes(currentSign.id)) {
            const next = [...completedIds, currentSign.id];
            setCompletedIds(next);
            await indexedDbService.setPreference('tutor_completed', next);
          }
        } else {
          setFeedback(
            `Hand tracking active (${frame.handedness.join(' + ')}). Calibrate "${currentSign.gloss}" in Calibration to enable DTW motion comparison.`
          );
        }
      }
    },
    [completedIds, currentSign]
  );

  const activeSentenceModule = SENTENCE_MODULES[selectedSentenceIdx];
  const activeSentenceSigns = activeSentenceModule.tokens
    .map((g) => ASL_DICTIONARY.find((s) => s.gloss === g))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const constructedExample = buildSentenceFromTokens(activeSentenceModule.tokens);

  const currentQuestion = ASL_QUIZ_QUESTIONS[quizIndex];
  const quizSign = currentQuestion.signId
    ? ASL_DICTIONARY.find((s) => s.id === currentQuestion.signId)
    : undefined;

  const handleAnswerQuiz = (idx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    if (idx === currentQuestion.answerIndex) {
      setQuizCorrectCount((c) => c + 1);
    }
  };

  const handleNextQuiz = () => {
    if (quizIndex + 1 >= ASL_QUIZ_QUESTIONS.length) {
      setQuizFinished(true);
    } else {
      setQuizIndex((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const handleRestartQuiz = () => {
    setQuizIndex(0);
    setSelectedOption(null);
    setQuizCorrectCount(0);
    setQuizFinished(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">ASL Learning Academy</h1>
          <p className="text-sm text-slate-400 mt-1">
            ASL Mode Active – Strictly American Sign Language. Learn one-handed ASL alphabets (A–Z), ASL numbers (0–9), everyday phrases, sentence grammar, and interactive quizzes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-700 bg-slate-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setAcademyTab('lessons')}
              className={`px-3 py-1.5 rounded-lg font-semibold ${
                academyTab === 'lessons' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Sign Lessons
            </button>
            <button
              type="button"
              onClick={() => setAcademyTab('sentences')}
              className={`px-3 py-1.5 rounded-lg font-semibold ${
                academyTab === 'sentences' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Sentence Construction
            </button>
            <button
              type="button"
              onClick={() => setAcademyTab('quiz')}
              className={`px-3 py-1.5 rounded-lg font-semibold ${
                academyTab === 'quiz' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Interactive Quiz
            </button>
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-200 text-xs font-semibold">
            <Award className="w-4 h-4" />
            <span>{completedIds.length} / {ASL_DICTIONARY.length} practiced</span>
          </div>
        </div>
      </div>

      {academyTab === 'lessons' && (
        <>
          <div className="flex flex-wrap gap-2">
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key as 'all' | SignCategory)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                  category === key
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 rounded-2xl border border-slate-700/60 bg-slate-900/70 p-4 space-y-2 max-h-[540px] overflow-y-auto">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">
                ASL Lessons ({filtered.length})
              </h2>
              {filtered.map((item) => {
                const done = completedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setPracticeScore(null);
                      bufferRef.current = [];
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs transition-colors ${
                      currentSign.id === item.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-950/60 hover:bg-slate-800 text-slate-200'
                    }`}
                  >
                    <div>
                      <div className="font-semibold">{item.gloss}</div>
                      <div className="opacity-75">{item.meanings[speech.language]}</div>
                    </div>
                    {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 space-y-6">
              <SignDemonstrationPlayer
                signs={[currentSign]}
                language={speech.language}
                avatarVariant="mascot"
              />

              <div className="rounded-2xl border border-slate-700/60 bg-slate-900/70 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-base text-white">Live ASL Practice Camera</h2>
                  <button
                    type="button"
                    onClick={() => {
                      bufferRef.current = [];
                      setPracticeScore(null);
                      setFeedback('Buffer cleared. Perform the sign again.');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Retry</span>
                  </button>
                </div>

                <WebcamSignCanvas onFrameLandmarks={handlePracticeFrame} compact />

                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Practice Feedback</span>
                    {practiceScore !== null && (
                      <span className="font-semibold text-sky-300">
                        DTW Similarity: {practiceScore}%
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-200">{feedback}</p>
                  <p className="text-[11px] text-slate-500">
                    Note: Motion similarity compares against your calibrated ASL samples using hand landmarks.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {academyTab === 'sentences' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 rounded-2xl border border-slate-700/60 bg-slate-900/70 p-4 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">
              ASL Sentence Modules
            </h2>
            {SENTENCE_MODULES.map((mod, idx) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => setSelectedSentenceIdx(idx)}
                className={`w-full text-left px-3 py-3 rounded-xl text-xs space-y-1 ${
                  selectedSentenceIdx === idx
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-950/60 hover:bg-slate-800 text-slate-200'
                }`}
              >
                <div className="font-semibold">{mod.title}</div>
                <div className="font-mono opacity-80">{mod.tokens.join(' + ')}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-2xl border border-blue-500/30 bg-blue-950/20 p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
                <Sparkles className="w-4 h-4" />
                <span>{constructedExample.ruleApplied}</span>
              </div>
              <div className="font-mono text-sm text-white">
                ASL Gloss Sequence: {activeSentenceModule.tokens.join(' → ')}
              </div>
              <div className="text-sm text-slate-200">
                Meaning ({speech.language.toUpperCase()}):{' '}
                <strong>{constructedExample.translations[speech.language]}</strong>
              </div>
            </div>

            <SignDemonstrationPlayer
              signs={activeSentenceSigns}
              language={speech.language}
              avatarVariant="mascot"
            />
          </div>
        </div>
      )}

      {academyTab === 'quiz' && (
        <div className="max-w-3xl mx-auto rounded-2xl border border-slate-700/60 bg-slate-900/75 p-6 space-y-5">
          {quizFinished ? (
            <div className="text-center space-y-4 py-6">
              <Award className="w-12 h-12 text-sky-400 mx-auto" />
              <h2 className="text-2xl font-bold text-white">Quiz Complete!</h2>
              <p className="text-sm text-slate-300">
                You scored <strong>{quizCorrectCount}</strong> out of{' '}
                <strong>{ASL_QUIZ_QUESTIONS.length}</strong> on American Sign Language vocabulary &amp; grammar.
              </p>
              <button
                type="button"
                onClick={handleRestartQuiz}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold"
              >
                Retake ASL Quiz
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
                  <HelpCircle className="w-4 h-4" />
                  <span>Question {quizIndex + 1} of {ASL_QUIZ_QUESTIONS.length}</span>
                </span>
                <span>Score: {quizCorrectCount}</span>
              </div>

              <h2 className="text-lg font-bold text-white">{currentQuestion.prompt}</h2>

              {quizSign && (
                <SignDemonstrationPlayer
                  signs={[quizSign]}
                  language={speech.language}
                  avatarVariant="mascot"
                />
              )}

              <div className="space-y-2.5">
                {currentQuestion.options.map((opt, idx) => {
                  const isChosen = selectedOption === idx;
                  const isCorrect = idx === currentQuestion.answerIndex;
                  let cls = 'border-slate-700 bg-slate-950/70 hover:border-blue-500 text-slate-200';
                  if (selectedOption !== null) {
                    if (isCorrect) cls = 'border-emerald-500 bg-emerald-950/40 text-emerald-200';
                    else if (isChosen) cls = 'border-rose-500 bg-rose-950/40 text-rose-200';
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleAnswerQuiz(idx)}
                      disabled={selectedOption !== null}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <p className="text-xs text-slate-300">{currentQuestion.explanation}</p>
                  <button
                    type="button"
                    onClick={handleNextQuiz}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                  >
                    {quizIndex + 1 >= ASL_QUIZ_QUESTIONS.length ? 'See Results' : 'Next Question'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
