# KuroStream Firestore Security Specification

## 1. Data Invariants
1. Only a verified administrator (`myeasin50057@gmail.com` with `email_verified == true` or an entry in `/admins/{uid}`) may create, update, or delete `/animes/{animeId}` and `/animes/{animeId}/episodes/{episodeId}`.
2. An episode document `/animes/{animeId}/episodes/{episodeId}` cannot be created unless its parent `/animes/{animeId}` document exists (`exists(...)`) and `episode.animeId == animeId`.
3. Public viewers may only read published anime (`isPublished == true`) and published episodes (`isPublished == true`); unpublished drafts are readable only by admins.
4. User profiles (`/users/{userId}`) and watchlists (`/users/{userId}/watchlist/{animeId}`) are strictly private to the verified owner (`request.auth.uid == userId && email_verified == true`).
5. All IDs match `^[a-zA-Z0-9_\-]+$` and <= 128 chars; all timestamps (`createdAt`, `updatedAt`) strictly match `request.time`; `createdAt`, `authorUid`, and `uid` are immutable after creation.

## 2. Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. Unauthenticated write to `/animes/test-anime`.
2. Verified non-admin user attempting to create `/animes/spoof-anime`.
3. Spoofed admin email with `email_verified: false` attempting to create `/animes/spoof-anime`.
4. Admin attempting to create `/animes/bad` with an extra shadow field `isFeaturedSuper: true`.
5. Admin attempting to create `/animes/bad` with oversized `title` (> 140 chars) or `synopsis` (> 2000 chars).
6. Admin attempting to create `/animes/bad-id!@#` with invalid characters in document ID.
7. Admin attempting to create `/animes/nonexistent/episodes/ep-1` where parent anime does not exist.
8. Admin attempting to update `/animes/existing` with client-forged `createdAt` or modified `authorUid`.
9. Non-admin attempting to list unpublished anime (`where('isPublished', '==', false)`).
10. Authenticated user A attempting to read `/users/userB`.
11. Authenticated user A attempting to write `/users/userA/watchlist/a1` with `uid: "userB"`.
12. Authenticated user A attempting to write `/admins/userA` to escalate privileges.
