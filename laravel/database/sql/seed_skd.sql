-- Dev seed: one SKD blueprint + one package with 110 placeholder questions (TWK 30, TIU 35, TKP 45).
-- IDs are looked up, not assumed: sequences keep advancing across test transactions.
-- The topics migration already adds these; only fill in what is missing.
INSERT INTO topics (type, name)
SELECT v.type, v.name FROM (VALUES ('TWK', 'Nasionalisme'), ('TIU', 'Numerik'), ('TKP', 'Pelayanan Publik')) v(type, name)
WHERE NOT EXISTS (SELECT 1 FROM topics t WHERE t.type = v.type AND t.name = v.name);

INSERT INTO blueprints (name, duration_sec, sections, passing_grade) VALUES (
    'SKD Umum 2026', 6000,
    '[{"section":"TWK","count":30},{"section":"TIU","count":35},{"section":"TKP","count":45}]',
    '{"TWK":65,"TIU":80,"TKP":166}'
);
INSERT INTO exam_packages (blueprint_id, name)
SELECT id, 'Try-out SKD #1' FROM blueprints WHERE name = 'SKD Umum 2026';

WITH s(section, n, offset_pos) AS (
    VALUES ('TWK', 30, 0), ('TIU', 35, 30), ('TKP', 45, 65)
), q AS (
    INSERT INTO questions (topic_id, body, explanation, status)
    SELECT t.id, jsonb_build_object('text', s.section || ' soal ' || g),
           jsonb_build_object('text', CASE WHEN s.section = 'TKP'
               THEN 'Contoh pembahasan: opsi A paling menunjukkan sikap pelayanan publik, jadi bernilai 5.'
               ELSE 'Contoh pembahasan: jawaban yang benar adalah opsi A.' END),
           'published'
    FROM s JOIN topics t ON t.type = s.section
        AND t.name IN ('Nasionalisme', 'Numerik', 'Pelayanan Publik'), generate_series(1, s.n) g
    RETURNING id, topic_id
), numbered AS (
    SELECT q.id, s.section, s.offset_pos + row_number() OVER (PARTITION BY s.section ORDER BY q.id) AS position
    FROM q JOIN topics t ON t.id = q.topic_id JOIN s ON s.section = t.type
)
INSERT INTO package_questions (package_id, question_id, section, position)
SELECT p.id, numbered.id, section, position
FROM numbered, exam_packages p WHERE p.name = 'Try-out SKD #1';

-- TWK/TIU: option A is the key (weight 5). TKP: weights 5..1 for A..E.
INSERT INTO question_options (question_id, label, body, weight)
SELECT pq.question_id, chr(64 + i), jsonb_build_object('text', 'Opsi ' || chr(64 + i)),
       CASE WHEN pq.section = 'TKP' THEN 6 - i WHEN i = 1 THEN 5 ELSE 0 END
FROM package_questions pq, generate_series(1, 5) i
ORDER BY pq.question_id, i;
