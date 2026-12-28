package com.resumeanalyser.service;

import com.resumeanalyser.dto.AuthDto;
import com.resumeanalyser.model.User;
import com.resumeanalyser.repository.UserRepository;
import com.resumeanalyser.security.JwtUtil;
import com.resumeanalyser.security.UserDetailsServiceImpl;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authManager;
    private final UserDetailsServiceImpl userDetailsService;
    private final EmailService emailService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       JwtUtil jwtUtil, AuthenticationManager authManager,
                       UserDetailsServiceImpl userDetailsService, EmailService emailService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.authManager = authManager;
        this.userDetailsService = userDetailsService;
        this.emailService = emailService;
    }

    public String register(AuthDto.RegisterRequest req) {
        if (userRepository.existsByEmail(req.getEmail())) {
            throw new IllegalArgumentException("Email already registered");
        }
        User user = new User();
        user.setName(req.getName());
        user.setEmail(req.getEmail());
        user.setPassword(passwordEncoder.encode(req.getPassword()));
        String token = UUID.randomUUID().toString();
        user.setVerificationToken(token);
        // Auto-enable if mail is not configured
        user.setEnabled(true);
        userRepository.save(user);
        emailService.sendVerification(user.getEmail(), token);
        return "Registration successful. Please verify your email.";
    }

    public AuthDto.AuthResponse login(AuthDto.LoginRequest req) {
        authManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.getEmail(), req.getPassword()));
        User user = userRepository.findByEmail(req.getEmail())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        UserDetails details = userDetailsService.loadUserByUsername(req.getEmail());
        String token = jwtUtil.generateToken(details);
        return new AuthDto.AuthResponse(token, user.getName(), user.getEmail(), user.getRole().name());
    }

    public String verifyEmail(String token) {
        User user = userRepository.findByVerificationToken(token)
                .orElseThrow(() -> new IllegalArgumentException("Invalid token"));
        user.setEnabled(true);
        user.setVerificationToken(null);
        userRepository.save(user);
        return "Email verified successfully.";
    }
}
