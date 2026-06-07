package com.cafe.controller;

import com.cafe.dto.request.ForgotPasswordRequest;
import com.cafe.dto.request.LoginRequest;
import com.cafe.dto.request.RegisterRequest;
import com.cafe.dto.request.ProfileRequest;
import com.cafe.dto.response.LoginResponse;
import com.cafe.dto.response.UserProfileResponse;
import com.cafe.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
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

    // GET /api/auth/profile
    @GetMapping("/profile")
    public ResponseEntity<UserProfileResponse> getProfile(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(authService.getProfile(principal.getName()));
    }

    // PUT /api/auth/profile
    @PutMapping("/profile")
    public ResponseEntity<UserProfileResponse> updateProfile(@Valid @RequestBody ProfileRequest request, Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(authService.updateProfile(principal.getName(), request));
    }
}
