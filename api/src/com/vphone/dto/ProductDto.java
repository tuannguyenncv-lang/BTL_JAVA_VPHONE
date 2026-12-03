package com.vphone.dto;

import java.util.List;
import java.util.Map;

public class ProductDto {
    private String id;
    private String name;
    private String brand;
    private String category;
    private Long price;
    private Long originalPrice;
    private String statusNote;
    private String image;
    private List<String> storages;
    private List<Map<String, String>> colors;
    private String description;
    private List<Map<String, String>> specs;
    private Boolean inStock;
    private Boolean isVisible;
    private String createdAt;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getBrand() { return brand; }
    public void setBrand(String brand) { this.brand = brand; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public Long getPrice() { return price; }
    public void setPrice(Long price) { this.price = price; }

    public Long getOriginalPrice() { return originalPrice; }
    public void setOriginalPrice(Long originalPrice) { this.originalPrice = originalPrice; }

    public String getStatusNote() { return statusNote; }
    public void setStatusNote(String statusNote) { this.statusNote = statusNote; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public List<String> getStorages() { return storages; }
    public void setStorages(List<String> storages) { this.storages = storages; }

    public List<Map<String, String>> getColors() { return colors; }
    public void setColors(List<Map<String, String>> colors) { this.colors = colors; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public List<Map<String, String>> getSpecs() { return specs; }
    public void setSpecs(List<Map<String, String>> specs) { this.specs = specs; }

    public Boolean getInStock() { return inStock; }
    public void setInStock(Boolean inStock) { this.inStock = inStock; }

    public Boolean getIsVisible() { return isVisible; }
    public void setIsVisible(Boolean isVisible) { this.isVisible = isVisible; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}

