package com.cafe.controller;

import com.cafe.dto.request.ForgotPasswordRequest;
import com.cafe.dto.request.LoginRequest;
import com.cafe.dto.request.RegisterRequest;
import com.cafe.dto.response.LoginResponse;
import com.cafe.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    // POST /api/auth/login
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    // POST /api/auth/register
    @PostMapping("/register")
    public ResponseEntity<Map<String, String>> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.ok(authService.register(request));
    }

    // POST /api/auth/push-token
    @PostMapping("/push-token")
    public ResponseEntity<Map<String, String>> registerPushToken(@RequestBody Map<String, String> body, Principal principal) {
        if (principal != null) {
            String token = body.get("token");
            authService.savePushToken(principal.getName(), token);
        }
        return ResponseEntity.ok(Map.of("message", "Đăng ký push token thành công"));
    }

    // POST /api/auth/forgot-password
    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        return ResponseEntity.ok(authService.forgotPassword(request));
    }
}
