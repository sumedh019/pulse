package com.sarvaksh.pulse.repository;

import com.sarvaksh.pulse.model.ZoneDefinition;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ZoneDefinitionRepository extends MongoRepository<ZoneDefinition, String> {}