-- Apenas para teste local. Troque ou remova esta conta antes de publicar o sistema.
INSERT INTO person (name, email)
VALUES ('Demo User', 'demo@smct.local')
ON CONFLICT DO NOTHING;

INSERT INTO "user" (person_id, password)
SELECT
  person.id,
  '$2b$10$13chgpF.fZBRqIQCp2KUZ.W1UA5Z72lJ.Nk6L8yWHhEbNHOVfb4wW'
FROM person
WHERE person.email = 'demo@smct.local'
ON CONFLICT (person_id) DO NOTHING;
