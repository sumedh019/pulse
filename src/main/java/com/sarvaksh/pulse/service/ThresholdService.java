package com.sarvaksh.pulse.service;

import com.sarvaksh.pulse.model.AlertThreshold;
import com.sarvaksh.pulse.repository.AlertThresholdRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class ThresholdService {

    private final AlertThresholdRepository thresholdRepository;

    public List<AlertThreshold> getThresholds(String sensorType) {
        return thresholdRepository.findBySensorType(sensorType);
    }

    public List<AlertThreshold> getAllThresholds() {
        return thresholdRepository.findAll();
    }

    public AlertThreshold save(AlertThreshold threshold) {
        return thresholdRepository.save(threshold);
    }

    public void delete(String id) {
        thresholdRepository.deleteById(id);
    }

    /**
     * Evaluate a flat map of field→value against thresholds for a given sensorType.
     * Returns list of triggered thresholds.
     */
    public List<AlertThreshold> evaluate(String sensorType, Map<String, Object> fields) {
        return getThresholds(sensorType).stream()
                .filter(t -> matches(t, fields))
                .toList();
    }

    private boolean matches(AlertThreshold threshold, Map<String, Object> fields) {
        Object raw = fields.get(threshold.getFieldName());
        if (raw == null) return false;

        // Boolean fields — EQ operator: thresholdValue 1.0 = true, 0.0 = false
        if (raw instanceof Boolean b) {
            if (!"EQ".equals(threshold.getOperator())) return false;
            return b == (threshold.getThresholdValue() == 1.0);
        }

        // Numeric fields
        double value;
        try {
            value = ((Number) raw).doubleValue();
        } catch (ClassCastException e) {
            return false;
        }

        return switch (threshold.getOperator()) {
            case "GT"  -> value >  threshold.getThresholdValue();
            case "LT"  -> value <  threshold.getThresholdValue();
            case "GTE" -> value >= threshold.getThresholdValue();
            case "LTE" -> value <= threshold.getThresholdValue();
            case "EQ"  -> value == threshold.getThresholdValue();
            default    -> false;
        };
    }
}