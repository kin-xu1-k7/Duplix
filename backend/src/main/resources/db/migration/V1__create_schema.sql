CREATE TABLE stored_files (
    id BIGSERIAL PRIMARY KEY,
    sha256 VARCHAR(64) NOT NULL UNIQUE,
    original_filename VARCHAR(255) NOT NULL,
    media_type VARCHAR(160),
    size_bytes BIGINT NOT NULL CHECK (size_bytes >= 0),
    storage_key VARCHAR(80) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_stored_files_created_at ON stored_files(created_at DESC);
