FROM node:22-bookworm-slim
ARG CODEX_VERSION=0.174.0-alpha.17
RUN apt-get update && apt-get install -y --no-install-recommends python3 git ca-certificates procps curl && rm -rf /var/lib/apt/lists/*
RUN npm install -g @openai/codex@${CODEX_VERSION} && npm cache clean --force
COPY model_gateway.py /opt/factory/model_gateway.py
COPY agent.sh /opt/factory/agent.sh
RUN chmod 755 /opt/factory/agent.sh
WORKDIR /workspace
USER 1000:1000
ENTRYPOINT ["/opt/factory/agent.sh"]
