package com.chatbot.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.chatbot.dto.ApiMessageResponse;
import com.chatbot.dto.AuthRequest;
import com.chatbot.dto.AuthResponse;
import com.chatbot.model.User;
import com.chatbot.service.AuthService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
@Validated
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiMessageResponse> register(@Valid @RequestBody AuthRequest request) {
        String result = authService.register(request);
        HttpStatus status = result.startsWith("Registration") ? HttpStatus.CREATED : HttpStatus.BAD_REQUEST;
        return ResponseEntity.status(status).body(new ApiMessageResponse(result));
    }

    @GetMapping("/verify")
    public ResponseEntity<ApiMessageResponse> verifyEmail(@RequestParam("token") String token) {
        String result = authService.verifyEmail(token);
        HttpStatus status = result.startsWith("Email verified") ? HttpStatus.OK : HttpStatus.BAD_REQUEST;
        return ResponseEntity.status(status).body(new ApiMessageResponse(result));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody AuthRequest request) {
        AuthResponse response = authService.login(request);
        HttpStatus status = response.getToken() != null ? HttpStatus.OK : HttpStatus.UNAUTHORIZED;
        return ResponseEntity.status(status).body(response);
    }

    @DeleteMapping("/deactivate")
    public ResponseEntity<ApiMessageResponse> deactivate(Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        String result = authService.softDeleteAccount(user);
        HttpStatus status = result.startsWith("Account deactivated") ? HttpStatus.OK : HttpStatus.BAD_REQUEST;
        return ResponseEntity.status(status).body(new ApiMessageResponse(result));
    }
}
