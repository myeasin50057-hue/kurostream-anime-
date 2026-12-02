import React, { useMemo, useState } from 'react';
import { Search as SearchIcon, X } from 'lucide-react';
import { AnimeCategory, AnimeItem } from '../types/anime';
import { CATEGORY_LABELS_BN, CATEGORY_LIST, COPY } from '../data/i18n';
import { AnimeCard } from './AnimeCard';

interface SearchViewProps {
  catalog: AnimeItem[];
  language: 'en' | 'bn';
  initialCategory: AnimeCategory | 'All';
  initialQuery: string;
  watchlistIds: Set<string>;
  notifiedIds: Set<string>;
  onSelectAnime: (anime: AnimeItem) => void;
  onToggleWatchlist: (anime: AnimeItem) => void;
  onQuickPlay: (anime: AnimeItem) => void;
  onToggleNotify: (animeId: string) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  catalog,
  language,
  initialCategory,
  initialQuery,
  watchlistIds,
  notifiedIds,
  onSelectAnime,
  onToggleWatchlist,
  onQuickPlay,
  onToggleNotify,
}) => {
  const t = COPY[language];
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<AnimeCategory | 'All'>(initialCategory);
  const [formatFilter, setFormatFilter] = useState<'All' | 'Series' | 'Movie' | 'Upcoming'>('All');
  const [sortBy, setSortBy] = useState<'rating' | 'year' | 'title'>('rating');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog
      .filter((item) => {
        if (category !== 'All' && !item.categories.includes(category)) {
          return false;
        }
        if (formatFilter === 'Upcoming' && item.status !== 'Upcoming') {
          return false;
        }
        if (
          (formatFilter === 'Series' || formatFilter === 'Movie') &&
          item.type !== formatFilter
        ) {
          return false;
        }
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.nativeTitle.toLowerCase().includes(q) ||
          item.studio.toLowerCase().includes(q) ||
          item.synopsis.toLowerCase().includes(q) ||
          item.categories.some((c) => c.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'year') return b.year - a.year;
        return a.title.localeCompare(b.title);
      });
  }, [catalog, query, category, formatFilter, sortBy]);

  return (
    <div className="space-y-6 pb-8">
      <div className="space-y-2">
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
          {t.navSearch} &amp; {t.browseCategories}
        </h1>
        <p className="text-sm text-[#9CA3AF]">
          Filter across series, theatrical anime movies, and upcoming releases.
        </p>
      </div>

      {/* Search & Controls */}
      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#13151C] p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] pl-10 pr-10 text-sm text-white placeholder-[#6B7280] focus:border-[#E53935] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#9CA3AF] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={formatFilter}
              onChange={(e) =>
                setFormatFilter(e.target.value as 'All' | 'Series' | 'Movie' | 'Upcoming')
              }
              aria-label="Filter by format"
              className="min-h-[44px] rounded-xl border border-white/10 bg-[#0A0B0F] px-3.5 text-sm text-white"
            >
              <option value="All">All Formats</option>
              <option value="Series">Series</option>
              <option value="Movie">Movies</option>
              <option value="Upcoming">Upcoming</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'rating' | 'year' | 'title')
              }
              aria-label="Sort results"
              className="min-h-[44px] rounded-xl border border-white/10 bg-[#0A0B0F] px-3.5 text-sm text-white"
            >
              <option value="rating">Top Rated</option>
              <option value="year">Newest</option>
              <option value="title">Title A–Z</option>
            </select>
          </div>
        </div>

        {/* Categories */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategory('All')}
            className={`min-h-[40px] rounded-lg px-3.5 text-xs font-medium transition whitespace-nowrap ${
              category === 'All'
                ? 'bg-[#E53935] text-white'
                : 'border border-white/10 bg-[#0A0B0F] text-[#9CA3AF] hover:text-white'
            }`}
          >
            {t.allCategories}
          </button>
          {CATEGORY_LIST.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[40px] rounded-lg px-3.5 text-xs font-medium transition whitespace-nowrap ${
                category === cat
                  ? 'bg-[#E53935] text-white'
                  : 'border border-white/10 bg-[#0A0B0F] text-[#9CA3AF] hover:text-white'
              }`}
            >
              {language === 'bn' ? CATEGORY_LABELS_BN[cat] : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-[#9CA3AF] font-mono-nums">
        <span>{results.length} titles found</span>
      </div>

      {results.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#13151C] p-12 text-center">
          <p className="text-sm text-[#9CA3AF]">{t.emptySearch}</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
              setFormatFilter('All');
            }}
            className="mt-4 min-h-[44px] rounded-lg bg-[#1A1D27] px-4 text-sm font-medium text-white hover:bg-[#252938]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {results.map((anime) => (
            <AnimeCard
              key={anime.id}
              anime={anime}
              isInWatchlist={watchlistIds.has(anime.id)}
              isNotified={notifiedIds.has(anime.id)}
              onSelect={onSelectAnime}
              onToggleWatchlist={onToggleWatchlist}
              onQuickPlay={onQuickPlay}
              onToggleNotify={onToggleNotify}
            />
          ))}
        </div>
      )}
    </div>
  );
};
