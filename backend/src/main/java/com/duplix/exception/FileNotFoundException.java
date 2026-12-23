package com.duplix.exception;

public class FileNotFoundException extends RuntimeException {
    public FileNotFoundException(Long id) {
        super("File record " + id + " was not found");
    }
}
