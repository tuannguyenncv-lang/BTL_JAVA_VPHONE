package com.vphone.dto;

import java.util.List;
import java.util.Map;

public class OverviewStatsDto {
    private int productCount;
    private int brandCount;
    private int articleCount;
    private int orderCount;
    private long totalRevenue;
    private int pendingOrderCount;
    private int appointmentCount;
    private List<Map<String, Object>> recentOrders;

    public int getProductCount() { return productCount; }
    public void setProductCount(int productCount) { this.productCount = productCount; }

    public int getBrandCount() { return brandCount; }
    public void setBrandCount(int brandCount) { this.brandCount = brandCount; }

    public int getArticleCount() { return articleCount; }
    public void setArticleCount(int articleCount) { this.articleCount = articleCount; }

    public int getOrderCount() { return orderCount; }
    public void setOrderCount(int orderCount) { this.orderCount = orderCount; }

    public long getTotalRevenue() { return totalRevenue; }
    public void setTotalRevenue(long totalRevenue) { this.totalRevenue = totalRevenue; }

    public int getPendingOrderCount() { return pendingOrderCount; }
    public void setPendingOrderCount(int pendingOrderCount) { this.pendingOrderCount = pendingOrderCount; }

    public int getAppointmentCount() { return appointmentCount; }
    public void setAppointmentCount(int appointmentCount) { this.appointmentCount = appointmentCount; }

    public List<Map<String, Object>> getRecentOrders() { return recentOrders; }
    public void setRecentOrders(List<Map<String, Object>> recentOrders) { this.recentOrders = recentOrders; }
}

