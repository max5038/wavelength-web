FROM node:22-alpine
WORKDIR /app

# Optional fallback stream resolver. youtubei.js is tried first; yt-dlp is used only when it fails.
# Build with --build-arg WITH_YTDLP=0 to leave it out (saves ~60 MB).
ARG WITH_YTDLP=1
RUN if [ "$WITH_YTDLP" = "1" ]; then \
      apk add --no-cache python3 ca-certificates && \
      wget -qO /usr/local/bin/yt-dlp https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp && \
      chmod +x /usr/local/bin/yt-dlp; \
    fi

COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN mkdir -p /data && chown node:node /data
ENV PORT=3000 NODE_ENV=production DATA_DIR=/data
VOLUME /data
EXPOSE 3000
USER node
CMD ["node", "server.js"]
