package com.vphone.util;

import java.text.Normalizer;
import java.util.regex.Pattern;

public class StringUtils {
    private static final Pattern DIACRITICS_PATTERN = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");

    /**
     * Normalize Vietnamese string to unaccented, lowercase, trimmed string for searching.
     */
    public static String normalizeVn(String text) {
        if (text == null) return "";
        String normalized = Normalizer.normalize(text, Normalizer.Form.NFD);
        String unaccented = DIACRITICS_PATTERN.matcher(normalized).replaceAll("");
        return unaccented.replace('đ', 'd').replace('Đ', 'D').toLowerCase().trim();
    }
}

