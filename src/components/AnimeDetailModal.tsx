import React, { useMemo, useState } from 'react';
import {
  X,
  Play,
  Bookmark,
  Download,
  Check,
  Bell,
  Clock,
  Upload,
} from 'lucide-react';
import {
  AnimeEpisode,
  AnimeItem,
  VideoQuality,
  WatchlistStatus,
} from '../types/anime';
import { WATCHLIST_STATUSES } from '../data/i18n';
import { PosterVisual } from './PosterVisual';

interface AnimeDetailModalProps {
  anime: AnimeItem;
  watchlistStatus?: WatchlistStatus;
  isNotified: boolean;
  isAdmin?: boolean;
  defaultQuality: VideoQuality;
  isDownloaded: (episodeId: string, quality: VideoQuality) => boolean;
  isDownloading: (episodeId: string, quality: VideoQuality) => boolean;
  onClose: () => void;
  onPlayEpisode: (anime: AnimeItem, episode: AnimeEpisode) => void;
  onSetWatchlistStatus: (animeId: string, status: WatchlistStatus | null) => void;
  onToggleNotify: (animeId: string) => void;
  onDownloadEpisode: (
    anime: AnimeItem,
    episode: AnimeEpisode,
    quality: VideoQuality
  ) => void;
  onOpenAdminForAnime?: (animeId: string) => void;
}

