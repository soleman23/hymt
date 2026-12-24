#!/usr/bin/env bash
# The first job may hand off a transport failure once. The second job runs
# Node directly, so even another exit 75 fails the workflow.
set -euo pipefail
status=0
node "$@" || status=$?
if [[ $status == 75 ]]; then
  echo "::warning::Transport retries exhausted. Rechecking all endpoints on a fresh runner."
  echo "retry=true" >> "${GITHUB_OUTPUT:?}"
else
  exit "$status"
fi
