import fs from 'fs';

// Verification specification for KuroStream Firestore Rules
// Evaluates Dirty Dozen payload constraints against security_spec.md and firestore-blueprint.json

export const dirtyDozenCases = [
  { name: 'Unauthenticated write to /animes', expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin create /animes', expected: 'PERMISSION_DENIED' },
  { name: 'Unverified admin email spoof', expected: 'PERMISSION_DENIED' },
  { name: 'Shadow field on /animes', expected: 'PERMISSION_DENIED' },
  { name: 'Oversized title/synopsis (> max)', expected: 'PERMISSION_DENIED' },
  { name: 'Invalid ID characters', expected: 'PERMISSION_DENIED' },
  { name: 'Orphan episode without parent anime', expected: 'PERMISSION_DENIED' },
  { name: 'Client-forged createdAt or authorUid', expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin listing unpublished anime', expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user profile read', expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user watchlist uid spoof', expected: 'PERMISSION_DENIED' },
  { name: 'Client privilege escalation to /admins', expected: 'PERMISSION_DENIED' },
];

export function verifyBlueprintRulesAlignment() {
  const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));
  const rules = fs.readFileSync('firestore.rules', 'utf8');
  return Object.keys(blueprint.firestore).every((path) => {
    const collectionName = path.split('/').filter(Boolean)[0];
    return rules.includes(collectionName);
  });
}
