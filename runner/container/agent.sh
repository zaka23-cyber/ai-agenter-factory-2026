#!/bin/sh
set -eu
export HOME=/tmp/agent-home
export CODEX_HOME=/tmp/codex-home
mkdir -p "$HOME" "$CODEX_HOME"
set +e
codex exec --ignore-user-config --ephemeral --color never --sandbox danger-full-access \
  -c 'approval_policy="never"' \
  -c 'model_provider="factory"' \
  -c 'model_providers.factory.name="Lokal afgrænset modelgateway"' \
  -c 'model_providers.factory.base_url="http://10.253.26.2:8766/v1"' \
  -c 'model_providers.factory.wire_api="responses"' \
  -c 'model_providers.factory.requires_openai_auth=false' \
  -c 'model="gpt-6.2-sol"' \
  --output-schema /control/schema.json --output-last-message /output/result.json -C /workspace -
agent_status=$?
set -e
if [ "$agent_status" -eq 0 ]; then
  git -c safe.directory=/workspace add --all
  baseline=$(cat /control/baseline)
  git -c safe.directory=/workspace diff --cached --binary "$baseline" > /output/change.patch
fi
exit "$agent_status"
