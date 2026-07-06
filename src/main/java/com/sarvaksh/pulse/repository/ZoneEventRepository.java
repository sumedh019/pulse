package com.sarvaksh.pulse.repository;

import com.sarvaksh.pulse.model.ZoneEvent;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ZoneEventRepository extends MongoRepository<ZoneEvent, String> {

    List<ZoneEvent> findByDeviceId(String deviceId);
    List<ZoneEvent> findByZone(String zone);
    ZoneEvent findTopByDeviceIdOrderByTimestampDesc(String deviceId);
}