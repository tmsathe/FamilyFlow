# CLAUDE.md — FamilyFlow

> Single source of truth for Claude Code. Updated from the FamilyFlow Design Project in Claude.
> Last updated: 2026-03-27

## What We're Building
FamilyFlow is a shared family calendar web app for multiple families (multi-tenant). Families log in with Google accounts, create and filter events by category and time window, sync with Google Calendar, and manage household load distribution.

## Tech Stack
| Layer | Technology |
|---|---|
| Frontend | React + Tailwind CSS + shadcn/ui |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth — Google OAuth provider |
| Hosting | Vercel |
| UI Refinement | Google Stitch via MCP (post-build only) |
| Notifications | Web Push API (browser), native push in mobile phase |

## Deployment State
| Service | Status | Detail |
|---|---|---|
| GitHub | ✅ Live | repo: `familyflow` (private) |
| Supabase | ✅ Live | Region: ap-southeast-2 |
| Google Cloud | ✅ Live | OAuth + Calendar API enabled |
| Vercel | ✅ Live | https://family-flow-rho.vercel.app |

## Environment Variables
Already added to Vercel project settings. For local dev create `.env.local` (never commit):
```
NEXT_PUBLIC_SUPABASE_URL=           # Supabase Project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=      # Supabase anon public key
SUPABASE_SERVICE_ROLE_KEY=          # Supabase service role key (server-side only)
GOOGLE_CALENDAR_CLIENT_ID=          # Google OAuth Client ID
GOOGLE_CALENDAR_CLIENT_SECRET=      # Google OAuth Client Secret
NEXT_PUBLIC_VAPID_PUBLIC_KEY=       # Generate: npx web-push generate-vapid-keys
VAPID_PRIVATE_KEY=                  # Generated with above command
```

## Google Cloud Console Setup (Complete)
- Project name: `FamilyFlow`
- APIs enabled: Google Calendar API, Google People API
- OAuth consent screen: External, scopes include userinfo.email, userinfo.profile, calendar.readonly
- Authorised JavaScript Origins: https://family-flow-rho.vercel.app
- Authorised redirect URIs:
  - https://your-project-ref.supabase.co/auth/v1/callback
  - https://family-flow-rho.vercel.app/auth/callback

## Supabase Setup (Complete)
- Google OAuth provider enabled in Authentication → Sign In Methods
- Google Client ID and Secret added to Supabase Auth settings
- RLS to be enabled on all tables via migration files

## Folder Structure
```
familyflow/
├── src/
│   ├── app/                  # Page-level components (Next.js App Router)
│   ├── components/
│   │   ├── calendar/         # CalendarView, EventCard
│   │   ├── filters/          # TemporalFilter, CategoryFilter
│   │   ├── events/           # AddEventModal, EditEventModal, EventComments
│   │   ├── family/           # FamilySetup, MemberList, PermissionsToggle
│   │   └── ui/               # shadcn primitives
│   ├── lib/
│   │   ├── supabase.ts       # Supabase client
│   │   ├── gcal.ts           # Google Calendar API sync helpers
│   │   ├── push.ts           # Web Push subscription helpers
│   │   ├── rrule.ts          # Recurrence rule helpers
│   │   └── utils.ts          # Shared helpers
│   └── types/                # TypeScript type definitions
├── supabase/
│   └── migrations/           # SQL migration files
├── public/
│   └── sw.js                 # Service worker for Web Push
├── .env.local                # Never commit
├── CLAUDE.md
└── package.json
```

## Database Schema

### families
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| name | text | e.g. "The Smith Family" |
| event_permissions | text | 'admin_only' or 'all_members' — set by admin |
| created_at | timestamptz | Auto |

### family_members
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| family_id | uuid | FK → families |
| user_id | uuid | FK → auth.users |
| display_name | text | |
| avatar_url | text | From Google profile |
| role | text | 'admin' or 'member' |
| created_at | timestamptz | Auto |

### events
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| family_id | uuid | FK → families |
| created_by | uuid | FK → family_members |
| assigned_to | uuid | FK → family_members, nullable |
| title | text | |
| description | text | Nullable |
| category | text | Enum: pet, sport, school, birthday, event, food, grocery, recipe |
| starts_at | timestamptz | |
| ends_at | timestamptz | Nullable |
| all_day | boolean | Default false |
| rrule | text | iCal RRULE string, nullable — e.g. FREQ=WEEKLY;BYDAY=TU |
| gcal_event_id | text | Nullable — ID of synced Google Calendar event |
| gcal_synced_at | timestamptz | Nullable — last sync timestamp |
| created_at | timestamptz | Auto |

### event_comments
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| event_id | uuid | FK → events |
| author_id | uuid | FK → family_members |
| body | text | Comment content |
| created_at | timestamptz | Auto |

