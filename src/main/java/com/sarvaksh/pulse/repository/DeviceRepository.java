package com.sarvaksh.pulse.repository;

import com.sarvaksh.pulse.model.Device;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface DeviceRepository extends MongoRepository<Device, String> {

    List<Device> findByStatus(String status);
    List<Device> findByCurrentZone(String zone);
}