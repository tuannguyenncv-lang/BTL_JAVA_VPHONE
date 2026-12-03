package com.vphone.dto;

import java.util.Map;

public class AppearanceDto {
    private Map<String, Object> hero;
    private Map<String, Object> videoShowcase;

    public AppearanceDto() {}

    public AppearanceDto(Map<String, Object> hero, Map<String, Object> videoShowcase) {
        this.hero = hero;
        this.videoShowcase = videoShowcase;
    }

    public Map<String, Object> getHero() { return hero; }
    public void setHero(Map<String, Object> hero) { this.hero = hero; }

    public Map<String, Object> getVideoShowcase() { return videoShowcase; }
    public void setVideoShowcase(Map<String, Object> videoShowcase) { this.videoShowcase = videoShowcase; }
}

