# Architecture

The API is implemented with Spring MVC. Upload handling is split between the
controller, deduplication service, filesystem storage component, and JPA
repository.

## Upload path

1. `FileController` accepts a multipart upload.
2. `FileDeduplicationService` asks `FileStorageService` to stage the file.
3. `FileStorageService` reads fixed-size chunks, writes them to a temporary
   file, and updates a SHA-256 digest.
4. The service checks for an existing database record with that digest.
5. If found, it removes the staged copy and returns the existing record, or
   republishes the staged bytes if the metadata's blob is missing.
6. If not found, it publishes the staged file to a path derived from the digest.
7. The repository inserts metadata using `ON CONFLICT DO NOTHING`, so any uniqueness conflict is handled before the winning record is read.
8. The service reads the winning record and returns its metadata.

The storage path is split by the first two digest characters. The remaining
digest is used as the blob filename. The uploaded filename is metadata only;
it is never used to construct a filesystem path.

## Concurrent uploads

Two requests can both pass the initial metadata lookup. The database unique
constraint resolves the metadata race: only one insert succeeds and the other
request reads the winning row.

Blob publication is synchronized within a single `FileStorageService`
instance, preventing simultaneous same-process moves to the same destination.
This is not a distributed lock. Multiple application instances sharing a
storage root need coordinated publication or a shared object-storage design.

Storage publication occurs before the metadata insert. If the database
operation fails after publication, an unreferenced blob can remain; cleanup is
not currently implemented.

## Storage and memory

Uploads are streamed in 64 KiB chunks to a staging file. The application does
not keep the complete upload in heap memory. Spring's multipart configuration
sets a maximum request size through `MAX_UPLOAD_BYTES`.

## Package responsibilities

- `controller`: HTTP endpoints.
- `service`: upload orchestration and filesystem operations.
- `repository`: metadata persistence.
- `model`: JPA entity.
- `dto`: API response and error records.
- `exception`: HTTP error mapping.
