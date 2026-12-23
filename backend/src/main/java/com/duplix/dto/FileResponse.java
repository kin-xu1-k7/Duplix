package com.duplix.dto;

import com.duplix.model.StoredFile;
import java.time.Instant;

public record FileResponse(Long id, String filename, String mediaType,
                           long sizeBytes, String sha256, Instant createdAt,
                           boolean duplicate) {
    public static FileResponse from(StoredFile file, boolean duplicate) {
        return new FileResponse(file.getId(), file.getOriginalFilename(),
            file.getMediaType(), file.getSizeBytes(), file.getSha256(),
            file.getCreatedAt(), duplicate);
    }
}
