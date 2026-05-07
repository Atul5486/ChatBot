package com.chatbot.repository;

import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import com.chatbot.model.User;

public interface UserRepository extends MongoRepository<User, String> {

    Optional<User> findByEmail(String email);

    @Query("{ 'email': ?0, 'deleted': { $ne: true } }")
    Optional<User> findActiveByEmail(String email);

    Optional<User> findByVerificationToken(String verificationToken);

    boolean existsByEmail(String email);

    @Query(value = "{ 'email': ?0, 'deleted': { $ne: true } }", exists = true)
    boolean existsActiveByEmail(String email);
}
