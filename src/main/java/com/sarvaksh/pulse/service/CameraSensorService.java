package com.sarvaksh.pulse.service;

import com.sarvaksh.pulse.model.CameraSensor;
import com.sarvaksh.pulse.repository.CameraSensorRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class CameraSensorService {

    private final CameraSensorRepository cameraSensorRepository;
    private final AlertEngine alertEngine;

    public void ingest(CameraSensor sensor) {
        cameraSensorRepository.save(sensor);
        alertEngine.evaluateCameraSensor(sensor);
    }

    public CameraSensor getLatestByCamera(String cameraId) {
        return cameraSensorRepository.findTopByCameraIdOrderByTimestampDesc(cameraId);
    }

    public List<CameraSensor> getHistoryByCamera(String cameraId) {
        return cameraSensorRepository.findByCameraId(cameraId);
    }

    public List<CameraSensor> getByZone(String zone) {
        return cameraSensorRepository.findByZone(zone);
    }
}