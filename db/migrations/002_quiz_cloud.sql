-- Квиз мұғалімнің қарқынымен: ағымдағы сұрақ және оның жауабын ашу
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS quiz_index INT NOT NULL DEFAULT 0;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS quiz_open BOOLEAN NOT NULL DEFAULT TRUE;

-- Сөз бұлты
CREATE TABLE IF NOT EXISTS cloud_words (
  id             BIGSERIAL PRIMARY KEY,
  session_id     TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  participant_id INT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  word           TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (session_id, participant_id)
);
