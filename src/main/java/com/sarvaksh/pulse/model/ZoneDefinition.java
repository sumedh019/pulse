package com.sarvaksh.pulse.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Document(collection = "zone_definitions")
public class ZoneDefinition {

    @Id
    private String id;

    @NotBlank(message = "Zone name must not be blank")
    private String name;

    @NotNull(message = "x coordinate is required")
    private Double x;

    @NotNull(message = "y coordinate is required")
    private Double y;
}