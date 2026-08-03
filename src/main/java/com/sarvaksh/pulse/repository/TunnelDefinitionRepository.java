package com.sarvaksh.pulse.repository;

import com.sarvaksh.pulse.model.TunnelDefinition;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface TunnelDefinitionRepository extends MongoRepository<TunnelDefinition, String> {
    List<TunnelDefinition> findByFromZoneIdOrToZoneId(String fromZoneId, String toZoneId);
}