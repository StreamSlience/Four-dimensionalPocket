package com.kafka.controller;

import com.kafka.entity.KafkaConfig;
import com.kafka.service.KafkaConfigService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/kafka-config")
@RequiredArgsConstructor
@Tag(name = "Kafka配置管理", description = "Kafka配置的增删改查操作")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174", "http://localhost:5175", "http://localhost:3000"})
public class KafkaConfigController {

    private final KafkaConfigService kafkaConfigService;

    @GetMapping
    @Operation(summary = "获取所有配置", description = "获取所有Kafka配置列表")
    public ResponseEntity<Map<String, Object>> getAllConfigs(
            @Parameter(description = "是否只获取激活的配置")
            @RequestParam(defaultValue = "false") boolean activeOnly) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            List<KafkaConfig> configs = activeOnly ? 
                kafkaConfigService.getActiveConfigs() : 
                kafkaConfigService.getAllConfigs();
            
            response.put("success", true);
            response.put("data", configs);
            response.put("count", configs.size());
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("获取配置列表失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", "获取配置列表失败: " + e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @GetMapping("/{id}")
    @Operation(summary = "根据ID获取配置", description = "根据配置ID获取单个配置详情")
    public ResponseEntity<Map<String, Object>> getConfigById(
            @Parameter(description = "配置ID", required = true)
            @PathVariable UUID id) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            com.kafka.entity.KafkaConfig config = kafkaConfigService.getConfigById(id)
                .orElseThrow(() -> new RuntimeException("配置不存在: " + id));
            
            response.put("success", true);
            response.put("data", config);
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("获取配置失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @GetMapping("/default")
    @Operation(summary = "获取默认配置", description = "获取当前默认的Kafka配置")
    public ResponseEntity<Map<String, Object>> getDefaultConfig() {
        Map<String, Object> response = new HashMap<>();
        
        try {
            KafkaConfig config = kafkaConfigService.getDefaultConfig()
                .orElse(null);
            
            response.put("success", true);
            response.put("data", config);
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("获取默认配置失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @PostMapping
    @Operation(summary = "创建配置", description = "创建新的Kafka配置")
    public ResponseEntity<Map<String, Object>> createConfig(
            @Parameter(description = "配置信息", required = true)
            @RequestBody @Valid KafkaConfig config) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            KafkaConfig savedConfig = kafkaConfigService.createConfig(config);
            
            response.put("success", true);
            response.put("message", "配置创建成功");
            response.put("data", savedConfig);
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("创建配置失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @PutMapping("/{id}")
    @Operation(summary = "更新配置", description = "更新指定ID的配置信息")
    public ResponseEntity<Map<String, Object>> updateConfig(
            @Parameter(description = "配置ID", required = true)
            @PathVariable UUID id,
            @Parameter(description = "配置信息", required = true)
            @RequestBody @Valid KafkaConfig config) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            KafkaConfig updatedConfig = kafkaConfigService.updateConfig(id, config);
            
            response.put("success", true);
            response.put("message", "配置更新成功");
            response.put("data", updatedConfig);
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("更新配置失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "删除配置", description = "删除指定ID的配置")
    public ResponseEntity<Map<String, Object>> deleteConfig(
            @Parameter(description = "配置ID", required = true)
            @PathVariable UUID id) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            kafkaConfigService.deleteConfig(id);
            
            response.put("success", true);
            response.put("message", "配置删除成功");
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("删除配置失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @PostMapping("/{id}/set-default")
    @Operation(summary = "设置默认配置", description = "将指定配置设置为默认配置")
    public ResponseEntity<Map<String, Object>> setDefaultConfig(
            @Parameter(description = "配置ID", required = true)
            @PathVariable UUID id) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            kafkaConfigService.setDefaultConfig(id);
            
            response.put("success", true);
            response.put("message", "设置默认配置成功");
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("设置默认配置失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @PostMapping("/{id}/toggle-status")
    @Operation(summary = "切换配置状态", description = "启用或禁用指定配置")
    public ResponseEntity<Map<String, Object>> toggleConfigStatus(
            @Parameter(description = "配置ID", required = true)
            @PathVariable UUID id) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            kafkaConfigService.toggleConfigStatus(id);
            
            response.put("success", true);
            response.put("message", "配置状态切换成功");
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("切换配置状态失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @PostMapping("/{id}/test-connection")
    @Operation(summary = "测试配置连接", description = "测试指定配置的Kafka连接")
    public ResponseEntity<Map<String, Object>> testConfigConnection(
            @Parameter(description = "配置ID", required = true)
            @PathVariable UUID id) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            boolean connected = kafkaConfigService.testConfigConnection(id);
            
            response.put("success", connected);
            response.put("message", connected ? "连接成功" : "连接失败");
            
            if (connected) {
                // 如果连接成功，同时获取Topic列表
                List<String> topics = kafkaConfigService.getConfigTopics(id);
                response.put("topics", topics);
                response.put("topicCount", topics.size());
            }
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("测试配置连接失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @GetMapping("/{id}/topics")
    @Operation(summary = "获取配置的Topic列表", description = "获取指定配置的所有Topic")
    public ResponseEntity<Map<String, Object>> getConfigTopics(
            @Parameter(description = "配置ID", required = true)
            @PathVariable UUID id) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            List<String> topics = kafkaConfigService.getConfigTopics(id);
            
            response.put("success", true);
            response.put("topics", topics);
            response.put("count", topics.size());
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("获取配置Topic列表失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            response.put("topics", List.of());
            response.put("count", 0);
            return ResponseEntity.ok(response);
        }
    }
}