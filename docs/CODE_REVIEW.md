# Code review notes

This document describes the implementation and the verification state of this
archive. Do not interpret a successful dependency scan command as a clean bill
of security health.

## Implemented

- Uploads are streamed in fixed 64 KiB chunks while SHA-256 is calculated.
- Blob paths are derived from the digest, not the supplied filename.
- PostgreSQL enforces uniqueness on both digest and storage key.
- Metadata insertion uses `ON CONFLICT DO NOTHING` to handle concurrent inserts.
- Blob publication is synchronized within one application instance.
- Duplicate uploads return the existing metadata record.
- A duplicate upload restores a missing blob when its metadata record remains.
- Upload size is configurable; empty uploads are rejected.
- Listing is paginated and page size is capped at 100.
- Download, metadata lookup, and paginated listing endpoints are present.
- Integration tests cover new, duplicate, distinct, empty, concurrent, download,
  metadata, listing, missing-record, and missing-blob-recovery behaviour.

## Dependency maintenance

- Spring Boot: 4.2.1 (Java 21; Spring Framework 7.1 generation).
- Spring Framework 7.1 and embedded Tomcat 11 are managed by the Spring Boot 4.2.1 dependency BOM.
- Springdoc OpenAPI: 3.2.1 for Spring Boot 4.2 compatibility; API-only module, no Swagger UI bundle.
- OWASP Dependency-Check is configured to fail at CVSS 7.0 or higher.

Spring Boot 4.2.1 uses the current Spring Framework 7.1 generation. A dependency
scanner can report false positives and feature-specific CVEs; review each
finding against the actual runtime path and dependency tree. This archive was
not rebuilt or rescanned in the authoring environment because Maven and network
access were unavailable. The migration therefore requires a fresh local CI run.

## Remaining work before public deployment

- Add authentication, authorization, tenant isolation, and per-user quotas.
- Add malware scanning and file-type policy for untrusted uploads.
- Use shared/object storage and coordinated publication for multiple instances.
- Add reconciliation for blobs written without a matching database row.
- Add failure-injection and load tests, including disk-full and storage outage cases.
- Add metrics, operational monitoring, transport security, and retention policy.

## Verification evidence

The supplied archive contains prior Maven Surefire output reporting 7 tests,
0 failures, 0 errors, and 0 skipped on the earlier source/dependency state.
That historical report does not verify the changes in this archive. A fresh
`mvn --batch-mode --no-transfer-progress clean verify` with Docker is required.
