package com.chatbot.service;

import java.time.Instant;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.PropertySource;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.chatbot.dto.AuthRequest;
import com.chatbot.dto.AuthResponse;
import com.chatbot.model.User;
import com.chatbot.repository.UserRepository;
import com.chatbot.security.JwtService;

@Service
@PropertySource("classpath:application.properties")
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    @Value("${app.base-url}")
    private String appBaseUrl;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, EmailService emailService,
            JwtService jwtService, AuthenticationManager authenticationManager) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
    }

    public String register(AuthRequest request) {
        if (userRepository.existsActiveByEmail(request.getEmail())) {
            return "Email is already registered";
        }

        String verificationToken = UUID.randomUUID().toString();

        User user = new User();
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setEnabled(false);
        user.setDeleted(false);
        user.setDeletedAt(null);
        user.setVerificationToken(verificationToken);
        user.setCreatedAt(Instant.now());
        userRepository.save(user);

        String verifyUrl = appBaseUrl + "/api/auth/verify?token=" + verificationToken;
        emailService.sendVerificationEmail(request.getEmail(), verifyUrl);

        return "Registration successful. Please verify using the link sent to your email.";
    }

    public String verifyEmail(String token) {
        return userRepository.findByVerificationToken(token)
                .map(user -> {
                    user.setEnabled(true);
                    user.setVerificationToken(null);
                    userRepository.save(user);
                    return "Email verified successfully. You can now login.";
                })
                .orElse("Invalid or expired verification token");
    }

    public AuthResponse login(AuthRequest request) {
        User user = userRepository.findActiveByEmail(request.getEmail()).orElse(null);
        if (user == null) {
            return new AuthResponse(null, "User not found");
        }
        if (!user.isEnabled()) {
            return new AuthResponse(null, "Please verify your email before logging in");
        }

        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));

            if (authentication.isAuthenticated()) {
                String token = jwtService.generateToken(request.getEmail());
                return new AuthResponse(token, "Login successful");
            }
            return new AuthResponse(null, "Invalid credentials");
        } catch (AuthenticationException ex) {
            return new AuthResponse(null, "Invalid credentials");
        }
    }

    public String softDeleteAccount(User user) {
        User existing = userRepository.findById(user.getId()).orElse(null);
        if (existing == null) {
            return "User not found";
        }

        existing.setDeleted(true);
        existing.setDeletedAt(Instant.now());
        existing.setEnabled(false);
        existing.setVerificationToken(null);
        userRepository.save(existing);
        return "Account deactivated successfully";
    }
}
