-- Только для изолированной учебной БД Docker.
CREATE ROLE detection_migrator LOGIN PASSWORD 'demo_migrate';
CREATE ROLE detection_app LOGIN PASSWORD 'demo_app';
ALTER DATABASE detection OWNER TO detection_migrator;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO detection_app;
ALTER DEFAULT PRIVILEGES FOR ROLE detection_migrator IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO detection_app;
ALTER DEFAULT PRIVILEGES FOR ROLE detection_migrator IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO detection_app;
