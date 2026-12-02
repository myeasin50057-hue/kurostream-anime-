import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Home,
  Search,
  Bookmark,
  Download,
  User,
} from 'lucide-react';
import {
  ActiveDownload,
  AnimeCategory,
  AnimeEpisode,
  AnimeItem,
  AppView,
  DownloadedEpisode,
  UserProfile,
  VideoQuality,
  WatchlistEntry,
  WatchlistStatus,
} from './types/anime';
import { ANIME_CATALOG, DEFAULT_USER_AVATAR } from './data/animeCatalog';
import { COPY } from './data/i18n';
import { HomeView } from './components/HomeView';
import { SearchView } from './components/SearchView';
import { WatchlistView } from './components/WatchlistView';
import { DownloadsView } from './components/DownloadsView';
import { ProfileView } from './components/ProfileView';
import { AnimeDetailModal } from './components/AnimeDetailModal';
import { CinemaPlayerModal } from './components/CinemaPlayerModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AnimeCard } from './components/AnimeCard';

const STORAGE_KEYS = {
  WATCHLIST: 'kurostream_watchlist_v1',
  DOWNLOADS: 'kurostream_downloads_v1',
  NOTIFIED: 'kurostream_notified_v1',
  PROFILE: 'kurostream_profile_v1',
};

const DEFAULT_PROFILE: UserProfile = {
  name: 'Yasin Kurogane',
  handle: '@kuroviewer',
  bio: 'Late-night dark fantasy, action, and Makoto-style twilight cinema enthusiast.',
  avatar: DEFAULT_USER_AVATAR,
  preferredQuality: '4K UHD',
  language: 'en',
  favoriteCategories: ['Dark', 'Action', 'Isekai'],
};

const INITIAL_WATCHLIST: WatchlistEntry[] = [
  {
    animeId: 'crimson-eclipse-ronin',
    status: 'Watching',
    addedAt: '2026-11-28',
    watchedEpisodes: 11,
  },
  {
    animeId: 'twilight-rail-sakura',
    status: 'Plan to Watch',
    addedAt: '2026-11-29',
    watchedEpisodes: 0,
  },
];

