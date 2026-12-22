# syntax=docker/dockerfile:1
# escape=\

# Tracks a small inventory.
ARG NODE_VERSION=26 REGISTRY
FROM --platform=$BUILDPLATFORM node:${NODE_VERSION}-alpine AS build
MAINTAINER jane@example.com
LABEL org.opencontainers.image.title="Inventory" version='1.0' \
      description="Multi-line \"label\""
ENV NODE_ENV=production PATH="/app/bin:$PATH" EMPTY=${UNSET:-default} OTHER=${SET:+alternate}
WORKDIR /app
SHELL ["/bin/sh", "-c"]

COPY package.json package-lock.json ./
COPY --chown=node:node --chmod=755 --link src/ ./src/
ADD --checksum=sha256:24454f83 https://example.com/data.tar.gz /tmp/
RUN npm ci && npm run build \
    # A comment between lines
    && rm -rf /tmp/*
RUN --mount=type=cache,target=/root/.npm --mount=type=secret,id=token --network=none npm test
RUN ["node", "--version"]
RUN <<EOF
echo "Heredoc $NODE_ENV"
EOF
COPY <<'EOF' /app/config.json
{ "raw": "$NOT_EXPANDED" }
EOF

FROM scratch
FROM build AS test
ONBUILD RUN echo "child $HOME" 'single'

FROM nginx:1.27@sha256:0a399eb16751829e1af26fea27b20c3ec28d7ab1fb72182879dcae1cca21206a
COPY --from=build /app/dist /usr/share/nginx/html
VOLUME ["/data", "/logs"]
VOLUME /cache
EXPOSE 80 443/tcp 53/udp
USER node:node
STOPSIGNAL SIGTERM
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD curl -f http://localhost/ || exit 1
HEALTHCHECK NONE
ENTRYPOINT ["nginx", "-g", "daemon off;"]
CMD ["--help"]
