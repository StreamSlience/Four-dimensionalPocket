package com.kafka.service;

import com.kafka.config.KafkaConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.admin.AdminClient;
import org.apache.kafka.clients.admin.ListTopicsResult;
import org.apache.kafka.clients.admin.TopicListing;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.apache.kafka.clients.producer.RecordMetadata;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;
import org.springframework.stereotype.Service;
import org.springframework.util.concurrent.ListenableFuture;
import org.springframework.util.concurrent.ListenableFutureCallback;

import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

@Slf4j
@Service
@RequiredArgsConstructor
public class KafkaService {

    private final KafkaConfig kafkaConfig;
    
    @Value("${app.kafka.dev-mode:false}")
    private boolean devMode;
    
    @Value("${app.kafka.connection-timeout:5000}")
    private int connectionTimeout;
    
    @Value("${app.kafka.mock-data.enabled:false}")
    private boolean mockDataEnabled;
    
    @Value("${app.kafka.mock-data.topics:}")
    private List<String> mockTopics;
    
    // 连接失败缓存，避免重复尝试连接
    private final Map<String, Long> connectionFailureCache = new HashMap<>();
    private static final long FAILURE_CACHE_DURATION = 30000; // 30秒

    /**
     * 测试Kafka连接
     */
    public boolean testConnection(String brokers) {
        // 开发模式下直接返回成功
        if (devMode && mockDataEnabled) {
            log.info("开发模式：Kafka连接测试成功（模拟）");
            return true;
        }
        
        String cacheKey = "connection_test_" + brokers;
        Long lastFailure = connectionFailureCache.get(cacheKey);
        
        // 如果最近失败过，且在缓存时间内，直接返回失败
        if (lastFailure != null && (System.currentTimeMillis() - lastFailure) < FAILURE_CACHE_DURATION) {
            log.warn("Kafka连接测试跳过：最近连接失败，等待{}秒后重试", 
                    (FAILURE_CACHE_DURATION - (System.currentTimeMillis() - lastFailure)) / 1000);
            return false;
        }
        
        AdminClient adminClient = null;
        try {
            adminClient = kafkaConfig.createAdminClient(brokers);
            // 尝试获取集群信息来测试连接
            ListTopicsResult listTopicsResult = adminClient.listTopics();
            listTopicsResult.names().get(connectionTimeout / 1000, TimeUnit.SECONDS);
            log.info("Kafka连接测试成功: {}", brokers);
            // 连接成功，清除失败缓存
            connectionFailureCache.remove(cacheKey);
            return true;
        } catch (TimeoutException e) {
            log.warn("Kafka连接超时：无法在{}秒内连接到Kafka服务器，请检查Kafka服务是否正常运行", connectionTimeout / 1000);
            connectionFailureCache.put(cacheKey, System.currentTimeMillis());
            return false;
        } catch (Exception e) {
            log.error("Kafka连接测试失败: {}, 错误: {}", brokers, e.getMessage());
            connectionFailureCache.put(cacheKey, System.currentTimeMillis());
            return false;
        } finally {
            if (adminClient != null) {
                adminClient.close();
            }
        }
    }

    /**
     * 获取Topic列表
     */
    public List<String> getTopics(String brokers) {
        // 开发模式下返回模拟数据
        if (devMode && mockDataEnabled && mockTopics != null && !mockTopics.isEmpty()) {
            log.info("开发模式：返回模拟Topic列表");
            return new ArrayList<>(mockTopics);
        }
        
        String cacheKey = "get_topics_" + brokers;
        Long lastFailure = connectionFailureCache.get(cacheKey);
        
        // 如果最近失败过，且在缓存时间内，返回空列表
        if (lastFailure != null && (System.currentTimeMillis() - lastFailure) < FAILURE_CACHE_DURATION) {
            log.warn("获取Topic列表跳过：最近连接失败，等待{}秒后重试", 
                    (FAILURE_CACHE_DURATION - (System.currentTimeMillis() - lastFailure)) / 1000);
            return new ArrayList<>();
        }
        
        AdminClient adminClient = null;
        try {
            adminClient = kafkaConfig.createAdminClient(brokers);
            ListTopicsResult listTopicsResult = adminClient.listTopics();
            Collection<TopicListing> topics = listTopicsResult.listings().get(connectionTimeout / 1000, TimeUnit.SECONDS);
            
            List<String> topicNames = new ArrayList<>();
            for (TopicListing topic : topics) {
                if (!topic.isInternal()) { // 过滤内部topic
                    topicNames.add(topic.name());
                }
            }
            
            Collections.sort(topicNames);
            // 获取成功，清除失败缓存
            connectionFailureCache.remove(cacheKey);
            log.info("获取到{}个Topic: {}", topicNames.size(), topicNames);
            return topicNames;
        } catch (TimeoutException e) {
            log.warn("获取Topic列表超时：无法在{}秒内连接到Kafka服务器", connectionTimeout / 1000);
            connectionFailureCache.put(cacheKey, System.currentTimeMillis());
            return new ArrayList<>();
        } catch (Exception e) {
            log.error("获取Topic列表失败: {}, 错误: {}", brokers, e.getMessage());
            connectionFailureCache.put(cacheKey, System.currentTimeMillis());
            return new ArrayList<>();
        } finally {
            if (adminClient != null) {
                adminClient.close();
            }
        }
    }

