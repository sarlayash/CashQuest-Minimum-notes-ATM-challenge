# CashQuest Firestore Security Specification

## Data Invariants
1. **Default Deny**: All unmatched paths deny read and write access.
2. **Owner Isolation**: `users/{userId}` can only be read or written by the authenticated user where `request.auth.uid == userId`.
3. **Immutable History**: `matches/{matchId}` can only be created and queried by `ownerId == request.auth.uid`. Updates and deletes are prohibited.
4. **Leaderboard Integrity**: `leaderboards/{entryId}` is publicly readable by `mode` query, contains no PII (no email/phone), and can only be created/updated by the authenticated owner where `entryId == mode + '_' + request.auth.uid` and incoming `uid == request.auth.uid`. Scores cannot exceed `100000`.
5. **Server Timestamps**: All `createdAt` and `updatedAt` fields must equal `request.time`.
6. **Strict Schema Enforcement**: Every write rejects unknown shadow fields via `hasOnly` and checks all string lengths and numeric bounds.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated write to `/users/alice` -> DENIED
2. Authenticated `bob` reading `/users/alice` -> DENIED
3. Authenticated `bob` updating `/users/alice` with `totalScore: 99999` -> DENIED
4. Shadow field injection (`isAdmin: true`) on `/users/alice` create -> DENIED
5. Spoofed `ownerId: "alice"` in `/matches/m1` created by `bob` -> DENIED
6. Unscoped list query on `/matches` without `where('ownerId', '==', uid)` -> DENIED
7. Client-forged `createdAt` timestamp on `/matches/m1` -> DENIED
8. Updating or deleting an existing `/matches/m1` record -> DENIED
9. Creating `/leaderboards/solo_sprint_alice` as `bob` -> DENIED
10. Score poisoning (`score: 999999999`) on `/leaderboards/solo_sprint_bob` -> DENIED
11. Invalid `mode: "hacked_mode"` on `/leaderboards/hacked_mode_bob` -> DENIED
12. Overlong `displayName` (>32 chars) or non-HTTPS `photoUrl` -> DENIED
