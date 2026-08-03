package com.sarvaksh.pulse.repository;

import com.sarvaksh.pulse.model.Telemetry;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;
import java.time.Instant;
import java.util.List;

@Repository
public interface TelemetryRepository extends MongoRepository<Telemetry, String> {

    List<Telemetry> findByDeviceId(String deviceId);
    List<Telemetry> findByDeviceIdAndTimestampBetween(
            String deviceId, Instant from, Instant to);
    Telemetry findTopByDeviceIdOrderByTimestampDesc(String deviceId);
}