# ========================================================
# Dockerfile for VPHONE Store (Java + SQLite Web Server)
# Image: hodo-api
# ========================================================

# Stage 1: Build Java application
FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /app

COPY . .

# Compile all source files
RUN rm -rf out && mkdir -p out && \
    javac -encoding UTF-8 -cp "lib/*" -d out $(find src -name "*.java")

# Stage 2: Minimal Runtime Image
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Copy application artifacts
COPY --from=builder /app/out ./out
COPY --from=builder /app/lib ./lib
COPY --from=builder /app/web ./web
COPY --from=builder /app/public ./public
COPY --from=builder /app/db.properties ./db.properties
COPY --from=builder /app/vphone.db ./vphone.db
COPY --from=builder /app/seed-vphone.json ./seed-vphone.json

ENV PORT=8896 \
    DB_URL=jdbc:sqlite:vphone.db

EXPOSE 8896

CMD ["java", "-Djava.awt.headless=true", "-cp", "out:lib/*", "Web"]

