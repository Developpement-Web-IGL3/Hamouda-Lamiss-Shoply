package tn.shoply.model;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<OrderEntity, String> {
    List<OrderEntity> findAllByOrderByOrderDateDesc();
    List<OrderEntity> findByUserIdOrderByOrderDateDesc(Long userId);
}
