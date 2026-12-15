FROM nginxinc/nginx-unprivileged:1.27.2-alpine@sha256:8cc60eddf87af3a5b699eb195802ba41c862bb696ae83c5599cbf67d5b56f566
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html /usr/share/nginx/html/index.html
USER 101
EXPOSE 8081
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:8081/healthz || exit 1
