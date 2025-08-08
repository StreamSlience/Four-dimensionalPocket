package com.kafka.repository;

import com.kafka.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import javax.transaction.Transactional;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {

    /**
     * 根据用户名查找用户
     */
    Optional<User> findByUsername(String username);

    /**
     * 根据邮箱查找用户
     */
    Optional<User> findByEmail(String email);

    /**
     * 检查用户名是否存在
     */
    boolean existsByUsername(String username);

    /**
     * 检查邮箱是否存在
     */
    boolean existsByEmail(String email);

    /**
     * 检查用户名是否存在（排除指定ID）
     */
    @Query("SELECT COUNT(u) > 0 FROM User u WHERE u.username = :username AND u.id != :id")
    boolean existsByUsernameAndIdNot(@Param("username") String username, @Param("id") UUID id);

    /**
     * 检查邮箱是否存在（排除指定ID）
     */
    @Query("SELECT COUNT(u) > 0 FROM User u WHERE u.email = :email AND u.id != :id")
    boolean existsByEmailAndIdNot(@Param("email") String email, @Param("id") UUID id);

    /**
     * 查找所有激活的用户
     */
    List<User> findByIsActiveTrue();

    /**
     * 根据角色查找用户
     */
    List<User> findByRole(User.Role role);

    /**
     * 查找所有用户按创建时间倒序
     */
    List<User> findAllByOrderByCreatedAtDesc();

    /**
     * 查找激活的用户按创建时间倒序
     */
    List<User> findByIsActiveTrueOrderByCreatedAtDesc();

    /**
     * 更新最后登录时间
     */
    @Modifying
    @Transactional
    @Query("UPDATE User u SET u.lastLoginAt = :lastLoginAt WHERE u.id = :id")
    void updateLastLoginAt(@Param("id") UUID id, @Param("lastLoginAt") LocalDateTime lastLoginAt);

    /**
     * 切换用户状态
     */
    @Modifying
    @Transactional
    @Query("UPDATE User u SET u.isActive = :isActive WHERE u.id = :id")
    void toggleUserStatus(@Param("id") UUID id, @Param("isActive") Boolean isActive);

    /**
     * 更新用户密码
     */
    @Modifying
    @Transactional
    @Query("UPDATE User u SET u.password = :password WHERE u.id = :id")
    void updatePassword(@Param("id") UUID id, @Param("password") String password);

    /**
     * 根据创建者查找用户
     */
    List<User> findByCreatedBy(String createdBy);

    /**
     * 模糊搜索用户（用户名、全名、邮箱）
     */
    @Query("SELECT u FROM User u WHERE u.username LIKE %:keyword% OR u.fullName LIKE %:keyword% OR u.email LIKE %:keyword%")
    List<User> searchUsers(@Param("keyword") String keyword);
}