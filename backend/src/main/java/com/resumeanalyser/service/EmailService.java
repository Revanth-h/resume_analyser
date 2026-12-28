package com.resumeanalyser.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class EmailService {

    @Autowired(required = false)
    private JavaMailSender mailSender;

    public void sendVerification(String to, String token) {
        if (mailSender == null) {
            log.info("Mail not configured. Verification token for {}: {}", to, token);
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setTo(to);
            msg.setSubject("Verify your Resume Analyser account");
            msg.setText("Click the link to verify: http://localhost:3000/verify?token=" + token);
            mailSender.send(msg);
        } catch (Exception e) {
            log.warn("Email sending failed: {}", e.getMessage());
        }
    }
}
