export type AnimeCategory =
  | 'Dark'
  | 'Action'
  | 'Isekai'
  | 'Slice of Life'
  | 'Sports'
  | 'Romance';

export type WatchlistStatus =
  | 'Watching'
  | 'Plan to Watch'
  | 'Completed'
  | 'Dropped';

export type VideoQuality = '4K UHD' | '1080p HD' | '720p';

export type AppView =
  | 'home'
  | 'search'
  | 'watchlist'
  | 'downloads'
  | 'upcoming'
  | 'profile';

export type VisualMotif =
  | 'moon'
  | 'blade'
  | 'crystal'
  | 'sakura'
  | 'court'
  | 'tea';

export interface VisualTheme {
  primary: string;
  secondary: string;
  accent: string;
  motif: VisualMotif;
}

export interface AnimeEpisode {
  id: string;
  seasonNumber?: number;
  number: number;
  title: string;
  duration: string;
  releasedAt: string;
  isNew?: boolean;
  size4kMb: number;
  size1080Mb: number;
  size720Mb: number;
  synopsis: string;
  videoUrl?: string;
  video4kUrl?: string;
  isFromDatabase?: boolean;
}

export type CatalogSection =
  | 'trending'
  | 'top_rated'
  | 'popular_movies'
  | 'new_release'
  | 'upcoming';

export interface AnimeItem {
  id: string;
  title: string;
  nativeTitle: string;
  type: 'Series' | 'Movie';
  year: number;
  rating: number;
  categories: AnimeCategory[];
  sections: CatalogSection[];
  studio: string;
  status: 'Airing' | 'Completed' | 'Upcoming';
  releaseDate?: string;
  totalEpisodes: number;
  duration: string;
  synopsis: string;
  image?: string;
  bannerImage?: string;
  visualTheme: VisualTheme;
  episodes: AnimeEpisode[];
  isFromDatabase?: boolean;
  isPublished?: boolean;
}

export interface WatchlistEntry {
  animeId: string;
  status: WatchlistStatus;
  addedAt: string;
  watchedSeason?: number;
  watchedEpisodes: number;
}

export interface DownloadedEpisode {
  key: string;
  animeId: string;
  animeTitle: string;
  episodeId: string;
  seasonNumber?: number;
  episodeNumber: number;
  episodeTitle: string;
  quality: VideoQuality;
  sizeMb: number;
  downloadedAt: string;
  image?: string;
  videoUrl?: string;
  visualTheme: VisualTheme;
}

export interface ActiveDownload {
  key: string;
  animeId: string;
  animeTitle: string;
  episodeId: string;
  seasonNumber?: number;
  episodeNumber: number;
  episodeTitle: string;
  quality: VideoQuality;
  sizeMb: number;
  progress: number;
  image?: string;
  videoUrl?: string;
  visualTheme: VisualTheme;
}

export interface UserProfile {
  name: string;
  handle: string;
  bio: string;
  avatar: string;
  preferredQuality: VideoQuality;
  language: 'en' | 'bn';
  favoriteCategories: AnimeCategory[];
}
