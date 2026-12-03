// Marketing dashboard tables (Postgres / Neon). Created automatically on first use
// (store-pg.js), or by hand with: npm run marketing:migrate

export const SCHEMA_SQL = `-- Marketing dashboard tables (Postgres / Neon). Safe to run more than once:
--   node scripts/marketing-migrate.mjs   (reads DATABASE_URL)

create table if not exists mk_videos (
  id          text primary key,
  code        text not null unique,          -- short code used in the free-audit link, e.g. V7K2QX
  stage       text not null,                 -- idea_review | script | produce | compliance | final_review | scheduled | posted | rejected | failed
  status      text not null,                 -- queued | working | waiting_you | waiting_setup | paused_cap | sent_back | done
  title       text not null,
  service     text not null,
  industry    text not null,
  data        jsonb not null default '{}'::jsonb,
  rewrites    integer not null default 0,
  created_day text not null,                 -- local YYYY-MM-DD the idea was proposed
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists mk_videos_stage on mk_videos (stage, status);
create index if not exists mk_videos_day on mk_videos (created_day);

create table if not exists mk_events (
  id       bigserial primary key,
  video_id text,
  agent    text not null,
  text     text not null,
  at       timestamptz not null default now()
);
create index if not exists mk_events_video on mk_events (video_id, at desc);
create index if not exists mk_events_at on mk_events (at desc);

-- Every charge. A row is written as "reserved" (worst-case amount) BEFORE money is spent,
-- under a lock that refuses it if the daily or monthly cap would be crossed, then settled
-- to the real amount afterwards. Totals always include reserved rows, so the cap is strict.
create table if not exists mk_ledger (
  id       bigserial primary key,
  service  text not null,
  agent    text not null,
  video_id text,
  day      text not null,
  month    text not null,
  micros   bigint not null,                  -- USD x 1,000,000
  status   text not null,                    -- reserved | settled
  detail   text not null default '',
  at       timestamptz not null default now()
);
create index if not exists mk_ledger_day on mk_ledger (day);
create index if not exists mk_ledger_month on mk_ledger (month);
create index if not exists mk_ledger_video on mk_ledger (video_id);

create table if not exists mk_agents (
  key        text primary key,
  status     text not null,
  task       text not null default '',
  progress   integer not null default 0,
  video_id   text,
  updated_at timestamptz not null default now()
);

create table if not exists mk_settings (
  key   text primary key,
  value jsonb not null
);

create table if not exists mk_leads (
  id         bigserial primary key,
  video_code text not null,
  reference  text not null,
  at         timestamptz not null default now()
);
create index if not exists mk_leads_code on mk_leads (video_code);

create table if not exists mk_locks (
  name  text primary key,
  until timestamptz not null
);

-- The playbook every agent reads. Lessons drafted from your review notes wait as "proposed"
-- until you approve them; only "active" lessons go into the agents' instructions.
create table if not exists mk_lessons (
  id         bigserial primary key,
  text       text not null default '',
  status     text not null,                 -- drafting | proposed | active | skipped | dismissed | retired
  source     text not null,                 -- seed | review | you
  video_id   text,
  note       text not null default '',      -- your review note the lesson was drafted from
  stage      text not null default '',      -- the review it came from: idea_review | final_review
  reason     text not null default '',      -- why the Analyst proposed (or skipped) it
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists mk_lessons_status on mk_lessons (status);

-- One row per shot checked by the quality check after rendering, so the dashboard can show
-- which kinds of mistakes happen and whether they are getting rarer.
create table if not exists mk_qc_shots (
  id         bigserial primary key,
  video_id   text not null,
  scene      integer not null,
  attempt    integer not null,
  pass       boolean not null,
  categories jsonb not null default '[]'::jsonb,
  detail     text not null default '',
  day        text not null,
  at         timestamptz not null default now()
);
create index if not exists mk_qc_shots_day on mk_qc_shots (day);

-- Instagram comments answered with a private reply (one per comment, ever).
create table if not exists mk_dm_replies (
  comment_id text primary key,
  video_id   text,
  at         timestamptz not null default now()
);
`;

/** The schema split into single statements (comments removed). */
export const SCHEMA_STATEMENTS = SCHEMA_SQL
  .split('\n').filter((l) => !l.trim().startsWith('--')).map((l) => l.replace(/\s+--.*$/, '')).join('\n')
  .split(';').map((s) => s.trim()).filter(Boolean);
