# Upperfirms Sacco frontend

React 19, Vite and Tailwind CSS 4, built against the Upperfirms Sacco Backend API (`develop`).
The backend's `docs/FRONTEND_GUIDE.md` is the spec; Swagger is at `<API>/api/docs`.

## Run

    npm install
    npm run dev      # http://localhost:5173
    npm run build    # output in dist/

`.env`: `VITE_API_URL` is the API address without `/api`. Restart the dev server after editing it.
Variables starting with `VITE_` are visible in the browser, so never put secrets there.

## Structure

| File | Purpose |
| --- | --- |
| `src/api.js` | All requests, error objects, token refresh (one at a time) |
| `src/auth.jsx` | Current user, session restore, sign in and out |
| `src/Layout.jsx` | Navigation per role and the `Only` route guard |
| `src/ui.jsx` | Card, Form and error messages |
| `src/Documents.jsx` | Shared KYC document upload list |
| `src/main.jsx` | Routes |
| `src/pages/` | Login, Forgot, Signup, Saccos, Dashboard, AdminInvites, Manager, Member, Account |
| `src/Lists.jsx` | Shared list rows, filter chips and member list |

## Routes

| Who | Routes |
| --- | --- |
| Public | `/login`, `/forgot-password`, `/invite?token=`, `/manager-invite?token=` |
| All signed in | `/dashboard`, `/account` |
| Super Admin | `/admin/saccos`, `/admin/invites` |
| Member | `/member/kyc` |
| Sacco manager | `/sacco/kyc`, `/sacco/invites`, `/sacco/members` |

The refresh token is kept in `localStorage`; the access token stays in memory.
Route guards are for convenience only. The API enforces permissions.

## Checklist

Built and passed in a local browser test (28 Dec 2026):

- [x] Login, session after reload, wrong password, password reset
- [x] Manager invite, signup, Sacco KYC with documents, Super Admin approval
- [x] Member invite, signup, KYC details, next of kin, documents, submit
- [x] Manager rejects and approves member KYC; member resubmits
- [x] Verified member sees KYC read-only; member kept out of admin pages
- [x] Sacco rejected and resubmitted; suspend and reinstate; list Saccos by status
- [x] Edit profile, change password, status badges, confirmations

Built, not yet tested:

- [ ] Resend and revoke invites, resend code, pagination
- [ ] KRA PIN certificate, more than one next of kin
- [ ] Token refresh after 15 minutes
- [ ] The deployed Vercel API

Left to build:

- [ ] Field errors beside each nested input

## How it was tested

Real backend code with local PostgreSQL and Redis, and a stand-in S3 server (moto) instead of MinIO.
Migrations were applied with `psql`. Codes and invite links were read from the API log.

## Deploy to Vercel

Vite preset, set `VITE_API_URL`. `vercel.json` sends every route to `index.html`.
On the backend set `FRONTEND_URL` to the frontend address (and `CORS_ORIGINS` if used), then redeploy.

## Backend change needed

The Super Admin member list calls `GET /api/admin/sacco/:id/members`. Apply `admin-members-endpoint.patch` to the backend and redeploy.
