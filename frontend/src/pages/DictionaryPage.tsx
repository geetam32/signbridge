import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, Heart, Search } from 'lucide-react';
import { CATEGORY_LABELS, ISL_DICTIONARY } from '../data/islDictionary';
import { SignDemonstrationPlayer } from '../components/sign/SignDemonstrationPlayer';
import { indexedDbService } from '../services/indexedDbService';
import { useSettingsStore } from '../stores/useSettingsStore';
import type { SignCategory, SignDictionaryEntry } from '../types/sign';

export const DictionaryPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | SignCategory>('all');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [selected, setSelected] = useState<SignDictionaryEntry>(ISL_DICTIONARY[0]);
  const { speech } = useSettingsStore();

  useEffect(() => {
    indexedDbService.getPreference<string[]>('dict_favorites', []).then(setFavorites);
    indexedDbService.getPreference<string[]>('dict_recent', []).then(setRecentIds);
  }, []);

  const handleSelectSign = async (entry: SignDictionaryEntry) => {
    setSelected(entry);
    const nextRecent = [entry.id, ...recentIds.filter((id) => id !== entry.id)].slice(0, 6);
    setRecentIds(nextRecent);
    await indexedDbService.setPreference('dict_recent', nextRecent);
  };

  const toggleFavorite = async (id: string) => {
    const next = favorites.includes(id)
      ? favorites.filter((f) => f !== id)
      : [...favorites, id];
    setFavorites(next);
    await indexedDbService.setPreference('dict_favorites', next);
  };

  const filtered = ISL_DICTIONARY.filter((item) => {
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
    .map((id) => ISL_DICTIONARY.find((s) => s.id === id))
    .filter((s): s is SignDictionaryEntry => Boolean(s));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Interactive ISL Sign Dictionary</h1>
        <p className="text-sm text-slate-400 mt-1">
          Search verified ISL glosses, spoken-language meanings, regional variations, and licensing metadata.
        </p>
      </div>

      {/* Search & Category Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by gloss or meaning (English, Telugu, Hindi)..."
            aria-label="Search ISL sign dictionary"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as 'all' | SignCategory)}
          aria-label="Filter by sign category"
          className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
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
          {filtered.length === 0 ? (
            <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/50 text-center text-sm text-slate-400">
              No signs match your search.
            </div>
          ) : (
            filtered.map((item) => {
              const isFav = favorites.includes(item.id);
              const isSelected = selected.id === item.id;
              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-2xl border transition-colors ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-950/30'
                      : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectSign(item)}
                      className="text-left flex-1"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-base text-white">{item.gloss}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {item.modelCompatibility}
                        </span>
                      </div>
                      <div className="text-xs text-slate-300 mt-1">
                        EN: {item.meanings.en} • TE: {item.meanings.te} • HI: {item.meanings.hi}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(item.id)}
                      aria-label={isFav ? `Remove ${item.gloss} from favorites` : `Favorite ${item.gloss}`}
                      className={`p-2 rounded-lg ${
                        isFav ? 'text-rose-400 bg-rose-500/10' : 'text-slate-400 hover:bg-slate-800'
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

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <BookOpen className="w-4 h-4 text-indigo-400" />
                <span>Metadata &amp; Grammar</span>
              </div>
              <Link
                to="/tutor"
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
              >
                Practice in AI Tutor
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 gap-2 text-slate-300">
              <div>ID: <code className="text-indigo-300">{selected.id}</code></div>
              <div>Category: <strong className="text-white">{CATEGORY_LABELS[selected.category]}</strong></div>
              <div>Review Status: <strong className="text-amber-300">{selected.reviewStatus}</strong></div>
              <div>License: <strong className="text-white">{selected.license}</strong></div>
            </div>

            {selected.islGrammarNote && (
              <p className="text-indigo-200 bg-indigo-950/40 border border-indigo-500/30 rounded-xl p-3">
                <strong>ISL Grammar Note:</strong> {selected.islGrammarNote}
              </p>
            )}

            {selected.regionalVariations && selected.regionalVariations.length > 0 && (
              <p className="text-slate-400">
                Regional variations: {selected.regionalVariations.join(', ')}
              </p>
            )}
          </div>

          {recentSigns.length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                <Clock className="w-3.5 h-3.5" />
                <span>Recently Viewed</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSigns.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectSign(s)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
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
  );
};
