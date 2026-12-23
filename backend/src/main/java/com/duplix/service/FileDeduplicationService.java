package com.duplix.service;

import com.duplix.dto.FileResponse;
import com.duplix.exception.FileNotFoundException;
import com.duplix.model.StoredFile;
import com.duplix.repository.StoredFileRepository;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;

@Service
public class FileDeduplicationService {
    private final StoredFileRepository repository;
    private final FileStorageService storage;

    public FileDeduplicationService(StoredFileRepository repository, FileStorageService storage) {
        this.repository = repository;
        this.storage = storage;
    }

    @Transactional
    public FileResponse ingest(MultipartFile upload) {
        if (upload == null || upload.isEmpty()) {
            throw new IllegalArgumentException("Uploaded file must not be empty");
        }

        FileStorageService.StagedFile staged = storage.stage(upload);
        try {
            var existing = repository.findBySha256(staged.sha256());
            if (existing.isPresent()) {
                if (storage.exists(existing.get().getStorageKey())) {
                    storage.discard(staged);
                } else {
                    // Repair a missing blob from the freshly staged identical upload.
                    storage.publish(staged);
                }
                return FileResponse.from(existing.get(), true);
            }

            String filename = safeFilename(upload.getOriginalFilename());
            String mediaType = normalizeMediaType(upload.getContentType());
            String storageKey = staged.sha256();
            storage.publish(staged);

            int inserted = repository.insertIfAbsent(staged.sha256(), filename, mediaType,
                staged.sizeBytes(), storageKey);

            StoredFile stored = repository.findBySha256(staged.sha256())
                .orElseThrow(() -> new IllegalStateException("Stored file metadata was not created"));
            return FileResponse.from(stored, inserted == 0);
        } catch (RuntimeException e) {
            storage.discard(staged);
            throw e;
        }
    }

    @Transactional(readOnly = true)
    public StoredFile get(Long id) {
        return repository.findById(id).orElseThrow(() -> new FileNotFoundException(id));
    }

    @Transactional(readOnly = true)
    public Page<FileResponse> list(Pageable pageable) {
        int pageNumber = Math.max(0, pageable.getPageNumber());
        int pageSize = Math.max(1, Math.min(pageable.getPageSize(), 100));
        Pageable bounded = PageRequest.of(pageNumber, pageSize, pageable.getSort());
        return repository.findAllByOrderByCreatedAtDesc(bounded)
            .map(file -> FileResponse.from(file, false));
    }

    public Path contentPath(StoredFile file) {
        return storage.pathFor(file.getStorageKey());
    }

    private String safeFilename(String original) {
        String value = original == null ? "upload.bin" : original.replace('\\', '/');
        value = value.substring(value.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}]", "_").trim();
        if (value.isBlank()) value = "upload.bin";
        return value.length() > 255 ? value.substring(value.length() - 255) : value;
    }

    private String normalizeMediaType(String value) {
        if (value == null || value.isBlank()) return "application/octet-stream";
        return value.length() > 160 ? "application/octet-stream" : value;
    }
}
