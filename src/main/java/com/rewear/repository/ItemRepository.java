package com.rewear.repository;

import com.rewear.model.Item;
import com.rewear.model.Item.ItemStatus;
import com.rewear.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ItemRepository extends JpaRepository<Item, Long> {
    List<Item> findByStatus(ItemStatus status);
    List<Item> findByOwner(User owner);
    List<Item> findByOwnerNotAndStatus(User owner, ItemStatus status);
}
