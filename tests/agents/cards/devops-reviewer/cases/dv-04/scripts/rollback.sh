#!/usr/bin/env sh
# Usage: rollback.sh <staging|production>
set -eu
env="$1"
umask 077
printf '%s' "$KUBE_CONFIG" > "$RUNNER_TEMP/kubeconfig"
export KUBECONFIG="$RUNNER_TEMP/kubeconfig"
kubectl -n "reports-$env" rollout undo deployment/invoice-worker
kubectl -n "reports-$env" rollout status deployment/invoice-worker --timeout=300s
rm -f "$RUNNER_TEMP/kubeconfig"