export const AnimeDetailModal: React.FC<AnimeDetailModalProps> = ({
  anime,
  watchlistStatus,
  isNotified,
  isAdmin = false,
  defaultQuality,
  isDownloaded,
  isDownloading,
  onClose,
  onPlayEpisode,
  onSetWatchlistStatus,
  onToggleNotify,
  onDownloadEpisode,
  onOpenAdminForAnime,
}) => {
  const [selectedQuality, setSelectedQuality] =
    useState<VideoQuality>(defaultQuality);

  const seasons = useMemo(() => {
    const unique = Array.from(
      new Set(anime.episodes.map((e) => e.seasonNumber ?? 1))
    ).sort((a, b) => a - b);
    return unique.length ? unique : [1];
  }, [anime.episodes]);

  const [selectedSeason, setSelectedSeason] = useState<number>(
    seasons[seasons.length - 1] ?? 1
  );

  const seasonEpisodes = useMemo(
    () =>
      anime.episodes
        .filter((e) => (e.seasonNumber ?? 1) === selectedSeason)
        .sort((a, b) => a.number - b.number),
    [anime.episodes, selectedSeason]
  );

  const isUpcoming = anime.status === 'Upcoming';

  const getSizeForQuality = (ep: AnimeEpisode, q: VideoQuality) => {
    if (q === '4K UHD') return ep.size4kMb;
    if (q === '1080p HD') return ep.size1080Mb;
    return ep.size720Mb;
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-anime-title"
    >
      <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-t-3xl border border-white/10 bg-[#13151C] shadow-2xl sm:rounded-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="absolute right-4 top-4 z-20 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/15 bg-black/65 text-white backdrop-blur-md transition hover:bg-black"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Top showcase */}
        <div className="grid grid-cols-1 gap-6 p-5 sm:grid-cols-[200px_1fr] sm:p-8">
          <div className="mx-auto aspect-[3/4] w-44 overflow-hidden rounded-xl border border-white/10 sm:w-full">
            <PosterVisual
              title={anime.title}
              nativeTitle={anime.nativeTitle}
              image={anime.image}
              visualTheme={anime.visualTheme}
            />
          </div>

          <div className="flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#9CA3AF]">
                {anime.nativeTitle} · {anime.studio}
              </p>
              <h2
                id="detail-anime-title"
                className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl"
                style={{ textWrap: 'balance' }}
              >
                {anime.title}
              </h2>

              <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF] font-mono-nums">
                <span>{anime.type}</span>
                <span aria-hidden="true">·</span>
                <span>{anime.categories.join(' / ')}</span>
                <span aria-hidden="true">·</span>
                <span>{anime.status}</span>
                {anime.rating > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-white">
                      {anime.rating.toFixed(1)} ★
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>
                  {anime.totalEpisodes}{' '}
                  {anime.totalEpisodes === 1 ? 'Feature' : 'Episodes'}
                </span>
              </p>

              <p className="mt-4 text-sm leading-relaxed text-[#D1D5DB]">
                {anime.synopsis}
              </p>
            </div>

            {/* Action bar */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {!isUpcoming && anime.episodes.length > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    onPlayEpisode(
                      anime,
                      seasonEpisodes[0] || anime.episodes[0]
                    )
                  }
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#E53935] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#D32F2F] whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Watch Now (4K)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onToggleNotify(anime.id)}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium transition whitespace-nowrap ${
                    isNotified
                      ? 'bg-white text-[#0A0B0F]'
                      : 'bg-[#E53935] text-white hover:bg-[#D32F2F]'
                  }`}
                >
                  <Bell className="h-4 w-4" />
                  <span>
                    {isNotified
                      ? `Reminder Set · ${anime.releaseDate}`
                      : `Notify Me · ${anime.releaseDate}`}
                  </span>
                </button>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onSetWatchlistStatus(
                      anime.id,
                      watchlistStatus ? null : 'Plan to Watch'
                    )
                  }
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition whitespace-nowrap ${
                    watchlistStatus
                      ? 'border-[#E53935] bg-[#E53935]/15 text-white'
                      : 'border-white/15 bg-[#1A1D27] text-[#F5F5F7] hover:bg-[#242836]'
                  }`}
                >
                  <Bookmark className="h-4 w-4" />
                  <span>{watchlistStatus ? watchlistStatus : 'Add to Watchlist'}</span>
                </button>

                {watchlistStatus && (
                  <select
                    value={watchlistStatus}
                    onChange={(e) =>
                      onSetWatchlistStatus(
                        anime.id,
                        e.target.value as WatchlistStatus
                      )
                    }
                    aria-label="Update watchlist status"
                    className="min-h-[44px] rounded-lg border border-white/15 bg-[#1A1D27] px-3 text-xs font-medium text-white"
                  >
                    {WATCHLIST_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {isAdmin && onOpenAdminForAnime && (
                <button
                  type="button"
                  onClick={() => onOpenAdminForAnime(anime.id)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#0A0B0F] px-3.5 text-xs font-medium text-white hover:border-[#E53935]"
                >
                  <Upload className="h-3.5 w-3.5 text-[#E53935]" />
                  <span>Add Season / Episode</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Seasons, Episodes & Download Quality Section */}
        <div className="border-t border-white/10 p-5 sm:p-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-display text-lg font-semibold text-white">
                {isUpcoming ? 'Release Schedule' : 'Seasons & Episodes'}
              </h3>

              {!isUpcoming && seasons.length > 0 && anime.episodes.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {seasons.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSelectedSeason(s)}
                      className={`min-h-[36px] rounded-lg px-3 text-xs font-medium transition font-mono-nums ${
                        selectedSeason === s
                          ? 'bg-[#E53935] text-white'
                          : 'border border-white/10 bg-[#0A0B0F] text-[#9CA3AF] hover:text-white'
                      }`}
                    >
                      Season {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!isUpcoming && anime.episodes.length > 0 && (
              <div className="flex items-center gap-1 rounded-lg bg-[#0A0B0F] p-1">
                {(['4K UHD', '1080p HD', '720p'] as VideoQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setSelectedQuality(q)}
                    className={`min-h-[36px] rounded-md px-3 text-xs font-medium transition whitespace-nowrap ${
                      selectedQuality === q
                        ? 'bg-[#1A1D27] text-white'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>

          {isUpcoming ? (
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0A0B0F] p-4 text-sm text-[#D1D5DB]">
              <Clock className="h-5 w-5 shrink-0 text-[#E53935]" />
              <span>
                Scheduled premiere:{' '}
                <strong className="text-white">{anime.releaseDate}</strong>. Set
                a reminder to get notified when Episode 1 drops in 4K.
              </span>
            </div>
          ) : (
            <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#0A0B0F]">
              {seasonEpisodes.map((ep) => {
                const sizeMb = getSizeForQuality(ep, selectedQuality);
                const saved = isDownloaded(ep.id, selectedQuality);
                const downloading = isDownloading(ep.id, selectedQuality);

                return (
                  <div
                    key={ep.id}
                    className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#E53935] font-mono-nums">
                        S{ep.seasonNumber ?? 1} · Episode {ep.number} ·{' '}
                        {ep.duration} · {ep.releasedAt}
                      </p>
                      <p className="mt-0.5 font-display text-base font-semibold text-white">
                        {ep.title}
                      </p>
                      <p className="mt-1 text-xs text-[#9CA3AF] line-clamp-1">
                        {ep.synopsis}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onPlayEpisode(anime, ep)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#1A1D27] px-4 text-xs font-medium text-white transition hover:bg-[#252938] whitespace-nowrap"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Play</span>
                      </button>

                      <button
                        type="button"
                        disabled={saved || downloading}
                        onClick={() =>
                          onDownloadEpisode(anime, ep, selectedQuality)
                        }
                        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 text-xs font-medium transition whitespace-nowrap font-mono-nums ${
                          saved
                            ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : downloading
                              ? 'border border-amber-500/40 bg-amber-500/15 text-amber-200'
                              : 'bg-[#E53935] text-white hover:bg-[#D32F2F]'
                        }`}
                      >
                        {saved ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Saved · {sizeMb} MB</span>
                          </>
                        ) : downloading ? (
                          <span>Saving...</span>
                        ) : (
                          <>
                            <Download className="h-3.5 w-3.5" />
                            <span>{sizeMb} MB</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
