package com.chatbot.dto;

import java.time.Instant;

public class ChatResponse {

    private String chatId;
    private String userMessage;
    private String aiResponse;
    private Instant createdAt;

    public ChatResponse() {
    }

    public ChatResponse(String chatId, String userMessage, String aiResponse, Instant createdAt) {
        this.chatId = chatId;
        this.userMessage = userMessage;
        this.aiResponse = aiResponse;
        this.createdAt = createdAt;
    }

    public String getChatId() {
        return chatId;
    }

    public void setChatId(String chatId) {
        this.chatId = chatId;
    }

    public String getUserMessage() {
        return userMessage;
    }

    public void setUserMessage(String userMessage) {
        this.userMessage = userMessage;
    }

    public String getAiResponse() {
        return aiResponse;
    }

    public void setAiResponse(String aiResponse) {
        this.aiResponse = aiResponse;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
