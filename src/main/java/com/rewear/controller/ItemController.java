package com.rewear.controller;

import com.rewear.model.Item;
import com.rewear.model.Item.ItemStatus;
import com.rewear.model.User;
import com.rewear.service.ItemService;
import com.rewear.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ItemController {

    private final ItemService itemService;
    private final UserService userService;

    public ItemController(ItemService itemService, UserService userService) {
        this.itemService = itemService;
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

    @GetMapping("/items")
    public ResponseEntity<List<Item>> getAvailableItems() {
        return ResponseEntity.ok(itemService.getAvailableItems());
    }

    @GetMapping("/items/{id}")
    public ResponseEntity<?> getItemById(@PathVariable Long id) {
        return itemService.getItemById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/items")
    public ResponseEntity<?> createItem(
            @RequestParam("title") String title,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam("category") String category,
            @RequestParam("type") String type,
            @RequestParam("size") String size,
            @RequestParam("conditionInfo") String conditionInfo,
            @RequestParam(value = "tags", required = false) String tags,
            @RequestParam(value = "imageFile", required = false) MultipartFile imageFile,
            @RequestParam(value = "pointsValue", required = false) Integer pointsValue,
            @RequestParam(value = "wantedCategory", required = false) String wantedCategory,
            @RequestParam(value = "wantedSize", required = false) String wantedSize
    ) {
        try {
            User owner = getAuthenticatedUser();
            Item item = itemService.createItem(
                    owner, title, description, category, type, size, conditionInfo, tags,
                    imageFile, pointsValue, wantedCategory, wantedSize
            );
            return ResponseEntity.ok(item);
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }

    @GetMapping("/items/my-inventory")
    public ResponseEntity<List<Item>> getMyInventory() {
        User owner = getAuthenticatedUser();
        return ResponseEntity.ok(itemService.getItemsByOwner(owner));
    }

    @GetMapping("/items/{id}/matches")
    public ResponseEntity<?> getItemMatches(@PathVariable Long id) {
        try {
            Item item = itemService.getItemById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Item not found"));

            User activeUser = getAuthenticatedUser();
            if (!item.getOwner().getId().equals(activeUser.getId())) {
                return ResponseEntity.status(403).body(Map.of("error", "You do not own this item"));
            }

            List<Item> matches = itemService.findMatchesForItem(item);
            return ResponseEntity.ok(matches);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // Admin endpoints (mapped under /api/admin)

    @GetMapping("/admin/items/pending")
    public ResponseEntity<List<Item>> getPendingItems() {
        return ResponseEntity.ok(itemService.getPendingItems());
    }

    @PutMapping("/admin/items/{id}/status")
    public ResponseEntity<?> updateItemStatus(
            @PathVariable Long id,
            @RequestParam("status") String statusStr
    ) {
        try {
            ItemStatus status = ItemStatus.valueOf(statusStr.toUpperCase());
            Item item = itemService.updateItemStatus(id, status);
            return ResponseEntity.ok(item);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/admin/items/{id}")
    public ResponseEntity<?> deleteSpamItem(@PathVariable Long id) {
        try {
            Item item = itemService.getItemById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Item not found"));
            itemService.deleteItem(item);
            return ResponseEntity.ok(Map.of("message", "Item deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