const INITIAL_DOWNLOADS: DownloadedEpisode[] = [
  {
    key: 'cer-ep-12__4K UHD',
    animeId: 'crimson-eclipse-ronin',
    animeTitle: 'Crimson Eclipse: Ronin of Ash',
    episodeId: 'cer-ep-12',
    episodeNumber: 12,
    episodeTitle: 'Blood Moon Over Torii Gate',
    quality: '4K UHD',
    sizeMb: 49,
    downloadedAt: '2026-12-01',
    image: '/src/assets/images/poster_dark_eclipse_1796168408272.jpg',
    visualTheme: ANIME_CATALOG[0].visualTheme,
  },
  {
    key: 'nkz-ep-8__1080p HD',
    animeId: 'neon-katana-zero',
    animeTitle: 'Neon Katana: Zero Protocol',
    episodeId: 'nkz-ep-8',
    episodeNumber: 8,
    episodeTitle: 'High Voltage Rooftop Duel',
    quality: '1080p HD',
    sizeMb: 37,
    downloadedAt: '2026-12-01',
    image: '/src/assets/images/poster_action_blade_1796168409245.jpg',
    visualTheme: ANIME_CATALOG[1].visualTheme,
  },
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [searchSeedCategory, setSearchSeedCategory] = useState<AnimeCategory | 'All'>('All');
  const [searchSeedQuery, setSearchSeedQuery] = useState('');

  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>(() =>
    readStorage(STORAGE_KEYS.WATCHLIST, INITIAL_WATCHLIST)
  );
  const [downloads, setDownloads] = useState<DownloadedEpisode[]>(() =>
    readStorage(STORAGE_KEYS.DOWNLOADS, INITIAL_DOWNLOADS)
  );
  const [notifiedList, setNotifiedList] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.NOTIFIED, ['upcoming-obsidian-blade'])
  );
  const [profile, setProfile] = useState<UserProfile>(() =>
    readStorage(STORAGE_KEYS.PROFILE, DEFAULT_PROFILE)
  );

  const [activeDownloads, setActiveDownloads] = useState<ActiveDownload[]>([]);
  const [selectedAnime, setSelectedAnime] = useState<AnimeItem | null>(null);
  const [playerState, setPlayerState] = useState<{
    anime: AnimeItem;
    episode: AnimeEpisode;
  } | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.WATCHLIST, JSON.stringify(watchlist));
    } catch {}
  }, [watchlist]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.DOWNLOADS, JSON.stringify(downloads));
    } catch {}
  }, [downloads]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.NOTIFIED, JSON.stringify(notifiedList));
    } catch {}
  }, [notifiedList]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    } catch {}
  }, [profile]);

  const t = COPY[profile.language];

  const watchlistIds = useMemo(
    () => new Set(watchlist.map((w) => w.animeId)),
    [watchlist]
  );
  const notifiedIds = useMemo(() => new Set(notifiedList), [notifiedList]);

  const handleToggleWatchlist = useCallback((anime: AnimeItem) => {
    setWatchlist((prev) => {
      const exists = prev.some((w) => w.animeId === anime.id);
      if (exists) {
        return prev.filter((w) => w.animeId !== anime.id);
      }
      return [
        {
          animeId: anime.id,
          status: 'Plan to Watch',
          addedAt: new Date().toISOString().slice(0, 10),
          watchedEpisodes: 0,
        },
        ...prev,
      ];
    });
  }, []);

  const handleSetWatchlistStatus = useCallback(
    (animeId: string, status: WatchlistStatus | null) => {
      setWatchlist((prev) => {
        if (status === null) {
          return prev.filter((w) => w.animeId !== animeId);
        }
        const exists = prev.some((w) => w.animeId === animeId);
        if (exists) {
          return prev.map((w) =>
            w.animeId === animeId ? { ...w, status } : w
          );
        }
        return [
          {
            animeId,
            status,
            addedAt: new Date().toISOString().slice(0, 10),
            watchedEpisodes: 0,
          },
          ...prev,
        ];
      });
    },
    []
  );

  const handleMarkWatched = useCallback((animeId: string, episodeNumber: number) => {
    setWatchlist((prev) => {
      const existing = prev.find((w) => w.animeId === animeId);
      if (!existing) {
        return [
          {
            animeId,
            status: 'Watching',
            addedAt: new Date().toISOString().slice(0, 10),
            watchedEpisodes: episodeNumber,
          },
          ...prev,
        ];
      }
      if (episodeNumber <= existing.watchedEpisodes) return prev;
      return prev.map((w) =>
        w.animeId === animeId
          ? { ...w, watchedEpisodes: episodeNumber, status: 'Watching' }
          : w
      );
    });
  }, []);

  const handleToggleNotify = useCallback((animeId: string) => {
    setNotifiedList((prev) =>
      prev.includes(animeId)
        ? prev.filter((id) => id !== animeId)
        : [...prev, animeId]
    );
  }, []);

  const isDownloaded = useCallback(
    (episodeId: string, quality: VideoQuality) =>
      downloads.some(
        (d) => d.episodeId === episodeId && d.quality === quality
      ),
    [downloads]
  );

  const isDownloading = useCallback(
    (episodeId: string, quality: VideoQuality) =>
      activeDownloads.some(
        (d) => d.episodeId === episodeId && d.quality === quality
      ),
    [activeDownloads]
  );

  const handleDownloadEpisode = useCallback(
    (anime: AnimeItem, episode: AnimeEpisode, quality: VideoQuality) => {
      const key = `${episode.id}__${quality}`;
      if (isDownloaded(episode.id, quality) || isDownloading(episode.id, quality)) {
        return;
      }

      const sizeMb =
        quality === '4K UHD'
          ? episode.size4kMb
          : quality === '1080p HD'
            ? episode.size1080Mb
            : episode.size720Mb;

      const job: ActiveDownload = {
        key,
        animeId: anime.id,
        animeTitle: anime.title,
        episodeId: episode.id,
        episodeNumber: episode.number,
        episodeTitle: episode.title,
        quality,
        sizeMb,
        progress: 12,
        image: anime.image,
        visualTheme: anime.visualTheme,
      };

      setActiveDownloads((prev) => [...prev, job]);

      const interval = window.setInterval(() => {
        setActiveDownloads((prev) => {
          const current = prev.find((d) => d.key === key);
          if (!current) {
            window.clearInterval(interval);
            return prev;
          }
          if (current.progress >= 100) {
            window.clearInterval(interval);
            setDownloads((saved) => {
              if (saved.some((s) => s.key === key)) return saved;
              return [
                {
                  key,
                  animeId: anime.id,
                  animeTitle: anime.title,
                  episodeId: episode.id,
                  episodeNumber: episode.number,
                  episodeTitle: episode.title,
                  quality,
                  sizeMb,
                  downloadedAt: new Date().toISOString().slice(0, 10),
                  image: anime.image,
                  visualTheme: anime.visualTheme,
                },
                ...saved,
              ];
            });
            return prev.filter((d) => d.key !== key);
          }
          return prev.map((d) =>
            d.key === key
              ? { ...d, progress: Math.min(100, d.progress + 24) }
              : d
          );
        });
      }, 260);
    },
    [isDownloaded, isDownloading]
  );

  const handleDeleteDownload = useCallback((key: string) => {
    setDownloads((prev) => prev.filter((d) => d.key !== key));
  }, []);

  const totalEpisodesWatched = useMemo(
    () => watchlist.reduce((sum, w) => sum + w.watchedEpisodes, 0),
    [watchlist]
  );

  const upcomingCatalog = useMemo(
    () => ANIME_CATALOG.filter((a) => a.status === 'Upcoming'),
    []
  );

  return (
    <div className="min-h-screen bg-[#0A0B0F] text-[#F5F5F7]">
      {/* Desktop Top Navigation — 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0A0B0F]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:h-16 sm:px-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setView('home')}
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            KuroStream
          </button>

          {/* Zone 2: 5 concise single-line nav links (Desktop) */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 md:flex"
          >
            {(
              [
                ['home', t.navHome],
                ['search', t.navSearch],
                ['watchlist', t.navWatchlist],
                ['downloads', t.navDownloads],
                ['upcoming', t.navUpcoming],
              ] as const
            ).map(([key, label]) => {
              const active = view === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    if (key === 'search') {
                      setSearchSeedCategory('All');
                      setSearchSeedQuery('');
                    }
                    setView(key);
                  }}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-white'
                      : 'text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  {label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[19px] h-0.5 bg-[#E53935]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action — Navigation Bar Profile */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSearchSeedCategory('All');
                setSearchSeedQuery('');
                setView('search');
              }}
              aria-label={t.navSearch}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#D1D5DB] hover:bg-white/10 md:hidden"
            >
              <Search className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setView('profile')}
              aria-label={t.navProfile}
              className={`flex min-h-[44px] items-center gap-2.5 rounded-full border p-1 pr-3 transition whitespace-nowrap shrink-0 ${
                view === 'profile'
                  ? 'border-[#E53935] bg-[#1A1D27]'
                  : 'border-white/15 bg-[#13151C] hover:border-white/30'
              }`}
            >
              <img
                src={profile.avatar}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-full object-cover"
              />
              <span className="hidden text-xs font-medium text-white sm:inline max-w-[110px] truncate">
                {profile.name}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-6 md:pb-12">
        {view === 'home' && (
          <HomeView
            catalog={ANIME_CATALOG}
            language={profile.language}
            defaultQuality={profile.preferredQuality}
            watchlistIds={watchlistIds}
            notifiedIds={notifiedIds}
            isDownloaded={isDownloaded}
            onSelectAnime={setSelectedAnime}
            onPlayEpisode={(anime, episode) =>
              setPlayerState({ anime, episode })
            }
            onToggleWatchlist={handleToggleWatchlist}
            onToggleNotify={handleToggleNotify}
            onDownloadEpisode={handleDownloadEpisode}
            onOpenSearchWithCategory={(cat, q = '') => {
              setSearchSeedCategory(cat);
              setSearchSeedQuery(q);
              setView('search');
            }}
            onNavigateUpcoming={() => setView('upcoming')}
          />
        )}

        {view === 'search' && (
          <SearchView
            key={`${searchSeedCategory}-${searchSeedQuery}`}
            catalog={ANIME_CATALOG}
            language={profile.language}
            initialCategory={searchSeedCategory}
            initialQuery={searchSeedQuery}
            watchlistIds={watchlistIds}
            notifiedIds={notifiedIds}
            onSelectAnime={setSelectedAnime}
            onToggleWatchlist={handleToggleWatchlist}
            onQuickPlay={(a) =>
              a.episodes[0] && setPlayerState({ anime: a, episode: a.episodes[0] })
            }
            onToggleNotify={handleToggleNotify}
          />
        )}

        {view === 'watchlist' && (
          <WatchlistView
            catalog={ANIME_CATALOG}
            watchlist={watchlist}
            language={profile.language}
            onSelectAnime={setSelectedAnime}
            onPlayAnime={(a) =>
              a.episodes[0] && setPlayerState({ anime: a, episode: a.episodes[0] })
            }
            onUpdateStatus={handleSetWatchlistStatus}
            onBrowseCatalog={() => setView('home')}
          />
        )}

        {view === 'downloads' && (
          <DownloadsView
            catalog={ANIME_CATALOG}
            downloads={downloads}
            activeDownloads={activeDownloads}
            language={profile.language}
            defaultQuality={profile.preferredQuality}
            onPlayDownloaded={(anime, episode) =>
              setPlayerState({ anime, episode })
            }
            onDeleteDownload={handleDeleteDownload}
            onQuickDownload={handleDownloadEpisode}
          />
        )}

        {view === 'upcoming' && (
          <div className="space-y-6 pb-8">
            <div>
              <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                {t.upcomingAnime}
              </h1>
              <p className="mt-1 text-sm text-[#9CA3AF]">
                Upcoming series and theatrical anime films with premiere reminders.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {upcomingCatalog.map((anime) => (
                <AnimeCard
                  key={anime.id}
                  anime={anime}
                  isInWatchlist={watchlistIds.has(anime.id)}
                  isNotified={notifiedIds.has(anime.id)}
                  onSelect={setSelectedAnime}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleNotify={handleToggleNotify}
                />
              ))}
            </div>
          </div>
        )}

        {view === 'profile' && (
          <ProfileView
            profile={profile}
            watchlistCount={watchlist.length}
            downloadsCount={downloads.length}
            totalEpisodesWatched={totalEpisodesWatched}
            notifiedCount={notifiedList.length}
            onUpdateProfile={setProfile}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="hidden border-t border-white/10 py-8 text-center text-xs text-[#6B7280] md:block">
        <p>KuroStream · 4K Anime Streaming Web &amp; Installable PWA</p>
      </footer>

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar (combined sticky height <= 15% cap) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid h-16 grid-cols-5 items-center border-t border-white/10 bg-[#0A0B0F]/95 backdrop-blur-md md:hidden"
      >
        {(
          [
            ['home', t.navHome, Home],
            ['search', t.navSearch, Search],
            ['watchlist', t.navWatchlist, Bookmark],
            ['downloads', t.navDownloads, Download],
            ['profile', t.navProfile, User],
          ] as const
        ).map(([key, label, Icon]) => {
          const active = view === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition ${
                active ? 'text-[#E53935]' : 'text-[#9CA3AF]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {selectedAnime && (
        <AnimeDetailModal
          anime={selectedAnime}
          watchlistStatus={
            watchlist.find((w) => w.animeId === selectedAnime.id)?.status
          }
          isNotified={notifiedIds.has(selectedAnime.id)}
          defaultQuality={profile.preferredQuality}
          isDownloaded={isDownloaded}
          isDownloading={isDownloading}
          onClose={() => setSelectedAnime(null)}
          onPlayEpisode={(anime, episode) => {
            setSelectedAnime(null);
            setPlayerState({ anime, episode });
          }}
          onSetWatchlistStatus={handleSetWatchlistStatus}
          onToggleNotify={handleToggleNotify}
          onDownloadEpisode={handleDownloadEpisode}
        />
      )}

      {playerState && (
        <CinemaPlayerModal
          anime={playerState.anime}
          episode={playerState.episode}
          initialQuality={profile.preferredQuality}
          isDownloaded={isDownloaded}
          onClose={() => setPlayerState(null)}
          onSelectEpisode={(ep) =>
            setPlayerState((prev) => (prev ? { ...prev, episode: ep } : null))
          }
          onDownloadEpisode={handleDownloadEpisode}
          onMarkWatched={handleMarkWatched}
        />
      )}

      <OfflineIndicator message={t.offlineNotice} />
    </div>
  );
}
