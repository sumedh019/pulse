package com.sarvaksh.pulse.repository;

import com.sarvaksh.pulse.model.GenericSensorReading;
import org.springframework.data.mongodb.repository.Aggregation;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface GenericSensorRepository extends MongoRepository<GenericSensorReading, String> {

    List<GenericSensorReading> findByDeviceId(String deviceId);

    Optional<GenericSensorReading> findTopByDeviceIdOrderByTimestampDesc(String deviceId);

    List<GenericSensorReading> findBySensorType(String sensorType);

    Optional<GenericSensorReading> findTopBySensorTypeOrderByTimestampDesc(String sensorType);

    /**
     * Returns the single latest reading per deviceId across all devices.
     * Uses MongoDB aggregation: sort by timestamp desc, group by deviceId, take first.
     */
    @Aggregation(pipeline = {
            "{ $sort: { timestamp: -1 } }",
            "{ $group: { _id: '$deviceId', doc: { $first: '$$ROOT' } } }",
            "{ $replaceRoot: { newRoot: '$doc' } }"
    })
    List<GenericSensorReading> findLatestPerDevice();
}

