import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Download,
  Check,
  Subtitles,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { AnimeEpisode, AnimeItem, VideoQuality } from '../types/anime';
import { getLocalVideoBlob } from '../lib/localMediaStore';

interface CinemaPlayerModalProps {
  anime: AnimeItem;
  episode: AnimeEpisode;
  initialQuality: VideoQuality;
  isDownloaded: (episodeId: string, quality: VideoQuality) => boolean;
  onClose: () => void;
  onSelectEpisode: (ep: AnimeEpisode) => void;
  onDownloadEpisode: (
    anime: AnimeItem,
    episode: AnimeEpisode,
    quality: VideoQuality
  ) => void;
  onMarkWatched: (animeId: string, episodeNumber: number, seasonNumber?: number) => void;
}

const SUBTITLE_LINES: Record<string, string[]> = {
  en: [
    'The crimson eclipse rises above the northern shrine.',
    'Wait—do you hear the resonance inside the obsidian blade?',
    'Hold your stance. Dawn is less than three minutes away.',
    'Even if the sky fractures, we finish this mission tonight.',
  ],
  bn: [
    'উত্তরের মন্দিরের ওপর রক্তিম গ্রহণ ধীরে ধীরে উঠে আসছে।',
    'অপেক্ষা করো—অবসিডিয়ান তলোয়ারের ভেতরের কম্পন কি শুনতে পাচ্ছ?',
    'নিজের অবস্থান ধরে রাখো। ভোর হতে আর তিন মিনিটও বাকি নেই।',
    'আকাশ ভেঙে পড়লেও আজ রাতেই আমরা এই লড়াই শেষ করব।',
  ],
};

