
package com.duplix.repository;

import com.duplix.model.StoredFile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface StoredFileRepository extends JpaRepository<StoredFile, Long> {

    Optional<StoredFile> findBySha256(String sha256);

    @Modifying
    @Query(value = """
        INSERT INTO stored_files
            (sha256, original_filename, media_type, size_bytes, storage_key, created_at)
        VALUES
            (:sha256, :filename, :mediaType, :sizeBytes, :storageKey, now())
        ON CONFLICT DO NOTHING
        """, nativeQuery = true)
    int insertIfAbsent(
            @Param("sha256") String sha256,
            @Param("filename") String filename,
            @Param("mediaType") String mediaType,
            @Param("sizeBytes") long sizeBytes,
            @Param("storageKey") String storageKey
    );

    Page<StoredFile> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
