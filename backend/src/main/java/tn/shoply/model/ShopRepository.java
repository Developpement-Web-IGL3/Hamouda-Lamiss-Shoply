package tn.shoply.model;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ShopRepository extends JpaRepository<ShopEntity, Long> {
    List<ShopEntity> findAllByOrderByIdAsc();
}
