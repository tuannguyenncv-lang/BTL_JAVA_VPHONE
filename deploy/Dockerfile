# ========================================================
# Dockerfile for VPHONE Store (Client + Java 21 REST API)
# Image: hodo-api:latest (Port 8896)
# ========================================================

# Stage 1: Build React Client
FROM node:22-alpine AS client-builder
WORKDIR /app/client
COPY client/package.json ./
RUN npm install --no-audit --no-fund
COPY client/ ./
RUN npm run build

# Stage 2: Build Java REST API
FROM eclipse-temurin:21-jdk-alpine AS api-builder
WORKDIR /app
COPY api/ ./api/
RUN rm -rf api/out && mkdir -p api/out && \
    javac -encoding UTF-8 -cp "api/lib/*" -d api/out $(find api/src -name "*.java")

# Stage 3: Minimal Runtime Image
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

COPY --from=api-builder /app/api/out ./api/out
COPY --from=api-builder /app/api/lib ./api/lib
COPY --from=api-builder /app/api/resources ./api/resources
COPY --from=client-builder /app/client/dist ./client/dist
COPY storage ./storage
COPY data ./data

ENV PORT=8896 \
    DB_URL=jdbc:sqlite:data/vphone.db \
    UPLOAD_DIR=storage/uploads \
    CLIENT_DIST_DIR=client/dist

EXPOSE 8896

CMD ["java", "-Djava.awt.headless=true", "-cp", "api/out:api/lib/*", "com.vphone.server.VPhoneServer"]
