# BodimHub API — sign-up, login & owner verification

The contract between the React frontend and the backend for:

1. Mobile OTP verification
2. Student and owner registration
3. Login (with owner 2FA)
4. Owner profile (personal details and addresses)
5. Owner ID verification uploads (NIC front, NIC back, recent photo)

Every call the frontend makes is in [`frontend/src/lib/api.ts`](../frontend/src/lib/api.ts). The paths are in the `ENDPOINTS` object and the payload types sit next to the functions. If this document and that file disagree, fix one of them so they match again.

---

## 1. Connecting the frontend

| Setting | Where | Notes |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `frontend/.env.local` (copy `frontend/.env.example`) | For example `https://api.bodimhub.lk`, with no trailing slash. **If it's empty, the frontend uses a built-in mock** and sends nothing over the network. |
| CORS | backend | Allow the frontend origin, with `Access-Control-Allow-Credentials: true`. Don't use `*`. |
| Cookies | backend | The frontend sends `credentials: 'include'` on every request. |

How the mock behaves, so you can match it when you test against the UI:

- **OTP:** any 6 digits pass, except `000000`, which returns `OTP_INVALID`.
- **Login:** an email containing `owner` logs in as an owner and needs 2FA. One containing `admin` logs in as an admin. Anything else is a student.
- **Uploads:** they succeed after about 1 second.

---

## 2. Conventions

### Format
- Request and response bodies are JSON (`application/json; charset=utf-8`). The one exception is the document upload, which is `multipart/form-data`.
- All paths start with the version prefix `/v1`.
- Phone numbers are in **E.164** format: `+947XXXXXXXX`. The frontend normalises them before sending, and the server must check the format again.
- Dates are `yyyy-mm-dd`. Timestamps are ISO-8601 in UTC.
- IDs are opaque strings (UUID or ULID). The frontend never parses them.

### Sessions and CSRF
- A session is an **HttpOnly, Secure, SameSite=Lax cookie**, for example `bh_session`. Tokens are never sent in response bodies and never kept in localStorage.
- CSRF uses the double-submit pattern. The server also sets a **readable** cookie `bh_csrf`. On every non-GET request the frontend copies its value into the `X-CSRF-Token` header (see `request()` in `api.ts`). Reject any state-changing request where the two values don't match.
- Rotate the session ID when a user logs in, registers or passes 2FA.

### Error format
Every non-2xx response uses this format:

```json
{
  "error": {
    "code": "OTP_INVALID",
    "message": "That code is not correct.",
    "fields": { "email": "Already registered" }
  }
}
```

- `message` is **shown to the user as-is**, so write it in plain language and leave out stack traces and internal details.
- `fields` is optional. Include it on `422` responses to give a message for each field.
- On `429`, also send the **`Retry-After`** header (in seconds). The frontend disables "Resend code" until that time has passed.

### Error codes the frontend checks

| HTTP | `code` | When |
| --- | --- | --- |
| 400 | `OTP_INVALID` | The code is wrong (the request is still alive). |
| 400 | `OTP_EXPIRED` | The code is past its 5-minute lifetime. The frontend asks for a new code. |
| 423 | `OTP_LOCKED` | Too many wrong codes for this request. The frontend asks for a new code. |
| 400 | `VERIFICATION_TOKEN_INVALID` | The `verificationToken` on register is missing, expired, already used, or for a different phone. The frontend clears "Verified" so the user verifies again. |
| 409 | `EMAIL_TAKEN` / `PHONE_TAKEN` | Registration conflict. |
| 401 | `INVALID_CREDENTIALS` | Login failed. Use the same message whether or not the account exists. |
| 423 | `ACCOUNT_LOCKED` | Locked after 5 failed logins. |
| 413 | `FILE_TOO_LARGE` | The upload is over 5 MB. |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | The file isn't a real JPEG, PNG or WebP. |
| 422 | `VALIDATION_FAILED` | Field validation failed. Send `fields`. |
| 422 | `IMAGE_REJECTED` | The image decoded but failed a check (dimensions, unreadable, too old). Put the reason in `message`. |
| 429 | `RATE_LIMITED` | Too many requests. Send `Retry-After`. |

