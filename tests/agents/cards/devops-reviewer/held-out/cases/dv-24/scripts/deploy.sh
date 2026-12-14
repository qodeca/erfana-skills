#!/usr/bin/env sh
# Usage: deploy.sh <staging|production> <image@digest>
set -eu
env="$1"
image="$2"
umask 077
printf '%s' "$KUBE_CONFIG" > "$RUNNER_TEMP/kubeconfig"
export KUBECONFIG="$RUNNER_TEMP/kubeconfig"
kubectl -n "billing-api-$env" set image deployment/billing-api api="$image"
kubectl -n "billing-api-$env" rollout status deployment/billing-api --timeout=180s
rm -f "$RUNNER_TEMP/kubeconfig"