export const CinemaPlayerModal: React.FC<CinemaPlayerModalProps> = ({
  anime,
  episode,
  initialQuality,
  isDownloaded,
  onClose,
  onSelectEpisode,
  onDownloadEpisode,
  onMarkWatched,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);

  const [resolvedVideoSrc, setResolvedVideoSrc] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const totalSeconds = 180;
  const [quality, setQuality] = useState<VideoQuality>(initialQuality);
  const [speed, setSpeed] = useState<number>(1);
  const [subtitles, setSubtitles] = useState<'en' | 'bn' | 'off'>('en');
  const [isMuted, setIsMuted] = useState(true);

  useEffect(() => {
    onMarkWatched(anime.id, episode.number, episode.seasonNumber ?? 1);
  }, [anime.id, episode.number, episode.seasonNumber, onMarkWatched]);

  // Resolve real video source (HTTPS URL or IndexedDB gallery blob)
  useEffect(() => {
    let revokedUrl: string | null = null;
    let active = true;

    const rawUrl =
      quality === '4K UHD' && episode.video4kUrl
        ? episode.video4kUrl
        : episode.videoUrl;

    if (!rawUrl) {
      setResolvedVideoSrc(null);
      return;
    }

    if (rawUrl.startsWith('local-gallery://')) {
      const key = rawUrl.replace('local-gallery://', '');
      getLocalVideoBlob(key)
        .then((blob) => {
          if (!active) return;
          if (blob) {
            revokedUrl = URL.createObjectURL(blob);
            setResolvedVideoSrc(revokedUrl);
          } else {
            setResolvedVideoSrc(null);
          }
        })
        .catch(() => {
          if (active) setResolvedVideoSrc(null);
        });
    } else {
      setResolvedVideoSrc(rawUrl);
    }

    return () => {
      active = false;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [episode.id, episode.videoUrl, episode.video4kUrl, quality]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed, resolvedVideoSrc]);

  // Demo canvas timer (only when no real video URL is attached)
  useEffect(() => {
    if (resolvedVideoSrc || !isPlaying) return;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.25 * speed;
        return next >= totalSeconds ? 0 : next;
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [isPlaying, speed, resolvedVideoSrc]);

  // High-DPI animated anime cinema scene fallback on <canvas>
  useEffect(() => {
    if (resolvedVideoSrc) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = currentTime * 24;

    const particles = Array.from({ length: 48 }, (_, i) => ({
      x: (i * 73) % 1280,
      y: (i * 137) % 720,
      vx: ((i % 5) - 2) * 0.4 + 0.6,
      vy: (i % 3) * 0.9 + 0.8,
      size: (i % 4) + 1.5,
    }));

    const renderFrame = () => {
      if (isPlaying) tick += 0.6 * speed;

      const w = canvas.width;
      const h = canvas.height;
      const { primary, secondary, accent, motif } = anime.visualTheme;

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, primary);
      grad.addColorStop(0.6, secondary);
      grad.addColorStop(1, '#07080C');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const pulse = Math.sin(tick * 0.03) * 8;
      const rad = ctx.createRadialGradient(
        w * 0.52,
        h * 0.36,
        20,
        w * 0.52,
        h * 0.36,
        240 + pulse
      );
      rad.addColorStop(0, accent);
      rad.addColorStop(0.35, `${accent}55`);
      rad.addColorStop(1, 'transparent');
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(w * 0.52, h * 0.36, 260 + pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#090B10';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.72);
      ctx.lineTo(w * 0.18, h * 0.62);
      ctx.lineTo(w * 0.32, h * 0.74);
      ctx.lineTo(w * 0.52, h * 0.58);
      ctx.lineTo(w * 0.72, h * 0.72);
      ctx.lineTo(w * 0.88, h * 0.64);
      ctx.lineTo(w, h * 0.73);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      if (motif === 'blade' || motif === 'moon') {
        const slashProgress = ((tick * 1.4) % 240) / 240;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(w * (0.25 + slashProgress * 0.15), h * 0.65);
        ctx.lineTo(w * (0.65 + slashProgress * 0.15), h * 0.25);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      particles.forEach((p, idx) => {
        const px = (p.x + tick * p.vx * 1.8) % w;
        const py = (p.y + tick * p.vy * 1.8) % h;
        ctx.fillStyle = idx % 3 === 0 ? accent : '#F5F5F7';
        ctx.globalAlpha = idx % 3 === 0 ? 0.65 : 0.32;
        if (motif === 'blade' || motif === 'moon') {
          ctx.fillRect(px, py, 1.5, 12);
        } else {
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;

      if (isPlaying) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [anime.visualTheme, isPlaying, speed, currentTime, resolvedVideoSrc]);

  const formatClock = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const activeSubtitle =
    subtitles === 'off'
      ? ''
      : SUBTITLE_LINES[subtitles][Math.floor(currentTime / 12) % 4];

  const episodeSizeMb =
    quality === '4K UHD'
      ? episode.size4kMb
      : quality === '1080p HD'
        ? episode.size1080Mb
        : episode.size720Mb;

  const alreadyDownloaded = isDownloaded(episode.id, quality);

  const toggleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      playerContainerRef.current.requestFullscreen?.().catch(() => {});
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#07080C]/95 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Playing ${anime.title}`}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 md:p-6">
        {/* Header bar */}
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#9CA3AF] font-mono-nums">
              {anime.title} · Season {episode.seasonNumber ?? 1} · Episode {episode.number}
            </p>
            <h2 className="font-display truncate text-lg font-semibold text-white md:text-xl">
              {episode.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close player"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/10 bg-[#13151C] text-white transition hover:bg-[#1E222E]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 16:9 Cinema Stage — Real <video> if uploaded, or animated preview */}
        <div
          ref={playerContainerRef}
          className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl"
        >
          {resolvedVideoSrc ? (
            <video
              ref={videoRef}
              key={resolvedVideoSrc}
              src={resolvedVideoSrc}
              controls
              autoPlay
              playsInline
              className="h-full w-full bg-black object-contain"
            />
          ) : (
            <>
              <canvas
                ref={canvasRef}
                width={1280}
                height={720}
                className="h-full w-full object-cover"
              />

              <div className="absolute left-4 top-4 flex items-center gap-3 text-xs font-medium text-white/85 font-mono-nums">
                <span>{quality}</span>
                <span aria-hidden="true">·</span>
                <span>Preview Stream</span>
              </div>

              {activeSubtitle && (
                <div className="pointer-events-none absolute bottom-20 left-4 right-4 flex justify-center">
                  <p className="max-w-2xl rounded-lg bg-black/75 px-4 py-2 text-center text-sm font-medium text-white backdrop-blur-sm md:text-base">
                    {activeSubtitle}
                  </p>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent p-4">
                <input
                  type="range"
                  min={0}
                  max={totalSeconds}
                  value={currentTime}
                  onChange={(e) => setCurrentTime(Number(e.target.value))}
                  aria-label="Seek timeline"
                  className="mb-3 h-1.5 w-full cursor-pointer accent-[#E53935]"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCurrentTime((t) => Math.max(0, t - 10))}
                      aria-label="Rewind 10 seconds"
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-white/85 hover:bg-white/10"
                    >
                      <SkipBack className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-[#E53935] text-white transition hover:bg-[#D32F2F]"
                    >
                      {isPlaying ? (
                        <Pause className="h-5 w-5" />
                      ) : (
                        <Play className="h-5 w-5 fill-current" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentTime((t) => Math.min(totalSeconds, t + 10))
                      }
                      aria-label="Forward 10 seconds"
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-white/85 hover:bg-white/10"
                    >
                      <SkipForward className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      aria-label={isMuted ? 'Unmute' : 'Mute'}
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-white/85 hover:bg-white/10"
                    >
                      {isMuted ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                    <span className="ml-1 text-xs text-white/80 font-mono-nums">
                      {formatClock(currentTime)} / {formatClock(totalSeconds)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={quality}
                      onChange={(e) => setQuality(e.target.value as VideoQuality)}
                      aria-label="Select video quality"
                      className="min-h-[40px] rounded-lg border border-white/15 bg-[#13151C] px-2.5 text-xs font-medium text-white"
                    >
                      <option value="4K UHD">4K UHD</option>
                      <option value="1080p HD">1080p HD</option>
                      <option value="720p">720p</option>
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        setSpeed((s) => (s === 1 ? 1.25 : s === 1.25 ? 1.5 : 1))
                      }
                      className="min-h-[40px] rounded-lg border border-white/15 bg-[#13151C] px-2.5 text-xs font-medium text-white font-mono-nums"
                    >
                      {speed}x
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setSubtitles((sub) =>
                          sub === 'en' ? 'bn' : sub === 'bn' ? 'off' : 'en'
                        )
                      }
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#13151C] px-2.5 text-xs font-medium text-white"
                    >
                      <Subtitles className="h-3.5 w-3.5" />
                      <span className="uppercase">{subtitles}</span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      aria-label="Toggle fullscreen"
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/15 bg-[#13151C] text-white hover:bg-[#1E222E]"
                    >
                      <Maximize className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Episode Action & Switcher Strip */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#13151C] p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-white">{episode.synopsis}</p>
            <p className="mt-1 text-xs text-[#9CA3AF] font-mono-nums">
              Released {episode.releasedAt} · File size ({quality}): {episodeSizeMb} MB
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {resolvedVideoSrc && resolvedVideoSrc.startsWith('http') && (
              <a
                href={resolvedVideoSrc}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1A1D27] px-4 py-2 text-xs font-medium text-white hover:bg-[#252938]"
              >
                <Download className="h-4 w-4" />
                <span>Save Video File</span>
              </a>
            )}
            <button
              type="button"
              disabled={alreadyDownloaded}
              onClick={() => onDownloadEpisode(anime, episode, quality)}
              className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition whitespace-nowrap ${
                alreadyDownloaded
                  ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'bg-[#E53935] text-white hover:bg-[#D32F2F]'
              }`}
            >
              {alreadyDownloaded ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Saved ({episodeSizeMb} MB)</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>Save Offline ({episodeSizeMb} MB)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {anime.episodes.length > 1 && (
          <div>
            <h3 className="mb-3 font-display text-sm font-semibold text-[#9CA3AF]">
              Episodes
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {anime.episodes.map((ep) => {
                const active = ep.id === episode.id;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => {
                      setCurrentTime(0);
                      onSelectEpisode(ep);
                    }}
                    className={`flex min-h-[56px] items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-[#E53935] bg-[#1A1D27] text-white'
                        : 'border-white/10 bg-[#13151C] text-[#9CA3AF] hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#E53935] font-mono-nums">
                        S{ep.seasonNumber ?? 1} · Episode {ep.number}
                      </p>
                      <p className="truncate text-sm font-medium text-white">
                        {ep.title}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-mono-nums">
                      {ep.duration}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
