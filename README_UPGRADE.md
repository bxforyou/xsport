# X-Sport Upgrade Pack — Payments (bKash/Nagad), Brackets, Results

This pack contains NEW and UPDATED files to drop into your existing `x-sport-tournament` project.

## What's included
- **Manual Payments**: Users submit bKash/Nagad/Rocket transaction + screenshot → Admin approves → Slot auto-booked.
- **Brackets**: Single-elimination bracket generator from approved teams; admin advances winners; public bracket view.
- **Results**: Admin uploads result images and sets winners; public results viewer.

## How to apply
1. Extract this zip into your existing project **root**, allowing files to merge/overwrite where paths match.
2. Ensure you have the following Firestore structure additions (created automatically by the UI when used):
   - `matches/{matchId}/orders/{orderId}` — payment requests (`pending` | `approved` | `rejected`)
   - `matches/{matchId}/slots/{slotId}` — approved teams (as before)
   - `matches/{matchId}/bracket` — document with `rounds` array
   - `matches/{matchId}/results/{imageId}` — Storage: result screenshots/photos
3. Update `firestore.rules` accordingly (see snippet below).
4. Run the app and test.

## Firestore Rules Additions (merge into your rules)
```
match /matches/{matchId} {
  allow read: if true;
  // write access for admins only in production (simplified here)
  match /slots/{slotId} {
    allow read: if true;
    allow write: if request.auth != null;
  }
  match /orders/{orderId} {
    allow read: if request.auth != null;
    allow create: if request.auth != null; // user creates payment order
    allow update, delete: if request.auth.token.email == request.resource.data.adminEmail; // admin moderates
  }
  match /bracket/{docId} {
    allow read: if true;
    allow write: if request.auth.token.email == request.resource.data.adminEmail;
  }
  match /results/{docId} {
    allow read: if true;
    allow write: if request.auth.token.email == request.resource.data.adminEmail;
  }
}
```
> TIP: For real security, implement admin via **custom claims** and check `request.auth.token.admin == true`.

## UI Overview
- **Match Page**: "Join" opens a dialog. If entry fee is set, user must submit transaction & upload a receipt image. Creates a `pending` order.
- **Admin → Approvals**: View pending orders per match, approve to auto-book a slot, or reject.
- **Admin → Bracket**: Generate bracket from booked teams, drag/advance winners, publish (saves to Firestore).
- **Admin → Results**: Upload final result images and set winner text.
- **Public**: `/match/[id]/bracket` and `/match/[id]/results` pages.

