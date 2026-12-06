# StudyBuddy MY — Security Specification (Phase 0)

## 1. Data Invariants

1. **Strict User Ownership & PII Isolation**:
   - All user PII (`email`) is isolated in `/users/{userId}/private/info` and readable/writable only when `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
   - Non-PII academic profile & preferences reside in `/users/{userId}/public/profile` and are also strictly owner-scoped.
2. **Master Gate Relational Sync**:
   - Every subcollection under `/users/{userId}/...` requires verified authentication (`email_verified == true`) and `request.auth.uid == userId`.
   - `/users/{userId}/notes/{noteId}/summaries/{versionId}` verifies the parent note exists via `exists(/databases/$(database)/documents/users/$(userId)/notes/$(noteId))`.
   - `/users/{userId}/tutorMessages/{msgId}` and `/users/{userId}/flashcards/{cardId}` validate `ownerId == request.auth.uid` and verify parent `noteId` exists when referencing a user note.
3. **Immutable Audit & Ownership Fields**:
   - `ownerId`, `uid`, and `createdAt` are immutable across all updates.
   - `quizAttempts` are immutable once created (`allow update: if false`).
4. **Temporal & Volumetric Integrity**:
   - All `createdAt` and `updatedAt` fields must equal `request.time`.
   - Every string, array (`tags <= 10`, `chunks <= 30`, `weakTopics <= 10`, `citations <= 10`), and document ID (`^[a-zA-Z0-9_\-]+$`, length `<= 128`) enforces strict size bounds.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Identity Spoofing on Note Create**: Authenticated as `userA`, attempt to create `/users/userA/notes/note1` with `ownerId: "userB"`. -> `PERMISSION_DENIED`
2. **Cross-Tenant Read/List**: Authenticated as `userA`, attempt to `get` or `list` `/users/userB/notes`. -> `PERMISSION_DENIED`
3. **Unverified Email Bypass**: Authenticated with `email_verified: false`, attempt to write `/users/userA/courses/CSC248`. -> `PERMISSION_DENIED`
4. **PII Blanket Read**: Authenticated as `userB`, attempt to read `/users/userA/private/info`. -> `PERMISSION_DENIED`
5. **Shadow / Ghost Field Injection**: On `/users/userA/public/profile`, include extra field `isAdmin: true` or `role: "admin"`. -> `PERMISSION_DENIED`
6. **ID Poisoning**: Attempt to create `/users/userA/courses/bad$id/with/spaces` or a 200-char ID. -> `PERMISSION_DENIED`
7. **Client Timestamp Forgery**: Send `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`. -> `PERMISSION_DENIED`
8. **Immutable Field Mutation**: Update `ownerId` or `createdAt` on an existing `NoteDoc`. -> `PERMISSION_DENIED`
9. **Terminal Audit Tampering**: Attempt to `update` a submitted `/users/userA/quizAttempts/attempt1` score. -> `PERMISSION_DENIED`
10. **Array Exhaustion (Denial of Wallet)**: Create a note with `tags` array of 25 elements (`> 10`). -> `PERMISSION_DENIED`
11. **Value Type Poisoning**: Update `flashcard.easeFactor` to a string `"hacked"` or `streakDays` to a string. -> `PERMISSION_DENIED`
12. **Orphaned Summary Write**: Create `/users/userA/notes/nonexistentNote/summaries/v1` without parent note existing. -> `PERMISSION_DENIED`
