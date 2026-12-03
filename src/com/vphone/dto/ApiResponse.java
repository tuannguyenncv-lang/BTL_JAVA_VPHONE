package com.vphone.dto;

import java.util.Map;

public class ApiResponse<T> {
    private boolean success;
    private T data;
    private Integer total;
    private String error;

    public ApiResponse() {}

    public ApiResponse(boolean success, T data) {
        this.success = success;
        this.data = data;
    }

    public ApiResponse(boolean success, T data, Integer total) {
        this.success = success;
        this.data = data;
        this.total = total;
    }

    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, data);
    }

    public static <T> ApiResponse<T> ok(T data, int total) {
        return new ApiResponse<>(true, data, total);
    }

    public static ApiResponse<Map<String, Boolean>> ok() {
        return new ApiResponse<>(true, Map.of("ok", true));
    }

    public static ApiResponse<Void> error(String message) {
        ApiResponse<Void> res = new ApiResponse<>();
        res.success = false;
        res.error = message;
        return res;
    }

    public boolean isSuccess() { return success; }
    public void setSuccess(boolean success) { this.success = success; }

    public T getData() { return data; }
    public void setData(T data) { this.data = data; }

    public Integer getTotal() { return total; }
    public void setTotal(Integer total) { this.total = total; }

    public String getError() { return error; }
    public void setError(String error) { this.error = error; }
}

