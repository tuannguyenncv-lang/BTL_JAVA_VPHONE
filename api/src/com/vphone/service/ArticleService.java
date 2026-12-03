package com.vphone.service;

import com.vphone.dao.ArticleDao;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class ArticleService {
    private final ArticleDao articleDao = new ArticleDao();

    public List<Map<String, Object>> getArticles(String q, String sortBy, String sortDir) throws SQLException {
        return articleDao.findArticles(q, sortBy, sortDir);
    }

    public Map<String, Object> getArticleBySlug(String slugOrId) throws SQLException {
        return articleDao.findBySlugOrId(slugOrId);
    }

    public Map<String, Object> saveArticle(Map<String, Object> article) throws SQLException {
        if (!article.containsKey("id") || article.get("id") == null || ((String) article.get("id")).trim().isEmpty()) {
            article.put("id", "art-" + System.currentTimeMillis());
        }
        String rawSlug = article.get("slug") != null ? String.valueOf(article.get("slug")).trim() : "";
        if (rawSlug.isEmpty()) {
            rawSlug = ArticleDao.toSlug((String) article.get("title"));
        } else {
            rawSlug = ArticleDao.toSlug(rawSlug);
        }
        article.put("slug", rawSlug);
        articleDao.saveArticle(article);
        return article;
    }

    public void deleteArticle(String id) throws SQLException {
        articleDao.deleteArticle(id);
    }

    public int getArticleCount() throws SQLException {
        return articleDao.countArticles();
    }
}
