import React, { useState } from 'react';
import {
  Play,
  Bookmark,
  Check,
  Download,
  ChevronRight,
  Search,
} from 'lucide-react';
import {
  AnimeCategory,
  AnimeEpisode,
  AnimeItem,
  VideoQuality,
} from '../types/anime';
import { CATEGORY_LABELS_BN, CATEGORY_LIST, COPY } from '../data/i18n';
import { AnimeCard } from './AnimeCard';
import { PosterVisual } from './PosterVisual';

interface HomeViewProps {
  catalog: AnimeItem[];
  language: 'en' | 'bn';
  defaultQuality: VideoQuality;
  watchlistIds: Set<string>;
  notifiedIds: Set<string>;
  isDownloaded: (episodeId: string, quality: VideoQuality) => boolean;
  onSelectAnime: (anime: AnimeItem) => void;
  onPlayEpisode: (anime: AnimeItem, episode: AnimeEpisode) => void;
  onToggleWatchlist: (anime: AnimeItem) => void;
  onToggleNotify: (animeId: string) => void;
  onDownloadEpisode: (
    anime: AnimeItem,
    episode: AnimeEpisode,
    quality: VideoQuality
  ) => void;
  onOpenSearchWithCategory: (category: AnimeCategory | 'All', query?: string) => void;
  onNavigateUpcoming: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  catalog,
  language,
  defaultQuality,
  watchlistIds,
  notifiedIds,
  isDownloaded,
  onSelectAnime,
  onPlayEpisode,
  onToggleWatchlist,
  onToggleNotify,
  onDownloadEpisode,
  onOpenSearchWithCategory,
  onNavigateUpcoming,
}) => {
  const t = COPY[language];
  const [selectedCategory, setSelectedCategory] = useState<AnimeCategory | 'All'>('All');
  const [quickSearch, setQuickSearch] = useState('');

  const heroAnime = catalog[0];
  const heroWatchlisted = watchlistIds.has(heroAnime.id);

  const newReleases = catalog.filter((a) => a.sections.includes('new_release'));
  const trending = catalog.filter((a) => a.sections.includes('trending'));
  const popularMovies = catalog.filter((a) => a.sections.includes('popular_movies'));
  const topRated = catalog.filter((a) => a.sections.includes('top_rated'));
  const upcoming = catalog.filter((a) => a.sections.includes('upcoming'));

  const categoryFiltered =
    selectedCategory === 'All'
      ? catalog.filter((a) => a.status !== 'Upcoming').slice(0, 6)
      : catalog.filter((a) => a.categories.includes(selectedCategory));

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onOpenSearchWithCategory(selectedCategory, quickSearch);
  };

  return (
    <div className="space-y-12 pb-8">
      {/* Dominant Hero Spotlight */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#13151C]">
        <div className="relative aspect-[16/10] min-h-[380px] w-full sm:aspect-[16/8] lg:aspect-[21/9]">
          <img
            src={heroAnime.bannerImage}
            alt={heroAnime.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B0F] via-[#0A0B0F]/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0B0F]/95 via-[#0A0B0F]/55 to-transparent" />

          <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-8 lg:p-12">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#E53935] sm:text-sm font-mono-nums">
                {heroAnime.nativeTitle} · {heroAnime.categories.join(' / ')} ·{' '}
                {heroAnime.rating.toFixed(1)} ★
              </p>
              <h1
                className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                {heroAnime.title}
              </h1>
              <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#D1D5DB] sm:line-clamp-3 sm:text-base">
                {heroAnime.synopsis}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    heroAnime.episodes[0] &&
                    onPlayEpisode(heroAnime, heroAnime.episodes[0])
                  }
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#E53935] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#D32F2F] whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{t.watchNow}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWatchlist(heroAnime)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/20 bg-black/50 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-md transition hover:bg-black/75 whitespace-nowrap"
                >
                  {heroWatchlisted ? (
                    <Check className="h-4 w-4 text-[#E53935]" />
                  ) : (
                    <Bookmark className="h-4 w-4" />
                  )}
                  <span>{heroWatchlisted ? t.inWatchlist : t.addWatchlist}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search Bar & Category Explorer */}
      <section aria-labelledby="categories-heading" className="space-y-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <h2
            id="categories-heading"
            className="font-display text-xl font-semibold text-white sm:text-2xl"
          >
            {t.browseCategories}
          </h2>

          <form
            onSubmit={handleQuickSearchSubmit}
            className="relative flex w-full items-center md:max-w-sm"
          >
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#9CA3AF]" />
            <input
              type="search"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#13151C] pl-10 pr-20 text-sm text-white placeholder-[#6B7280] focus:border-[#E53935] focus:outline-none"
            />
            <button
              type="submit"
              className="absolute right-1.5 min-h-[34px] rounded-lg bg-[#1A1D27] px-3 text-xs font-medium text-white hover:bg-[#252A38]"
            >
              {t.navSearch}
            </button>
          </form>
        </div>

        {/* Interactive Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`min-h-[44px] shrink-0 rounded-lg px-4 text-sm font-medium transition whitespace-nowrap ${
              selectedCategory === 'All'
                ? 'bg-[#E53935] text-white'
                : 'border border-white/10 bg-[#13151C] text-[#9CA3AF] hover:text-white'
            }`}
          >
            {t.allCategories}
          </button>
          {CATEGORY_LIST.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[44px] shrink-0 rounded-lg px-4 text-sm font-medium transition whitespace-nowrap ${
                  active
                    ? 'bg-[#E53935] text-white'
                    : 'border border-white/10 bg-[#13151C] text-[#9CA3AF] hover:text-white'
                }`}
              >
                {language === 'bn' ? CATEGORY_LABELS_BN[cat] : cat}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {categoryFiltered.map((anime) => (
            <AnimeCard
              key={anime.id}
              anime={anime}
              isInWatchlist={watchlistIds.has(anime.id)}
              isNotified={notifiedIds.has(anime.id)}
              onSelect={onSelectAnime}
              onToggleWatchlist={onToggleWatchlist}
              onQuickPlay={(a) => a.episodes[0] && onPlayEpisode(a, a.episodes[0])}
              onToggleNotify={onToggleNotify}
            />
          ))}
        </div>
      </section>

      {/* New Episode Releases */}
      <section aria-labelledby="new-releases-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="new-releases-heading"
            className="font-display text-xl font-semibold text-white sm:text-2xl"
          >
            {t.newEpisodes}
          </h2>
          <button
            type="button"
            onClick={() => onOpenSearchWithCategory('All')}
            className="inline-flex min-h-[40px] items-center gap-1 text-xs font-medium text-[#9CA3AF] transition hover:text-white whitespace-nowrap"
          >
            <span>View catalog</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {newReleases.map((anime) => {
            const latestEp = anime.episodes[0];
            if (!latestEp) return null;
            const sizeMb =
              defaultQuality === '4K UHD'
                ? latestEp.size4kMb
                : defaultQuality === '1080p HD'
                  ? latestEp.size1080Mb
                  : latestEp.size720Mb;
            const saved = isDownloaded(latestEp.id, defaultQuality);

            return (
              <div
                key={latestEp.id}
                className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#13151C] p-3 transition hover:border-white/20"
              >
                <button
                  type="button"
                  onClick={() => onPlayEpisode(anime, latestEp)}
                  className="relative h-24 w-18 shrink-0 overflow-hidden rounded-lg border border-white/10"
                  aria-label={`Play ${anime.title} Episode ${latestEp.number}`}
                >
                  <PosterVisual
                    title={anime.title}
                    nativeTitle={anime.nativeTitle}
                    image={anime.image}
                    visualTheme={anime.visualTheme}
                  />
                </button>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#E53935] font-mono-nums">
                    S{latestEp.seasonNumber ?? 1} · Ep {latestEp.number} · {latestEp.releasedAt}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectAnime(anime)}
                    className="mt-0.5 block w-full truncate text-left font-display text-sm font-semibold text-white hover:text-[#E53935]"
                  >
                    {anime.title}
                  </button>
                  <p className="truncate text-xs text-[#9CA3AF]">
                    {latestEp.title}
                  </p>

                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onPlayEpisode(anime, latestEp)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-md bg-[#1A1D27] px-2.5 text-xs font-medium text-white hover:bg-[#252938]"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      <span>Play</span>
                    </button>
                    <button
                      type="button"
                      disabled={saved}
                      onClick={() =>
                        onDownloadEpisode(anime, latestEp, defaultQuality)
                      }
                      className={`inline-flex min-h-[36px] items-center gap-1 rounded-md px-2.5 text-xs font-medium font-mono-nums ${
                        saved
                          ? 'text-emerald-400'
                          : 'border border-white/10 text-[#D1D5DB] hover:bg-[#1A1D27]'
                      }`}
                    >
                      {saved ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Download className="h-3 w-3" />
                      )}
                      <span>{saved ? 'Saved' : `${sizeMb} MB`}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Trending Anime */}
      <section aria-labelledby="trending-heading" className="space-y-4">
        <h2
          id="trending-heading"
          className="font-display text-xl font-semibold text-white sm:text-2xl"
        >
          {t.trendingNow}
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {trending.map((anime) => (
            <AnimeCard
              key={anime.id}
              anime={anime}
              isInWatchlist={watchlistIds.has(anime.id)}
              onSelect={onSelectAnime}
              onToggleWatchlist={onToggleWatchlist}
              onQuickPlay={(a) => a.episodes[0] && onPlayEpisode(a, a.episodes[0])}
            />
          ))}
        </div>
      </section>

      {/* Popular Anime Movies */}
      <section aria-labelledby="movies-heading" className="space-y-4">
        <h2
          id="movies-heading"
          className="font-display text-xl font-semibold text-white sm:text-2xl"
        >
          {t.popularMovies}
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {popularMovies.map((anime) => (
            <AnimeCard
              key={anime.id}
              anime={anime}
              isInWatchlist={watchlistIds.has(anime.id)}
              onSelect={onSelectAnime}
              onToggleWatchlist={onToggleWatchlist}
              onQuickPlay={(a) => a.episodes[0] && onPlayEpisode(a, a.episodes[0])}
            />
          ))}
        </div>
      </section>

      {/* Top Rated Anime */}
      <section aria-labelledby="top-rated-heading" className="space-y-4">
        <h2
          id="top-rated-heading"
          className="font-display text-xl font-semibold text-white sm:text-2xl"
        >
          {t.topRated}
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {topRated.map((anime) => (
            <AnimeCard
              key={anime.id}
              anime={anime}
              isInWatchlist={watchlistIds.has(anime.id)}
              onSelect={onSelectAnime}
              onToggleWatchlist={onToggleWatchlist}
              onQuickPlay={(a) => a.episodes[0] && onPlayEpisode(a, a.episodes[0])}
            />
          ))}
        </div>
      </section>

      {/* Upcoming Anime */}
      <section aria-labelledby="upcoming-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="upcoming-heading"
            className="font-display text-xl font-semibold text-white sm:text-2xl"
          >
            {t.upcomingAnime}
          </h2>
          <button
            type="button"
            onClick={onNavigateUpcoming}
            className="inline-flex min-h-[40px] items-center gap-1 text-xs font-medium text-[#9CA3AF] transition hover:text-white whitespace-nowrap"
          >
            <span>Full schedule</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {upcoming.map((anime) => (
            <AnimeCard
              key={anime.id}
              anime={anime}
              isInWatchlist={watchlistIds.has(anime.id)}
              isNotified={notifiedIds.has(anime.id)}
              onSelect={onSelectAnime}
              onToggleWatchlist={onToggleWatchlist}
              onToggleNotify={onToggleNotify}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
