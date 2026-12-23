# DUPLIX

DUPLIX is a Java service that stores uploaded files by content rather than by filename. It calculates a SHA-256 digest while streaming each upload to a staging file. Files with the same digest share one stored object and one database record.

The project focuses on content hashing, duplicate detection, bounded-memory file handling, and concurrent uploads.

## Stack

- Java 21
- Spring Boot 4.2.1
- Spring Data JPA and Hibernate
- PostgreSQL 17
- Flyway
- Maven
- JUnit 5 and Testcontainers
- SpringDoc OpenAPI and Swagger UI

## Repository layout

```text
DUPLIX/
|-- backend/
|   |-- .dockerignore
|   |-- .env.example
|   |-- Dockerfile
|   |-- compose.yaml
|   |-- pom.xml
|   `-- src/
|       |-- main/
|       |   |-- java/com/duplix/
|       |   `-- resources/
|       `-- test/
|           `-- java/com/duplix/
|-- docs/
|   |-- images/
|   |   |-- swagger-api.png
|   |   |-- file-upload.png
|   |   |-- deduplication.png
|   |   `-- test-results.png
|   |-- API.md
|   |-- ARCHITECTURE.md
|   |-- CODE_REVIEW.md
|   `-- DESIGN_DECISIONS.md
|-- .github/workflows/ci.yml
|-- .editorconfig
|-- .gitignore
|-- LICENSE
`-- README.md
```

## Run locally

Requirements: JDK 21, Maven 3.9 or later, and Docker with the Compose plugin.

From the repository root, create your local environment file:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and replace `CHANGE_ME_LOCAL_ONLY` with a local development password. Do not commit `backend/.env`.

Start PostgreSQL from `backend`:

```bash
cd backend
docker compose up -d postgres
```

The Compose `.env` file supplies the database container credentials. The Spring Boot process started directly by Maven does not automatically load `.env`, so set the same password in your shell before starting the API.

PowerShell:

```powershell
$env:DB_PASSWORD = "your-local-password"
mvn spring-boot:run
```

Bash:

```bash
export DB_PASSWORD="your-local-password"
mvn spring-boot:run
```

The API listens on `http://localhost:8080` by default.

- Swagger UI: `http://localhost:8080/swagger-ui/index.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`

The Compose database port is bound to localhost only. Set `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `SERVER_PORT`, `STORAGE_ROOT`, and `MAX_UPLOAD_BYTES` in the environment for other configurations.

## API

Base path: `/api/v1/files`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/files` | Upload a file as multipart field `file` |
| GET | `/api/v1/files/{id}` | Get stored-file metadata |
| GET | `/api/v1/files` | List metadata, with pagination |
| GET | `/api/v1/files/{id}/content` | Download stored content |

### Upload

```bash
curl -X POST http://localhost:8080/api/v1/files -F "file=@./sample.pdf"
```

A new content hash returns `201 Created` and `X-Duplicate: false`.

If the same bytes have already been stored, the service returns the existing metadata with `200 OK` and `X-Duplicate: true`. The original stored filename is retained for duplicate uploads.

The response includes the SHA-256 digest, byte size, media type, record ID, creation time, and duplicate flag.

### List

```bash
curl "http://localhost:8080/api/v1/files?page=0&size=20"
```

The default page size is 20 and the maximum is 100.

### Download

```bash
curl -OJ http://localhost:8080/api/v1/files/1/content
```

## How deduplication works

1. The upload is copied to a temporary staging file in fixed-size chunks.
2. SHA-256 is updated as each chunk is read; the whole file is not loaded into memory.
3. The digest determines the storage path.
4. If metadata for the digest already exists, the staging file is discarded and the existing record is returned.
5. Otherwise, the staged file is moved to the content-addressed storage path.
6. PostgreSQL inserts metadata with `ON CONFLICT DO NOTHING`. Concurrent requests therefore converge on one metadata record.
7. If metadata exists but its blob is missing, a duplicate upload restores the blob from its newly staged copy.

Blob publication is synchronized within one application instance. The database unique constraint is the final duplicate guard. Multiple application instances sharing a database and filesystem require coordinated storage publication or a shared object-storage implementation.

A SHA-256 digest is used as the content identity; this is practical for this project but does not constitute a formal proof that two byte sequences can never collide.

## Screenshots

### Swagger API documentation

![Swagger API documentation](docs/images/swagger-api.png)

### File upload

![Successful file upload](docs/images/file-upload.png)

### Duplicate detection

![Duplicate file detection](docs/images/deduplication.png)

### Integration test results

![Maven integration test results](docs/images/test-results.png)

## Tests

Run from `backend`:

```bash
mvn clean verify
```

The integration suite uses Testcontainers and requires Docker. It covers new uploads, duplicate uploads, distinct content, download integrity, empty uploads, metadata lookup, listing, unknown IDs, concurrent identical uploads, and recovery when a metadata record exists but its content blob is missing.

Latest recorded test results:

- Tests run: 10
- Failures: 0
- Errors: 0
- Skipped: 0
- Build: SUCCESS

## Security and current limitations

- The sample environment file is a template. Replace its placeholder locally and never commit a real `.env` file or production credentials.
- The Compose PostgreSQL port is bound to `127.0.0.1`.
- The API has no authentication, authorization, tenant isolation, or per-user quota enforcement. Do not expose it to untrusted users as-is.
- Storage is local filesystem storage. Multi-instance deployments need shared storage and coordinated publication.
- A database failure after a blob is moved can leave an unreferenced blob. A reconciliation/garbage-collection job is not included.
- SHA-256 is the only digest algorithm.
- The service does not scan uploads for malware or inspect file contents.
- Deleting metadata or blobs is not exposed through the API.
- Load tests and failure-injection tests remain outstanding.

Before public deployment, add access control, quotas, storage lifecycle handling, transport security, and operational monitoring.

## License

MIT. See [LICENSE](LICENSE).