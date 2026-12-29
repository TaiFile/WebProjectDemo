package com.demo.infrastructure.security;

import com.demo.common.exception.TooManyRequestsException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.HashMap;
import java.util.Map;

// shortcut: contagem na memória e por IP da conexão; com várias instâncias, use um armazenamento
// compartilhado, e atrás de proxy, configure server.forward-headers-strategy.
@Component
public class RateLimitInterceptor implements HandlerInterceptor, WebMvcConfigurer {

    private static final int LIMIT = 10;
    private static final long WINDOW_MS = 60_000;

    private final Map<String, Integer> hits = new HashMap<>();
    private long windowEnd;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(this).addPathPatterns("/auth/login", "/auth/register");
    }

    @Override
    public synchronized boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        long now = System.currentTimeMillis();
        if (now >= windowEnd) {
            hits.clear();
            windowEnd = now + WINDOW_MS;
        }

        if (hits.merge(handler + " " + request.getRemoteAddr(), 1, Integer::sum) > LIMIT) {
            response.setHeader("Retry-After", String.valueOf((windowEnd - now + 999) / 1000));
            throw new TooManyRequestsException("Muitas tentativas. Tente novamente em instantes.");
        }
        return true;
    }
}
