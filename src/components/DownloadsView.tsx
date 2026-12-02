import React from 'react';
import { Play, Trash2, HardDrive, Download } from 'lucide-react';
import {
  ActiveDownload,
  AnimeEpisode,
  AnimeItem,
  DownloadedEpisode,
  VideoQuality,
} from '../types/anime';
import { COPY } from '../data/i18n';
import { PosterVisual } from './PosterVisual';

interface DownloadsViewProps {
  catalog: AnimeItem[];
  downloads: DownloadedEpisode[];
  activeDownloads: ActiveDownload[];
  language: 'en' | 'bn';
  defaultQuality: VideoQuality;
  onPlayDownloaded: (anime: AnimeItem, episode: AnimeEpisode) => void;
  onDeleteDownload: (key: string) => void;
  onQuickDownload: (
    anime: AnimeItem,
    episode: AnimeEpisode,
    quality: VideoQuality
  ) => void;
}

export const DownloadsView: React.FC<DownloadsViewProps> = ({
  catalog,
  downloads,
  activeDownloads,
  language,
  defaultQuality,
  onPlayDownloaded,
  onDeleteDownload,
  onQuickDownload,
}) => {
  const t = COPY[language];
  const totalMb = downloads.reduce((sum, item) => sum + item.sizeMb, 0);

  const suggestions = catalog
    .filter((a) => a.episodes.length > 0)
    .slice(0, 3);

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {t.navDownloads}
          </h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Save 30–50 MB high-efficiency 4K &amp; HD episodes for offline playback.
          </p>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#13151C] px-4 py-2.5 text-xs font-medium text-[#D1D5DB] font-mono-nums">
          <HardDrive className="h-4 w-4 text-[#E53935]" />
          <span>
            {downloads.length} saved · {totalMb} MB used
          </span>
        </div>
      </div>

      {/* Active Downloads */}
      {activeDownloads.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-display text-sm font-semibold text-[#9CA3AF]">
            Downloading Now
          </h2>
          {activeDownloads.map((item) => (
            <div
              key={item.key}
              className="rounded-xl border border-white/10 bg-[#13151C] p-4"
            >
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="font-medium text-white truncate">
                  {item.animeTitle} · Ep {item.episodeNumber}
                </span>
                <span className="shrink-0 text-xs text-[#9CA3AF] font-mono-nums">
                  {item.quality} · {Math.round(item.progress)}% ({item.sizeMb} MB)
                </span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-[#E53935] transition-all duration-200"
                  style={{ width: `${item.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Saved Offline Episodes */}
      {downloads.length === 0 && activeDownloads.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#13151C] p-10 text-center">
          <p className="text-sm text-[#9CA3AF]">{t.emptyDownloads}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {downloads.map((item) => {
            const anime = catalog.find((a) => a.id === item.animeId);
            const episode = anime?.episodes.find((e) => e.id === item.episodeId);

            return (
              <div
                key={item.key}
                className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#13151C] p-4"
              >
                <div className="aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-lg border border-white/10">
                  <PosterVisual
                    title={item.animeTitle}
                    nativeTitle={anime?.nativeTitle ?? ''}
                    image={item.image}
                    visualTheme={item.visualTheme}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#E53935] font-mono-nums">
                    Ep {item.episodeNumber} · {item.quality} · {item.sizeMb} MB
                  </p>
                  <p className="mt-0.5 truncate font-display text-base font-semibold text-white">
                    {item.animeTitle}
                  </p>
                  <p className="truncate text-xs text-[#9CA3AF]">
                    {item.episodeTitle}
                  </p>

                  <div className="mt-3 flex items-center gap-2">
                    {anime && episode && (
                      <button
                        type="button"
                        onClick={() => onPlayDownloaded(anime, episode)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#E53935] px-3.5 text-xs font-medium text-white hover:bg-[#D32F2F]"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>{t.playOffline}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDeleteDownload(item.key)}
                      aria-label={`Delete ${item.animeTitle} Episode ${item.episodeNumber}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs font-medium text-[#9CA3AF] hover:border-[#E53935]/40 hover:text-[#E53935]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Download Suggestions */}
      <div className="space-y-3 border-t border-white/10 pt-6">
        <h2 className="font-display text-base font-semibold text-white">
          Recommended 4K Episodes to Save
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {suggestions.map((anime) => {
            const ep = anime.episodes[0];
            if (!ep) return null;
            const sizeMb =
              defaultQuality === '4K UHD'
                ? ep.size4kMb
                : defaultQuality === '1080p HD'
                  ? ep.size1080Mb
                  : ep.size720Mb;
            const already = downloads.some(
              (d) => d.episodeId === ep.id && d.quality === defaultQuality
            );

            return (
              <div
                key={ep.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#13151C] p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">
                    {anime.title}
                  </p>
                  <p className="text-xs text-[#9CA3AF] font-mono-nums">
                    Ep {ep.number} · {defaultQuality} · {sizeMb} MB
                  </p>
                </div>
                <button
                  type="button"
                  disabled={already}
                  onClick={() => onQuickDownload(anime, ep, defaultQuality)}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg bg-[#1A1D27] px-3 text-xs font-medium text-white hover:bg-[#252A38] disabled:opacity-45"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{already ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
