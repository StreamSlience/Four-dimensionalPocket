package com.kafka.service;

import com.kafka.entity.KafkaConfig;
import com.kafka.repository.KafkaConfigRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class KafkaConfigService {

    private final KafkaConfigRepository kafkaConfigRepository;
    private final KafkaService kafkaService;

    /**
     * 获取所有配置
     */
    public List<KafkaConfig> getAllConfigs() {
        return kafkaConfigRepository.findAllByOrderByCreatedAtDesc();
    }

    /**
     * 获取所有激活的配置
     */
    public List<KafkaConfig> getActiveConfigs() {
        return kafkaConfigRepository.findByIsActiveTrueOrderByCreatedAtDesc();
    }

    /**
     * 根据ID获取配置
     */
    public Optional<KafkaConfig> getConfigById(UUID id) {
        return kafkaConfigRepository.findById(id);
    }

    /**
     * 根据配置名称获取配置
     */
    public Optional<KafkaConfig> getConfigByName(String configName) {
        return kafkaConfigRepository.findByConfigName(configName);
    }

    /**
     * 获取默认配置
     */
    public Optional<KafkaConfig> getDefaultConfig() {
        return kafkaConfigRepository.findByIsDefaultTrue();
    }

    /**
     * 创建新配置
     */
    @Transactional
    public KafkaConfig createConfig(KafkaConfig config) {
        // 检查配置名称是否已存在
        if (kafkaConfigRepository.existsByConfigName(config.getConfigName())) {
            throw new RuntimeException("配置名称已存在: " + config.getConfigName());
        }

        // 如果设置为默认配置，先清除其他默认标记
        if (Boolean.TRUE.equals(config.getIsDefault())) {
            kafkaConfigRepository.clearAllDefaultFlags();
        }

        // 测试连接
        boolean connectionTest = kafkaService.testConnection(config.getBrokers());
        if (!connectionTest) {
            log.warn("创建配置时连接测试失败，但仍然保存配置: {}", config.getConfigName());
        }

        KafkaConfig savedConfig = kafkaConfigRepository.save(config);
        log.info("创建Kafka配置成功: {}", savedConfig.getConfigName());
        return savedConfig;
    }

    /**
     * 更新配置
     */
    @Transactional
    public KafkaConfig updateConfig(UUID id, KafkaConfig config) {
        KafkaConfig existingConfig = kafkaConfigRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("配置不存在: " + id));

        // 检查配置名称是否与其他配置冲突
        if (!existingConfig.getConfigName().equals(config.getConfigName()) &&
                kafkaConfigRepository.existsByConfigNameAndIdNot(config.getConfigName(), id)) {
            throw new RuntimeException("配置名称已存在: " + config.getConfigName());
        }

        // 如果设置为默认配置，先清除其他默认标记
        if (Boolean.TRUE.equals(config.getIsDefault())) {
            kafkaConfigRepository.clearAllDefaultFlags();
        }

        // 更新字段
        existingConfig.setConfigName(config.getConfigName());
        existingConfig.setBrokers(config.getBrokers());
        existingConfig.setDescription(config.getDescription());
        existingConfig.setIsDefault(config.getIsDefault());
        existingConfig.setIsActive(config.getIsActive());
        existingConfig.setUpdatedBy(config.getUpdatedBy());

        // 测试连接
        boolean connectionTest = kafkaService.testConnection(existingConfig.getBrokers());
        if (!connectionTest) {
            log.warn("更新配置时连接测试失败，但仍然保存配置: {}", existingConfig.getConfigName());
        }

        KafkaConfig savedConfig = kafkaConfigRepository.save(existingConfig);
        log.info("更新Kafka配置成功: {}", savedConfig.getConfigName());
        return savedConfig;
    }

    /**
     * 删除配置
     */
    @Transactional
    public void deleteConfig(UUID id) {
        KafkaConfig config = kafkaConfigRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("配置不存在: " + id));

        // 如果是默认配置，不允许删除
        if (Boolean.TRUE.equals(config.getIsDefault())) {
            throw new RuntimeException("不能删除默认配置");
        }

        kafkaConfigRepository.deleteById(id);
        log.info("删除Kafka配置成功: {}", config.getConfigName());
    }

    /**
     * 设置默认配置
     */
    @Transactional
    public void setDefaultConfig(UUID id) {
        if (!kafkaConfigRepository.existsById(id)) {
            throw new RuntimeException("配置不存在: " + id);
        }

        // 清除所有默认标记
        kafkaConfigRepository.clearAllDefaultFlags();
        // 设置新的默认配置
        kafkaConfigRepository.setAsDefault(id);
        
        log.info("设置默认配置成功: {}", id);
    }

    /**
     * 切换配置状态
     */
    @Transactional
    public void toggleConfigStatus(UUID id) {
        KafkaConfig config = kafkaConfigRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("配置不存在: " + id));

        // 如果是默认配置且要禁用，不允许操作
        if (Boolean.TRUE.equals(config.getIsDefault()) && Boolean.TRUE.equals(config.getIsActive())) {
            throw new RuntimeException("不能禁用默认配置");
        }

        boolean newStatus = !config.getIsActive();
        kafkaConfigRepository.toggleStatus(id, newStatus);
        
        log.info("切换配置状态成功: {} -> {}", config.getConfigName(), newStatus ? "启用" : "禁用");
    }

    /**
     * 测试配置连接
     */
    public boolean testConfigConnection(UUID id) {
        KafkaConfig config = kafkaConfigRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("配置不存在: " + id));

        return kafkaService.testConnection(config.getBrokers());
    }

    /**
     * 获取配置的Topic列表
     */
    public List<String> getConfigTopics(UUID id) {
        KafkaConfig config = kafkaConfigRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("配置不存在: " + id));

        return kafkaService.getTopics(config.getBrokers());
    }
}