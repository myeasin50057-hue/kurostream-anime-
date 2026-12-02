import React from 'react';
import { Bookmark, Check, Play, Bell } from 'lucide-react';
import { AnimeItem } from '../types/anime';
import { PosterVisual } from './PosterVisual';

interface AnimeCardProps {
  anime: AnimeItem;
  isInWatchlist: boolean;
  isNotified?: boolean;
  onSelect: (anime: AnimeItem) => void;
  onToggleWatchlist: (anime: AnimeItem) => void;
  onQuickPlay?: (anime: AnimeItem) => void;
  onToggleNotify?: (animeId: string) => void;
}

export const AnimeCard: React.FC<AnimeCardProps> = ({
  anime,
  isInWatchlist,
  isNotified = false,
  onSelect,
  onToggleWatchlist,
  onQuickPlay,
  onToggleNotify,
}) => {
  const isUpcoming = anime.status === 'Upcoming';

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-white/10 bg-[#13151C]">
        <button
          type="button"
          onClick={() => onSelect(anime)}
          className="block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E53935]"
          aria-label={`Open details for ${anime.title}`}
        >
          <PosterVisual
            title={anime.title}
            nativeTitle={anime.nativeTitle}
            image={anime.image}
            visualTheme={anime.visualTheme}
            className="transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20 opacity-80 transition-opacity duration-200 group-hover:opacity-100" />
        </button>

        {/* Action controls on hover / touch */}
        <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWatchlist(anime);
            }}
            aria-label={isInWatchlist ? `Remove ${anime.title} from watchlist` : `Add ${anime.title} to watchlist`}
            className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border backdrop-blur-md transition ${
              isInWatchlist
                ? 'border-[#E53935] bg-[#E53935] text-white'
                : 'border-white/15 bg-black/55 text-white/90 hover:bg-black/80'
            }`}
          >
            {isInWatchlist ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          </button>
        </div>

        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between gap-2">
          {isUpcoming && onToggleNotify ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleNotify(anime.id);
              }}
              className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium backdrop-blur-md transition ${
                isNotified
                  ? 'bg-white text-[#0A0B0F]'
                  : 'border border-white/20 bg-black/65 text-white hover:bg-black/85'
              }`}
            >
              <Bell className="h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-nowrap">{isNotified ? 'Reminder Set' : 'Notify Me'}</span>
            </button>
          ) : (
            onQuickPlay &&
            anime.episodes.length > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickPlay(anime);
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#E53935]/95 px-3 text-xs font-medium text-white opacity-95 transition hover:bg-[#E53935] md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
              >
                <Play className="h-3.5 w-3.5 fill-current shrink-0" />
                <span className="whitespace-nowrap">Play</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Clean unboxed title and metadata — Zero-Pill discipline */}
      <div className="mt-2.5 space-y-1">
        <button
          type="button"
          onClick={() => onSelect(anime)}
          className="block w-full text-left font-display text-sm font-semibold text-[#F5F5F7] transition-colors hover:text-[#E53935] line-clamp-1 sm:text-[15px]"
        >
          {anime.title}
        </button>
        <p className="flex items-center gap-1.5 text-xs text-[#9CA3AF] truncate font-mono-nums">
          <span>{anime.categories[0]}</span>
          <span aria-hidden="true">·</span>
          <span>{isUpcoming ? anime.releaseDate ?? anime.year : anime.year}</span>
          {!isUpcoming && anime.rating > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#F5F5F7]">{anime.rating.toFixed(1)} ★</span>
            </>
          )}
        </p>
      </div>
    </article>
  );
};
