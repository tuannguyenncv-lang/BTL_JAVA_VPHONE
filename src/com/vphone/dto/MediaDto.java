package com.vphone.dto;

import java.util.List;
import java.util.Map;

public class MediaDto {

    public static class MediaFolderDto {
        private String id;
        private String name;
        private String parentId;
        private String createdAt;

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }

        public String getParentId() { return parentId; }
        public void setParentId(String parentId) { this.parentId = parentId; }

        public String getCreatedAt() { return createdAt; }
        public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
    }

    public static class MediaFileDto {
        private String id;
        private String folderId;
        private String name;
        private String url;
        private String mimeType;
        private String ext;
        private Long sizeBytes;
        private Integer width;
        private Integer height;
        private String createdAt;

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }

        public String getFolderId() { return folderId; }
        public void setFolderId(String folderId) { this.folderId = folderId; }

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }

        public String getUrl() { return url; }
        public void setUrl(String url) { this.url = url; }

        public String getMimeType() { return mimeType; }
        public void setMimeType(String mimeType) { this.mimeType = mimeType; }

        public String getExt() { return ext; }
        public void setExt(String ext) { this.ext = ext; }

        public Long getSizeBytes() { return sizeBytes; }
        public void setSizeBytes(Long sizeBytes) { this.sizeBytes = sizeBytes; }

        public Integer getWidth() { return width; }
        public void setWidth(Integer width) { this.width = width; }

        public Integer getHeight() { return height; }
        public void setHeight(Integer height) { this.height = height; }

        public String getCreatedAt() { return createdAt; }
        public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
    }

    public static class MediaListDto {
        private List<Map<String, Object>> folders;
        private List<Map<String, Object>> files;
        private List<Map<String, Object>> allFolders;
        private List<Map<String, Object>> breadcrumbs;
        private int totalCount;

        public List<Map<String, Object>> getFolders() { return folders; }
        public void setFolders(List<Map<String, Object>> folders) { this.folders = folders; }

        public List<Map<String, Object>> getFiles() { return files; }
        public void setFiles(List<Map<String, Object>> files) { this.files = files; }

        public List<Map<String, Object>> getAllFolders() { return allFolders; }
        public void setAllFolders(List<Map<String, Object>> allFolders) { this.allFolders = allFolders; }

        public List<Map<String, Object>> getBreadcrumbs() { return breadcrumbs; }
        public void setBreadcrumbs(List<Map<String, Object>> breadcrumbs) { this.breadcrumbs = breadcrumbs; }

        public int getTotalCount() { return totalCount; }
        public void setTotalCount(int totalCount) { this.totalCount = totalCount; }
    }
}

