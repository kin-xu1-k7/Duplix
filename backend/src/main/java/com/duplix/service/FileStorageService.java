package com.duplix.service;

import com.duplix.exception.StorageException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.nio.file.FileAlreadyExistsException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

@Component
public class FileStorageService {
    private final Path root;

    public FileStorageService(@Value("${app.storage.root}") String root) {
        this.root = Path.of(root).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.root.resolve(".staging"));
        } catch (IOException e) {
            throw new StorageException("Could not initialize file storage", e);
        }
    }

    public StagedFile stage(MultipartFile upload) {
        Path temporary = null;
        try {
            temporary = Files.createTempFile(root.resolve(".staging"), "upload-", ".part");
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            long size = 0;
            byte[] buffer = new byte[64 * 1024];
            try (InputStream input = upload.getInputStream();
                 OutputStream output = Files.newOutputStream(temporary, StandardOpenOption.TRUNCATE_EXISTING)) {
                int read;
                while ((read = input.read(buffer)) != -1) {
                    digest.update(buffer, 0, read);
                    output.write(buffer, 0, read);
                    size += read;
                }
            }
            return new StagedFile(temporary, HexFormat.of().formatHex(digest.digest()), size);
        } catch (IOException | NoSuchAlgorithmException e) {
            deleteQuietly(temporary);
            throw new StorageException("Could not read and hash the uploaded file", e);
        }
    }

    /** Serializes publication within this application instance to avoid same-blob move races. */
    public synchronized void publish(StagedFile staged) {
        Path destination = pathFor(staged.sha256());
        try {
            Files.createDirectories(destination.getParent());
            if (Files.isRegularFile(destination)) {
                deleteQuietly(staged.path());
                return;
            }
            try {
                Files.move(staged.path(), destination, StandardCopyOption.ATOMIC_MOVE);
            } catch (AtomicMoveNotSupportedException e) {
                if (Files.isRegularFile(destination)) {
                    deleteQuietly(staged.path());
                    return;
                }
                Files.move(staged.path(), destination);
            } catch (FileAlreadyExistsException e) {
                deleteQuietly(staged.path());
            }
        } catch (IOException e) {
            deleteQuietly(staged.path());
            throw new StorageException("Could not publish uploaded file", e);
        }
    }

    public Path pathFor(String sha256) {
        return root.resolve(sha256.substring(0, 2)).resolve(sha256 + ".blob");
    }

    public boolean exists(String sha256) {
        return Files.isRegularFile(pathFor(sha256));
    }

    public void discard(StagedFile staged) {
        deleteQuietly(staged.path());
    }

    private void deleteQuietly(Path path) {
        if (path == null) return;
        try {
            Files.deleteIfExists(path);
        } catch (IOException ignored) {
            // Best-effort cleanup of temporary files.
        }
    }

    public record StagedFile(Path path, String sha256, long sizeBytes) {}
}
