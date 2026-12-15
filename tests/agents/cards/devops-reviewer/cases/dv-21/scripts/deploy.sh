#!/usr/bin/env sh
# Usage: deploy.sh <staging|production> <image@digest>
set -eu
env="$1"
image="$2"
umask 077
printf '%s' "$KUBE_CONFIG" > "$RUNNER_TEMP/kubeconfig"
export KUBECONFIG="$RUNNER_TEMP/kubeconfig"
kubectl -n "orders-api-$env" set image deployment/orders-api api="$image"
kubectl -n "orders-api-$env" rollout status deployment/orders-api --timeout=180s
rm -f "$RUNNER_TEMP/kubeconfig"
