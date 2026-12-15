FROM python:3.12.7-slim-bookworm@sha256:015f1a345cd11bec464298fc1eee70046b4a64c6166de7bbd5a6f3f2e2fe9b67
RUN useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin worker
WORKDIR /app
COPY worker ./worker
COPY migrations ./migrations
COPY config/worker.env ./config/worker.env
ENV WORKER_ENV_FILE=/app/config/worker.env
USER 10001
HEALTHCHECK --interval=60s --timeout=5s --retries=3 CMD ["python", "-m", "worker.health"]
CMD ["python", "-m", "worker.main"]
