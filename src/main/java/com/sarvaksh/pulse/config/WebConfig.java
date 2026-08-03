package com.sarvaksh.pulse.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    /**
     * Comma-separated allowed origins.
     * Dev default: localhost:3000 (Vite dev server)
     * Override in application-prod.yml:
     *   pulse.cors.allowed-origins=https://pulse.yourdomain.com
     */
    @Value("${pulse.cors.allowed-origins:http://localhost:3000}")
    private String[] allowedOrigins;

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
            .allowedOrigins(
                "http://localhost:3000",
                "http://localhost:3001"
            )
            .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
            .allowedHeaders("*")
            .allowCredentials(true);

        registry.addMapping("/ws/**")
            .allowedOrigins(
                "http://localhost:3000",
                "http://localhost:3001"
            )
            .allowedMethods("*")
            .allowedHeaders("*")
            .allowCredentials(true);
}

    // @Override
    // public void addCorsMappings(CorsRegistry registry) {
    //     registry.addMapping("/api/**")
    //             .allowedOrigins(allowedOrigins)
    //             .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
    //             .allowedHeaders("Content-Type", "Authorization")
    //             .allowCredentials(true)
    //             .maxAge(3600);

    //     // WebSocket endpoint
    //     registry.addMapping("/ws/**")
    //             .allowedOrigins(allowedOrigins)
    //             .allowedMethods("GET", "POST", "OPTIONS")
    //             .allowedHeaders("*")
    //             .allowCredentials(true);
    // }
}