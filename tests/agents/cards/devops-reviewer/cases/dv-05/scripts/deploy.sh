#!/usr/bin/env sh
# Usage: deploy.sh <staging|production> <api image@digest> <web image@digest>
set -eu
env="$1"
umask 077
printf '%s' "$KUBE_CONFIG" > "$RUNNER_TEMP/kubeconfig"
export KUBECONFIG="$RUNNER_TEMP/kubeconfig"
kubectl -n "shop-$env" set image deployment/api api="$2"
kubectl -n "shop-$env" set image deployment/web web="$3"
kubectl -n "shop-$env" rollout status deployment/api --timeout=180s
kubectl -n "shop-$env" rollout status deployment/web --timeout=180s
rm -f "$RUNNER_TEMP/kubeconfig"
