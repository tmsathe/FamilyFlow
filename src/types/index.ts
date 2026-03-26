export type EventCategory =
  | "pet"
  | "sport"
  | "school"
  | "birthday"
  | "event"
  | "food"
  | "grocery"
  | "recipe";

export type FamilyRole = "admin" | "member";

export type EventPermissions = "admin_only" | "all_members";

export type TemporalFilter = "today" | "3days" | "7days" | "month";

export interface Family {
  id: string;
  name: string;
  event_permissions: EventPermissions;
  created_at: string;
}

export interface FamilyMember {
  id: string;
  family_id: string;
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  role: FamilyRole;
  created_at: string;
}

export interface Event {
  id: string;
  family_id: string;
  created_by: string;
  assigned_to: string | null;
  title: string;
  description: string | null;
  category: EventCategory;
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  rrule: string | null;
  gcal_event_id: string | null;
  gcal_synced_at: string | null;
  created_at: string;
  // Joined
  assignee?: FamilyMember;
  creator?: FamilyMember;
  comments?: EventComment[];
}

export interface EventComment {
  id: string;
  event_id: string;
  author_id: string;
  body: string;
  created_at: string;
  author?: FamilyMember;
}

export interface GCalConnection {
  id: string;
  family_member_id: string;
  access_token: string;
  refresh_token: string;
  token_expiry: string;
  last_synced_at: string | null;
}

export interface PushSubscription {
  id: string;
  family_member_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  created_at: string;
}
