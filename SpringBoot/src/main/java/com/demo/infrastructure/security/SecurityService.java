package com.demo.infrastructure.security;

import com.demo.domain.User;
import com.demo.features.users.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class SecurityService {

    private final UserRepository userRepository;

    public SecurityService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public boolean isOwner(Authentication authentication, String userId) {
        if (authentication == null || userId == null) {
            return false;
        }
        return authentication.getName().equals(userId);
    }

    public boolean isAdminOrOwner(Authentication authentication, String userId) {
        if (authentication == null) {
            return false;
        }

        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(auth -> auth.getAuthority().equals("ROLE_ADMIN"));

        return isAdmin || authentication.getName().equals(userId);
    }

    public boolean canAccessProduct(Authentication authentication, String productCreatorId) {
        return isAdminOrOwner(authentication, productCreatorId);
    }

    public boolean canAccessAddress(Authentication authentication, String addressUserId) {
        return isAdminOrOwner(authentication, addressUserId);
    }

    public boolean canAccessPayment(Authentication authentication, String paymentUserId) {
        return isAdminOrOwner(authentication, paymentUserId);
    }

    public boolean hasEmailConfirmed(Authentication authentication) {
        if (authentication == null) {
            return false;
        }

        String userId = authentication.getName();
        Optional<User> user = userRepository.findById(userId);

        return user.map(User::getEmailConfirmed).orElse(false);
    }
}
