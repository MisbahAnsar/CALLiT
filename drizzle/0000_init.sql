create table if not exists rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_wallet text not null,
  token_address text not null,
  token_symbol text not null,
  token_name text not null,
  token_image text,
  pool_address text not null,
  closes_at timestamptz not null,
  settles_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists rooms_settles_at_idx on rooms (settles_at);

create table if not exists players (
  room_id uuid not null references rooms (id),
  wallet text not null,
  joined_at timestamptz not null default now(),
  primary key (room_id, wallet)
);

create table if not exists guesses (
  room_id uuid not null references rooms (id),
  wallet text not null,
  guess_scaled text not null,
  salt text not null,
  commitment text not null,
  memo_signature text not null unique,
  created_at timestamptz not null default now(),
  primary key (room_id, wallet)
);

create table if not exists settlements (
  room_id uuid primary key references rooms (id),
  price double precision,
  candle jsonb,
  cancelled boolean not null default false,
  evidence text,
  settled_at timestamptz not null default now()
);

create table if not exists results (
  room_id uuid not null references rooms (id),
  wallet text not null,
  guess_scaled text not null,
  error double precision not null,
  points integer not null,
  place integer not null,
  is_winner boolean not null,
  primary key (room_id, wallet)
);

create table if not exists practice_rounds (
  id uuid primary key default gen_random_uuid(),
  guest_id text not null,
  guest_name text not null,
  token_address text not null,
  token_symbol text not null,
  pool_address text not null,
  horizon_minutes integer not null,
  guess_scaled text not null,
  settles_at timestamptz not null,
  status text not null default 'open',
  price double precision,
  candle jsonb,
  error double precision,
  points integer,
  evidence text,
  created_at timestamptz not null default now(),
  settled_at timestamptz
);

create index if not exists practice_guest_idx on practice_rounds (guest_id, created_at desc);

create or replace view leaderboard as
select
  wallet,
  sum(points)::int as total_points,
  count(*)::int as rooms_played,
  min(error) as best_error
from results
group by wallet;
