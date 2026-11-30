-- PROGRESS AI — бастапқы схема
CREATE TABLE IF NOT EXISTS roster (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  active      BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order  INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sessions (
  id               TEXT PRIMARY KEY,               -- қысқа код, мысалы K7P2Q
  title            TEXT NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  current_stage    INT NOT NULL DEFAULT 0,
  stage_status     TEXT NOT NULL DEFAULT 'waiting', -- waiting | running | paused | finished
  reveal           BOOLEAN NOT NULL DEFAULT FALSE,
  stage_started_at TIMESTAMPTZ,
  paused_at        TIMESTAMPTZ,
  paused_ms        BIGINT NOT NULL DEFAULT 0,
  show_leaderboard BOOLEAN NOT NULL DEFAULT FALSE,
  closed           BOOLEAN NOT NULL DEFAULT FALSE,
  minutes_override JSONB NOT NULL DEFAULT '{}',
  version          BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS teams (
  id                SERIAL PRIMARY KEY,
  session_id        TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  key               TEXT NOT NULL,                 -- A | B
  name              TEXT NOT NULL,
  representative_id INT,
  explanation_ok    BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (session_id, key)
);

CREATE TABLE IF NOT EXISTS participants (
  id          SERIAL PRIMARY KEY,
  session_id  TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  roster_id   INT NOT NULL REFERENCES roster(id),
  name        TEXT NOT NULL,
  token       TEXT NOT NULL UNIQUE,
  team_id     INT REFERENCES teams(id) ON DELETE SET NULL,
  joined_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen   TIMESTAMPTZ NOT NULL DEFAULT now(),
  removed     BOOLEAN NOT NULL DEFAULT FALSE,
  rejoin_allowed BOOLEAN NOT NULL DEFAULT FALSE
);
-- бір оқушы бір сессияда бір рет қана (жойылғандарды есептемейміз)
CREATE UNIQUE INDEX IF NOT EXISTS participants_one_per_roster
  ON participants(session_id, roster_id) WHERE removed = FALSE;

CREATE TABLE IF NOT EXISTS stages (
  key        TEXT PRIMARY KEY,
  idx        INT NOT NULL UNIQUE,
  title      TEXT NOT NULL,
  minutes    INT NOT NULL,
  mode       TEXT NOT NULL,                        -- info | individual | team
  study_max  NUMERIC NOT NULL DEFAULT 0,
  descriptor JSONB NOT NULL DEFAULT '[]',
  assessment JSONB NOT NULL DEFAULT '[]',
  extra      JSONB NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS questions (
  id         TEXT PRIMARY KEY,
  stage_key  TEXT NOT NULL REFERENCES stages(key),
  ord        INT NOT NULL,
  kind       TEXT NOT NULL,                         -- choice | numeric | slot
  team_key   TEXT,                                  -- командалық тапсырма үшін A | B
  source     TEXT,
  prompt     TEXT NOT NULL,
  data       JSONB NOT NULL DEFAULT '{}',           -- клиентке ашық бөлік (нұсқалар, өрістер)
  hint       TEXT,
  solution   TEXT,                                  -- тек reveal кезінде
  answer     JSONB NOT NULL,                        -- ТЕК сервер
  skill      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS attempts (
  id             BIGSERIAL PRIMARY KEY,
  session_id     TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  participant_id INT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  question_id    TEXT NOT NULL REFERENCES questions(id),
  field          TEXT NOT NULL DEFAULT 'main',
  answer         JSONB NOT NULL,
  correct        BOOLEAN NOT NULL,
  attempt_no     INT NOT NULL,
  hint_used      BOOLEAN NOT NULL DEFAULT FALSE,
  xp             INT NOT NULL DEFAULT 0,
  ms_taken       INT,
  client_req_id  TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (session_id, participant_id, client_req_id)
);
CREATE INDEX IF NOT EXISTS attempts_lookup ON attempts(session_id, question_id, field);

CREATE TABLE IF NOT EXISTS hint_views (
  session_id     TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  participant_id INT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  question_id    TEXT NOT NULL REFERENCES questions(id),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (session_id, participant_id, question_id)
);

CREATE TABLE IF NOT EXISTS team_submissions (
  id             BIGSERIAL PRIMARY KEY,
  session_id     TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  team_id        INT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  question_id    TEXT NOT NULL REFERENCES questions(id),
  field          TEXT NOT NULL,
  submitted_by   INT NOT NULL REFERENCES participants(id),
  answer         JSONB NOT NULL,
  correct        BOOLEAN NOT NULL,
  attempt_no     INT NOT NULL,
  client_req_id  TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (session_id, team_id, client_req_id)
);

CREATE TABLE IF NOT EXISTS reflections (
  id             BIGSERIAL PRIMARY KEY,
  session_id     TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  participant_id INT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  skills         JSONB NOT NULL,
  difficulties   JSONB NOT NULL,
  comment        TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (session_id, participant_id)
);

CREATE TABLE IF NOT EXISTS teacher_actions (
  id          BIGSERIAL PRIMARY KEY,
  session_id  TEXT REFERENCES sessions(id) ON DELETE CASCADE,
  action      TEXT NOT NULL,
  payload     JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS teacher_actions_session ON teacher_actions(session_id, action);

CREATE TABLE IF NOT EXISTS schema_migrations (
  name TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
