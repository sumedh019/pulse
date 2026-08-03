package com.sarvaksh.pulse.repository;

import com.sarvaksh.pulse.model.CameraSensor;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CameraSensorRepository extends MongoRepository<CameraSensor, String> {

    List<CameraSensor> findByCameraId(String cameraId);
    CameraSensor findTopByCameraIdOrderByTimestampDesc(String cameraId);
    List<CameraSensor> findByZone(String zone);
}