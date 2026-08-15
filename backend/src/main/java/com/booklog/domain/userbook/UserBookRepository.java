package com.booklog.domain.userbook;

import com.booklog.common.enums.ReadingStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserBookRepository extends JpaRepository<UserBook, Long> {

    @EntityGraph(attributePaths = {"book"})
    List<UserBook> findByUserId(Long userId);

    @EntityGraph(attributePaths = {"book"})
    List<UserBook> findByUserIdAndStatus(Long userId, ReadingStatus status);

    @EntityGraph(attributePaths = {"book"})
    Optional<UserBook> findByUserIdAndId(Long userId, Long id);

    @EntityGraph(attributePaths = {"book"})
    Optional<UserBook> findByUserIdAndBookId(Long userId, Long bookId);
}
