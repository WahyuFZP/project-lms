-- Owned by Laravel: loaded by database/migrations/*_create_exam_tables.php. The Go engine tests load it too.

CREATE TABLE topics (
    id        bigserial PRIMARY KEY,
    type      text NOT NULL CHECK (type IN ('TWK', 'TIU', 'TKP', 'SKB')),
    name      text NOT NULL,
    parent_id bigint REFERENCES topics (id)
);

CREATE TABLE questions (
    id          bigserial PRIMARY KEY,
    topic_id    bigint NOT NULL REFERENCES topics (id),
    body        jsonb NOT NULL,
    explanation jsonb,  -- pembahasan; shown only after submit, never sent by the engine
    status      text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'published')),
    version     int NOT NULL DEFAULT 1
);

CREATE TABLE question_options (
    id          bigserial PRIMARY KEY,
    question_id bigint NOT NULL REFERENCES questions (id),
    label       text NOT NULL,
    body        jsonb NOT NULL,
    weight      smallint NOT NULL CHECK (weight BETWEEN 0 AND 5)
);
CREATE INDEX question_options_question_id ON question_options (question_id);

-- passing_grade: {"TWK": 65, "TIU": 80, "TKP": 166}; every listed section must reach its threshold.
CREATE TABLE blueprints (
    id            bigserial PRIMARY KEY,
    name          text NOT NULL,
    duration_sec  int NOT NULL CHECK (duration_sec > 0),
    sections      jsonb NOT NULL,
    passing_grade jsonb NOT NULL
);

CREATE TABLE exam_packages (
    id           bigserial PRIMARY KEY,
    blueprint_id bigint NOT NULL REFERENCES blueprints (id),
    name         text NOT NULL
);

CREATE TABLE package_questions (
    package_id  bigint NOT NULL REFERENCES exam_packages (id),
    question_id bigint NOT NULL REFERENCES questions (id),
    section     text NOT NULL,
    position    int NOT NULL,
    PRIMARY KEY (package_id, question_id),
    UNIQUE (package_id, position)
);

-- Laravel creates rows (start), Go updates them (submit).
CREATE TABLE exam_sessions (
    id           text PRIMARY KEY,               -- ULID
    user_id      bigint NOT NULL,
    package_id   bigint NOT NULL REFERENCES exam_packages (id),
    started_at   timestamptz NOT NULL DEFAULT now(),
    deadline_at  timestamptz NOT NULL,
    submitted_at timestamptz,
    status       text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'submitted')),
    option_seed  bigint NOT NULL
);
CREATE UNIQUE INDEX exam_sessions_one_active_per_user ON exam_sessions (user_id) WHERE status = 'active';
CREATE INDEX exam_sessions_active_deadline ON exam_sessions (deadline_at) WHERE status = 'active';

CREATE TABLE exam_answers (
    session_id  text NOT NULL REFERENCES exam_sessions (id),
    question_id bigint NOT NULL REFERENCES questions (id),
    option_id   bigint REFERENCES question_options (id),
    flagged     boolean NOT NULL DEFAULT false,
    answered_at timestamptz NOT NULL DEFAULT now(),
    seq         bigint NOT NULL,
    PRIMARY KEY (session_id, question_id)
);

-- scores is {"TWK": n, ...} instead of fixed score_twk/tiu/tkp columns so SKB blueprints use the same table.
CREATE TABLE exam_results (
    session_id text PRIMARY KEY REFERENCES exam_sessions (id),
    scores     jsonb NOT NULL,
    total      int NOT NULL,
    passed     boolean NOT NULL,
    per_topic  jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
