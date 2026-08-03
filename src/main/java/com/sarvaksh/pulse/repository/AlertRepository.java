package com.sarvaksh.pulse.repository;

import com.sarvaksh.pulse.model.Alert;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface AlertRepository extends MongoRepository<Alert, String> {

    List<Alert> findByAcknowledgedFalse();
    List<Alert> findBySeverity(String severity);
    List<Alert> findByDeviceId(String deviceId);
    List<Alert> findByAcknowledgedFalseOrderByTimestampDesc();
}