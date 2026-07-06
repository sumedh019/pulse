package com.sarvaksh.pulse.repository;

import com.sarvaksh.pulse.model.CameraDefinition;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface CameraDefinitionRepository extends MongoRepository<CameraDefinition, String> {
    List<CameraDefinition> findByZoneId(String zoneId);
}