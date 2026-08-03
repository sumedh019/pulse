package com.sarvaksh.pulse.repository;

import com.sarvaksh.pulse.model.ZoneEvent;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ZoneEventRepository extends MongoRepository<ZoneEvent, String> {
    List<ZoneEvent> findByZone(String zone);
    ZoneEvent findTopByDeviceIdOrderByTimestampDesc(String deviceId);
    List<ZoneEvent> findAllByOrderByTimestampDesc();
}