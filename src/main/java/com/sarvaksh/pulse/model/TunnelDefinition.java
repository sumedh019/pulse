package com.sarvaksh.pulse.model;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Document(collection = "tunnel_definitions")
public class TunnelDefinition {

    @Id
    private String id;

    @NotBlank(message = "fromZoneId must not be blank")
    private String fromZoneId;

    @NotBlank(message = "toZoneId must not be blank")
    private String toZoneId;
}