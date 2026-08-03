package com.sarvaksh.pulse.repository;

import com.sarvaksh.pulse.model.AlertThreshold;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AlertThresholdRepository extends MongoRepository<AlertThreshold, String> {
    List<AlertThreshold> findBySensorType(String sensorType);
}