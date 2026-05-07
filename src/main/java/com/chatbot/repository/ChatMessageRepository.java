package com.chatbot.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.chatbot.model.ChatMessage;

public interface ChatMessageRepository extends MongoRepository<ChatMessage, String> {

    List<ChatMessage> findByUserIdOrderByCreatedAtAsc(String userId);

    List<ChatMessage> findByUserIdAndChatIdOrderByCreatedAtAsc(String userId, String chatId);

    void deleteByUserIdAndChatId(String userId, String chatId);
}
