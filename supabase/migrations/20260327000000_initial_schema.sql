-- Enable UUID extension
create extension if not exists "pgcrypto";

-- ============================================================
-- families
-- ============================================================
create table families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  event_permissions text not null default 'all_members'
    check (event_permissions in ('admin_only', 'all_members')),
  invite_code text unique not null default substr(md5(random()::text), 1, 8),
  created_at timestamptz not null default now()
);

alter table families enable row level security;

-- Members can read their own family
create policy "family members can read family"
  on families for select
  using (
    exists (
      select 1 from family_members
      where family_members.family_id = families.id
        and family_members.user_id = auth.uid()
    )
  );

-- Admin can update family settings
create policy "admins can update family"
  on families for update
  using (
    exists (
      select 1 from family_members
      where family_members.family_id = families.id
        and family_members.user_id = auth.uid()
        and family_members.role = 'admin'
    )
  );

-- Any authenticated user can create a family
create policy "authenticated users can create families"
  on families for insert
  with check (auth.role() = 'authenticated');

-- ============================================================
-- family_members
-- ============================================================
create table family_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_url text,
  role text not null default 'member'
    check (role in ('admin', 'member')),
  created_at timestamptz not null default now(),
  unique (family_id, user_id)
);

alter table family_members enable row level security;

create policy "members can read their family members"
  on family_members for select
  using (
    exists (
      select 1 from family_members fm2
      where fm2.family_id = family_members.family_id
        and fm2.user_id = auth.uid()
    )
  );

create policy "authenticated users can join families"
  on family_members for insert
  with check (auth.uid() = user_id);

create policy "admins can manage members"
  on family_members for update
  using (
    exists (
      select 1 from family_members fm2
      where fm2.family_id = family_members.family_id
        and fm2.user_id = auth.uid()
        and fm2.role = 'admin'
    )
  );

create policy "admins can remove members"
  on family_members for delete
  using (
    exists (
      select 1 from family_members fm2
      where fm2.family_id = family_members.family_id
        and fm2.user_id = auth.uid()
        and fm2.role = 'admin'
    )
  );

-- ============================================================
-- events
-- ============================================================
create table events (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  created_by uuid not null references family_members(id),
  assigned_to uuid references family_members(id),
  title text not null,
  description text,
  category text not null
    check (category in ('pet','sport','school','birthday','event','food','grocery','recipe')),
  starts_at timestamptz not null,
  ends_at timestamptz,
  all_day boolean not null default false,
  rrule text,
  gcal_event_id text,
  gcal_synced_at timestamptz,
  created_at timestamptz not null default now()
);

alter table events enable row level security;

-- All family members can read events
create policy "family members can read events"
  on events for select
  using (
    exists (
      select 1 from family_members
      where family_members.family_id = events.family_id
        and family_members.user_id = auth.uid()
    )
  );

-- Insert: admin always; member only if all_members mode
create policy "members can create events based on permissions"
  on events for insert
  with check (
    exists (
      select 1 from family_members fm
      join families f on f.id = fm.family_id
      where fm.family_id = events.family_id
        and fm.user_id = auth.uid()
        and (
          fm.role = 'admin'
          or f.event_permissions = 'all_members'
        )
    )
  );

-- Update: admin always; member only their own events in all_members mode
create policy "members can update events based on permissions"
  on events for update
  using (
    exists (
      select 1 from family_members fm
      join families f on f.id = fm.family_id
      where fm.family_id = events.family_id
        and fm.user_id = auth.uid()
        and (
          fm.role = 'admin'
          or (f.event_permissions = 'all_members' and events.created_by = fm.id)
        )
    )
  );

-- Delete: same as update
create policy "members can delete events based on permissions"
  on events for delete
  using (
    exists (
      select 1 from family_members fm
      join families f on f.id = fm.family_id
      where fm.family_id = events.family_id
        and fm.user_id = auth.uid()
        and (
          fm.role = 'admin'
          or (f.event_permissions = 'all_members' and events.created_by = fm.id)
        )
    )
  );

-- ============================================================
-- event_comments
-- ============================================================
create table event_comments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  author_id uuid not null references family_members(id),
  body text not null,
  created_at timestamptz not null default now()
);

alter table event_comments enable row level security;

create policy "family members can read comments"
  on event_comments for select
  using (
    exists (
      select 1 from events e
      join family_members fm on fm.family_id = e.family_id
      where e.id = event_comments.event_id
        and fm.user_id = auth.uid()
    )
  );

create policy "family members can add comments"
  on event_comments for insert
  with check (
    exists (
      select 1 from events e
      join family_members fm on fm.family_id = e.family_id
      where e.id = event_comments.event_id
        and fm.user_id = auth.uid()
        and fm.id = event_comments.author_id
    )
  );

create policy "authors can delete their comments"
  on event_comments for delete
  using (
    exists (
      select 1 from family_members
      where family_members.id = event_comments.author_id
        and family_members.user_id = auth.uid()
    )
  );

-- ============================================================
-- gcal_connections
-- ============================================================
create table gcal_connections (
  id uuid primary key default gen_random_uuid(),
  family_member_id uuid not null unique references family_members(id) on delete cascade,
  access_token text not null,
  refresh_token text not null,
  token_expiry timestamptz not null,
  last_synced_at timestamptz
);

alter table gcal_connections enable row level security;

create policy "members can manage their gcal connection"
  on gcal_connections for all
  using (
    exists (
      select 1 from family_members
      where family_members.id = gcal_connections.family_member_id
        and family_members.user_id = auth.uid()
    )
  );

-- ============================================================
-- push_subscriptions
-- ============================================================
create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  family_member_id uuid not null references family_members(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  unique (family_member_id, endpoint)
);

alter table push_subscriptions enable row level security;

create policy "members can manage their push subscriptions"
  on push_subscriptions for all
  using (
    exists (
      select 1 from family_members
      where family_members.id = push_subscriptions.family_member_id
        and family_members.user_id = auth.uid()
    )
  );
