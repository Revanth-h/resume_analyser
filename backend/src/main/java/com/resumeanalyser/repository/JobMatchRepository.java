package com.resumeanalyser.repository;

import com.resumeanalyser.model.JobMatch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface JobMatchRepository extends JpaRepository<JobMatch, Long> {
    List<JobMatch> findByUserIdOrderByCreatedAtDesc(Long userId);
}
