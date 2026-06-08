package com.rewear.service;

import com.rewear.model.Item;
import com.rewear.model.Item.ItemStatus;
import com.rewear.model.User;
import com.rewear.repository.ItemRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class ItemService {

    private final ItemRepository itemRepository;

    @Value("${app.upload.dir}")
    private String uploadDir;

    public ItemService(ItemRepository itemRepository) {
        this.itemRepository = itemRepository;
    }

    public Item createItem(User owner, String title, String description, String category, String type,
                          String size, String conditionInfo, String tags, MultipartFile imageFile,
                          Integer pointsValue, String wantedCategory, String wantedSize) throws IOException {
        String imageUrl = null;
        if (imageFile != null && !imageFile.isEmpty()) {
            File uploadFolder = new File(uploadDir).getAbsoluteFile();
            if (!uploadFolder.exists()) {
                uploadFolder.mkdirs();
            }
            String fileName = System.currentTimeMillis() + "_" + imageFile.getOriginalFilename().replaceAll("\\s+", "_");
            File destination = new File(uploadFolder, fileName);
            java.nio.file.Files.copy(imageFile.getInputStream(), destination.toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
            imageUrl = "/uploads/" + fileName;
        }

        Item item = new Item();
        item.setOwner(owner);
        item.setTitle(title);
        item.setDescription(description);
        item.setCategory(category);
        item.setType(type);
        item.setSize(size);
        item.setConditionInfo(conditionInfo);
        item.setTags(tags);
        item.setImageUrl(imageUrl);
        item.setStatus(ItemStatus.PENDING_APPROVAL); // Awaiting admin approval by default
        item.setPointsValue(pointsValue != null ? pointsValue : 100);
        item.setWantedCategory(wantedCategory);
        item.setWantedSize(wantedSize);

        return itemRepository.save(item);
    }

    public List<Item> getAvailableItems() {
        return itemRepository.findByStatus(ItemStatus.AVAILABLE);
    }

    public List<Item> getPendingItems() {
        return itemRepository.findByStatus(ItemStatus.PENDING_APPROVAL);
    }

    public List<Item> getItemsByOwner(User owner) {
        return itemRepository.findByOwner(owner);
    }

    public Optional<Item> getItemById(Long id) {
        return itemRepository.findById(id);
    }

    public Item updateItemStatus(Long id, ItemStatus status) {
        Item item = itemRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Item not found with id: " + id));
        item.setStatus(status);
        return itemRepository.save(item);
    }

    public void deleteItem(Item item) {
        itemRepository.delete(item);
    }

    public List<Item> findMatchesForItem(Item item) {
        // Find potential trade items:
        // Must belong to someone else, must be available.
        List<Item> others = itemRepository.findByOwnerNotAndStatus(item.getOwner(), ItemStatus.AVAILABLE);
        List<Item> directMatches = new ArrayList<>();
        List<Item> partialMatches = new ArrayList<>();

        for (Item other : others) {
            // Check if item's owner wants the other's item
            boolean ownerWantsOther = matchesCriteria(other.getCategory(), item.getWantedCategory())
                    && matchesCriteria(other.getSize(), item.getWantedSize());

            // Check if other's owner wants the item
            boolean otherWantsOwner = matchesCriteria(item.getCategory(), other.getWantedCategory())
                    && matchesCriteria(item.getSize(), other.getWantedSize());

            if (ownerWantsOther && otherWantsOwner) {
                directMatches.add(other);
            } else if (ownerWantsOther) {
                partialMatches.add(other);
            }
        }

        // Direct matches first, then partial matches
        List<Item> result = new ArrayList<>(directMatches);
        for (Item p : partialMatches) {
            if (!result.contains(p)) {
                result.add(p);
            }
        }
        return result;
    }

    private boolean matchesCriteria(String itemValue, String targetValue) {
        if (targetValue == null || targetValue.trim().isEmpty() || "Any".equalsIgnoreCase(targetValue)) {
            return true; // If target criteria is unspecified/any, it counts as a match
        }
        if (itemValue == null) {
            return false;
        }
        return itemValue.trim().equalsIgnoreCase(targetValue.trim());
    }

    public Item save(Item item) {
        return itemRepository.save(item);
    }
}
