package com.duplix.exception;

import com.duplix.dto.ApiError;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import java.time.Instant;
import java.util.*;

@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(FileNotFoundException.class)
    ResponseEntity<ApiError> missing(FileNotFoundException e, HttpServletRequest request) {
        return make(HttpStatus.NOT_FOUND, e.getMessage(), request, Map.of());
    }

    @ExceptionHandler({IllegalArgumentException.class, MethodArgumentNotValidException.class})
    ResponseEntity<ApiError> invalid(Exception e, HttpServletRequest request) {
        return make(HttpStatus.BAD_REQUEST, e.getMessage(), request, Map.of());
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    ResponseEntity<ApiError> tooLarge(MaxUploadSizeExceededException e, HttpServletRequest request) {
        return make(HttpStatus.PAYLOAD_TOO_LARGE, "Uploaded file exceeds the configured size limit",
            request, Map.of());
    }

    @ExceptionHandler(StorageException.class)
    ResponseEntity<ApiError> storage(StorageException e, HttpServletRequest request) {
        return make(HttpStatus.INTERNAL_SERVER_ERROR, "File storage operation failed",
            request, Map.of());
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ApiError> unexpected(Exception e, HttpServletRequest request) {
        return make(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected error occurred",
            request, Map.of());
    }

    private ResponseEntity<ApiError> make(HttpStatus status, String message,
                                          HttpServletRequest request, Map<String, String> fields) {
        return ResponseEntity.status(status).body(new ApiError(Instant.now(), status.value(),
            status.getReasonPhrase(), message, request.getRequestURI(), fields));
    }
}
