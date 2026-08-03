package com.sarvaksh.pulse.config;

import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoDatabase;
import com.mongodb.client.model.CreateCollectionOptions;
import com.mongodb.client.model.IndexOptions;
import com.mongodb.client.model.Indexes;
import com.mongodb.client.model.TimeSeriesGranularity;
import com.mongodb.client.model.TimeSeriesOptions;
import com.sarvaksh.pulse.model.AlertThreshold;
import com.sarvaksh.pulse.repository.AlertThresholdRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;

import java.util.List;
import java.util.concurrent.TimeUnit;

@Slf4j
@Configuration
@RequiredArgsConstructor
public class MongoConfig {

    private final MongoClient mongoClient;
    private final AlertThresholdRepository alertThresholdRepository;

    @Value("${pulse.data.retention-days:30}")
    private int retentionDays;

    @EventListener(ApplicationReadyEvent.class)
    public void initTimeSeriesCollections() {
        MongoDatabase db = mongoClient.getDatabase("pulse_db");

        createTimeSeriesIfAbsent(db, "telemetry",       "timestamp", TimeSeriesGranularity.SECONDS);
        createTimeSeriesIfAbsent(db, "network_metrics", "timestamp", TimeSeriesGranularity.SECONDS);
        createTimeSeriesIfAbsent(db, "zone_events",     "timestamp", TimeSeriesGranularity.SECONDS);
        createTimeSeriesIfAbsent(db, "camera_sensors",  "timestamp", TimeSeriesGranularity.SECONDS);
        createTimeSeriesIfAbsent(db, "generic_sensors", "timestamp", TimeSeriesGranularity.SECONDS);

        ensureTtlIndex(db, "alerts", "ts", retentionDays);

        seedDefaultThresholds();

        log.info("MongoDB collections initialized. Retention: {} days.", retentionDays);
    }

    private void createTimeSeriesIfAbsent(MongoDatabase db, String name,
                                          String timeField, TimeSeriesGranularity granularity) {
        boolean exists = false;
        for (String col : db.listCollectionNames()) {
            if (col.equals(name)) { exists = true; break; }
        }
        if (!exists) {
            db.createCollection(name, new CreateCollectionOptions()
                    .timeSeriesOptions(new TimeSeriesOptions(timeField)
                            .granularity(granularity)));
            log.info("Created time-series collection: {}", name);
        } else {
            log.debug("Collection already exists, skipping: {}", name);
        }
    }

    private void ensureTtlIndex(MongoDatabase db, String collection,
                                String fieldName, int days) {
        var col = db.getCollection(collection);
        String indexName = fieldName + "_ttl";
        boolean exists = false;
        for (var idx : col.listIndexes()) {
            if (indexName.equals(idx.getString("name"))) { exists = true; break; }
        }
        if (!exists) {
            col.createIndex(
                    Indexes.ascending(fieldName),
                    new IndexOptions()
                            .name(indexName)
                            .expireAfter((long) days * 24 * 60 * 60, TimeUnit.SECONDS)
            );
            log.info("Created TTL index on {}.{} ({}d)", collection, fieldName, days);
        } else {
            log.debug("TTL index already exists on {}.{}", collection, fieldName);
        }
    }

    private void seedDefaultThresholds() {
        if (alertThresholdRepository.count() > 0) {
            log.debug("Alert thresholds already seeded, skipping.");
            return;
        }

        List<AlertThreshold> defaults = List.of(

                // ── Wearable / Telemetry ──────────────────────────────────────
                threshold("TELEMETRY", "heartRate",   "LT",  40.0,  "CRITICAL", "Heart rate too low: {value} bpm"),
                threshold("TELEMETRY", "heartRate",   "GT",  120.0, "WARNING",  "Heart rate too high: {value} bpm"),
                threshold("TELEMETRY", "spo2",        "LT",  90.0,  "WARNING",  "SpO2 below threshold: {value}%"),
                threshold("TELEMETRY", "temperature", "GT",  39.5,  "WARNING",  "High body temperature: {value}°C"),
                threshold("TELEMETRY", "fallAlert",   "EQ",  1.0,   "CRITICAL", "Fall detected for device"),

                // ── Camera / Environmental ────────────────────────────────────
                threshold("CAMERA_SENSOR", "temperature", "GT", 40.0,  "WARNING",  "Zone temperature high: {value}°C"),
                threshold("CAMERA_SENSOR", "coLevel",     "GT", 50.0,  "CRITICAL", "CO level dangerous: {value} ppm"),
                threshold("CAMERA_SENSOR", "ch4Level",    "GT", 1.0,   "CRITICAL", "CH4 level dangerous: {value}%"),
                threshold("CAMERA_SENSOR", "humidity",    "GT", 90.0,  "WARNING",  "Humidity too high: {value}%")
        );

        alertThresholdRepository.saveAll(defaults);
        log.info("Seeded {} default alert thresholds.", defaults.size());
    }

    private AlertThreshold threshold(String sensorType, String fieldName,
                                     String operator, Double value,
                                     String severity, String message) {
        AlertThreshold t = new AlertThreshold();
        t.setSensorType(sensorType);
        t.setFieldName(fieldName);
        t.setOperator(operator);
        t.setThresholdValue(value);
        t.setSeverity(severity);
        t.setMessage(message);
        return t;
    }
}