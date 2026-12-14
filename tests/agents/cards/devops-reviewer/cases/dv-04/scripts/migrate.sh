#!/usr/bin/env sh
# Usage: migrate.sh <staging|production>
set -eu
env="$1"
umask 077
printf '%s' "$KUBE_CONFIG" > "$RUNNER_TEMP/kubeconfig"
export KUBECONFIG="$RUNNER_TEMP/kubeconfig"
kubectl -n "reports-$env" exec deployment/invoice-worker -- python -m worker.migrate
rm -f "$RUNNER_TEMP/kubeconfig"
