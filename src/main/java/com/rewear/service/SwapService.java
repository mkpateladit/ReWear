package com.rewear.service;

import com.rewear.model.Item;
import com.rewear.model.Item.ItemStatus;
import com.rewear.model.SwapRequest;
import com.rewear.model.SwapRequest.SwapStatus;
import com.rewear.model.Transaction;
import com.rewear.model.Transaction.TransactionType;
import com.rewear.model.User;
import com.rewear.repository.ItemRepository;
import com.rewear.repository.SwapRequestRepository;
import com.rewear.repository.TransactionRepository;
import com.rewear.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SwapService {

    private final SwapRequestRepository swapRequestRepository;
    private final ItemRepository itemRepository;
    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;

    public SwapService(SwapRequestRepository swapRequestRepository, ItemRepository itemRepository,
                       UserRepository userRepository, TransactionRepository transactionRepository) {
        this.swapRequestRepository = swapRequestRepository;
        this.itemRepository = itemRepository;
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional
    public SwapRequest proposeSwap(User requester, Long requestedItemId, Long offeredItemId) {
        Item requestedItem = itemRepository.findById(requestedItemId)
                .orElseThrow(() -> new IllegalArgumentException("Requested item not found"));
        Item offeredItem = itemRepository.findById(offeredItemId)
                .orElseThrow(() -> new IllegalArgumentException("Offered item not found"));

        if (requestedItem.getStatus() != ItemStatus.AVAILABLE) {
            throw new IllegalArgumentException("Requested item is no longer available");
        }
        if (offeredItem.getStatus() != ItemStatus.AVAILABLE) {
            throw new IllegalArgumentException("Offered item is no longer available");
        }
        if (requestedItem.getOwner().getId().equals(requester.getId())) {
            throw new IllegalArgumentException("You cannot swap with your own item");
        }
        if (!offeredItem.getOwner().getId().equals(requester.getId())) {
            throw new IllegalArgumentException("You do not own the offered item");
        }

        SwapRequest request = new SwapRequest();
        request.setRequester(requester);
        request.setOwner(requestedItem.getOwner());
        request.setRequestedItem(requestedItem);
        request.setOfferedItem(offeredItem);
        request.setStatus(SwapStatus.PENDING);

        return swapRequestRepository.save(request);
    }

    @Transactional
    public SwapRequest acceptSwap(Long requestId, User owner) {
        SwapRequest request = swapRequestRepository.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Swap request not found"));

        if (!request.getOwner().getId().equals(owner.getId())) {
            throw new IllegalArgumentException("You are not authorized to accept this request");
        }
        if (request.getStatus() != SwapStatus.PENDING) {
            throw new IllegalStateException("Swap request is not pending");
        }

        Item requested = request.getRequestedItem();
        Item offered = request.getOfferedItem();

        if (requested.getStatus() != ItemStatus.AVAILABLE || offered.getStatus() != ItemStatus.AVAILABLE) {
            request.setStatus(SwapStatus.REJECTED);
            swapRequestRepository.save(request);
            throw new IllegalStateException("One of the items is no longer available");
        }

        request.setStatus(SwapStatus.ACCEPTED);
        requested.setStatus(ItemStatus.SWAPPED);
        offered.setStatus(ItemStatus.SWAPPED);

        itemRepository.save(requested);
        itemRepository.save(offered);

        // Cancel all other pending swap requests involving either item
        cancelConflictingRequests(requested);
        cancelConflictingRequests(offered);

        return swapRequestRepository.save(request);
    }

    @Transactional
    public SwapRequest rejectSwap(Long requestId, User owner) {
        SwapRequest request = swapRequestRepository.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Swap request not found"));

        if (!request.getOwner().getId().equals(owner.getId())) {
            throw new IllegalArgumentException("You are not authorized to reject this request");
        }
        if (request.getStatus() != SwapStatus.PENDING) {
            throw new IllegalStateException("Swap request is not pending");
        }

        request.setStatus(SwapStatus.REJECTED);
        return swapRequestRepository.save(request);
    }

    @Transactional
    public void redeemWithPoints(User buyer, Long itemId) {
        Item item = itemRepository.findById(itemId)
                .orElseThrow(() -> new IllegalArgumentException("Item not found"));

        if (item.getStatus() != ItemStatus.AVAILABLE) {
            throw new IllegalArgumentException("Item is no longer available");
        }
        if (item.getOwner().getId().equals(buyer.getId())) {
            throw new IllegalArgumentException("You cannot buy your own item");
        }
        if (buyer.getPointsBalance() < item.getPointsValue()) {
            throw new IllegalArgumentException("Insufficient points balance. Requires " + item.getPointsValue() + ", but only has " + buyer.getPointsBalance());
        }

        User seller = item.getOwner();

        // Perform point transaction
        buyer.setPointsBalance(buyer.getPointsBalance() - item.getPointsValue());
        seller.setPointsBalance(seller.getPointsBalance() + item.getPointsValue());

        userRepository.save(buyer);
        userRepository.save(seller);

        // Update item status
        item.setStatus(ItemStatus.SWAPPED);
        itemRepository.save(item);

        // Create transaction statements
        Transaction spentTx = new Transaction(buyer, item.getPointsValue(), TransactionType.SPENT);
        Transaction earnedTx = new Transaction(seller, item.getPointsValue(), TransactionType.EARNED);

        transactionRepository.save(spentTx);
        transactionRepository.save(earnedTx);

        // Cancel all pending swap requests involving this item
        cancelConflictingRequests(item);
    }

    private void cancelConflictingRequests(Item item) {
        List<SwapRequest> requests = swapRequestRepository.findByOfferedItemOrRequestedItem(item, item);
        for (SwapRequest req : requests) {
            if (req.getStatus() == SwapStatus.PENDING) {
                req.setStatus(SwapStatus.REJECTED);
                swapRequestRepository.save(req);
            }
        }
    }

    public List<SwapRequest> getSentRequests(User requester) {
        return swapRequestRepository.findByRequester(requester);
    }

    public List<SwapRequest> getReceivedRequests(User owner) {
        return swapRequestRepository.findByOwner(owner);
    }

    public List<Transaction> getTransactionHistory(User user) {
        return transactionRepository.findByUserOrderByTimestampDesc(user);
    }
}
