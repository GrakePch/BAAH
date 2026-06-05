FROM node:22-bookworm-slim AS frontend-build

WORKDIR /app

COPY frontend/package*.json ./frontend/
RUN cd frontend && npm ci

COPY frontend ./frontend
RUN cd frontend && npm run build

FROM ubuntu:22.04

WORKDIR /app

ENV BAAH_EDITION=container

RUN apt-get update && apt-get install -y \
    aria2 adb git libgl1 libglib2.0-0 python3-pip iproute2 && \
    pip install uv

COPY . /app/BAAH
COPY --from=frontend-build /app/frontend/dist /app/BAAH/frontend/dist

RUN python3 BAAH/requireforyou.py --core && \
    uv pip install -r /app/BAAH/requireforyou.txt --system

RUN cp /app/BAAH/docker.sh /app/start.sh && \
    chmod +x /app/start.sh

EXPOSE 8000

CMD ["/app/start.sh"]
