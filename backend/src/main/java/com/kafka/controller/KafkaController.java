package com.kafka.controller;

import com.kafka.service.KafkaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotEmpty;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

@Slf4j
@RestController
@RequestMapping("/kafka")
@RequiredArgsConstructor
@Tag(name = "Kafka API", description = "Kafka消息操作相关接口")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174", "http://localhost:5175", "http://localhost:3000"})
public class KafkaController {

    private final KafkaService kafkaService;

    @PostMapping("/test-connection")
    @Operation(summary = "测试Kafka连接", description = "测试指定Kafka集群的连接状态")
    public ResponseEntity<Map<String, Object>> testConnection(
            @Parameter(description = "Kafka Broker地址", required = true)
            @RequestBody @Valid TestConnectionRequest request) {
        
        log.info("测试Kafka连接: {}", request.getBrokers());
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            boolean connected = kafkaService.testConnection(request.getBrokers());
            
            response.put("success", connected);
            if (connected) {
                response.put("message", "Kafka连接测试成功");
                // 如果连接成功，同时获取Topic列表
                List<String> topics = kafkaService.getTopics(request.getBrokers());
                response.put("topics", topics);
                response.put("topicCount", topics.size());
            } else {
                response.put("message", "无法连接到Kafka服务器，请检查：\n1. Kafka服务是否正常运行\n2. 网络连接是否正常\n3. 配置的服务器地址是否正确");
                response.put("error_type", "CONNECTION_FAILED");
            }
            response.put("brokers", request.getBrokers());
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("测试连接异常: {}", e.getMessage());
            response.put("success", false);
            response.put("message", "连接测试失败：" + e.getMessage());
            response.put("error_type", "SYSTEM_ERROR");
            response.put("brokers", request.getBrokers());
            return ResponseEntity.ok(response);
        }
    }

    @PostMapping("/topics")
    @Operation(summary = "获取Topic列表", description = "获取指定Kafka集群的所有Topic")
    public ResponseEntity<Map<String, Object>> getTopics(
            @Parameter(description = "Kafka Broker地址", required = true)
            @RequestBody @Valid GetTopicsRequest request) {
        
        log.info("获取Topic列表: {}", request.getBrokers());
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            List<String> topics = kafkaService.getTopics(request.getBrokers());
            
            response.put("success", true);
            response.put("topics", topics);
            response.put("count", topics.size());
            response.put("brokers", request.getBrokers());
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("获取Topic列表异常: {}", e.getMessage());
            response.put("success", false);
            response.put("message", "获取Topic列表失败：" + e.getMessage());
            response.put("error_type", "FETCH_TOPICS_ERROR");
            response.put("topics", List.of());
            response.put("count", 0);
            return ResponseEntity.ok(response);
        }
    }

    @PostMapping("/send-message")
    @Operation(summary = "发送单条消息", description = "向指定Topic发送单条消息")
    public CompletableFuture<ResponseEntity<Map<String, Object>>> sendMessage(
            @Parameter(description = "发送消息请求", required = true)
            @RequestBody @Valid SendMessageRequest request) {
        
        log.info("发送消息到Topic: {}, Key: {}", request.getTopic(), request.getKey());
        
        return kafkaService.sendMessage(request.getBrokers(), request.getTopic(), 
                request.getKey(), request.getMessage())
            .thenApply(success -> {
                Map<String, Object> response = new HashMap<>();
                response.put("success", success);
                response.put("message", success ? "消息发送成功" : "消息发送失败");
                response.put("topic", request.getTopic());
                response.put("key", request.getKey());
                return ResponseEntity.ok(response);
            })
            .exceptionally(ex -> {
                log.error("发送消息异常: {}", ex.getMessage());
                Map<String, Object> response = new HashMap<>();
                response.put("success", false);
                response.put("message", "消息发送失败：" + ex.getMessage());
                response.put("error_type", "SEND_MESSAGE_ERROR");
                response.put("topic", request.getTopic());
                response.put("key", request.getKey());
                return ResponseEntity.ok(response);
            });
    }

    @PostMapping("/send-batch")
    @Operation(summary = "批量发送消息", description = "向指定Topic批量发送消息")
    public CompletableFuture<ResponseEntity<Map<String, Object>>> sendBatchMessages(
            @Parameter(description = "批量发送消息请求", required = true)
            @RequestBody @Valid SendBatchRequest request) {
        
        log.info("批量发送消息到Topic: {}, 消息数量: {}", request.getTopic(), request.getMessages().size());
        
        return kafkaService.sendBatchMessages(request.getBrokers(), request.getTopic(), request.getMessages())
            .thenApply(result -> {
                Map<String, Object> response = new HashMap<>();
                response.put("success", true);
                response.put("result", result);
                response.put("topic", request.getTopic());
                return ResponseEntity.ok(response);
            })
            .exceptionally(ex -> {
                log.error("批量发送消息异常: {}", ex.getMessage());
                Map<String, Object> response = new HashMap<>();
                response.put("success", false);
                response.put("message", "批量发送消息失败：" + ex.getMessage());
                response.put("error_type", "BATCH_SEND_ERROR");
                response.put("topic", request.getTopic());
                return ResponseEntity.ok(response);
            });
    }

    // 请求DTO类
    public static class TestConnectionRequest {
        @NotBlank(message = "Broker地址不能为空")
        private String brokers;

        public String getBrokers() { return brokers; }
        public void setBrokers(String brokers) { this.brokers = brokers; }
    }

    public static class GetTopicsRequest {
        @NotBlank(message = "Broker地址不能为空")
        private String brokers;

        public String getBrokers() { return brokers; }
        public void setBrokers(String brokers) { this.brokers = brokers; }
    }

    public static class SendMessageRequest {
        @NotBlank(message = "Broker地址不能为空")
        private String brokers;
        
        @NotBlank(message = "Topic不能为空")
        private String topic;
        
        private String key;
        
        @NotBlank(message = "消息内容不能为空")
        private String message;

        public String getBrokers() { return brokers; }
        public void setBrokers(String brokers) { this.brokers = brokers; }
        public String getTopic() { return topic; }
        public void setTopic(String topic) { this.topic = topic; }
        public String getKey() { return key; }
        public void setKey(String key) { this.key = key; }
        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }
    }

    public static class SendBatchRequest {
        @NotBlank(message = "Broker地址不能为空")
        private String brokers;
        
        @NotBlank(message = "Topic不能为空")
        private String topic;
        
        @NotEmpty(message = "消息列表不能为空")
        private List<Map<String, String>> messages;

        public String getBrokers() { return brokers; }
        public void setBrokers(String brokers) { this.brokers = brokers; }
        public String getTopic() { return topic; }
        public void setTopic(String topic) { this.topic = topic; }
        public List<Map<String, String>> getMessages() { return messages; }
        public void setMessages(List<Map<String, String>> messages) { this.messages = messages; }
    }
}