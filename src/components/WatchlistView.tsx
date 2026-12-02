import React, { useState } from 'react';
import { Trash2, Play } from 'lucide-react';
import { AnimeItem, WatchlistEntry, WatchlistStatus } from '../types/anime';
import { COPY, WATCHLIST_STATUSES } from '../data/i18n';
import { PosterVisual } from './PosterVisual';

interface WatchlistViewProps {
  catalog: AnimeItem[];
  watchlist: WatchlistEntry[];
  language: 'en' | 'bn';
  onSelectAnime: (anime: AnimeItem) => void;
  onPlayAnime: (anime: AnimeItem) => void;
  onUpdateStatus: (animeId: string, status: WatchlistStatus | null) => void;
  onBrowseCatalog: () => void;
}

export const WatchlistView: React.FC<WatchlistViewProps> = ({
  catalog,
  watchlist,
  language,
  onSelectAnime,
  onPlayAnime,
  onUpdateStatus,
  onBrowseCatalog,
}) => {
  const t = COPY[language];
  const [filter, setFilter] = useState<WatchlistStatus | 'All'>('All');

  const entries = watchlist
    .map((entry) => ({
      entry,
      anime: catalog.find((a) => a.id === entry.animeId),
    }))
    .filter(
      (row): row is { entry: WatchlistEntry; anime: AnimeItem } =>
        !!row.anime && (filter === 'All' || row.entry.status === filter)
    );

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {t.navWatchlist}
          </h1>
          <p className="mt-1 text-sm text-[#9CA3AF] font-mono-nums">
            {watchlist.length} saved titles across your personal anime queue
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {(['All', ...WATCHLIST_STATUSES] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`min-h-[40px] shrink-0 rounded-lg px-3.5 text-xs font-medium transition whitespace-nowrap ${
                filter === status
                  ? 'bg-[#E53935] text-white'
                  : 'border border-white/10 bg-[#13151C] text-[#9CA3AF] hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#13151C] p-12 text-center">
          <p className="text-sm text-[#9CA3AF]">{t.emptyWatchlist}</p>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="mt-4 min-h-[44px] rounded-lg bg-[#E53935] px-5 text-sm font-medium text-white hover:bg-[#D32F2F]"
          >
            Explore Anime
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {entries.map(({ entry, anime }) => (
            <div
              key={anime.id}
              className="flex gap-4 rounded-2xl border border-white/10 bg-[#13151C] p-4"
            >
              <button
                type="button"
                onClick={() => onSelectAnime(anime)}
                className="aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-xl border border-white/10"
              >
                <PosterVisual
                  title={anime.title}
                  nativeTitle={anime.nativeTitle}
                  image={anime.image}
                  visualTheme={anime.visualTheme}
                />
              </button>

              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div>
                  <button
                    type="button"
                    onClick={() => onSelectAnime(anime)}
                    className="block w-full truncate text-left font-display text-base font-semibold text-white hover:text-[#E53935]"
                  >
                    {anime.title}
                  </button>
                  <p className="mt-1 text-xs text-[#9CA3AF] font-mono-nums">
                    {anime.categories.join(' / ')} · {entry.watchedEpisodes}/
                    {anime.totalEpisodes} Eps
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select
                    value={entry.status}
                    onChange={(e) =>
                      onUpdateStatus(anime.id, e.target.value as WatchlistStatus)
                    }
                    aria-label={`Change status for ${anime.title}`}
                    className="min-h-[40px] rounded-lg border border-white/15 bg-[#0A0B0F] px-3 text-xs font-medium text-white"
                  >
                    {WATCHLIST_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  {anime.episodes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onPlayAnime(anime)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1A1D27] px-3 text-xs font-medium text-white hover:bg-[#252A38]"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Watch</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onUpdateStatus(anime.id, null)}
                    aria-label={`Remove ${anime.title} from watchlist`}
                    className="ml-auto flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/10 text-[#9CA3AF] transition hover:border-[#E53935]/40 hover:text-[#E53935]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
