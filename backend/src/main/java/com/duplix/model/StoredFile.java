package com.duplix.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "stored_files")
public class StoredFile {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 64, unique = true)
    private String sha256;
    @Column(name = "original_filename", nullable = false, length = 255)
    private String originalFilename;
    @Column(name = "media_type", length = 160)
    private String mediaType;
    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;
    @Column(name = "storage_key", nullable = false, length = 80, unique = true)
    private String storageKey;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected StoredFile() {}

    public StoredFile(String sha256, String originalFilename, String mediaType,
                      long sizeBytes, String storageKey) {
        this.sha256 = sha256;
        this.originalFilename = originalFilename;
        this.mediaType = mediaType;
        this.sizeBytes = sizeBytes;
        this.storageKey = storageKey;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getSha256() { return sha256; }
    public String getOriginalFilename() { return originalFilename; }
    public String getMediaType() { return mediaType; }
    public long getSizeBytes() { return sizeBytes; }
    public String getStorageKey() { return storageKey; }
    public Instant getCreatedAt() { return createdAt; }
}
