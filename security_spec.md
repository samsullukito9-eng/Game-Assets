# Security Specification — 3D Interactive Map (`map_items` & `discovery_logs`)

## Data Invariants
1. **Owner-Only Item Control**: Only the verified owner account (`samsullukito9@gmail.com` with `email_verified == true`) may create, update, or delete documents in `/map_items/{itemId}`. All other authenticated and unauthenticated users have read-only access.
2. **Existence Gate on Discoveries**: A `/discovery_logs/{logId}` entry may only be created if `itemId` references an existing document in `/map_items/{itemId}`.
3. **Permanent, Append-Only Discovery Log**: Once created, `/discovery_logs/{logId}` documents can never be updated or deleted (`allow update, delete: if false`).
4. **One Discovery Record Per User Per Item**: Document ID must equal `itemId + '_' + request.auth.uid`, preventing duplicate log spam.
5. **Zero PII in Public Documents**: Neither `/map_items` nor `/discovery_logs` may store email addresses, phone numbers, or arbitrary unvalidated fields (`hasOnly` enforced).
6. **Strict Coordinate & Size Bounds**: World coordinates must stay within island bounds (`x, z` in `[-60, 60]`, `y` in `[-5, 30]`). Every string field has strict `.size()` bounds.

## Dirty Dozen Adversarial Payloads (all must return PERMISSION_DENIED)
1. **Non-owner creating a map item**: `POST /map_items/evil1` as `other@example.com` (even with `email_verified: true`).
2. **Unverified owner email spoof**: `POST /map_items/spoof1` with `email: 'samsullukito9@gmail.com'`, `email_verified: false`.
3. **Non-owner deleting a map item**: `DELETE /map_items/compass_plinth` as regular signed-in user.
4. **Shadow field injection on `map_items`**: Owner sends extra field `{ isFeatured: true }` on create or update.
5. **Out-of-bounds coordinate poisoning**: Owner sends `x: 999999` or string `"10"`.
6. **Spoofed creator UID on `map_items`**: Owner sends `createdBy: "someone_else"`.
7. **Discovery log for non-existent item**: Signed-in user writes `/discovery_logs/ghost_uid` where `/map_items/ghost` does not exist.
8. **Spoofed finder UID on `discovery_logs`**: User A attempts to log discovery with `uid: "user_b"`.
9. **Malformed / duplicate discovery ID**: User A submits doc ID `random_id` instead of `${itemId}_${uid}`.
10. **Tampering with permanent log**: User or owner attempts `UPDATE` or `DELETE` on `/discovery_logs/{logId}`.
11. **Client-forged timestamp**: Request sends custom past/future `createdAt` instead of `request.time`.
12. **PII / oversized payload poisoning**: User submits `finderName` of 5000 chars or adds `email` key to `/discovery_logs`.
