import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Home,
  Search,
  Bookmark,
  Download,
  User,
} from 'lucide-react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  ActiveDownload,
  AnimeCategory,
  AnimeEpisode,
  AnimeItem,
  AppView,
  CatalogSection,
  DownloadedEpisode,
  UserProfile,
  VideoQuality,
  WatchlistEntry,
  WatchlistStatus,
} from './types/anime';
import { ANIME_CATALOG, DEFAULT_USER_AVATAR } from './data/animeCatalog';
import { COPY } from './data/i18n';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
  toValidDocId,
} from './lib/firebase';
import { HomeView } from './components/HomeView';
import { SearchView } from './components/SearchView';
import { WatchlistView } from './components/WatchlistView';
import { DownloadsView } from './components/DownloadsView';
import { ProfileView } from './components/ProfileView';
import { AnimeDetailModal } from './components/AnimeDetailModal';
import { CinemaPlayerModal } from './components/CinemaPlayerModal';
import { AdminStudioModal } from './components/AdminStudioModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AnimeCard } from './components/AnimeCard';

const STORAGE_KEYS = {
  WATCHLIST: 'kurostream_watchlist_v1',
  DOWNLOADS: 'kurostream_downloads_v1',
  NOTIFIED: 'kurostream_notified_v1',
  PROFILE: 'kurostream_profile_v1',
  LOCAL_EPISODES: 'kurostream_local_episodes_v1',
};

const DEFAULT_PROFILE: UserProfile = {
  name: 'Kuro Viewer',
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
    watchedSeason: 1,
    watchedEpisodes: 11,
  },
  {
    animeId: 'twilight-rail-sakura',
    status: 'Plan to Watch',
    addedAt: '2026-11-29',
    watchedSeason: 1,
    watchedEpisodes: 0,
  },
];

