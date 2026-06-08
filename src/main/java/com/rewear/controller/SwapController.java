package com.rewear.controller;

import com.rewear.model.SwapRequest;
import com.rewear.model.Transaction;
import com.rewear.model.User;
import com.rewear.service.SwapService;
import com.rewear.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/swaps")
public class SwapController {

    private final SwapService swapService;
    private final UserService userService;

    public SwapController(SwapService swapService, UserService userService) {
        this.swapService = swapService;
        this.userService = userService;
    }

    private User getAuthenticatedUser() {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (principal instanceof UserDetails) {
            String username = ((UserDetails) principal).getUsername();
            return userService.findByUsername(username)
                    .orElseThrow(() -> new IllegalArgumentException("User not found"));
        }
        throw new IllegalStateException("User is not authenticated");
    }

    @PostMapping("/request")
    public ResponseEntity<?> proposeSwap(
            @RequestParam("requestedItemId") Long requestedItemId,
            @RequestParam("offeredItemId") Long offeredItemId
    ) {
        try {
            User requester = getAuthenticatedUser();
            SwapRequest swapRequest = swapService.proposeSwap(requester, requestedItemId, offeredItemId);
            return ResponseEntity.ok(swapRequest);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/sent")
    public ResponseEntity<List<SwapRequest>> getSentRequests() {
        User requester = getAuthenticatedUser();
        return ResponseEntity.ok(swapService.getSentRequests(requester));
    }

    @GetMapping("/received")
    public ResponseEntity<List<SwapRequest>> getReceivedRequests() {
        User owner = getAuthenticatedUser();
        return ResponseEntity.ok(swapService.getReceivedRequests(owner));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> handleSwapStatus(
            @PathVariable Long id,
            @RequestParam("status") String status
    ) {
        try {
            User owner = getAuthenticatedUser();
            SwapRequest result;
            if ("ACCEPTED".equalsIgnoreCase(status)) {
                result = swapService.acceptSwap(id, owner);
            } else if ("REJECTED".equalsIgnoreCase(status)) {
                result = swapService.rejectSwap(id, owner);
            } else {
                return ResponseEntity.badRequest().body(Map.of("error", "Invalid status value. Use ACCEPTED or REJECTED."));
            }
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/redeem/{itemId}")
    public ResponseEntity<?> redeemWithPoints(@PathVariable Long itemId) {
        try {
            User buyer = getAuthenticatedUser();
            swapService.redeemWithPoints(buyer, itemId);
            return ResponseEntity.ok(Map.of("message", "Item redeemed successfully via points!"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<Transaction>> getTransactions() {
        User user = getAuthenticatedUser();
        return ResponseEntity.ok(swapService.getTransactionHistory(user));
    }
}
