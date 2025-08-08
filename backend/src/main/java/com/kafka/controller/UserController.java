package com.kafka.controller;

import com.kafka.entity.User;
import com.kafka.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/user")
@RequiredArgsConstructor
@Tag(name = "用户管理", description = "用户的增删改查和认证操作")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:3000"})
public class UserController {

    private final UserService userService;

    @PostMapping("/register")
    @Operation(summary = "用户注册", description = "新用户注册")
    public ResponseEntity<Map<String, Object>> register(
            @Parameter(description = "注册请求", required = true)
            @RequestBody @Valid RegisterRequest request) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            User newUser = new User();
            newUser.setUsername(request.getUsername());
            newUser.setPassword(request.getPassword());
            newUser.setRole(User.Role.USER);
            newUser.setIsActive(true);
            
            User savedUser = userService.createUser(newUser);
            
            response.put("success", true);
            response.put("message", "注册成功");
            response.put("data", savedUser);
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("用户注册失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @PostMapping("/login")
    @Operation(summary = "用户登录", description = "用户登录获取JWT token")
    public ResponseEntity<Map<String, Object>> login(
            @Parameter(description = "登录请求", required = true)
            @RequestBody @Valid LoginRequest request) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            Map<String, Object> loginResult = userService.login(request.getUsername(), request.getPassword());
            
            response.put("success", true);
            response.put("message", "登录成功");
            response.put("data", loginResult);
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("用户登录失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @GetMapping
    @Operation(summary = "获取所有用户", description = "获取所有用户列表")
    public ResponseEntity<Map<String, Object>> getAllUsers(
            @Parameter(description = "是否只获取激活的用户")
            @RequestParam(defaultValue = "false") boolean activeOnly) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            List<User> users = activeOnly ? 
                userService.getActiveUsers() : 
                userService.getAllUsers();
            
            response.put("success", true);
            response.put("data", users);
            response.put("count", users.size());
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("获取用户列表失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", "获取用户列表失败: " + e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @GetMapping("/{id}")
    @Operation(summary = "根据ID获取用户", description = "根据用户ID获取单个用户详情")
    public ResponseEntity<Map<String, Object>> getUserById(
            @Parameter(description = "用户ID", required = true)
            @PathVariable UUID id) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            User user = userService.getUserById(id)
                .orElseThrow(() -> new RuntimeException("用户不存在"));
            
            response.put("success", true);
            response.put("data", user);
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("获取用户失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @PostMapping
    @Operation(summary = "创建用户", description = "创建新的用户")
    public ResponseEntity<Map<String, Object>> createUser(
            @Parameter(description = "用户信息", required = true)
            @RequestBody @Valid User user) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            User savedUser = userService.createUser(user);
            
            response.put("success", true);
            response.put("message", "用户创建成功");
            response.put("data", savedUser);
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("创建用户失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @PutMapping("/{id}")
    @Operation(summary = "更新用户", description = "更新指定ID的用户信息")
    public ResponseEntity<Map<String, Object>> updateUser(
            @Parameter(description = "用户ID", required = true)
            @PathVariable UUID id,
            @Parameter(description = "用户信息", required = true)
            @RequestBody @Valid User user) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            User updatedUser = userService.updateUser(id, user);
            
            response.put("success", true);
            response.put("message", "用户更新成功");
            response.put("data", updatedUser);
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("更新用户失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "删除用户", description = "删除指定ID的用户")
    public ResponseEntity<Map<String, Object>> deleteUser(
            @Parameter(description = "用户ID", required = true)
            @PathVariable UUID id) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            userService.deleteUser(id);
            
            response.put("success", true);
            response.put("message", "用户删除成功");
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("删除用户失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @PostMapping("/{id}/toggle-status")
    @Operation(summary = "切换用户状态", description = "启用或禁用指定用户")
    public ResponseEntity<Map<String, Object>> toggleUserStatus(
            @Parameter(description = "用户ID", required = true)
            @PathVariable UUID id) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            userService.toggleUserStatus(id);
            
            response.put("success", true);
            response.put("message", "用户状态切换成功");
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("切换用户状态失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @PostMapping("/{id}/change-password")
    @Operation(summary = "修改密码", description = "用户修改自己的密码")
    public ResponseEntity<Map<String, Object>> changePassword(
            @Parameter(description = "用户ID", required = true)
            @PathVariable UUID id,
            @Parameter(description = "修改密码请求", required = true)
            @RequestBody @Valid ChangePasswordRequest request) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            userService.changePassword(id, request.getOldPassword(), request.getNewPassword());
            
            response.put("success", true);
            response.put("message", "密码修改成功");
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("修改密码失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @PostMapping("/{id}/reset-password")
    @Operation(summary = "重置密码", description = "管理员重置用户密码")
    public ResponseEntity<Map<String, Object>> resetPassword(
            @Parameter(description = "用户ID", required = true)
            @PathVariable UUID id,
            @Parameter(description = "重置密码请求", required = true)
            @RequestBody @Valid ResetPasswordRequest request) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            userService.resetPassword(id, request.getNewPassword());
            
            response.put("success", true);
            response.put("message", "密码重置成功");
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("重置密码失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @GetMapping("/search")
    @Operation(summary = "搜索用户", description = "根据关键词搜索用户")
    public ResponseEntity<Map<String, Object>> searchUsers(
            @Parameter(description = "搜索关键词")
            @RequestParam(required = false) String keyword) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            List<User> users = userService.searchUsers(keyword);
            
            response.put("success", true);
            response.put("data", users);
            response.put("count", users.size());
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("搜索用户失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", "搜索用户失败: " + e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    @PostMapping("/validate-token")
    @Operation(summary = "验证Token", description = "验证JWT token并获取用户信息")
    public ResponseEntity<Map<String, Object>> validateToken(
            @Parameter(description = "Token验证请求", required = true)
            @RequestBody @Valid TokenValidationRequest request) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            User user = userService.validateTokenAndGetUser(request.getToken());
            
            response.put("success", true);
            response.put("data", user);
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("Token验证失败: {}", e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.ok(response);
        }
    }

    // 请求DTO类
    public static class RegisterRequest {
        @NotBlank(message = "用户名不能为空")
        private String username;
        
        @NotBlank(message = "密码不能为空")
        private String password;

        public String getUsername() { return username; }
        public void setUsername(String username) { this.username = username; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
    }

    public static class LoginRequest {
        @NotBlank(message = "用户名不能为空")
        private String username;
        
        @NotBlank(message = "密码不能为空")
        private String password;

        public String getUsername() { return username; }
        public void setUsername(String username) { this.username = username; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
    }

    public static class ChangePasswordRequest {
        @NotBlank(message = "原密码不能为空")
        private String oldPassword;
        
        @NotBlank(message = "新密码不能为空")
        private String newPassword;

        public String getOldPassword() { return oldPassword; }
        public void setOldPassword(String oldPassword) { this.oldPassword = oldPassword; }
        public String getNewPassword() { return newPassword; }
        public void setNewPassword(String newPassword) { this.newPassword = newPassword; }
    }

    public static class ResetPasswordRequest {
        @NotBlank(message = "新密码不能为空")
        private String newPassword;

        public String getNewPassword() { return newPassword; }
        public void setNewPassword(String newPassword) { this.newPassword = newPassword; }
    }

    public static class TokenValidationRequest {
        @NotBlank(message = "Token不能为空")
        private String token;

        public String getToken() { return token; }
        public void setToken(String token) { this.token = token; }
    }
}