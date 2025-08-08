package com.kafka.service;

import com.kafka.entity.User;
import com.kafka.repository.UserRepository;
import com.kafka.util.JwtUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import javax.annotation.PostConstruct;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final JwtUtil jwtUtil;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    /**
     * 初始化默认管理员用户
     */
    @PostConstruct
    public void initDefaultAdmin() {
        if (!userRepository.existsByUsername("admin")) {
            User admin = new User();
            admin.setUsername("admin");
            admin.setPassword(passwordEncoder.encode("admin123"));
            admin.setEmail("admin@kafka-tool.com");
            admin.setFullName("系统管理员");
            admin.setRole(User.Role.ADMIN);
            admin.setIsActive(true);
            admin.setCreatedBy("system");
            
            userRepository.save(admin);
            log.info("默认管理员用户创建成功: admin/admin123");
        }
    }

    /**
     * 用户登录
     */
    public Map<String, Object> login(String username, String password) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("用户名或密码错误"));

        if (!user.getIsActive()) {
            throw new RuntimeException("用户已被禁用");
        }

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new RuntimeException("用户名或密码错误");
        }

        // 更新最后登录时间
        userRepository.updateLastLoginAt(user.getId(), LocalDateTime.now());

        // 生成JWT token
        String token = jwtUtil.generateTokenWithUserInfo(
                user.getUsername(), 
                user.getId().toString(), 
                user.getRole().name()
        );

        Map<String, Object> result = new HashMap<>();
        result.put("token", token);
        result.put("user", createUserResponse(user));
        
        log.info("用户登录成功: {}", username);
        return result;
    }

    /**
     * 获取所有用户
     */
    public List<User> getAllUsers() {
        return userRepository.findAllByOrderByCreatedAtDesc();
    }

    /**
     * 获取所有激活用户
     */
    public List<User> getActiveUsers() {
        return userRepository.findByIsActiveTrueOrderByCreatedAtDesc();
    }

    /**
     * 根据ID获取用户
     */
    public Optional<User> getUserById(UUID id) {
        return userRepository.findById(id);
    }

    /**
     * 根据用户名获取用户
     */
    public Optional<User> getUserByUsername(String username) {
        return userRepository.findByUsername(username);
    }

    /**
     * 创建用户
     */
    @Transactional
    public User createUser(User user) {
        // 检查用户名是否已存在
        if (userRepository.existsByUsername(user.getUsername())) {
            throw new RuntimeException("用户名已存在: " + user.getUsername());
        }

        // 检查邮箱是否已存在
        if (StringUtils.hasText(user.getEmail()) && userRepository.existsByEmail(user.getEmail())) {
            throw new RuntimeException("邮箱已存在: " + user.getEmail());
        }

        // 加密密码
        user.setPassword(passwordEncoder.encode(user.getPassword()));

        // 设置默认值
        if (user.getRole() == null) {
            user.setRole(User.Role.USER);
        }
        if (user.getIsActive() == null) {
            user.setIsActive(true);
        }

        User savedUser = userRepository.save(user);
        log.info("创建用户成功: {}", savedUser.getUsername());
        return savedUser;
    }

    /**
     * 更新用户
     */
    @Transactional
    public User updateUser(UUID id, User user) {
        User existingUser = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("用户不存在: " + id));

        // 检查用户名是否与其他用户冲突
        if (!existingUser.getUsername().equals(user.getUsername()) &&
                userRepository.existsByUsernameAndIdNot(user.getUsername(), id)) {
            throw new RuntimeException("用户名已存在: " + user.getUsername());
        }

        // 检查邮箱是否与其他用户冲突
        if (StringUtils.hasText(user.getEmail()) && 
                !user.getEmail().equals(existingUser.getEmail()) &&
                userRepository.existsByEmailAndIdNot(user.getEmail(), id)) {
            throw new RuntimeException("邮箱已存在: " + user.getEmail());
        }

        // 更新字段（不更新密码）
        existingUser.setUsername(user.getUsername());
        existingUser.setEmail(user.getEmail());
        existingUser.setFullName(user.getFullName());
        existingUser.setPhone(user.getPhone());
        existingUser.setRole(user.getRole());
        existingUser.setIsActive(user.getIsActive());
        existingUser.setUpdatedBy(user.getUpdatedBy());

        User savedUser = userRepository.save(existingUser);
        log.info("更新用户成功: {}", savedUser.getUsername());
        return savedUser;
    }

    /**
     * 删除用户
     */
    @Transactional
    public void deleteUser(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("用户不存在: " + id));

        // 不允许删除管理员用户
        if (user.getRole() == User.Role.ADMIN) {
            throw new RuntimeException("不能删除管理员用户");
        }

        userRepository.deleteById(id);
        log.info("删除用户成功: {}", user.getUsername());
    }

    /**
     * 切换用户状态
     */
    @Transactional
    public void toggleUserStatus(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("用户不存在: " + id));

        // 不允许禁用管理员用户
        if (user.getRole() == User.Role.ADMIN && user.getIsActive()) {
            throw new RuntimeException("不能禁用管理员用户");
        }

        boolean newStatus = !user.getIsActive();
        userRepository.toggleUserStatus(id, newStatus);
        
        log.info("切换用户状态成功: {} -> {}", user.getUsername(), newStatus ? "启用" : "禁用");
    }

    /**
     * 修改密码
     */
    @Transactional
    public void changePassword(UUID id, String oldPassword, String newPassword) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("用户不存在: " + id));

        // 验证旧密码
        if (!passwordEncoder.matches(oldPassword, user.getPassword())) {
            throw new RuntimeException("原密码错误");
        }

        // 更新密码
        String encodedNewPassword = passwordEncoder.encode(newPassword);
        userRepository.updatePassword(id, encodedNewPassword);
        
        log.info("用户密码修改成功: {}", user.getUsername());
    }

    /**
     * 重置密码（管理员操作）
     */
    @Transactional
    public void resetPassword(UUID id, String newPassword) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("用户不存在: " + id));

        String encodedNewPassword = passwordEncoder.encode(newPassword);
        userRepository.updatePassword(id, encodedNewPassword);
        
        log.info("管理员重置用户密码成功: {}", user.getUsername());
    }

    /**
     * 搜索用户
     */
    public List<User> searchUsers(String keyword) {
        if (!StringUtils.hasText(keyword)) {
            return getAllUsers();
        }
        return userRepository.searchUsers(keyword);
    }

    /**
     * 验证token并获取用户信息
     */
    public User validateTokenAndGetUser(String token) {
        if (!jwtUtil.validateToken(token)) {
            throw new RuntimeException("Token无效或已过期");
        }

        String username = jwtUtil.getUsernameFromToken(token);
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("用户不存在"));
    }

    /**
     * 创建用户响应对象（不包含密码）
     */
    private Map<String, Object> createUserResponse(User user) {
        Map<String, Object> response = new HashMap<>();
        response.put("id", user.getId());
        response.put("username", user.getUsername());
        response.put("email", user.getEmail());
        response.put("fullName", user.getFullName());
        response.put("phone", user.getPhone());
        response.put("role", user.getRole());
        response.put("isActive", user.getIsActive());
        response.put("lastLoginAt", user.getLastLoginAt());
        response.put("createdAt", user.getCreatedAt());
        response.put("updatedAt", user.getUpdatedAt());
        return response;
    }
}