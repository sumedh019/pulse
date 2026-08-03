package com.sarvaksh.pulse.controller;

import com.sarvaksh.pulse.model.CameraDefinition;
import com.sarvaksh.pulse.model.TunnelDefinition;
import com.sarvaksh.pulse.model.ZoneDefinition;
import com.sarvaksh.pulse.repository.CameraDefinitionRepository;
import com.sarvaksh.pulse.repository.TunnelDefinitionRepository;
import com.sarvaksh.pulse.repository.ZoneDefinitionRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Validated
@RestController
@RequestMapping("/api/layout")
@RequiredArgsConstructor
public class LayoutController {

    private final ZoneDefinitionRepository   zoneRepo;
    private final TunnelDefinitionRepository tunnelRepo;
    private final CameraDefinitionRepository cameraRepo;

    // ── Zones ─────────────────────────────────────────────────

    @GetMapping("/zones")
    public List<ZoneDefinition> getAllZones() {
        return zoneRepo.findAll();
    }

    @PostMapping("/zones")
    public ZoneDefinition createZone(@Valid @RequestBody ZoneDefinition zone) {
        return zoneRepo.save(zone);
    }

    @PutMapping("/zones/{id}")
    public ResponseEntity<ZoneDefinition> updateZone(
            @PathVariable @NotBlank String id,
            @Valid @RequestBody ZoneDefinition zone) {
        return zoneRepo.findById(id).map(existing -> {
            existing.setName(zone.getName());
            existing.setX(zone.getX());
            existing.setY(zone.getY());
            return ResponseEntity.ok(zoneRepo.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/zones/{id}")
    public ResponseEntity<Void> deleteZone(@PathVariable @NotBlank String id) {
        if (!zoneRepo.existsById(id)) return ResponseEntity.notFound().build();
        tunnelRepo.findByFromZoneIdOrToZoneId(id, id).forEach(t -> tunnelRepo.deleteById(t.getId()));
        cameraRepo.findByZoneId(id).forEach(c -> cameraRepo.deleteById(c.getId()));
        zoneRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // ── Tunnels ───────────────────────────────────────────────

    @GetMapping("/tunnels")
    public List<TunnelDefinition> getAllTunnels() {
        return tunnelRepo.findAll();
    }

    @PostMapping("/tunnels")
    public TunnelDefinition createTunnel(@Valid @RequestBody TunnelDefinition tunnel) {
        return tunnelRepo.save(tunnel);
    }

    @DeleteMapping("/tunnels/{id}")
    public ResponseEntity<Void> deleteTunnel(@PathVariable @NotBlank String id) {
        if (!tunnelRepo.existsById(id)) return ResponseEntity.notFound().build();
        tunnelRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // ── Cameras ───────────────────────────────────────────────

    @GetMapping("/cameras")
    public List<CameraDefinition> getAllCameras() {
        return cameraRepo.findAll();
    }

    @PostMapping("/cameras")
    public CameraDefinition createCamera(@Valid @RequestBody CameraDefinition camera) {
        return cameraRepo.save(camera);
    }

    @PutMapping("/cameras/{id}")
    public ResponseEntity<CameraDefinition> updateCamera(
            @PathVariable @NotBlank String id,
            @Valid @RequestBody CameraDefinition camera) {
        return cameraRepo.findById(id).map(existing -> {
            existing.setZoneId(camera.getZoneId());
            existing.setDeviceId(camera.getDeviceId());
            existing.setUdpPort(camera.getUdpPort());
            existing.setX(camera.getX());
            existing.setY(camera.getY());
            return ResponseEntity.ok(cameraRepo.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/cameras/{id}")
    public ResponseEntity<Void> deleteCamera(@PathVariable @NotBlank String id) {
        if (!cameraRepo.existsById(id)) return ResponseEntity.notFound().build();
        cameraRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}