### gcal_connections
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| family_member_id | uuid | FK → family_members |
| access_token | text | Encrypted |
| refresh_token | text | Encrypted |
| token_expiry | timestamptz | |
| last_synced_at | timestamptz | |

### push_subscriptions
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| family_member_id | uuid | FK → family_members |
| endpoint | text | Web Push endpoint URL |
| p256dh | text | Encryption key |
| auth | text | Auth secret |
| created_at | timestamptz | Auto |

### Migrations
- Run with: `supabase db push`
- Never edit migration files after pushing — add new migrations for changes
- RLS policies live in migration files alongside table definitions

## Auth & Permissions Model
- Google OAuth via Supabase Auth
- On first login → FamilySetup flow (create or join a family via invite code)
- **Admin** — can create/edit/delete all events, manage members, toggle event_permissions
- **Member (admin_only mode)** — view events and comments, add comments only
- **Member (all_members mode)** — create/edit/delete own events, view all, add comments
- RLS enforces permissions at database level — frontend role checks are UI only

## Key Components to Build (in order)
1. `AuthGate` — session check, redirect to login
2. `FamilySetup` — create family or join via invite code
3. `PermissionsToggle` — admin control to switch event_permissions mode
4. `FilterBar` — temporal pills + category chips (multi-select)
5. `CalendarView` — event list grouped by day, respects active filters
6. `EventCard` — category colour, assignee avatar, recurrence indicator
7. `AddEventModal` — full event form including recurrence and assignee
8. `EventComments` — threaded comments below event detail
9. `GCalSync` — connect Google Calendar, trigger import
10. `PushNotifications` — prompt for permission, store subscription

## Category Colours (Tailwind)
| Category | Colour |
|---|---|
| Pet | orange-400 |
| Sport | blue-500 |
| School | violet-500 |
| Birthday | pink-400 |
| Event | emerald-500 |
| Food | yellow-500 |
| Grocery | lime-500 |
| Recipe | amber-600 |

## Temporal Filter Logic
| View | Query |
|---|---|
| Today | starts_at between now() and end of current day |
| Next 3 Days | starts_at within next 72 hours |
| Next 7 Days | starts_at within next 7 days |
| Next Month | starts_at within next 30 days |

Recurring events: expand RRULE occurrences client-side using the `rrule` npm package.

## Google Calendar Sync
- Read-only import — pull events in, do not write back to Google Calendar
- Sync is per family member (each member connects their own Google Calendar)
- Synced events stored in events table with gcal_event_id populated
- Re-sync checks gcal_event_id to avoid duplicates
- Sync triggered manually by user or on login

## Push Notifications
- Web Push API via service worker (`public/sw.js`)
- VAPID keys generated once via `npx web-push generate-vapid-keys` and stored in env vars
- Notify assigned family member when an event is created/updated and assigned to them
- Notify all members 1 hour before an event starts (Supabase Edge Function cron)

## Deployment
- `vercel deploy` → staging preview
- `vercel --prod` → production
- Production URL: https://family-flow-rho.vercel.app
- Vercel auto-deploys on push to `main`
- Preview deployments on all feature branches

## Git Workflow
- `main` → production
- `dev` → active development, merges to main via PR
- Feature branches: `feature/description`
- Commit style: `feat:`, `fix:`, `chore:`, `docs:`

## Coding Conventions
- TypeScript throughout — no plain JS files
- All Supabase queries via `src/lib/supabase.ts`
- shadcn components only — no raw HTML form elements
- Mobile-first CSS — design for 375px width, scale up
- No inline styles — Tailwind classes only
- All dates stored and compared in UTC, displayed in user's local timezone

## Manual Setup Checklist (Complete — do not repeat)
- [x] Create Supabase project at supabase.com (region: ap-southeast-2)
- [x] Enable Google OAuth provider in Supabase Auth → Sign In Methods
- [x] Add Google Client ID + Secret to Supabase Auth settings
- [x] Enable Google Calendar API and Google People API in Google Cloud Console
- [x] Configure OAuth consent screen with correct scopes
- [x] Add Vercel URL to Authorised JavaScript Origins in Google Cloud Console
- [x] Add Vercel and Supabase callback URLs to Authorised Redirect URIs
- [x] Create Vercel project linked to GitHub repo
- [x] Add all env vars to Vercel project settings
- [ ] Run `supabase init` and `supabase link` in project root (Claude Code does this first session)
- [ ] Generate VAPID keys: `npx web-push generate-vapid-keys` (Claude Code does this first session)
- [ ] Run `supabase db push` to apply initial migrations (Claude Code does this first session)

## Open Decisions
- Equalisation logic (how household load is measured and displayed) — TBD
- Google Calendar sync direction (currently read-only — write-back TBD)
- Mobile app (React Native) — Phase 2, not in scope yet