    /**
     * 发送消息到Kafka
     */
    public CompletableFuture<Boolean> sendMessage(String brokers, String topic, String key, String message) {
        CompletableFuture<Boolean> future = new CompletableFuture<>();
        
        // 开发模式下模拟发送成功
        if (devMode && mockDataEnabled) {
            log.info("开发模式：模拟消息发送成功 - Topic: {}, Key: {}", topic, key);
            future.complete(true);
            return future;
        }
        
        log.info("开始发送消息到远程Kafka - Brokers: {}, Topic: {}, Key: {}", brokers, topic, key);
        
        try {
            KafkaTemplate<String, String> kafkaTemplate = kafkaConfig.createKafkaTemplate(brokers);
            
            ProducerRecord<String, String> record = new ProducerRecord<>(topic, key, message);
            
            ListenableFuture<SendResult<String, String>> sendFuture = kafkaTemplate.send(record);
            
            sendFuture.addCallback(new ListenableFutureCallback<SendResult<String, String>>() {
                @Override
                public void onSuccess(SendResult<String, String> result) {
                    RecordMetadata metadata = result.getRecordMetadata();
                    log.info("消息发送成功 - Brokers: {}, Topic: {}, Partition: {}, Offset: {}, Key: {}", 
                            brokers, metadata.topic(), metadata.partition(), metadata.offset(), key);
                    future.complete(true);
                }

                @Override
                public void onFailure(Throwable ex) {
                    log.error("消息发送失败 - Brokers: {}, Topic: {}, Key: {}, 错误: {}", brokers, topic, key, ex.getMessage(), ex);
                    future.complete(false);
                }
            });
            
        } catch (Exception e) {
            log.error("发送消息异常 - Brokers: {}, Topic: {}, Key: {}, 错误: {}", brokers, topic, key, e.getMessage(), e);
            future.complete(false);
        }
        
        return future;
    }

    /**
     * 批量发送消息
     */
    public CompletableFuture<Map<String, Object>> sendBatchMessages(String brokers, String topic, List<Map<String, String>> messages) {
        CompletableFuture<Map<String, Object>> future = new CompletableFuture<>();
        
        try {
            KafkaTemplate<String, String> kafkaTemplate = kafkaConfig.createKafkaTemplate(brokers);
            
            List<CompletableFuture<Boolean>> sendFutures = new ArrayList<>();
            
            for (Map<String, String> msg : messages) {
                String key = msg.get("key");
                String value = msg.get("value");
                
                CompletableFuture<Boolean> sendFuture = sendMessage(brokers, topic, key, value);
                sendFutures.add(sendFuture);
            }
            
            // 等待所有消息发送完成
            CompletableFuture.allOf(sendFutures.toArray(new CompletableFuture[0]))
                .thenRun(() -> {
                    long successCount = sendFutures.stream()
                        .mapToLong(f -> {
                            try {
                                return f.get() ? 1 : 0;
                            } catch (Exception e) {
                                return 0;
                            }
                        })
                        .sum();
                    
                    Map<String, Object> result = new HashMap<>();
                    result.put("total", messages.size());
                    result.put("success", successCount);
                    result.put("failed", messages.size() - successCount);
                    
                    log.info("批量发送完成 - 总数: {}, 成功: {}, 失败: {}", 
                            messages.size(), successCount, messages.size() - successCount);
                    
                    future.complete(result);
                })
                .exceptionally(ex -> {
                    log.error("批量发送异常: {}", ex.getMessage());
                    Map<String, Object> result = new HashMap<>();
                    result.put("total", messages.size());
                    result.put("success", 0);
                    result.put("failed", messages.size());
                    future.complete(result);
                    return null;
                });
            
        } catch (Exception e) {
            log.error("批量发送消息异常: {}", e.getMessage());
            Map<String, Object> result = new HashMap<>();
            result.put("total", messages.size());
            result.put("success", 0);
            result.put("failed", messages.size());
            future.complete(result);
        }
        
        return future;
    }
}