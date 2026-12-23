# Design decisions

## SHA-256 content identity

The service hashes the bytes of each upload. Filenames and media types do not
affect duplicate detection: two files with identical bytes map to the same
digest.

## Streaming upload processing

The file is read in 64 KiB chunks and written to a staging file while the
digest is updated. This keeps heap usage independent of the full file size.

## Content-addressed storage

The digest determines the blob path. User-provided filenames are stored as
metadata and are not used as filesystem paths.

## PostgreSQL unique constraint

A unique constraint on the digest is the final guard against duplicate
metadata under concurrent uploads. The insert uses `ON CONFLICT DO NOTHING`;
the request then reads the existing record.

## Local filesystem for the first implementation

Local storage keeps the project runnable without an external object-storage
account. It also means multiple instances need a shared storage layer before
they can safely operate on the same metadata database.

## No delete endpoint

The current API does not delete stored content. A future delete operation
needs reference counting or an ownership model so one caller cannot remove a
blob still needed by another record.
