# DUPLIX

DUPLIX is a file-storage service that stores uploaded files by content rather than by filename. It calculates a SHA-256 digest while streaming each upload to a staging file. Files with the same digest share one stored object and one database record.

The project focuses on content hashing, duplicate detection, bounded-memory file handling, concurrent uploads, and database consistency. An interactive frontend provides access to file uploads, stored records, and API documentation.

## Frontend preview

### Dashboard

![DUPLIX dashboard](docs/images/dashboard.png)

### How it works

![DUPLIX deduplication workflow](docs/images/how-it-works.png)

### Upload interface

![DUPLIX upload interface](docs/images/upload-interface.png)

### File vault

![DUPLIX file vault](docs/images/vault.png)

### API documentation

![DUPLIX API documentation](docs/images/api-doc.png)

<details>
<summary>Upload and duplicate detection screenshots</summary>

### New file upload

![Successful file upload](docs/images/test-01.png)

### Additional upload

![Additional file upload](docs/images/test-02.png)

### Duplicate detection

![Duplicate file detection](docs/images/test-03.png)

</details>

---

## Stack

| Technology | Purpose |
|---|---|
| Java 21 | Application language |
| Spring Boot 4.2.1 | REST API |
| Spring Data JPA and Hibernate | Persistence |
| PostgreSQL 17 | Database |
| Flyway | Database migrations |
| Maven | Build and dependency management |
| JUnit 5 and Testcontainers | Integration testing |
| SpringDoc OpenAPI | API documentation |
| Swagger UI | API exploration |
| Docker Compose | Local database environment |
| React | Frontend |
| TypeScript | Frontend type safety |
| Vite | Frontend tooling |
| Tailwind CSS | Frontend styling |

## Architecture

```text
                        React Frontend
                              |
                              v
                         Spring Boot
                              |
                              v
                         File Upload
                              |
                              v
                      Staging File
                              |
                              v
                   Streaming SHA-256 Hashing
                              |
                              v
                     Digest Lookup
                       /         \
                      v           v
                New Content   Existing Content
                      |           |
                      v           v
                Publish Blob  Discard Staging File
                      |           |
                      v           v
                Insert Record  Return Existing Record
                      |
                      v
                  PostgreSQL
```

DUPLIX separates physical file storage from database metadata. PostgreSQL stores the file identifier, original filename, media type, byte size, SHA-256 digest, and creation time. The filesystem stores the actual file content.

## Repository layout

```text
DUPLIX/
├── backend/
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   ├── compose.yaml
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/duplix/
│       │   └── resources/
│       └── test/
│           └── java/com/duplix/
├── docs/
│   ├── images/
│   ├── API.md
│   ├── ARCHITECTURE.md
│   ├── CODE_REVIEW.md
│   └── DESIGN_DECISIONS.md
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── .github/
│   └── workflows/ci.yml
├── .editorconfig
├── .gitignore
├── LICENSE
└── README.md
```

## Run locally

### Requirements

- JDK 21
- Maven 3.9 or later
- Docker with the Compose plugin
- Node.js and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/kin-xu1-k7/Duplix.git
cd Duplix
```

### 2. Configure the database

From the repository root, create your local environment file:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and replace `CHANGE_ME_LOCAL_ONLY` with a local development password. Do not commit `backend/.env`.

Start PostgreSQL from the `backend` directory:

```bash
cd backend
docker compose up -d postgres
```

The Compose `.env` file supplies the database container credentials. The Spring Boot process started directly by Maven does not automatically load `.env`, so set the same password in your shell before starting the API.

### 3. Start the backend

**PowerShell:**

```powershell
$env:DB_PASSWORD = "your-local-password"
mvn spring-boot:run
```

**Bash:**

```bash
export DB_PASSWORD="your-local-password"
mvn spring-boot:run
```

The API listens on `http://localhost:8080` by default.

Swagger UI:

```text
http://localhost:8080/swagger-ui/index.html
```

OpenAPI JSON:

```text
http://localhost:8080/v3/api-docs
```

The Compose database port is bound to localhost only. Set `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `SERVER_PORT`, `STORAGE_ROOT`, and `MAX_UPLOAD_BYTES` in the environment for other configurations.

For the frontend configuration used during local integration, start the backend on port `8081` instead.

**PowerShell:**

```powershell
$env:SERVER_PORT = "8081"
$env:DB_PASSWORD = "your-local-password"
mvn spring-boot:run
```

### 4. Start the frontend

Open another terminal from the repository root:

```bash
cd frontend
npm install
npm run dev
```

Open the application:

```text
http://localhost:3000
```

The Vite development server proxies API requests to the Spring Boot backend on port `8081`.

### 5. Validate the frontend

```bash
npm run lint
npm run build
```

The production build is generated in `frontend/dist/`.

## API

Base path: `/api/v1/files`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/files` | Upload a file as multipart field `file` |
| GET | `/api/v1/files/{id}` | Get stored-file metadata |
| GET | `/api/v1/files` | List metadata, with pagination |
| GET | `/api/v1/files/{id}/content` | Download stored content |

The following examples use the default backend port `8080`.

### Upload

```bash
curl -X POST http://localhost:8080/api/v1/files \
  -F "file=@./sample.pdf"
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

## Tests

Run from `backend`:

```bash
mvn clean verify
```

The integration suite uses Testcontainers and requires Docker. It covers:

- New uploads.
- Duplicate uploads.
- Distinct content.
- Download integrity.
- Empty uploads.
- Metadata lookup.
- File listing.
- Unknown IDs.
- Concurrent identical uploads.
- Recovery when a metadata record exists but its content blob is missing.

Latest recorded test results:

| Metric | Result |
|---|---:|
| Tests run | 10 |
| Failures | 0 |
| Errors | 0 |
| Skipped | 0 |
| Build | SUCCESS |

### Frontend verification

The following frontend checks were completed locally:

- TypeScript validation passed.
- Vite production build passed.
- Uploading new content returned `201 Created`.
- Uploading identical content returned `200 OK`.
- Duplicate uploads returned `X-Duplicate: true`.
- The file vault displayed stored PostgreSQL records.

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

## Additional documentation

- [API documentation](docs/API.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Code review](docs/CODE_REVIEW.md)
- [Design decisions](docs/DESIGN_DECISIONS.md)

## License

MIT. See [LICENSE](LICENSE).
