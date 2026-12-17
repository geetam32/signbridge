import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FolderOpen,
  Heart,
  Search,
  Video,
} from 'lucide-react';
import { CATEGORY_LABELS, ASL_DICTIONARY } from '../data/aslDictionary';
import {
  extractDriveFolderId,
  ISL_DRIVE_FOLDERS,
  type IslDriveFolderEntry,
} from '../data/islDriveLibrary';
import { SignDemonstrationPlayer } from '../components/sign/SignDemonstrationPlayer';
import { indexedDbService } from '../services/indexedDbService';
import { buildSentenceFromTokens } from '../services/sentenceBuilder';
import { useSettingsStore } from '../stores/useSettingsStore';
import type { SignCategory, SignDictionaryEntry, SignLanguageMode } from '../types/sign';

export const DictionaryPage: React.FC = () => {
  const { speech, signLanguage, setSignLanguage } = useSettingsStore();
  const [activeLibrary, setActiveLibrary] = useState<SignLanguageMode>(signLanguage);

  // ISL Google Drive A-Z Library state
  const [islQuery, setIslQuery] = useState('');
  const [selectedLetter, setSelectedLetter] = useState<string>('ALL');
  const [copiedSrNo, setCopiedSrNo] = useState<number | null>(null);
  const [previewFolder, setPreviewFolder] = useState<IslDriveFolderEntry | null>(null);

  // Interactive ASL Dictionary state
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | SignCategory>('all');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [selected, setSelected] = useState<SignDictionaryEntry>(ASL_DICTIONARY[0]);

  useEffect(() => {
    setActiveLibrary(signLanguage);
  }, [signLanguage]);

  useEffect(() => {
    indexedDbService
      .getPreference<string[]>('dict_favorites', [])
      .then(setFavorites)
      .catch(() => {});
    indexedDbService
      .getPreference<string[]>('dict_recent', [])
      .then(setRecentIds)
      .catch(() => {});
  }, []);

  const handleSelectSign = async (entry: SignDictionaryEntry) => {
    setSelected(entry);
    const nextRecent = [entry.id, ...recentIds.filter((id) => id !== entry.id)].slice(0, 6);
    setRecentIds(nextRecent);
    await indexedDbService.setPreference('dict_recent', nextRecent).catch(() => {});
  };

  const toggleFavorite = async (id: string) => {
    const next = favorites.includes(id)
      ? favorites.filter((f) => f !== id)
      : [...favorites, id];
    setFavorites(next);
    await indexedDbService.setPreference('dict_favorites', next).catch(() => {});
  };

  const handleCopyDriveLink = async (entry: IslDriveFolderEntry) => {
    try {
      await navigator.clipboard?.writeText(entry.link);
      setCopiedSrNo(entry.srNo);
      window.setTimeout(() => setCopiedSrNo(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const filteredIslFolders = ISL_DRIVE_FOLDERS.filter((entry) => {
    const matchesLetter =
      selectedLetter === 'ALL' ||
      (selectedLetter === 'MASTER' ? Boolean(entry.isMaster) : entry.folderName === selectedLetter);
    const q = islQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      entry.folderName.toLowerCase().includes(q) ||
      `folder ${entry.folderName}`.toLowerCase().includes(q) ||
      (entry.isMaster && 'indian sign language isl master dictionary videos'.includes(q));
    return matchesLetter && matchesQuery;
  });

  const filteredAsl = ASL_DICTIONARY.filter((item) => {
    const matchesCat = category === 'all' || item.category === category;
    const q = query.toLowerCase();
    const matchesQuery =
      !q ||
      item.gloss.toLowerCase().includes(q) ||
      item.meanings.en.toLowerCase().includes(q) ||
      item.meanings.te.toLowerCase().includes(q) ||
      item.meanings.hi.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const recentSigns = recentIds
    .map((id) => ASL_DICTIONARY.find((s) => s.id === id))
    .filter((s): s is SignDictionaryEntry => Boolean(s));

  const masterFolder = ISL_DRIVE_FOLDERS[0];
  const alphabetLetters = ISL_DRIVE_FOLDERS.filter((f) => !f.isMaster).map((f) => f.folderName);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            SignBridge Dual Dictionary (ISL &amp; ASL)
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Browse the <strong className="text-[var(--text-primary)]">A–Z ISL Google Drive Video Library</strong> (27 folders)
            or explore the <strong className="text-[var(--text-primary)]">Interactive ASL Dictionary</strong> ({ASL_DICTIONARY.length} verified signs with 360° 3D signer).
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Dictionary sign language tabs"
          className="inline-flex rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-1 text-xs font-semibold"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeLibrary === 'isl'}
            onClick={() => {
              setActiveLibrary('isl');
              setSignLanguage('isl');
            }}
            className={`px-3.5 py-2 rounded-lg transition-all ${
              activeLibrary === 'isl'
                ? 'btn-gold-primary'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            ISL Drive Video Library (A–Z)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeLibrary === 'asl'}
            onClick={() => {
              setActiveLibrary('asl');
              setSignLanguage('asl');
            }}
            className={`px-3.5 py-2 rounded-lg transition-all ${
              activeLibrary === 'asl'
                ? 'btn-gold-primary'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            ASL 3D Sign Dictionary ({ASL_DICTIONARY.length})
          </button>
        </div>
      </div>

      {activeLibrary === 'isl' ? (
        <div className="space-y-6">
          {/* Featured Master Repository Banner */}
          <div className="glass-card rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                <Video className="w-4 h-4" />
                <span>Indian Sign Language (ISL) • Master Video Dataset</span>
              </div>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">{masterFolder.folderName}</h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                Access the complete ISL video dictionary repository or jump directly to any alphabetical folder (A–Z) below.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <a
                href={masterFolder.link}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all"
              >
                <FolderOpen className="w-4 h-4" />
                Open All ISL Videos
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() =>
                  setPreviewFolder((prev) =>
                    prev?.srNo === masterFolder.srNo ? null : masterFolder
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs font-semibold transition-colors"
              >
                {previewFolder?.srNo === masterFolder.srNo ? 'Close Preview' : 'Preview Folder'}
              </button>
            </div>
          </div>

          {/* Search & A-Z Quick Filter Strip */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={islQuery}
                onChange={(e) => setIslQuery(e.target.value)}
                placeholder="Search ISL Drive folders (e.g. A, B, H, All Dictionary Videos)..."
                aria-label="Search ISL Drive Video Library"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70"
              />
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter ISL folders by letter">
              <button
                type="button"
                onClick={() => setSelectedLetter('ALL')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  selectedLetter === 'ALL'
                    ? 'btn-gold-primary'
                    : 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                All (27)
              </button>
              <button
                type="button"
                onClick={() => setSelectedLetter('MASTER')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  selectedLetter === 'MASTER'
                    ? 'btn-gold-primary'
                    : 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Master
              </button>
              {alphabetLetters.map((letter) => (
                <button
                  key={letter}
                  type="button"
                  onClick={() => setSelectedLetter(letter)}
                  className={`w-8 py-1 rounded-lg text-xs font-semibold text-center transition-all ${
                    selectedLetter === letter
                      ? 'btn-gold-primary'
                      : 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {letter}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Embedded Folder Viewer */}
          {previewFolder && extractDriveFolderId(previewFolder.link) && (
            <div className="glass-card rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Embedded Google Drive Preview: {previewFolder.folderName}
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={previewFolder.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1"
                  >
                    Open Externally <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setPreviewFolder(null)}
                    className="px-2.5 py-1 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  >
                    Close
                  </button>
                </div>
              </div>
              <iframe
                title={`ISL Drive folder ${previewFolder.folderName}`}
                src={`https://drive.google.com/embeddedfolderview?id=${extractDriveFolderId(previewFolder.link)}#grid`}
                className="w-full h-[380px] rounded-xl border border-[var(--border-color)] bg-white"
              />
            </div>
          )}

          {/* Searchable A-Z Drive Folder Cards */}
          {filteredIslFolders.length === 0 ? (
            <div className="glass-card rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
              No ISL Drive folders match &ldquo;{islQuery}&rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {filteredIslFolders.map((entry) => {
                const isPreviewing = previewFolder?.srNo === entry.srNo;
                return (
                  <div
                    key={entry.srNo}
                    className="glass-card rounded-2xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <span className="text-[11px] font-semibold text-[var(--accent-primary)]">
                          #{entry.srNo} • {entry.isMaster ? 'Master Archive' : `ISL Letter ${entry.folderName}`}
                        </span>
                        <h3 className="text-lg font-bold text-[var(--text-primary)] leading-snug">
                          {entry.isMaster ? entry.folderName : `Folder ${entry.folderName}`}
                        </h3>
                      </div>
                      <span className="w-9 h-9 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-sm font-bold text-[var(--accent-primary)] shrink-0">
                        {entry.isMaster ? 'ALL' : entry.folderName}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <a
                        href={entry.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-gold-primary flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        Open Folder
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewFolder((prev) =>
                            prev?.srNo === entry.srNo ? null : entry
                          )
                        }
                        className={`px-2.5 py-2 rounded-xl border text-xs font-medium transition-colors ${
                          isPreviewing
                            ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                            : 'border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                        title="Embed folder contents inline"
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyDriveLink(entry)}
                        aria-label={`Copy Drive link for ${entry.folderName}`}
                        title="Copy folder URL"
                        className="p-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        {copiedSrNo === entry.srNo ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Search & Category Filters */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by gloss or meaning (English, Telugu, Hindi)..."
                aria-label="Search ASL sign dictionary"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70"
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as 'all' | SignCategory)}
              aria-label="Filter by sign category"
              className="px-4 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
            >
              {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Sign List */}
            <div className="lg:col-span-5 space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {filteredAsl.length === 0 ? (
                <div className="glass-card p-6 rounded-2xl text-center text-sm text-[var(--text-secondary)]">
                  No signs match your search.
                </div>
              ) : (
                filteredAsl.map((item) => {
                  const isFav = favorites.includes(item.id);
                  const isSelected = selected.id === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-2xl border transition-all ${
                        isSelected
                          ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] shadow-[0_0_16px_rgba(214,168,79,0.16)]'
                          : 'border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)]/45'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectSign(item)}
                          className="text-left flex-1"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-base text-[var(--text-primary)]">{item.gloss}</span>
                            <span className="text-[11px] px-2 py-0.5 rounded bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)]">
                              {item.modelCompatibility}
                            </span>
                          </div>
                          <div className="text-xs text-[var(--text-secondary)] mt-1">
                            EN: {item.meanings.en} • TE: {item.meanings.te} • HI: {item.meanings.hi}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleFavorite(item.id)}
                          aria-label={isFav ? `Remove ${item.gloss} from favorites` : `Favorite ${item.gloss}`}
                          className={`p-2 rounded-lg ${
                            isFav ? 'text-rose-500 bg-rose-500/10' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Selected Sign Details + Demonstration */}
            <div className="lg:col-span-7 space-y-5">
              <SignDemonstrationPlayer signs={[selected]} language={speech.language} />

              <div className="glass-card rounded-2xl p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" />
                    <span>Metadata &amp; Grammar</span>
                  </div>
                  <Link
                    to="/tutor"
                    className="btn-gold-primary px-3 py-1.5 rounded-lg font-semibold"
                  >
                    Practice in Sign Academy
                  </Link>
                </div>

                <div className="grid sm:grid-cols-2 gap-2 text-[var(--text-secondary)]">
                  <div>ID: <code className="text-[var(--accent-primary)]">{selected.id}</code></div>
                  <div>Category: <strong className="text-[var(--text-primary)]">{CATEGORY_LABELS[selected.category]}</strong></div>
                  <div>Review Status: <strong className="text-[var(--accent-primary)]">{selected.reviewStatus}</strong></div>
                  <div>License: <strong className="text-[var(--text-primary)]">{selected.license}</strong></div>
                </div>

                {selected.aslGrammarNote && (
                  <p className="text-[var(--text-primary)] bg-[var(--bg-secondary)] border border-[var(--accent-primary)]/35 rounded-xl p-3">
                    <strong className="text-[var(--accent-primary)]">ASL Grammar Note:</strong> {selected.aslGrammarNote}
                  </p>
                )}

                {(() => {
                  const exampleTokens =
                    selected.gloss === 'WATER' || selected.gloss === 'FOOD'
                      ? ['I', selected.gloss, 'WANT']
                      : selected.gloss === 'BATHROOM' || selected.gloss === 'STOP'
                        ? [selected.gloss, 'WHERE']
                        : selected.gloss === 'HELP' || selected.gloss === 'DOCTOR'
                          ? ['I', selected.gloss, 'NEED']
                          : selected.gloss === 'KNOW'
                            ? ['I', 'KNOW']
                            : [selected.gloss];
                  const ex = buildSentenceFromTokens(exampleTokens);
                  return (
                    <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-1">
                      <div className="text-[11px] font-semibold text-[var(--accent-primary)]">
                        ASL Usage Example ({exampleTokens.join(' + ')})
                      </div>
                      <div className="text-[var(--text-primary)]">
                        {ex.translations[speech.language] || ex.suggestedSentence}
                      </div>
                    </div>
                  );
                })()}

                {selected.regionalVariations && selected.regionalVariations.length > 0 && (
                  <p className="text-[var(--text-secondary)]">
                    Regional variations: {selected.regionalVariations.join(', ')}
                  </p>
                )}
              </div>

              {recentSigns.length > 0 && (
                <div className="glass-card rounded-2xl p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                    <Clock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>Recently Viewed</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSigns.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectSign(s)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                      >
                        {s.gloss}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
