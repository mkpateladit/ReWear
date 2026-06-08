package com.rewear.model;

import jakarta.persistence.*;
import java.util.Objects;

@Entity
@Table(name = "items")
public class Item {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", nullable = false)
    private User owner;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false)
    private String category; // e.g., Top, Bottom, Outerwear, Shoes, etc.

    @Column(nullable = false)
    private String type; // e.g., Casual, Formal, Sportswear

    @Column(nullable = false)
    private String size; // e.g., S, M, L, XL, etc.

    @Column(nullable = false)
    private String conditionInfo; // e.g., New, Like New, Good, Fair

    private String tags; // e.g., vintage, cotton, summer (comma separated)

    private String imageUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ItemStatus status = ItemStatus.PENDING_APPROVAL;

    @Column(nullable = false)
    private Integer pointsValue = 100; // Value assigned to this item in points

    // Target swapping criteria (for the matching algorithm)
    private String wantedCategory; // The category the user wants in return
    private String wantedSize;     // The size the user wants in return

    public enum ItemStatus {
        PENDING_APPROVAL, AVAILABLE, SWAPPED
    }

    public Item() {}

    public Item(User owner, String title, String description, String category, String type, String size, String conditionInfo, String tags, String imageUrl, ItemStatus status, Integer pointsValue, String wantedCategory, String wantedSize) {
        this.owner = owner;
        this.title = title;
        this.description = description;
        this.category = category;
        this.type = type;
        this.size = size;
        this.conditionInfo = conditionInfo;
        this.tags = tags;
        this.imageUrl = imageUrl;
        this.status = status;
        this.pointsValue = pointsValue;
        this.wantedCategory = wantedCategory;
        this.wantedSize = wantedSize;
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getOwner() {
        return owner;
    }

    public void setOwner(User owner) {
        this.owner = owner;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getSize() {
        return size;
    }

    public void setSize(String size) {
        this.size = size;
    }

    public String getConditionInfo() {
        return conditionInfo;
    }

    public void setConditionInfo(String conditionInfo) {
        this.conditionInfo = conditionInfo;
    }

    public String getTags() {
        return tags;
    }

    public void setTags(String tags) {
        this.tags = tags;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public ItemStatus getStatus() {
        return status;
    }

    public void setStatus(ItemStatus status) {
        this.status = status;
    }

    public Integer getPointsValue() {
        return pointsValue;
    }

    public void setPointsValue(Integer pointsValue) {
        this.pointsValue = pointsValue;
    }

    public String getWantedCategory() {
        return wantedCategory;
    }

    public void setWantedCategory(String wantedCategory) {
        this.wantedCategory = wantedCategory;
    }

    public String getWantedSize() {
        return wantedSize;
    }

    public void setWantedSize(String wantedSize) {
        this.wantedSize = wantedSize;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Item item = (Item) o;
        return Objects.equals(id, item.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
