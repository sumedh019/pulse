package com.sarvaksh.pulse.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Document(collection = "camera_definitions")
public class CameraDefinition {

    @Id
    private String id;

    @NotBlank(message = "zoneId must not be blank")
    private String zoneId;

    @NotNull(message = "udpPort is required")
    private Integer udpPort;

    @NotNull(message = "x coordinate is required")
    private Double x;

    @NotNull(message = "y coordinate is required")
    private Double y;

    @NotBlank(message = "deviceId must not be blank")
    private String deviceId;
}