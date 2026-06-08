package com.rewear.repository;

import com.rewear.model.Item;
import com.rewear.model.SwapRequest;
import com.rewear.model.SwapRequest.SwapStatus;
import com.rewear.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface SwapRequestRepository extends JpaRepository<SwapRequest, Long> {
    List<SwapRequest> findByRequester(User requester);
    List<SwapRequest> findByOwner(User owner);
    List<SwapRequest> findByOwnerAndStatus(User owner, SwapStatus status);
    List<SwapRequest> findByRequesterAndStatus(User requester, SwapStatus status);
    List<SwapRequest> findByOfferedItemOrRequestedItem(Item offeredItem, Item requestedItem);
}
