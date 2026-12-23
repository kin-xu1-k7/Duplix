package com.duplix.integration;

import com.duplix.repository.StoredFileRepository;
import com.duplix.service.FileStorageService;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.mock.web.MockMultipartFile;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class FileDeduplicationApiIntegrationTest {

    @Container
    static final PostgreSQLContainer<?> POSTGRES =
            new PostgreSQLContainer<>("postgres:17-alpine")
                    .withDatabaseName("duplix_test")
                    .withUsername("duplix")
                    .withPassword("duplix_test_password");

    @DynamicPropertySource
    static void databaseProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired StoredFileRepository repository;
    @Autowired FileStorageService storage;

    @BeforeEach
    void cleanDatabase() {
        repository.deleteAll();
    }

    @Test
    void uploadCreatesFileAndReturnsCreated() throws Exception {
        MvcResult result = upload("first-file.txt", "text/plain", "duplix first upload".getBytes(StandardCharsets.UTF_8));
        assertEquals(201, result.getResponse().getStatus());
        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        assertNotNull(body.get("id"));
        assertEquals("first-file.txt", body.get("filename").asText());
        assertFalse(body.get("duplicate").asBoolean());
        assertEquals(1, repository.count());
    }

    @Test
    void identicalUploadReturnsExistingRecordAsDuplicate() throws Exception {
        byte[] content = "same content for deduplication".getBytes(StandardCharsets.UTF_8);
        MvcResult first = upload("original.txt", "text/plain", content);
        MvcResult second = upload("copy.txt", "text/plain", content);
        JsonNode firstBody = objectMapper.readTree(first.getResponse().getContentAsString());
        JsonNode secondBody = objectMapper.readTree(second.getResponse().getContentAsString());
        assertEquals(201, first.getResponse().getStatus());
        assertEquals(200, second.getResponse().getStatus());
        assertEquals(firstBody.get("id").asLong(), secondBody.get("id").asLong());
        assertTrue(secondBody.get("duplicate").asBoolean());
        assertEquals(1, repository.count());
    }

    @Test
    void distinctContentCreatesDistinctRecords() throws Exception {
        upload("one.txt", "text/plain", "first distinct payload".getBytes(StandardCharsets.UTF_8));
        upload("two.txt", "text/plain", "second distinct payload".getBytes(StandardCharsets.UTF_8));
        assertEquals(2, repository.count());
    }

    @Test
    void emptyUploadIsRejected() throws Exception {
        MockMultipartFile empty = new MockMultipartFile("file", "empty.txt", "text/plain", new byte[0]);
        mockMvc.perform(multipart("/api/v1/files").file(empty))
                .andExpect(status().isBadRequest());
        assertEquals(0, repository.count());
    }

    @Test
    void duplicateUploadRepairsMissingBlob() throws Exception {
        byte[] content = "repair missing blob".getBytes(StandardCharsets.UTF_8);
        MvcResult first = upload("repair.txt", "text/plain", content);
        JsonNode body = objectMapper.readTree(first.getResponse().getContentAsString());
        var record = repository.findById(body.get("id").asLong()).orElseThrow();
        java.nio.file.Files.delete(storage.pathFor(record.getStorageKey()));

        MvcResult duplicate = upload("repair-copy.txt", "text/plain", content);
        assertEquals(200, duplicate.getResponse().getStatus());
        assertTrue(java.nio.file.Files.isRegularFile(storage.pathFor(record.getStorageKey())));
        assertArrayEquals(content, java.nio.file.Files.readAllBytes(storage.pathFor(record.getStorageKey())));
    }

    @Test
    void getReturnsStoredFileMetadata() throws Exception {
        MvcResult uploaded = upload("metadata.txt", "text/plain", "metadata content".getBytes(StandardCharsets.UTF_8));
        long id = objectMapper.readTree(uploaded.getResponse().getContentAsString()).get("id").asLong();
        mockMvc.perform(get("/api/v1/files/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.filename").value("metadata.txt"));
    }

    @Test
    void listReturnsUploadedFiles() throws Exception {
        upload("list-one.txt", "text/plain", "list one".getBytes(StandardCharsets.UTF_8));
        upload("list-two.txt", "text/plain", "list two".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(get("/api/v1/files"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2));
    }

    @Test
    void downloadReturnsOriginalBytes() throws Exception {
        byte[] content = "download payload".getBytes(StandardCharsets.UTF_8);
        MvcResult uploaded = upload("download.txt", "text/plain", content);
        long id = objectMapper.readTree(uploaded.getResponse().getContentAsString()).get("id").asLong();
        MvcResult downloaded = mockMvc.perform(get("/api/v1/files/{id}/content", id))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.containsString("download.txt")))
                .andReturn();
        assertArrayEquals(content, downloaded.getResponse().getContentAsByteArray());
    }

    @Test
    void unknownFileIdReturnsNotFound() throws Exception {
        mockMvc.perform(get("/api/v1/files/{id}", 999999L))
                .andExpect(status().isNotFound());
    }

    @Test
    void concurrentIdenticalUploadsCreateOnlyOneRecord() throws Exception {
        byte[] content = "concurrent identical payload".getBytes(StandardCharsets.UTF_8);
        int workers = 8;
        ExecutorService executor = Executors.newFixedThreadPool(workers);
        CountDownLatch ready = new CountDownLatch(workers);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> futures = new ArrayList<>();
        try {
            for (int i = 0; i < workers; i++) {
                final int index = i;
                futures.add(executor.submit(() -> {
                    ready.countDown();
                    start.await();
                    MvcResult result = upload("parallel-" + index + ".txt", "text/plain", content);
                    int statusCode = result.getResponse().getStatus();
                    if (statusCode != 200 && statusCode != 201) {
                        throw new AssertionError("Unexpected response status: " + statusCode
                                + "\nResponse body: " + result.getResponse().getContentAsString());
                    }
                    return statusCode;
                }));
            }
            ready.await();
            start.countDown();
            for (Future<Integer> future : futures) {
                int statusCode = future.get();
                assertTrue(statusCode == 200 || statusCode == 201);
            }
        } finally {
            executor.shutdownNow();
        }
        assertEquals(1, repository.count());
    }

    private MvcResult upload(String filename, String contentType, byte[] content) throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", filename, contentType, content);
        return mockMvc.perform(multipart("/api/v1/files").file(file))
                .andReturn();
    }
}
