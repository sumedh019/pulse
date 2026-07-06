package com.sarvaksh.pulse.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;

@Data
@Document(collection = "camera_sensors")
public class CameraSensor {

    @Id
    private String id;
    private String cameraId;
    private String zone;
    private Instant timestamp;


    private Double temperature;
    private Double humidity;
    private Double coLevel;       // CO in ppm
    private Double ch4Level;      // CH4 in %
}