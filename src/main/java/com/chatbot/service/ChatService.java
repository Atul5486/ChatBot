package com.chatbot.service;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.chatbot.dto.ChatResponse;
import com.chatbot.dto.ChatSessionResponse;
import com.chatbot.model.ChatMessage;
import com.chatbot.model.ChatSession;
import com.chatbot.model.User;
import com.chatbot.repository.ChatMessageRepository;
import com.chatbot.repository.ChatSessionRepository;
import com.google.genai.Client;
import com.google.genai.types.GenerateContentResponse;

@Service
public class ChatService {

    private static final String DEFAULT_CHAT_TITLE = "New Chat";

    private final Client client;
    private final ChatMessageRepository chatMessageRepository;
    private final ChatSessionRepository chatSessionRepository;

    public ChatService(Client client, ChatMessageRepository chatMessageRepository, ChatSessionRepository chatSessionRepository) {
        this.client = client;
        this.chatMessageRepository = chatMessageRepository;
        this.chatSessionRepository = chatSessionRepository;
    }

    public ChatResponse chat(User user, String prompt, String chatId) {
        ChatSession session = resolveSession(user, chatId);
        String aiText;
        try {
            GenerateContentResponse response = client.models.generateContent("gemini-2.5-flash", prompt, null);
            aiText = response.text();
        } catch (Exception ex) {
            aiText = "Unable to fetch AI response right now. Please try again.";
        }

        ChatMessage message = new ChatMessage();
        message.setUserId(user.getId());
        message.setChatId(session.getId());
        message.setUserMessage(prompt);
        message.setAiResponse(aiText);
        message.setCreatedAt(Instant.now());
        chatMessageRepository.save(message);

        updateSessionMetadata(session, prompt, message.getCreatedAt());
        return new ChatResponse(session.getId(), message.getUserMessage(), message.getAiResponse(), message.getCreatedAt());
    }

    public List<ChatResponse> getHistory(User user, String chatId) {
        ChatSession session = resolveSession(user, chatId);
        return chatMessageRepository.findByUserIdAndChatIdOrderByCreatedAtAsc(user.getId(), session.getId()).stream()
                .map(msg -> new ChatResponse(msg.getChatId(), msg.getUserMessage(), msg.getAiResponse(), msg.getCreatedAt()))
                .toList();
    }

    public List<ChatSessionResponse> getSessions(User user) {
        return chatSessionRepository.findByUserIdOrderByUpdatedAtDesc(user.getId()).stream()
                .map(this::mapSession)
                .toList();
    }

    public ChatSessionResponse createSession(User user) {
        Instant now = Instant.now();
        ChatSession session = new ChatSession();
        session.setUserId(user.getId());
        session.setTitle(DEFAULT_CHAT_TITLE);
        session.setCreatedAt(now);
        session.setUpdatedAt(now);
        ChatSession created = chatSessionRepository.save(session);
        return mapSession(created);
    }

    public void deleteSession(User user, String chatId) {
        ChatSession session = chatSessionRepository.findByIdAndUserId(chatId, user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Chat session not found"));
        chatMessageRepository.deleteByUserIdAndChatId(user.getId(), session.getId());
        chatSessionRepository.delete(session);
    }

    private ChatSession resolveSession(User user, String chatId) {
        if (StringUtils.hasText(chatId)) {
            return chatSessionRepository.findByIdAndUserId(chatId, user.getId())
                    .orElseThrow(() -> new IllegalArgumentException("Chat session not found"));
        }

        return chatSessionRepository.findByUserIdOrderByUpdatedAtDesc(user.getId()).stream()
                .findFirst()
                .orElseGet(() -> {
                    Instant now = Instant.now();
                    ChatSession session = new ChatSession();
                    session.setUserId(user.getId());
                    session.setTitle(DEFAULT_CHAT_TITLE);
                    session.setCreatedAt(now);
                    session.setUpdatedAt(now);
                    return chatSessionRepository.save(session);
                });
    }

    private void updateSessionMetadata(ChatSession session, String prompt, Instant timestamp) {
        if (!StringUtils.hasText(session.getTitle()) || Objects.equals(session.getTitle(), DEFAULT_CHAT_TITLE)) {
            session.setTitle(generateTitle(prompt));
        }
        session.setUpdatedAt(timestamp);
        chatSessionRepository.save(session);
    }

    private String generateTitle(String prompt) {
        String normalized = prompt == null ? "" : prompt.trim().replaceAll("\\s+", " ");
        if (!StringUtils.hasText(normalized)) {
            return DEFAULT_CHAT_TITLE;
        }
        return normalized.length() > 36 ? normalized.substring(0, 36) + "..." : normalized;
    }

    private ChatSessionResponse mapSession(ChatSession session) {
        return new ChatSessionResponse(session.getId(), session.getTitle(), session.getCreatedAt(), session.getUpdatedAt());
    }
}
