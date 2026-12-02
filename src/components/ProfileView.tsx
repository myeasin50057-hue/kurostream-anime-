import React, { useState } from 'react';
import { Check, Share2, Globe, Film } from 'lucide-react';
import {
  AnimeCategory,
  UserProfile,
  VideoQuality,
} from '../types/anime';
import { CATEGORY_LABELS_BN, CATEGORY_LIST, COPY } from '../data/i18n';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileViewProps {
  profile: UserProfile;
  watchlistCount: number;
  downloadsCount: number;
  totalEpisodesWatched: number;
  notifiedCount: number;
  onUpdateProfile: (next: UserProfile) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  watchlistCount,
  downloadsCount,
  totalEpisodesWatched,
  notifiedCount,
  onUpdateProfile,
}) => {
  const t = COPY[profile.language];
  const [name, setName] = useState(profile.name);
  const [handle, setHandle] = useState(profile.handle);
  const [bio, setBio] = useState(profile.bio);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...profile,
      name: name.trim() || 'Anime Viewer',
      handle: handle.trim() || '@otaku',
      bio: bio.trim(),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const toggleCategory = (cat: AnimeCategory) => {
    const exists = profile.favoriteCategories.includes(cat);
    const nextCats = exists
      ? profile.favoriteCategories.filter((c) => c !== cat)
      : [...profile.favoriteCategories, cat];
    onUpdateProfile({ ...profile, favoriteCategories: nextCats });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {t.profileTitle}
          </h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Customize playback quality, language, favorite anime genres, and mobile app installation.
          </p>
        </div>

        <PWAInstallButton label={t.installApp} />
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-[#13151C] p-4">
          <p className="text-xs text-[#9CA3AF]">Watchlist</p>
          <p className="mt-1 font-display text-2xl font-bold text-white font-mono-nums">
            {watchlistCount}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#13151C] p-4">
          <p className="text-xs text-[#9CA3AF]">Episodes Watched</p>
          <p className="mt-1 font-display text-2xl font-bold text-white font-mono-nums">
            {totalEpisodesWatched}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#13151C] p-4">
          <p className="text-xs text-[#9CA3AF]">Offline Files</p>
          <p className="mt-1 font-display text-2xl font-bold text-white font-mono-nums">
            {downloadsCount}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#13151C] p-4">
          <p className="text-xs text-[#9CA3AF]">Upcoming Alerts</p>
          <p className="mt-1 font-display text-2xl font-bold text-white font-mono-nums">
            {notifiedCount}
          </p>
        </div>
      </div>

      {/* Identity Form */}
      <form
        onSubmit={handleSaveDetails}
        className="space-y-5 rounded-2xl border border-white/10 bg-[#13151C] p-5 sm:p-6"
      >
        <div className="flex items-center gap-4">
          <img
            src={profile.avatar}
            alt={profile.name}
            referrerPolicy="no-referrer"
            className="h-16 w-16 rounded-full border border-white/15 object-cover"
          />
          <div>
            <p className="font-display text-lg font-semibold text-white">
              {profile.name}
            </p>
            <p className="text-xs text-[#9CA3AF] font-mono-nums">
              {profile.handle}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
            <span>Display Name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3.5 text-sm text-white focus:border-[#E53935] focus:outline-none"
            />
          </label>
          <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
            <span>Username Handle</span>
            <input
              type="text"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3.5 text-sm text-white focus:border-[#E53935] focus:outline-none"
            />
          </label>
        </div>

        <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
          <span>Bio</span>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#0A0B0F] p-3 text-sm text-white focus:border-[#E53935] focus:outline-none"
          />
        </label>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#E53935] px-5 text-sm font-medium text-white transition hover:bg-[#D32F2F]"
          >
            <span>Save Profile</span>
          </button>
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
              <Check className="h-4 w-4" />
              <span>Profile updated</span>
            </span>
          )}
        </div>
      </form>

      {/* Streaming Quality & Language Preferences */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-white/10 bg-[#13151C] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Film className="h-4 w-4 text-[#E53935]" />
            <span>Default 4K / HD Quality</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['4K UHD', '1080p HD', '720p'] as VideoQuality[]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() =>
                  onUpdateProfile({ ...profile, preferredQuality: q })
                }
                className={`min-h-[40px] rounded-lg px-3.5 text-xs font-medium transition ${
                  profile.preferredQuality === q
                    ? 'bg-[#E53935] text-white'
                    : 'border border-white/10 bg-[#0A0B0F] text-[#9CA3AF] hover:text-white'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-white/10 bg-[#13151C] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Globe className="h-4 w-4 text-[#E53935]" />
            <span>Interface Language</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onUpdateProfile({ ...profile, language: 'en' })}
              className={`min-h-[40px] rounded-lg px-4 text-xs font-medium transition ${
                profile.language === 'en'
                  ? 'bg-[#E53935] text-white'
                  : 'border border-white/10 bg-[#0A0B0F] text-[#9CA3AF] hover:text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onUpdateProfile({ ...profile, language: 'bn' })}
              className={`min-h-[40px] rounded-lg px-4 text-xs font-medium transition ${
                profile.language === 'bn'
                  ? 'bg-[#E53935] text-white'
                  : 'border border-white/10 bg-[#0A0B0F] text-[#9CA3AF] hover:text-white'
              }`}
            >
              বাংলা
            </button>
          </div>
        </div>
      </div>

      {/* Favorite Categories */}
      <div className="space-y-3 rounded-2xl border border-white/10 bg-[#13151C] p-5">
        <h2 className="font-display text-base font-semibold text-white">
          Favorite Categories
        </h2>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_LIST.map((cat) => {
            const active = profile.favoriteCategories.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => toggleCategory(cat)}
                className={`min-h-[40px] rounded-lg px-3.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[#E53935] text-white'
                    : 'border border-white/10 bg-[#0A0B0F] text-[#9CA3AF] hover:text-white'
                }`}
              >
                {profile.language === 'bn' ? CATEGORY_LABELS_BN[cat] : cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Web + Mobile App / Telegram APK Guide */}
      <div className="space-y-2 rounded-2xl border border-white/10 bg-[#13151C] p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Share2 className="h-4 w-4 text-[#E53935]" />
          <span>Web &amp; Mobile App Distribution</span>
        </div>
        <p className="text-xs leading-relaxed text-[#9CA3AF]">
          KuroStream runs as a public web app and an installable PWA on Android, iOS, and desktop. After publishing this live URL, you can package it into an Android .apk file with PWABuilder to upload and share directly in your Telegram channel.
        </p>
      </div>
    </div>
  );
};
