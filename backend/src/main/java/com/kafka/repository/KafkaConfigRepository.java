package com.kafka.repository;

import com.kafka.entity.KafkaConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import javax.transaction.Transactional;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface KafkaConfigRepository extends JpaRepository<KafkaConfig, UUID> {

    /**
     * 根据配置名称查找
     */
    Optional<KafkaConfig> findByConfigName(String configName);

    /**
     * 查找所有激活的配置
     */
    List<KafkaConfig> findByIsActiveTrue();

    /**
     * 查找默认配置
     */
    Optional<KafkaConfig> findByIsDefaultTrue();

    /**
     * 检查配置名称是否存在（排除指定ID）
     */
    @Query("SELECT COUNT(k) > 0 FROM KafkaConfig k WHERE k.configName = :configName AND k.id != :id")
    boolean existsByConfigNameAndIdNot(@Param("configName") String configName, @Param("id") UUID id);

    /**
     * 检查配置名称是否存在
     */
    boolean existsByConfigName(String configName);

    /**
     * 清除所有默认配置标记
     */
    @Modifying
    @Transactional
    @Query("UPDATE KafkaConfig k SET k.isDefault = false")
    void clearAllDefaultFlags();

    /**
     * 设置指定配置为默认
     */
    @Modifying
    @Transactional
    @Query("UPDATE KafkaConfig k SET k.isDefault = true WHERE k.id = :id")
    void setAsDefault(@Param("id") UUID id);

    /**
     * 切换配置状态
     */
    @Modifying
    @Transactional
    @Query("UPDATE KafkaConfig k SET k.isActive = :isActive WHERE k.id = :id")
    void toggleStatus(@Param("id") UUID id, @Param("isActive") Boolean isActive);

    /**
     * 根据创建者查找配置
     */
    List<KafkaConfig> findByCreatedBy(String createdBy);

    /**
     * 查找所有配置按创建时间倒序
     */
    List<KafkaConfig> findAllByOrderByCreatedAtDesc();

    /**
     * 查找激活的配置按创建时间倒序
     */
    List<KafkaConfig> findByIsActiveTrueOrderByCreatedAtDesc();
}