import React, { useEffect, useState } from 'react';
import {
  X,
  Upload,
  Plus,
  Trash2,
  Film,
  Link as LinkIcon,
  Cloud,
  HardDrive,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  getDownloadURL,
  ref as storageRef,
  uploadBytesResumable,
} from 'firebase/storage';
import {
  AnimeCategory,
  AnimeItem,
  CatalogSection,
} from '../types/anime';
import { CATEGORY_LABELS_BN, CATEGORY_LIST } from '../data/i18n';
import {
  db,
  handleFirestoreError,
  OperationType,
  storage,
  toValidDocId,
} from '../lib/firebase';
import { saveLocalVideoBlob } from '../lib/localMediaStore';

interface AdminStudioModalProps {
  adminUid: string;
  catalog: AnimeItem[];
  language: 'en' | 'bn';
  initialAnimeId?: string;
  onClose: () => void;
  onLocalEpisodeSaved: (animeId: string, episode: {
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
  }) => void;
}

type UploadTarget = 'cloudinary' | 'firebase' | 'url' | 'device';

const CLOUDINARY_KEY = 'kurostream_cloudinary_cfg_v1';

export const AdminStudioModal: React.FC<AdminStudioModalProps> = ({
  adminUid,
  catalog,
  language,
  initialAnimeId,
  onClose,
  onLocalEpisodeSaved,
}) => {
  const [tab, setTab] = useState<'episode' | 'anime' | 'manage'>('episode');
  const [busy, setBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Episode form state
  const [selectedAnimeId, setSelectedAnimeId] = useState(
    initialAnimeId || catalog[0]?.id || ''
  );
  const [seasonNumber, setSeasonNumber] = useState<number>(4);
  const [episodeNumber, setEpisodeNumber] = useState<number>(1);
  const [epTitle, setEpTitle] = useState('');
  const [epDuration, setEpDuration] = useState('24:00');
  const [epSynopsis, setEpSynopsis] = useState('');
  const [uploadTarget, setUploadTarget] = useState<UploadTarget>('cloudinary');
  const [directVideoUrl, setDirectVideoUrl] = useState('');
  const [galleryFile, setGalleryFile] = useState<File | null>(null);
  const [detectedSizeMb, setDetectedSizeMb] = useState<number>(42);

  // Cloudinary settings (optional free unsigned preset)
  const [cloudName, setCloudName] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CLOUDINARY_KEY) || '{}');
      return saved.cloudName || '';
    } catch {
      return '';
    }
  });
  const [uploadPreset, setUploadPreset] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CLOUDINARY_KEY) || '{}');
      return saved.uploadPreset || '';
    } catch {
      return '';
    }
  });

  // New Anime form state
  const [animeTitle, setAnimeTitle] = useState('');
  const [animeNative, setAnimeNative] = useState('');
  const [animeType, setAnimeType] = useState<'Series' | 'Movie'>('Series');
  const [animeYear, setAnimeYear] = useState<number>(2026);
  const [animeRating, setAnimeRating] = useState<number>(9.0);
  const [animeStudio, setAnimeStudio] = useState('Studio Kurogane');
  const [animeStatus, setAnimeStatus] = useState<'Airing' | 'Completed' | 'Upcoming'>('Airing');
  const [animeTotalEps, setAnimeTotalEps] = useState<number>(12);
  const [animeDuration, setAnimeDuration] = useState('24m');
  const [animeSynopsis, setAnimeSynopsis] = useState('');
  const [animePosterUrl, setAnimePosterUrl] = useState('');
  const [animeCategories, setAnimeCategories] = useState<AnimeCategory[]>(['Action']);
  const [animeSections, setAnimeSections] = useState<CatalogSection[]>(['trending', 'new_release']);

  useEffect(() => {
    try {
      localStorage.setItem(
        CLOUDINARY_KEY,
        JSON.stringify({ cloudName: cloudName.trim(), uploadPreset: uploadPreset.trim() })
      );
    } catch {}
  }, [cloudName, uploadPreset]);

  const handleGalleryFilePick = (file: File | null) => {
    setGalleryFile(file);
    setFeedback(null);
    if (!file) return;

    const mb = Math.max(1, Math.round(file.size / (1024 * 1024)));
    setDetectedSizeMb(mb);

    if (!epTitle.trim()) {
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      setEpTitle(cleanName.slice(0, 120));
    }

    const tempVideo = document.createElement('video');
    tempVideo.preload = 'metadata';
    const objUrl = URL.createObjectURL(file);
    tempVideo.src = objUrl;
    tempVideo.onloadedmetadata = () => {
      if (Number.isFinite(tempVideo.duration) && tempVideo.duration > 0) {
        const mins = Math.floor(tempVideo.duration / 60);
        const secs = Math.floor(tempVideo.duration % 60);
        setEpDuration(`${mins}:${String(secs).padStart(2, '0')}`);
      }
      URL.revokeObjectURL(objUrl);
    };
  };

  // Ensure the selected anime exists in Firestore (auto-seeds starter catalog item if needed)
  const ensureAnimeInFirestore = async (anime: AnimeItem) => {
    const docId = toValidDocId(anime.id);
    if (anime.isFromDatabase) return docId;

    const path = `animes/${docId}`;
    try {
      await setDoc(doc(db, 'animes', docId), {
        id: docId,
        title: anime.title.slice(0, 140),
        nativeTitle: anime.nativeTitle.slice(0, 140),
        type: anime.type,
        year: anime.year,
        rating: anime.rating,
        categories: anime.categories.slice(0, 6),
        sections: anime.sections.slice(0, 6),
        studio: anime.studio.slice(0, 100),
        status: anime.status,
        releaseDate: (anime.releaseDate || '').slice(0, 60),
        totalEpisodes: anime.totalEpisodes,
        duration: anime.duration.slice(0, 30),
        synopsis: anime.synopsis.slice(0, 2000),
        posterUrl: (anime.image || '').slice(0, 1000),
        bannerUrl: (anime.bannerImage || '').slice(0, 1000),
        isPublished: true,
        authorUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const uploadToCloudinary = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!cloudName.trim() || !uploadPreset.trim()) {
        reject(
          new Error(
            language === 'bn'
              ? 'Cloudinary Cloud Name এবং Upload Preset দিন, অথবা নিচে Direct Video Link ব্যবহার করুন।'
              : 'Please enter Cloudinary Cloud Name and Unsigned Upload Preset, or switch to Direct Video Link.'
          )
        );
        return;
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', uploadPreset.trim());

      const xhr = new XMLHttpRequest();
      xhr.open(
        'POST',
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName.trim())}/video/upload`
      );
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable) {
          setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const data = JSON.parse(xhr.responseText);
          resolve(data.secure_url);
        } else {
          reject(new Error(`Cloudinary upload failed (${xhr.status})`));
        }
      };
      xhr.onerror = () => reject(new Error('Network error uploading to Cloudinary'));
      xhr.send(formData);
    });
  };

  const uploadToFirebaseStorage = (
    file: File,
    animeId: string,
    epId: string
  ): Promise<string> => {
    return new Promise((resolve, reject) => {
      const fileRef = storageRef(storage, `episodes/${animeId}/${epId}_${file.name}`);
      const task = uploadBytesResumable(fileRef, file);
      task.on(
        'state_changed',
        (snap) => {
          const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
          setUploadProgress(pct);
        },
        (error) => {
          reject(error);
        },
        async () => {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        }
      );
    });
  };

  const handlePublishEpisode = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const targetAnime = catalog.find((a) => a.id === selectedAnimeId);
    if (!targetAnime) {
      setFeedback({ type: 'error', text: 'Select an anime series or movie first.' });
      return;
    }

    if (!epTitle.trim()) {
      setFeedback({ type: 'error', text: 'Please enter an episode title.' });
      return;
    }

    setBusy(true);
    setUploadProgress(null);

    try {
      const episodeDocId = toValidDocId(
        `s${seasonNumber}-ep${episodeNumber}-${Date.now().toString(36)}`
      );

      let finalVideoUrl = '';

      if (uploadTarget === 'url') {
        if (!directVideoUrl.trim().startsWith('http')) {
          throw new Error('Please paste a valid https:// video link (.mp4, .webm, or .m3u8).');
        }
        finalVideoUrl = directVideoUrl.trim().slice(0, 1500);
      } else if (uploadTarget === 'device') {
        if (!galleryFile) {
          throw new Error('Please pick a video file from your phone gallery.');
        }
        await saveLocalVideoBlob(episodeDocId, galleryFile);
        const localUrl = `local-gallery://${episodeDocId}`;
        onLocalEpisodeSaved(targetAnime.id, {
          id: episodeDocId,
          seasonNumber,
          number: episodeNumber,
          title: epTitle.trim().slice(0, 160),
          duration: epDuration.trim() || '24:00',
          releasedAt: 'Just now',
          synopsis: epSynopsis.trim() || `Season ${seasonNumber} Episode ${episodeNumber}`,
          videoUrl: localUrl,
          size4kMb: detectedSizeMb,
          size1080Mb: Math.max(1, Math.round(detectedSizeMb * 0.78)),
          size720Mb: Math.max(1, Math.round(detectedSizeMb * 0.62)),
          isNew: true,
        });
        setFeedback({
          type: 'success',
          text:
            language === 'bn'
              ? `Season ${seasonNumber} Ep ${episodeNumber} আপনার ফোনে সেভ হয়েছে (ডিভাইস টেস্ট মোড)। সবার জন্য পাবলিক করতে Cloudinary বা Direct Link ব্যবহার করুন।`
              : `Saved Season ${seasonNumber} Episode ${episodeNumber} to your device for testing. Use Cloudinary or Direct Link to share publicly with all users.`,
        });
        setEpTitle('');
        setGalleryFile(null);
        setBusy(false);
        setUploadProgress(null);
        return;
      } else if (uploadTarget === 'cloudinary') {
        if (!galleryFile) {
          throw new Error('Please pick a video file from your phone gallery.');
        }
        finalVideoUrl = await uploadToCloudinary(galleryFile);
      } else if (uploadTarget === 'firebase') {
        if (!galleryFile) {
          throw new Error('Please pick a video file from your phone gallery.');
        }
        finalVideoUrl = await uploadToFirebaseStorage(
          galleryFile,
          toValidDocId(targetAnime.id),
          episodeDocId
        );
      }

      const animeDocId = await ensureAnimeInFirestore(targetAnime);
      const episodePath = `animes/${animeDocId}/episodes/${episodeDocId}`;

      try {
        await setDoc(doc(db, 'animes', animeDocId, 'episodes', episodeDocId), {
          id: episodeDocId,
          animeId: animeDocId,
          seasonNumber: Math.max(1, Math.min(100, Math.round(seasonNumber))),
          episodeNumber: Math.max(1, Math.min(5000, Math.round(episodeNumber))),
          title: epTitle.trim().slice(0, 160),
          duration: (epDuration.trim() || '24:00').slice(0, 30),
          releasedAt: new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
          synopsis: (epSynopsis.trim() || `Season ${seasonNumber} Episode ${episodeNumber}`).slice(0, 1500),
          videoUrl: finalVideoUrl.slice(0, 1500),
          video4kUrl: finalVideoUrl.slice(0, 1500),
          size4kMb: Math.max(1, Math.min(5000, detectedSizeMb)),
          size1080Mb: Math.max(1, Math.round(detectedSizeMb * 0.78)),
          size720Mb: Math.max(1, Math.round(detectedSizeMb * 0.62)),
          isNew: true,
          isPublished: true,
          authorUid: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, episodePath);
      }

      setFeedback({
        type: 'success',
        text:
          language === 'bn'
            ? `সফল! Season ${seasonNumber} Episode ${episodeNumber} এখন সবার অ্যাপে লাইভ হয়েছে।`
            : `Published! Season ${seasonNumber} Episode ${episodeNumber} is now live for all users.`,
      });
      setEpTitle('');
      setEpSynopsis('');
      setDirectVideoUrl('');
      setGalleryFile(null);
      setEpisodeNumber((n) => n + 1);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Upload failed. Please check settings.';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setBusy(false);
      setUploadProgress(null);
    }
  };

  const handleCreateAnime = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!animeTitle.trim() || !animeSynopsis.trim()) {
      setFeedback({ type: 'error', text: 'Title and synopsis are required.' });
      return;
    }

    setBusy(true);
    const animeId = toValidDocId(`${animeTitle}-${Date.now().toString(36)}`);
    const path = `animes/${animeId}`;

    try {
      await setDoc(doc(db, 'animes', animeId), {
        id: animeId,
        title: animeTitle.trim().slice(0, 140),
        nativeTitle: animeNative.trim().slice(0, 140),
        type: animeType,
        year: Math.max(1960, Math.min(2100, Math.round(animeYear))),
        rating: Math.max(0, Math.min(10, Number(animeRating))),
        categories: animeCategories.length ? animeCategories.slice(0, 6) : ['Action'],
        sections: animeSections.slice(0, 6),
        studio: (animeStudio.trim() || 'Independent Studio').slice(0, 100),
        status: animeStatus,
        releaseDate: animeStatus === 'Upcoming' ? `${animeYear}` : '',
        totalEpisodes: Math.max(1, Math.round(animeTotalEps)),
        duration: (animeDuration.trim() || '24m').slice(0, 30),
        synopsis: animeSynopsis.trim().slice(0, 2000),
        posterUrl: animePosterUrl.trim().slice(0, 1000),
        bannerUrl: '',
        isPublished: true,
        authorUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setSelectedAnimeId(animeId);
      setAnimeTitle('');
      setAnimeNative('');
      setAnimeSynopsis('');
      setAnimePosterUrl('');
      setFeedback({
        type: 'success',
        text:
          language === 'bn'
            ? 'নতুন অ্যানিমে ডাটাবেসে যোগ হয়েছে! এখন এখান থেকে এপিসোড আপলোড করতে পারেন।'
            : 'New anime added to database! Switch to Upload Episode to add Season episodes.',
      });
      setTab('episode');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, path);
      } catch (wrapped) {
        setFeedback({
          type: 'error',
          text: wrapped instanceof Error ? wrapped.message : 'Failed to create anime.',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteEpisode = async (animeId: string, epId: string) => {
    const path = `animes/${animeId}/episodes/${epId}`;
    try {
      await deleteDoc(doc(db, 'animes', animeId, 'episodes', epId));
      setFeedback({ type: 'success', text: 'Episode deleted from database.' });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleDeleteAnime = async (animeId: string) => {
    const path = `animes/${animeId}`;
    try {
      await deleteDoc(doc(db, 'animes', animeId));
      setFeedback({ type: 'success', text: 'Anime entry deleted from database.' });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const dbAnimeList = catalog.filter((a) => a.isFromDatabase);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Admin Upload Studio"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border border-white/10 bg-[#13151C] p-5 shadow-2xl sm:rounded-2xl sm:p-7">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              {language === 'bn'
                ? 'অ্যাডমিন আপলোড স্টুডিও'
                : 'Admin Upload Studio'}
            </h2>
            <p className="mt-0.5 text-xs text-[#9CA3AF]">
              {language === 'bn'
                ? 'নতুন অ্যানিমে, সিজন (Season 1–4+) এবং গ্যালারি থেকে ভিডিও যোগ করুন।'
                : 'Add new anime series, seasons, and gallery or cloud videos for all viewers.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close studio"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/10 bg-[#0A0B0F] text-white hover:bg-[#1A1D27]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Studio Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('episode')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 text-xs font-medium transition ${
              tab === 'episode'
                ? 'bg-[#E53935] text-white'
                : 'border border-white/10 bg-[#0A0B0F] text-[#9CA3AF] hover:text-white'
            }`}
          >
            <Upload className="h-4 w-4" />
            <span>{language === 'bn' ? 'সিজন ও এপিসোড আপলোড' : 'Upload Season Episode'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('anime')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 text-xs font-medium transition ${
              tab === 'anime'
                ? 'bg-[#E53935] text-white'
                : 'border border-white/10 bg-[#0A0B0F] text-[#9CA3AF] hover:text-white'
            }`}
          >
            <Plus className="h-4 w-4" />
            <span>{language === 'bn' ? 'নতুন অ্যানিমে যোগ' : 'New Anime / Movie'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('manage')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 text-xs font-medium transition ${
              tab === 'manage'
                ? 'bg-[#E53935] text-white'
                : 'border border-white/10 bg-[#0A0B0F] text-[#9CA3AF] hover:text-white'
            }`}
          >
            <Film className="h-4 w-4" />
            <span>
              {language === 'bn' ? 'আপলোড করা তালিকা' : 'Manage Uploads'} ({dbAnimeList.length})
            </span>
          </button>
        </div>

        {feedback && (
          <div
            className={`mt-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
              feedback.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-[#E53935]/40 bg-[#E53935]/10 text-red-200'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-[#E53935]" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {tab === 'episode' && (
          <form onSubmit={handlePublishEpisode} className="mt-5 space-y-4">
            <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
              <span>{language === 'bn' ? 'অ্যানিমে সিলেক্ট করুন' : 'Select Anime'}</span>
              <select
                value={selectedAnimeId}
                onChange={(e) => setSelectedAnimeId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3.5 text-sm text-white"
              >
                {catalog.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title} ({a.type})
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
                <span>{language === 'bn' ? 'সিজন নম্বর (Season)' : 'Season Number'}</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={seasonNumber}
                  onChange={(e) => setSeasonNumber(Number(e.target.value) || 1)}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3.5 text-sm text-white font-mono-nums"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
                <span>{language === 'bn' ? 'এপিসোড নম্বর' : 'Episode Number'}</span>
                <input
                  type="number"
                  min={1}
                  max={5000}
                  value={episodeNumber}
                  onChange={(e) => setEpisodeNumber(Number(e.target.value) || 1)}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3.5 text-sm text-white font-mono-nums"
                />
              </label>

              <label className="col-span-2 block space-y-1.5 text-xs font-medium text-[#9CA3AF] sm:col-span-1">
                <span>{language === 'bn' ? 'সময় (Duration)' : 'Duration'}</span>
                <input
                  type="text"
                  value={epDuration}
                  onChange={(e) => setEpDuration(e.target.value)}
                  placeholder="24:00"
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3.5 text-sm text-white font-mono-nums"
                />
              </label>
            </div>

            <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
              <span>{language === 'bn' ? 'এপিসোডের নাম' : 'Episode Title'}</span>
              <input
                type="text"
                required
                value={epTitle}
                onChange={(e) => setEpTitle(e.target.value)}
                placeholder="e.g. Return of the Shadow Blade"
                className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3.5 text-sm text-white"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
              <span>{language === 'bn' ? 'সংক্ষিপ্ত বিবরণ' : 'Episode Synopsis'}</span>
              <input
                type="text"
                value={epSynopsis}
                onChange={(e) => setEpSynopsis(e.target.value)}
                placeholder="Optional episode description..."
                className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3.5 text-sm text-white"
              />
            </label>

            {/* Upload Method Selector */}
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#0A0B0F] p-4">
              <p className="text-xs font-semibold text-white">
                {language === 'bn'
                  ? 'ভিডিও আপলোডের মাধ্যম বেছে নিন'
                  : 'Video Source & Upload Method'}
              </p>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setUploadTarget('cloudinary')}
                  className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition ${
                    uploadTarget === 'cloudinary'
                      ? 'border-[#E53935] bg-[#E53935]/15 text-white'
                      : 'border-white/10 text-[#9CA3AF]'
                  }`}
                >
                  <Cloud className="h-3.5 w-3.5" />
                  <span>Cloudinary</span>
                </button>

                <button
                  type="button"
                  onClick={() => setUploadTarget('url')}
                  className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition ${
                    uploadTarget === 'url'
                      ? 'border-[#E53935] bg-[#E53935]/15 text-white'
                      : 'border-white/10 text-[#9CA3AF]'
                  }`}
                >
                  <LinkIcon className="h-3.5 w-3.5" />
                  <span>Video Link</span>
                </button>

                <button
                  type="button"
                  onClick={() => setUploadTarget('firebase')}
                  className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition ${
                    uploadTarget === 'firebase'
                      ? 'border-[#E53935] bg-[#E53935]/15 text-white'
                      : 'border-white/10 text-[#9CA3AF]'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Firebase</span>
                </button>

                <button
                  type="button"
                  onClick={() => setUploadTarget('device')}
                  className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition ${
                    uploadTarget === 'device'
                      ? 'border-[#E53935] bg-[#E53935]/15 text-white'
                      : 'border-white/10 text-[#9CA3AF]'
                  }`}
                >
                  <HardDrive className="h-3.5 w-3.5" />
                  <span>Test Local</span>
                </button>
              </div>

              {uploadTarget === 'url' ? (
                <label className="block space-y-1.5 text-xs text-[#9CA3AF]">
                  <span>Direct MP4 / WebM / M3U8 URL (Public for everyone)</span>
                  <input
                    type="url"
                    value={directVideoUrl}
                    onChange={(e) => setDirectVideoUrl(e.target.value)}
                    placeholder="https://example.com/season4-ep1.mp4"
                    className="min-h-[44px] w-full rounded-lg border border-white/10 bg-[#13151C] px-3 text-sm text-white"
                  />
                </label>
              ) : (
                <div className="space-y-3">
                  <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-[#13151C] p-4 text-center hover:border-[#E53935]">
                    <Upload className="h-5 w-5 text-[#E53935]" />
                    <span className="text-xs font-medium text-white">
                      {galleryFile
                        ? `${galleryFile.name} (${detectedSizeMb} MB)`
                        : language === 'bn'
                          ? 'ফোনের গ্যালারি থেকে ভিডিও বেছে নিন (.mp4 / .mov / .webm)'
                          : 'Tap to pick video from Phone Gallery (.mp4 / .mov / .webm)'}
                    </span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) =>
                        handleGalleryFilePick(e.target.files?.[0] || null)
                      }
                      className="sr-only"
                    />
                  </label>

                  {uploadTarget === 'cloudinary' && (
                    <div className="space-y-2 rounded-lg border border-white/10 bg-[#13151C] p-3 text-xs text-[#9CA3AF]">
                      <p className="font-medium text-white">
                        Cloudinary Free Public Video Upload (25 GB Free):
                      </p>
                      <p>
                        Create a free account at cloudinary.com, enable an Unsigned Upload Preset in Settings → Upload, then paste both below:
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={cloudName}
                          onChange={(e) => setCloudName(e.target.value)}
                          placeholder="Cloud Name (e.g. demo123)"
                          className="min-h-[40px] rounded-lg border border-white/10 bg-[#0A0B0F] px-3 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={uploadPreset}
                          onChange={(e) => setUploadPreset(e.target.value)}
                          placeholder="Unsigned Preset Name"
                          className="min-h-[40px] rounded-lg border border-white/10 bg-[#0A0B0F] px-3 text-xs text-white"
                        />
                      </div>
                    </div>
                  )}

                  {uploadTarget === 'device' && (
                    <p className="text-xs text-amber-300">
                      Device Test Mode saves the gallery video only inside this phone browser so you can test playback instantly without cloud setup.
                    </p>
                  )}
                </div>
              )}

              {uploadProgress !== null && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-[#D1D5DB] font-mono-nums">
                    <span>Uploading video...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full bg-[#E53935] transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[48px] rounded-xl bg-[#E53935] text-sm font-semibold text-white transition hover:bg-[#D32F2F] disabled:opacity-50"
            >
              {busy
                ? 'Publishing...'
                : language === 'bn'
                  ? `Season ${seasonNumber} · Episode ${episodeNumber} পাবলিশ করুন`
                  : `Publish Season ${seasonNumber} · Episode ${episodeNumber}`}
            </button>
          </form>
        )}

        {tab === 'anime' && (
          <form onSubmit={handleCreateAnime} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
                <span>Anime Title</span>
                <input
                  type="text"
                  required
                  value={animeTitle}
                  onChange={(e) => setAnimeTitle(e.target.value)}
                  placeholder="e.g. Solo Eclipse"
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3.5 text-sm text-white"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
                <span>Japanese / Native Title</span>
                <input
                  type="text"
                  value={animeNative}
                  onChange={(e) => setAnimeNative(e.target.value)}
                  placeholder="Optional"
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3.5 text-sm text-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
                <span>Format</span>
                <select
                  value={animeType}
                  onChange={(e) => setAnimeType(e.target.value as 'Series' | 'Movie')}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3 text-sm text-white"
                >
                  <option value="Series">Series</option>
                  <option value="Movie">Movie</option>
                </select>
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
                <span>Status</span>
                <select
                  value={animeStatus}
                  onChange={(e) =>
                    setAnimeStatus(e.target.value as 'Airing' | 'Completed' | 'Upcoming')
                  }
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3 text-sm text-white"
                >
                  <option value="Airing">Airing</option>
                  <option value="Completed">Completed</option>
                  <option value="Upcoming">Upcoming</option>
                </select>
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
                <span>Year</span>
                <input
                  type="number"
                  value={animeYear}
                  onChange={(e) => setAnimeYear(Number(e.target.value) || 2026)}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3 text-sm text-white font-mono-nums"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
                <span>Rating (0–10)</span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="10"
                  value={animeRating}
                  onChange={(e) => setAnimeRating(Number(e.target.value) || 8.5)}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3 text-sm text-white font-mono-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
                <span>Studio</span>
                <input
                  type="text"
                  value={animeStudio}
                  onChange={(e) => setAnimeStudio(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3 text-sm text-white"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
                <span>Total Episodes</span>
                <input
                  type="number"
                  min={1}
                  value={animeTotalEps}
                  onChange={(e) => setAnimeTotalEps(Number(e.target.value) || 12)}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3 text-sm text-white font-mono-nums"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
                <span>Episode Duration</span>
                <input
                  type="text"
                  value={animeDuration}
                  onChange={(e) => setAnimeDuration(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3 text-sm text-white"
                />
              </label>
            </div>

            <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
              <span>Cover Poster URL (Optional)</span>
              <input
                type="url"
                value={animePosterUrl}
                onChange={(e) => setAnimePosterUrl(e.target.value)}
                placeholder="https://... (leave empty for styled key-art)"
                className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0A0B0F] px-3 text-sm text-white"
              />
            </label>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[#9CA3AF]">Categories</p>
              <div className="flex flex-wrap gap-2">
                {CATEGORY_LIST.map((cat) => {
                  const active = animeCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setAnimeCategories((prev) =>
                          prev.includes(cat)
                            ? prev.length > 1
                              ? prev.filter((c) => c !== cat)
                              : prev
                            : [...prev, cat]
                        )
                      }
                      className={`min-h-[36px] rounded-lg px-3 text-xs font-medium transition ${
                        active
                          ? 'bg-[#E53935] text-white'
                          : 'border border-white/10 bg-[#0A0B0F] text-[#9CA3AF]'
                      }`}
                    >
                      {language === 'bn' ? CATEGORY_LABELS_BN[cat] : cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[#9CA3AF]">Home Sections</p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['trending', 'Trending'],
                    ['top_rated', 'Top Rated'],
                    ['popular_movies', 'Popular Movies'],
                    ['new_release', 'New Releases'],
                    ['upcoming', 'Upcoming'],
                  ] as const
                ).map(([sec, label]) => {
                  const active = animeSections.includes(sec);
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() =>
                        setAnimeSections((prev) =>
                          prev.includes(sec)
                            ? prev.filter((s) => s !== sec)
                            : [...prev, sec]
                        )
                      }
                      className={`min-h-[36px] rounded-lg px-3 text-xs font-medium transition ${
                        active
                          ? 'bg-white text-[#0A0B0F]'
                          : 'border border-white/10 bg-[#0A0B0F] text-[#9CA3AF]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1.5 text-xs font-medium text-[#9CA3AF]">
              <span>Synopsis</span>
              <textarea
                rows={3}
                required
                value={animeSynopsis}
                onChange={(e) => setAnimeSynopsis(e.target.value)}
                placeholder="Describe the story..."
                className="w-full rounded-xl border border-white/10 bg-[#0A0B0F] p-3 text-sm text-white"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[48px] rounded-xl bg-[#E53935] text-sm font-semibold text-white transition hover:bg-[#D32F2F] disabled:opacity-50"
            >
              {busy ? 'Saving...' : 'Create Anime Series / Movie'}
            </button>
          </form>
        )}

        {tab === 'manage' && (
          <div className="mt-5 space-y-4">
            {dbAnimeList.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#0A0B0F] p-8 text-center text-sm text-[#9CA3AF]">
                No custom uploaded anime or seasons in Firestore yet.
              </div>
            ) : (
              dbAnimeList.map((anime) => (
                <div
                  key={anime.id}
                  className="space-y-3 rounded-xl border border-white/10 bg-[#0A0B0F] p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-display text-base font-semibold text-white">
                        {anime.title}
                      </p>
                      <p className="text-xs text-[#9CA3AF] font-mono-nums">
                        {anime.episodes.length} episodes in Firestore
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAnime(anime.id)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs text-[#9CA3AF] hover:border-[#E53935] hover:text-[#E53935]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete Anime</span>
                    </button>
                  </div>

                  {anime.episodes.length > 0 && (
                    <div className="divide-y divide-white/10 rounded-lg border border-white/10 bg-[#13151C]">
                      {anime.episodes.map((ep) => (
                        <div
                          key={ep.id}
                          className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-mono-nums text-[#E53935]">
                              S{ep.seasonNumber ?? 1} · Ep {ep.number}
                            </span>{' '}
                            <span className="text-white">{ep.title}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteEpisode(anime.id, ep.id)}
                            aria-label={`Delete Episode ${ep.number}`}
                            className="p-1.5 text-[#9CA3AF] hover:text-[#E53935]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