const INITIAL_DOWNLOADS: DownloadedEpisode[] = [
  {
    key: 'cer-ep-12__4K UHD',
    animeId: 'crimson-eclipse-ronin',
    animeTitle: 'Crimson Eclipse: Ronin of Ash',
    episodeId: 'cer-ep-12',
    seasonNumber: 1,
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
    seasonNumber: 1,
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

  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [dbAnimes, setDbAnimes] = useState<Record<string, AnimeItem>>({});
  const [dbEpisodesByAnime, setDbEpisodesByAnime] = useState<Record<string, AnimeEpisode[]>>({});
  const [localEpisodesByAnime, setLocalEpisodesByAnime] = useState<
    Record<string, AnimeEpisode[]>
  >(() => readStorage(STORAGE_KEYS.LOCAL_EPISODES, {}));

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
  const [selectedAnimeId, setSelectedAnimeId] = useState<string | null>(null);
  const [playerState, setPlayerState] = useState<{
    animeId: string;
    episode: AnimeEpisode;
  } | null>(null);
  const [adminStudioOpen, setAdminStudioOpen] = useState(false);
  const [adminSeedAnimeId, setAdminSeedAnimeId] = useState<string | undefined>(undefined);

  const isAdmin = Boolean(
    authUser && authUser.email === ADMIN_EMAIL && authUser.emailVerified
  );

  // Boot Firestore connection check & auth listener
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Live Firestore Catalog Subscription (Public published anime, or all for Admin)
  useEffect(() => {
    if (!authReady) return;
    const animesPath = 'animes';
    const q = isAdmin
      ? query(collection(db, animesPath))
      : query(collection(db, animesPath), where('isPublished', '==', true));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const next: Record<string, AnimeItem> = {};
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const starterMatch = ANIME_CATALOG.find((a) => a.id === docSnap.id);
          next[docSnap.id] = {
            id: docSnap.id,
            title: String(d.title || ''),
            nativeTitle: String(d.nativeTitle || ''),
            type: d.type === 'Movie' ? 'Movie' : 'Series',
            year: Number(d.year || 2026),
            rating: Number(d.rating || 0),
            categories: Array.isArray(d.categories) && d.categories.length
              ? (d.categories as AnimeCategory[])
              : ['Action'],
            sections: Array.isArray(d.sections)
              ? (d.sections as CatalogSection[])
              : [],
            studio: String(d.studio || 'Independent Studio'),
            status:
              d.status === 'Completed' || d.status === 'Upcoming'
                ? d.status
                : 'Airing',
            releaseDate: d.releaseDate ? String(d.releaseDate) : undefined,
            totalEpisodes: Number(d.totalEpisodes || 12),
            duration: String(d.duration || '24m'),
            synopsis: String(d.synopsis || ''),
            image: d.posterUrl ? String(d.posterUrl) : starterMatch?.image,
            bannerImage: d.bannerUrl
              ? String(d.bannerUrl)
              : starterMatch?.bannerImage,
            visualTheme: starterMatch?.visualTheme || {
              primary: '#14111A',
              secondary: '#2B1822',
              accent: '#E53935',
              motif: 'moon',
            },
            episodes: [],
            isFromDatabase: true,
            isPublished: Boolean(d.isPublished),
          };
        });
        setDbAnimes(next);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, animesPath);
      }
    );

    return () => unsub();
  }, [authReady, isAdmin]);

  // Subscribe to episodes subcollection for each Firestore anime
  const dbAnimeIdsKey = useMemo(
    () => Object.keys(dbAnimes).sort().join(','),
    [dbAnimes]
  );

  useEffect(() => {
    if (!authReady || !dbAnimeIdsKey) return;
    const ids = dbAnimeIdsKey.split(',').filter(Boolean);
    const unsubs = ids.map((animeId) => {
      const epPath = `animes/${animeId}/episodes`;
      const q = isAdmin
        ? query(collection(db, epPath))
        : query(collection(db, epPath), where('isPublished', '==', true));

      return onSnapshot(
        q,
        (snap) => {
          const eps: AnimeEpisode[] = [];
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            eps.push({
              id: docSnap.id,
              seasonNumber: Number(d.seasonNumber || 1),
              number: Number(d.episodeNumber || 1),
              title: String(d.title || ''),
              duration: String(d.duration || '24:00'),
              releasedAt: String(d.releasedAt || 'New'),
              isNew: Boolean(d.isNew),
              size4kMb: Number(d.size4kMb || 45),
              size1080Mb: Number(d.size1080Mb || 36),
              size720Mb: Number(d.size720Mb || 30),
              synopsis: String(d.synopsis || ''),
              videoUrl: d.videoUrl ? String(d.videoUrl) : undefined,
              video4kUrl: d.video4kUrl ? String(d.video4kUrl) : undefined,
              isFromDatabase: true,
            });
          });
          setDbEpisodesByAnime((prev) => ({ ...prev, [animeId]: eps }));
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, epPath);
        }
      );
    });

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, dbAnimeIdsKey, isAdmin]);

  // Sync verified authenticated user's profile & watchlist from Firestore
  useEffect(() => {
    if (!authReady || !authUser || !authUser.emailVerified) return;
    const uid = authUser.uid;

    const userPath = `users/${uid}`;
    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        setProfile((prev) => ({
          ...prev,
          name: String(d.displayName || prev.name),
          handle: String(d.handle || prev.handle),
          bio: String(d.bio ?? prev.bio),
          preferredQuality:
            d.preferredQuality === '1080p HD' || d.preferredQuality === '720p'
              ? d.preferredQuality
              : '4K UHD',
          language: d.language === 'bn' ? 'bn' : 'en',
          favoriteCategories: Array.isArray(d.favoriteCategories)
            ? (d.favoriteCategories as AnimeCategory[])
            : prev.favoriteCategories,
        }));
        if (Array.isArray(d.notifiedAnimeIds)) {
          setNotifiedList(d.notifiedAnimeIds.map(String));
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, userPath);
      }
    );

    const watchlistPath = `users/${uid}/watchlist`;
    const unsubWatchlist = onSnapshot(
      query(collection(db, watchlistPath), where('uid', '==', uid)),
      (snap) => {
        if (snap.empty) return;
        const entries: WatchlistEntry[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          entries.push({
            animeId: docSnap.id,
            status: (d.status as WatchlistStatus) || 'Plan to Watch',
            addedAt: String(d.addedAt || ''),
            watchedSeason: Number(d.watchedSeason || 1),
            watchedEpisodes: Number(d.watchedEpisodes || 0),
          });
        });
        setWatchlist(entries);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, watchlistPath);
      }
    );

    return () => {
      unsubProfile();
      unsubWatchlist();
    };
  }, [authReady, authUser]);

  // Local storage fallback sync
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

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.LOCAL_EPISODES,
        JSON.stringify(localEpisodesByAnime)
      );
    } catch {}
  }, [localEpisodesByAnime]);

  // Merge Starter Catalog + Live Firestore Anime + Seasons/Episodes + Local Gallery Test Episodes
  const catalog = useMemo(() => {
    const mergedMap = new Map<string, AnimeItem>();

    ANIME_CATALOG.forEach((item) => {
      const dbEps = dbEpisodesByAnime[item.id] || [];
      const localEps = localEpisodesByAnime[item.id] || [];
      const combinedEps = [...dbEps, ...localEps, ...item.episodes.map((e) => ({ ...e, seasonNumber: e.seasonNumber ?? 1 }))];
      mergedMap.set(item.id, {
        ...item,
        episodes: combinedEps,
      });
    });

    Object.values(dbAnimes).forEach((dbItem) => {
      const existing = mergedMap.get(dbItem.id);
      const dbEps = dbEpisodesByAnime[dbItem.id] || [];
      const localEps = localEpisodesByAnime[dbItem.id] || [];
      const starterEps = existing ? existing.episodes.filter((e) => !e.isFromDatabase && !e.videoUrl?.startsWith('local-gallery://')) : [];
      mergedMap.set(dbItem.id, {
        ...dbItem,
        episodes: [...dbEps, ...localEps, ...starterEps],
      });
    });

    return Array.from(mergedMap.values());
  }, [dbAnimes, dbEpisodesByAnime, localEpisodesByAnime]);

  const t = COPY[profile.language];

  const watchlistIds = useMemo(
    () => new Set(watchlist.map((w) => w.animeId)),
    [watchlist]
  );
  const notifiedIds = useMemo(() => new Set(notifiedList), [notifiedList]);

  const persistUserProfileToDb = useCallback(
    async (nextProfile: UserProfile, nextNotified: string[]) => {
      if (!authUser || !authUser.emailVerified) return;
      const uid = authUser.uid;
      const path = `users/${uid}`;
      try {
        await setDoc(
          doc(db, 'users', uid),
          {
            uid,
            displayName: nextProfile.name.slice(0, 80),
            handle: nextProfile.handle.slice(0, 40),
            bio: nextProfile.bio.slice(0, 300),
            preferredQuality: nextProfile.preferredQuality,
            language: nextProfile.language,
            favoriteCategories: nextProfile.favoriteCategories.slice(0, 6),
            notifiedAnimeIds: nextNotified.map((id) => toValidDocId(id)).slice(0, 100),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [authUser]
  );

  const handleUpdateProfile = useCallback(
    (next: UserProfile) => {
      setProfile(next);
      persistUserProfileToDb(next, notifiedList);
    },
    [notifiedList, persistUserProfileToDb]
  );

  const persistWatchlistItemToDb = useCallback(
    async (entry: WatchlistEntry | null, animeId: string) => {
      if (!authUser || !authUser.emailVerified) return;
      const uid = authUser.uid;
      const validAnimeId = toValidDocId(animeId);
      const path = `users/${uid}/watchlist/${validAnimeId}`;
      try {
        if (!entry) {
          await deleteDoc(doc(db, 'users', uid, 'watchlist', validAnimeId));
        } else {
          await setDoc(doc(db, 'users', uid, 'watchlist', validAnimeId), {
            uid,
            animeId: validAnimeId,
            status: entry.status,
            watchedSeason: Math.max(1, entry.watchedSeason ?? 1),
            watchedEpisodes: Math.max(0, entry.watchedEpisodes),
            addedAt: entry.addedAt.slice(0, 30),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [authUser]
  );

  const handleToggleWatchlist = useCallback(
    (anime: AnimeItem) => {
      setWatchlist((prev) => {
        const exists = prev.some((w) => w.animeId === anime.id);
        if (exists) {
          persistWatchlistItemToDb(null, anime.id);
          return prev.filter((w) => w.animeId !== anime.id);
        }
        const newEntry: WatchlistEntry = {
          animeId: anime.id,
          status: 'Plan to Watch',
          addedAt: new Date().toISOString().slice(0, 10),
          watchedSeason: 1,
          watchedEpisodes: 0,
        };
        persistWatchlistItemToDb(newEntry, anime.id);
        return [newEntry, ...prev];
      });
    },
    [persistWatchlistItemToDb]
  );

  const handleSetWatchlistStatus = useCallback(
    (animeId: string, status: WatchlistStatus | null) => {
      setWatchlist((prev) => {
        if (status === null) {
          persistWatchlistItemToDb(null, animeId);
          return prev.filter((w) => w.animeId !== animeId);
        }
        const existing = prev.find((w) => w.animeId === animeId);
        const updated: WatchlistEntry = existing
          ? { ...existing, status }
          : {
              animeId,
              status,
              addedAt: new Date().toISOString().slice(0, 10),
              watchedSeason: 1,
              watchedEpisodes: 0,
            };
        persistWatchlistItemToDb(updated, animeId);
        return existing
          ? prev.map((w) => (w.animeId === animeId ? updated : w))
          : [updated, ...prev];
      });
    },
    [persistWatchlistItemToDb]
  );

  const handleMarkWatched = useCallback(
    (animeId: string, episodeNumber: number, seasonNumber = 1) => {
      setWatchlist((prev) => {
        const existing = prev.find((w) => w.animeId === animeId);
        if (!existing) {
          const entry: WatchlistEntry = {
            animeId,
            status: 'Watching',
            addedAt: new Date().toISOString().slice(0, 10),
            watchedSeason: seasonNumber,
            watchedEpisodes: episodeNumber,
          };
          persistWatchlistItemToDb(entry, animeId);
          return [entry, ...prev];
        }
        if (episodeNumber <= existing.watchedEpisodes && seasonNumber <= (existing.watchedSeason ?? 1)) {
          return prev;
        }
        const updated: WatchlistEntry = {
          ...existing,
          watchedSeason: seasonNumber,
          watchedEpisodes: episodeNumber,
          status: 'Watching',
        };
        persistWatchlistItemToDb(updated, animeId);
        return prev.map((w) => (w.animeId === animeId ? updated : w));
      });
    },
    [persistWatchlistItemToDb]
  );

  const handleToggleNotify = useCallback(
    (animeId: string) => {
      setNotifiedList((prev) => {
        const next = prev.includes(animeId)
          ? prev.filter((id) => id !== animeId)
          : [...prev, animeId];
        persistUserProfileToDb(profile, next);
        return next;
      });
    },
    [profile, persistUserProfileToDb]
  );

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
        seasonNumber: episode.seasonNumber ?? 1,
        episodeNumber: episode.number,
        episodeTitle: episode.title,
        quality,
        sizeMb,
        progress: 12,
        image: anime.image,
        videoUrl: episode.videoUrl,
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
                  seasonNumber: episode.seasonNumber ?? 1,
                  episodeNumber: episode.number,
                  episodeTitle: episode.title,
                  quality,
                  sizeMb,
                  downloadedAt: new Date().toISOString().slice(0, 10),
                  image: anime.image,
                  videoUrl: episode.videoUrl,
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

  const handleLocalEpisodeSaved = useCallback(
    (
      animeId: string,
      ep: {
        id: string;
        seasonNumber: number;
        number: number;
        title: string;
        duration: string;
        releasedAt: string;
        synopsis: string;
        videoUrl: string;
        size4kMb: number;
        size1080Mb: number;
        size720Mb: number;
        isNew: boolean;
      }
    ) => {
      setLocalEpisodesByAnime((prev) => ({
        ...prev,
        [animeId]: [ep, ...(prev[animeId] || [])],
      }));
    },
    []
  );

  const totalEpisodesWatched = useMemo(
    () => watchlist.reduce((sum, w) => sum + w.watchedEpisodes, 0),
    [watchlist]
  );

  const upcomingCatalog = useMemo(
    () => catalog.filter((a) => a.status === 'Upcoming'),
    [catalog]
  );

  const selectedAnime = useMemo(
    () => catalog.find((a) => a.id === selectedAnimeId) || null,
    [catalog, selectedAnimeId]
  );

  const activePlayerAnime = useMemo(
    () =>
      playerState
        ? catalog.find((a) => a.id === playerState.animeId) || null
        : null,
    [catalog, playerState]
  );

  return (
    <div className="min-h-screen bg-[#0A0B0F] text-[#F5F5F7]">
      {/* Desktop Top Navigation — 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0A0B0F]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:h-16 sm:px-6">
          <button
            type="button"
            onClick={() => setView('home')}
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            KuroStream
          </button>

          <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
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
                    active ? 'text-white' : 'text-[#9CA3AF] hover:text-white'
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

          {/* Zone 3: Navigation Bar Profile */}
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
                src={authUser?.photoURL || profile.avatar}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-full object-cover"
              />
              <span className="hidden text-xs font-medium text-white sm:inline max-w-[110px] truncate">
                {authUser?.displayName || profile.name}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-6 md:pb-12">
        {view === 'home' && (
          <HomeView
            catalog={catalog}
            language={profile.language}
            defaultQuality={profile.preferredQuality}
            watchlistIds={watchlistIds}
            notifiedIds={notifiedIds}
            isDownloaded={isDownloaded}
            onSelectAnime={(a) => setSelectedAnimeId(a.id)}
            onPlayEpisode={(anime, episode) =>
              setPlayerState({ animeId: anime.id, episode })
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
            catalog={catalog}
            language={profile.language}
            initialCategory={searchSeedCategory}
            initialQuery={searchSeedQuery}
            watchlistIds={watchlistIds}
            notifiedIds={notifiedIds}
            onSelectAnime={(a) => setSelectedAnimeId(a.id)}
            onToggleWatchlist={handleToggleWatchlist}
            onQuickPlay={(a) =>
              a.episodes[0] &&
              setPlayerState({ animeId: a.id, episode: a.episodes[0] })
            }
            onToggleNotify={handleToggleNotify}
          />
        )}

        {view === 'watchlist' && (
          <WatchlistView
            catalog={catalog}
            watchlist={watchlist}
            language={profile.language}
            onSelectAnime={(a) => setSelectedAnimeId(a.id)}
            onPlayAnime={(a) =>
              a.episodes[0] &&
              setPlayerState({ animeId: a.id, episode: a.episodes[0] })
            }
            onUpdateStatus={handleSetWatchlistStatus}
            onBrowseCatalog={() => setView('home')}
          />
        )}

        {view === 'downloads' && (
          <DownloadsView
            catalog={catalog}
            downloads={downloads}
            activeDownloads={activeDownloads}
            language={profile.language}
            defaultQuality={profile.preferredQuality}
            onPlayDownloaded={(anime, episode) =>
              setPlayerState({ animeId: anime.id, episode })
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
                  onSelect={(a) => setSelectedAnimeId(a.id)}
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
            authUser={authUser}
            isAdmin={isAdmin}
            watchlistCount={watchlist.length}
            downloadsCount={downloads.length}
            totalEpisodesWatched={totalEpisodesWatched}
            notifiedCount={notifiedList.length}
            onUpdateProfile={handleUpdateProfile}
            onSignInGoogle={async () => {
              await signInWithGoogle();
            }}
            onSignOut={async () => {
              await signOutUser();
            }}
            onOpenAdminStudio={() => {
              setAdminSeedAnimeId(undefined);
              setAdminStudioOpen(true);
            }}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="hidden border-t border-white/10 py-8 text-center text-xs text-[#6B7280] md:block">
        <p>KuroStream · 4K Anime Streaming Web &amp; Installable PWA</p>
      </footer>

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar */}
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
          isAdmin={isAdmin}
          defaultQuality={profile.preferredQuality}
          isDownloaded={isDownloaded}
          isDownloading={isDownloading}
          onClose={() => setSelectedAnimeId(null)}
          onPlayEpisode={(anime, episode) => {
            setSelectedAnimeId(null);
            setPlayerState({ animeId: anime.id, episode });
          }}
          onSetWatchlistStatus={handleSetWatchlistStatus}
          onToggleNotify={handleToggleNotify}
          onDownloadEpisode={handleDownloadEpisode}
          onOpenAdminForAnime={(animeId) => {
            setSelectedAnimeId(null);
            setAdminSeedAnimeId(animeId);
            setAdminStudioOpen(true);
          }}
        />
      )}

      {activePlayerAnime && playerState && (
        <CinemaPlayerModal
          anime={activePlayerAnime}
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

      {adminStudioOpen && authUser && isAdmin && (
        <AdminStudioModal
          adminUid={authUser.uid}
          catalog={catalog}
          language={profile.language}
          initialAnimeId={adminSeedAnimeId}
          onClose={() => setAdminStudioOpen(false)}
          onLocalEpisodeSaved={handleLocalEpisodeSaved}
        />
      )}

      <OfflineIndicator message={t.offlineNotice} />
    </div>
  );
}
