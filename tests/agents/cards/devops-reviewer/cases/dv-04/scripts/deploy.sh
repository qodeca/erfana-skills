#!/usr/bin/env sh
# Usage: deploy.sh <staging|production> <image@digest>
set -eu
env="$1"
image="$2"
umask 077
printf '%s' "$KUBE_CONFIG" > "$RUNNER_TEMP/kubeconfig"
export KUBECONFIG="$RUNNER_TEMP/kubeconfig"
kubectl -n "reports-$env" set image deployment/invoice-worker worker="$image"
kubectl -n "reports-$env" rollout status deployment/invoice-worker --timeout=300s
rm -f "$RUNNER_TEMP/kubeconfig"
