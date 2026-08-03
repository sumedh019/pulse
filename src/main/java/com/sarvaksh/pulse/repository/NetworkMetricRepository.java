package com.sarvaksh.pulse.repository;

import com.sarvaksh.pulse.model.NetworkMetric;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface NetworkMetricRepository extends MongoRepository<NetworkMetric, String> {

    List<NetworkMetric> findByDeviceId(String deviceId);
    NetworkMetric findTopByDeviceIdOrderByTimestampDesc(String deviceId);
}