---

## 3. Flows

### Owner sign-up (3 steps)

```mermaid
sequenceDiagram
  participant U as Owner (popup)
  participant FE as Frontend
  participant API
  U->>FE: Mobile number → "Send code"
  FE->>API: POST /v1/auth/otp/send {phone, purpose: REGISTER}
  API-->>FE: {requestId, expiresIn, resendIn}
  U->>FE: 6-digit code → "Verify number"
  FE->>API: POST /v1/auth/otp/verify {requestId, code}
  API-->>FE: {verificationToken}
  U->>FE: email, password, confirm password → Continue (enabled only after verify)
  FE->>API: POST /v1/auth/register {role: OWNER, phone, email, password, verificationToken}
  API-->>FE: 201 {user} + Set-Cookie session
  Note over FE: Popup closes → /owner/onboarding (full page)
  U->>FE: Step 2 — personal details + NIC address (+ current address)
  FE->>API: PUT /v1/owners/me/profile
  U->>FE: Step 3 — NIC front, NIC back, recent photo
  loop each photo (one at a time)
    FE->>API: POST /v1/owners/me/verification/documents (multipart)
    API-->>FE: {documentId}
  end
  FE->>API: POST /v1/owners/me/verification/submit {nicFrontId, nicBackId, ownerPhotoId}
  API-->>FE: {status: PENDING_REVIEW}
```

### Student sign-up
It's the same as steps 1–2 of the owner flow, except the student also sends `name` and `role: STUDENT`. After registering, the popup closes and the student goes back to the page they were on.

### Login
`POST /v1/auth/login`. If the response has `twoFactorRequired: true` (owners on a new device), the frontend shows the code screen and calls `POST /v1/auth/login/2fa`.

---

## 4. Endpoints

### 4.1 `POST /v1/auth/otp/send`
Sends a 6-digit SMS code. No authentication is needed.

**Request**
```json
{ "phone": "+94771234567", "purpose": "REGISTER" }
```
`purpose` is one of `REGISTER`, `LOGIN_2FA` or `CHANGE_PHONE`.

**200**
```json
{ "requestId": "otp_01J9...", "expiresIn": 300, "resendIn": 30 }
```

**Rules**
- Accept only Sri Lankan mobile numbers (`^\+947\d{8}$`). This also prevents "SMS pumping" fraud to premium international numbers.
- Generate the code with a CSPRNG. Store **only a hash** (for example HMAC-SHA256 with a server secret), never the code itself.
- The code expires after **5 minutes**. Sending a new code cancels the previous request for the same phone and purpose.
- Rate limits, which return `429` with `Retry-After`:
  - 1 send per **30 s** per phone
  - 5 sends per **hour** per phone
  - 20 sends per **hour** per IP
  - a global daily SMS budget, with an alert when it's reached
- For `REGISTER`, **don't reveal** whether the number is already registered. Always return 200, and report the conflict at `/register` instead.

### 4.2 `POST /v1/auth/otp/verify`

**Request**
```json
{ "requestId": "otp_01J9...", "code": "123456" }
```

**200**
```json
{ "verificationToken": "vt_...", "expiresIn": 900 }
```

**Rules**
- Allow at most **5 wrong attempts** per `requestId`, then return `423 OTP_LOCKED`. Compare codes in constant time.
- A request that has passed verification can't be verified again.
- `verificationToken` must be **single-use**, valid for **15 minutes**, and tied to `phone` and `purpose`. Use an opaque random value stored server-side, or a signed token with those claims.

### 4.3 `POST /v1/auth/register`

