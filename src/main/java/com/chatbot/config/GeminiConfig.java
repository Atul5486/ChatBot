package com.chatbot.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.PropertySource;

import com.google.genai.Client;

@Configuration
@PropertySource("classpath:application.properties")
public class GeminiConfig {

	@Value("${gemini.api.key}")
	private String geminiApiKey;
	
	
    @Bean
    public Client client() {
    	 return Client.builder()
	 	            .apiKey(geminiApiKey)
    	            .build();
    }
}