package com.cafe.service;

import com.cafe.dto.request.ForgotPasswordRequest;
import com.cafe.dto.request.LoginRequest;
import com.cafe.dto.request.RegisterRequest;
import com.cafe.dto.request.ProfileRequest;
import com.cafe.dto.response.LoginResponse;
import com.cafe.dto.response.UserProfileResponse;
import com.cafe.entity.Role;
import com.cafe.entity.User;
import com.cafe.repository.RoleRepository;
import com.cafe.repository.UserRepository;
import com.cafe.security.JwtUtil;
import org.springframework.transaction.annotation.Transactional;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final Set<String> APP_ROLES = Set.of(
            "ADMIN",
            "MANAGER",
            "STAFF",
            "CUSTOMER"
    );

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new RuntimeException("Tài khoản không tồn tại"));

        if (!user.getIsActive()) {
            throw new RuntimeException("Tài khoản đã bị khóa");
        }

        String role = user.getRole().getName();
        if (role == null || !APP_ROLES.contains(role.toUpperCase())) {
            throw new RuntimeException("Tài khoản không được phép đăng nhập vào ứng dụng");
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new RuntimeException("Mật khẩu không đúng");
        }

        String token = jwtUtil.generateToken(user.getUsername(), user.getRole().getName());

        return LoginResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .userId(user.getId())
                .username(user.getUsername())
                .fullName(user.getFullName())
                .role(user.getRole().getName())
                .phone(user.getPhone())
                .deliveryAddress(user.getDeliveryAddress())
                .provinceCode(user.getProvinceCode())
                .provinceName(user.getProvinceName())
                .districtCode(user.getDistrictCode())
                .districtName(user.getDistrictName())
                .wardCode(user.getWardCode())
                .wardName(user.getWardName())
                .build();
    }

    public Map<String, String> register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new RuntimeException("Tài khoản đã tồn tại");
        }

        Role role = roleRepository.findByNameIgnoreCase("CUSTOMER")
                .orElseThrow(() -> new RuntimeException("Không tìm thấy role CUSTOMER"));

        User user = User.builder()
                .fullName(request.getFullName().trim())
                .username(request.getUsername().trim())
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone())
                .role(role)
                .isActive(true)
                .build();

        userRepository.save(user);
        return Map.of("message", "Đăng ký thành công");
    }

    @Transactional
    public void savePushToken(String username, String token) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Tài khoản không tồn tại"));
        user.setPushToken(token);
        userRepository.save(user);
    }

    @Transactional
    public Map<String, String> forgotPassword(ForgotPasswordRequest request) {
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new RuntimeException("Tài khoản không tồn tại"));

        String userPhone = user.getPhone() != null ? user.getPhone().trim() : "";
        String reqPhone = request.getPhone() != null ? request.getPhone().trim() : "";

        if (userPhone.isEmpty() || !userPhone.equals(reqPhone)) {
            throw new RuntimeException("Số điện thoại không khớp với đăng ký của tài khoản");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword().trim()));
        userRepository.save(user);
        return Map.of("message", "Đặt lại mật khẩu thành công");
    }

    public UserProfileResponse getProfile(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Tài khoản không tồn tại"));

        return UserProfileResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .fullName(user.getFullName())
                .role(user.getRole().getName())
                .phone(user.getPhone())
                .deliveryAddress(user.getDeliveryAddress())
                .provinceCode(user.getProvinceCode())
                .provinceName(user.getProvinceName())
                .districtCode(user.getDistrictCode())
                .districtName(user.getDistrictName())
                .wardCode(user.getWardCode())
                .wardName(user.getWardName())
                .build();
    }

    @Transactional
    public UserProfileResponse updateProfile(String username, ProfileRequest request) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Tài khoản không tồn tại"));

        user.setFullName(request.getFullName().trim());
        user.setPhone(request.getPhone() != null ? request.getPhone().trim() : null);
        user.setDeliveryAddress(request.getDeliveryAddress() != null ? request.getDeliveryAddress().trim() : null);
        user.setProvinceCode(request.getProvinceCode());
        user.setProvinceName(request.getProvinceName());
        user.setDistrictCode(request.getDistrictCode());
        user.setDistrictName(request.getDistrictName());
        user.setWardCode(request.getWardCode());
        user.setWardName(request.getWardName());

        userRepository.save(user);

        return UserProfileResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .fullName(user.getFullName())
                .role(user.getRole().getName())
                .phone(user.getPhone())
                .deliveryAddress(user.getDeliveryAddress())
                .provinceCode(user.getProvinceCode())
                .provinceName(user.getProvinceName())
                .districtCode(user.getDistrictCode())
                .districtName(user.getDistrictName())
                .wardCode(user.getWardCode())
                .wardName(user.getWardName())
                .build();
    }
}
