package com.cafe.repository;

import com.cafe.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Integer> {
    Optional<User> findByUsername(String username);
    boolean existsByUsername(String username);

    @Query("SELECT u FROM User u WHERE u.role.name IN ('STAFF', 'MANAGER', 'ADMIN') AND u.id NOT IN (SELECT e.user.id FROM Employee e)")
    List<User> findUnassignedStaffAndManagers();

    @Query("SELECT u FROM User u WHERE u.role.name IN ('ADMIN', 'MANAGER', 'STAFF') AND u.pushToken IS NOT NULL")
    List<User> findStaffWithPushTokens();
}

