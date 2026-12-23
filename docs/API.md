# API

Base path: `/api/v1/files`.

## Upload a file

`POST /files`

Content type: `multipart/form-data`

Required field: `file`

New content returns `201 Created` with `X-Duplicate: false`.
Previously stored content returns `200 OK` with `X-Duplicate: true`.

The JSON response contains:

- `id`: metadata record ID.
- `filename`: filename recorded on the first successful upload.
- `mediaType`: supplied content type, or `application/octet-stream`.
- `sizeBytes`: file size.
- `sha256`: content digest.
- `createdAt`: record creation timestamp.
- `duplicate`: whether this request matched existing content.

## Read metadata

`GET /files/{id}` returns one metadata record or `404 Not Found`.

## List metadata

`GET /files?page=0&size=20` returns a page of records. The default page size
is 20 and the maximum is 100.

## Download content

`GET /files/{id}/content` streams the stored file as an attachment.

## Error responses

- `400 Bad Request`: empty upload or invalid request.
- `404 Not Found`: unknown file ID.
- `413 Payload Too Large`: upload exceeds the configured size limit.
- `500 Internal Server Error`: storage failure or unexpected server error.
