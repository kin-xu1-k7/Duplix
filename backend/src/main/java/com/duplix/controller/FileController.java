
package com.duplix.controller;

import com.duplix.dto.FileResponse;
import com.duplix.model.StoredFile;
import com.duplix.service.FileDeduplicationService;
import jakarta.validation.constraints.Positive;
import org.springframework.core.io.FileSystemResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/files")
public class FileController {

    private final FileDeduplicationService files;

    public FileController(FileDeduplicationService files) {
        this.files = files;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<FileResponse> upload(
            @RequestPart("file") MultipartFile file) {

        FileResponse result = files.ingest(file);

        return ResponseEntity
                .status(result.duplicate() ? HttpStatus.OK : HttpStatus.CREATED)
                .header("X-Duplicate", Boolean.toString(result.duplicate()))
                .body(result);
    }

    @GetMapping("/{id}")
    public FileResponse get(
            @PathVariable("id") @Positive Long id) {

        StoredFile file = files.get(id);
        return FileResponse.from(file, false);
    }

    @GetMapping
    public Page<FileResponse> list(
            @PageableDefault(
                    size = 20,
                    sort = "createdAt",
                    direction = Sort.Direction.DESC
            ) Pageable pageable) {

        return files.list(pageable);
    }

    @GetMapping("/{id}/content")
    public ResponseEntity<FileSystemResource> download(
            @PathVariable("id") @Positive Long id) {

        StoredFile file = files.get(id);
        FileSystemResource resource =
                new FileSystemResource(files.contentPath(file));

        MediaType mediaType;

        try {
            mediaType = MediaType.parseMediaType(file.getMediaType());
        } catch (IllegalArgumentException | NullPointerException e) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .contentLength(file.getSizeBytes())
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment()
                                .filename(file.getOriginalFilename())
                                .build()
                                .toString()
                )
                .body(resource);
    }
}