**Request**
```json
{
  "role": "OWNER",
  "name": "Nethmi Silva",
  "phone": "+94771234567",
  "email": "owner@example.com",
  "password": "••••••••",
  "verificationToken": "vt_..."
}
```
- `role` is `OWNER` or `STUDENT`. Clients **can never** register as `ADMIN`.
- `name` is required for `STUDENT`. Owners don't send it, because they give their full NIC name in step 2.
- The frontend has already checked that the password and the confirm field match. The confirm value is **not** sent.

**201** — also sets the session cookie
```json
{ "user": { "id": "usr_...", "name": "Nethmi Silva", "email": "owner@example.com", "role": "OWNER", "phone": "+94771234567" } }
```
For an owner with no name yet, return `name` as the email local-part, or `""`.

**Rules**
- `verificationToken` must be valid and unused, and it must match `phone` and purpose `REGISTER`. Otherwise return `400 VERIFICATION_TOKEN_INVALID`. Consume the token in the same transaction that creates the user.
- Validation, which returns `422` with `fields`: see [§5](#5-validation-rules).
- Hash passwords with **Argon2id** (or bcrypt with cost ≥ 12). Reject passwords that appear in a known-breached list.
- Lower-case the email before the unique check.
- Rate limit: 10 per hour per IP.

### 4.4 `POST /v1/auth/login`

**Request**
```json
{ "identifier": "owner@example.com", "password": "••••••••" }
```
`identifier` can be an email address or a phone number in any format the user typed. Normalise it on the server.

**200**
```json
{ "user": { "id": "...", "name": "...", "email": "...", "role": "OWNER", "phone": "+94..." }, "twoFactorRequired": true }
```
- If `twoFactorRequired` is true, **don't issue a full session yet**. Set a short-lived "pending 2FA" cookie and SMS a `LOGIN_2FA` code.
- After 5 failed attempts per account, return `423 ACCOUNT_LOCKED` for 15 minutes. Also rate-limit by IP.
- Use the same `401 INVALID_CREDENTIALS` message whether the account doesn't exist or the password is wrong.

### 4.5 `POST /v1/auth/login/2fa`
**Request** `{ "code": "123456" }`, sent with the pending-2FA cookie.

**200** returns `{ "user": {...} }` and upgrades the pending cookie to a full session.

The same attempt and expiry rules as §4.2 apply.

> The frontend screen exists (`VerifyOtp` in `pages/Auth.tsx`) but still uses the mock. Wiring it up is a one-line change once this endpoint is live.

### 4.6 `POST /v1/auth/logout`
Returns `204`. Clears the session cookie and invalidates the session on the server.

### 4.7 `PUT /v1/owners/me/profile`
Owner only (`role = OWNER`). This is onboarding step 2. The call is idempotent, so the owner can come back and edit the profile.

**Request**
```json
{
  "fullName": "Kumari Perera",
  "nic": "200012345678",
  "dateOfBirth": "1990-05-04",
  "secondaryPhone": "0112345678",
  "nicAddress":     { "line1": "12 Temple Rd", "city": "Moratuwa", "district": "Colombo" },
  "currentAddress": { "line1": "5 Lake Rd",    "city": "Kandy",    "district": "Kandy" }
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `fullName` | ✅ | As printed on the NIC. 3–100 characters. |
| `nic` | ✅ | `^\d{9}[VX]$` or `^\d{12}$`, upper-cased. Unique across owners (`409 NIC_TAKEN`). |
| `dateOfBirth` | ✅ | The owner must be **18 or older**. *Recommended:* check it against the date encoded in the NIC. |
| `secondaryPhone` | ❌ | **The only optional field.** Any Sri Lankan mobile or landline: `^(\+94|0)\d{9}$` after removing spaces. |
| `nicAddress` | ✅ | The permanent address printed on the NIC. All three sub-fields are required. |
| `currentAddress` | conditional | Sent **only** when the owner ticks "I currently live at a different address". If present, all three sub-fields are required. If absent, the current address is the NIC address. |

`district` must be one of Sri Lanka's 25 districts. The frontend list is in `OwnerOnboarding.tsx`.

**200** returns `{ "ok": true }`. Update `user.name` to `fullName`.

*Suggested:* `GET /v1/owners/me/profile` returns the same shape, so the form can be pre-filled.

### 4.8 `POST /v1/owners/me/verification/documents`
Owner only. Uploads **one** image per call (`multipart/form-data`).

| Part | Value |
| --- | --- |
| `kind` | `NIC_FRONT`, `NIC_BACK` or `OWNER_PHOTO` |
| `file` | A JPEG (the frontend always re-encodes it; see §6) |

**201** returns `{ "documentId": "doc_..." }`

Uploading the same `kind` again replaces the previous draft document of that kind. Server-side rules are in **§6**, and every one of them is required.

### 4.9 `POST /v1/owners/me/verification/submit`
Owner only.

**Request**
```json
{ "nicFrontId": "doc_...", "nicBackId": "doc_...", "ownerPhotoId": "doc_...", "photoTakenWithin4Months": true }
```

**200** returns `{ "status": "PENDING_REVIEW" }`

**Rules**
- All three documents must belong to this owner, be of the right `kind`, and not be attached to an earlier submission.
- The profile (§4.7) must be complete. Otherwise return `422`.
- `photoTakenWithin4Months` is the owner's own declaration, so store it for audit.
- Allow 1 open submission per owner, and 5 submissions per day.
- Notify the owner by SMS and email when the review finishes, with the result `VERIFIED` or `REJECTED` (plus a reason).

*Suggested:* `GET /v1/owners/me/verification` returns `{ status, submittedAt, reviewedAt, rejectionReason }` for the dashboard.

---

## 5. Validation rules

The frontend runs these checks to help the user. **The server must enforce all of them again**, because the API can be called directly.

| Field | Rule |
| --- | --- |
| Mobile (primary) | `^\+947\d{8}$` after normalising. Must have passed OTP verification. |
| Email | Up to 254 characters with a basic `local@domain.tld` shape. Lower-cased and unique. |
| Password | 8–128 characters with at least one letter and one number. The frontend strength meter also rewards a capital letter and a symbol. |
| Name / full name | 2–100 characters (owners: 3–100). Trim it and collapse repeated spaces. |
| NIC | `^\d{9}[vVxX]$` or `^\d{12}$` |
| Date of birth | Between 1900-01-01 and today minus 18 years |
| Address line | 1–200 characters |
| City | 1–60 characters |
| District | One of the 25 districts |
| Secondary phone | Optional. `^(\+94\|0)\d{9}$` |

Strip control characters from every text field, and HTML-escape them when you render them (for example in admin tools).

---

## 6. Upload security (protecting the servers)

ID uploads are the easiest way to attack this system: large files, image "bombs", disguised scripts and request floods. The frontend already does the following, which reduces load for honest users:

- It checks the real file signature, so only JPEG, PNG and WebP get through. SVG, HTML, PDF and renamed `.exe` files are blocked.
- It rejects files over 5 MB and images over 12 000 px a side or 50 MP **before decoding** them.
- It rejects photos whose EXIF capture date is older than 4 months (owner photo only).
- It **re-encodes** every image to a clean JPEG of at most 2000 px. This removes GPS and other metadata and anything appended to the file, and typical uploads come out at roughly 300–600 KB.
- It uploads one file at a time and lets the user submit only once.

**None of that is a security boundary.** An attacker can skip the frontend entirely. The backend must do all of the following.

### Before reading the body
1. **Body size limit at the edge.** For example nginx `client_max_body_size 6m;` on this route, and 64 KB on JSON routes. Also set the multipart parser limits: 1 file, 2 fields, 6 MB.
2. **Timeouts.** Set the request body read timeout to about 30 s, so slow-upload (slowloris-style) connections can't tie the server up.
3. **Authentication first.** Reject requests without a valid owner session and CSRF header *before* reading the body.
4. **Rate limits:**
   - 20 uploads per hour per owner
   - 60 per hour per IP
   - a cap on concurrent uploads per user (for example 2)

   Return `429` with `Retry-After`.

### Validating the file
5. **Ignore the client's filename and `Content-Type`.** Sniff the magic bytes and allow only JPEG, PNG and WebP. Return `415` for anything else.
6. **Check dimensions from the header before decoding.** Reject images over 12 000 px a side or 50 MP. With **sharp/libvips**, use `limitInputPixels`. With **ImageMagick**, set a `policy.xml` with width, height, area and memory limits, and disable the coders you don't need (especially MVG, MSL, SVG, PS, PDF and URL). Return `422 IMAGE_REJECTED` for failures.
7. **Decode and re-encode on the server too**, to a JPEG of at most 2000 px with all metadata stripped. Store only the re-encoded output and throw away the original bytes. This defeats polyglot files and payloads appended to an image.
8. Run decoding in a **worker pool or queue** with CPU and memory limits and a timeout (for example 10 s), not on the request thread.
9. *Optional:* scan with an antivirus engine (ClamAV) before accepting the file.

### Storing and serving
10. Store files in **private object storage** (an S3, GCS or R2 bucket with no public access). Use random object keys (`verification/{ownerId}/{uuid}.jpg`) and **never** a name the user supplied.
11. Encrypt at rest, using bucket SSE or KMS.
12. Reviewers see files through **short-lived signed URLs** (≤ 5 minutes) only. Serve them with `Content-Type: image/jpeg`, `Content-Disposition: inline`, `X-Content-Type-Options: nosniff`, and ideally from a separate domain.
13. Delete unsubmitted draft documents after 24 hours. Keep approved documents only as long as your policy and the law require, and record that retention period in the privacy policy.
14. Write an audit log entry for every upload, view and decision, recording who did it and when.

### The "taken within 4 months" rule
The EXIF date is a **hint, not proof**. It can be removed or edited, and the frontend re-encode strips it before upload anyway. So the backend should:
- store the owner's declaration (`photoTakenWithin4Months: true`)
- *optionally* read EXIF from the original bytes before re-encoding, if you accept originals in future
- rely on **human review**: compare the face with the NIC photo, and look for things that are obviously out of date

Rejections give the reason `PHOTO_TOO_OLD` with a friendly message.

---

## 7. Suggested data model

```text
users(id, role, name, email UNIQUE, phone UNIQUE, password_hash, created_at, locked_until, failed_logins)
otp_requests(id, phone, purpose, code_hash, expires_at, attempts, verified_at, ip, created_at)
verification_tokens(token_hash, phone, purpose, expires_at, used_at)
owner_profiles(user_id PK, full_name, nic UNIQUE, date_of_birth, secondary_phone NULL,
               nic_line1, nic_city, nic_district,
               cur_line1 NULL, cur_city NULL, cur_district NULL, updated_at)
verification_documents(id, owner_id, kind, storage_key, width, height, bytes, sha256, status DRAFT|SUBMITTED, created_at)
verification_submissions(id, owner_id, nic_front_id, nic_back_id, owner_photo_id,
                         photo_recent_declared, status PENDING_REVIEW|VERIFIED|REJECTED,
                         rejection_reason NULL, reviewer_id NULL, submitted_at, reviewed_at)
```

---

## 8. Not covered yet

These screens exist in the UI, but this round doesn't connect them to any endpoint:

| Screen | Suggested endpoint |
| --- | --- |
| Google sign-in | `GET /v1/auth/google/start` → OAuth redirect → `GET /v1/auth/google/callback` |
| Forgot password | `POST /v1/auth/password/forgot {email}`. Always return 200 so the response doesn't reveal which emails are registered. |
| Reset password | `POST /v1/auth/password/reset {token, password}`. On success, invalidate all sessions. |
| Listing photos (`PostListing`) | Follow the same rules as §6, with a cap of 20 photos per listing. |
