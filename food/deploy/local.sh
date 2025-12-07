#!/bin/bash

set -e

SCRIPT_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" &>/dev/null && pwd)
PROJECT_ROOT=$(dirname "$SCRIPT_DIR")
HOMELAB_DIR="$PROJECT_ROOT/../homelab"

(
	cd "$PROJECT_ROOT"
	echo "Building images..."
	bazel build //food/{frontend,backend}:image
	echo "Pushing frontend image..."
	bazel run //food/frontend:image.push
	echo "Pushing backend image..."
	bazel run //food/backend:image.push
	cd "$HOMELAB_DIR"
	echo "Deploying images"
	ansible-playbook docker/apps/food/configure.yaml
	echo "Deployment finished successfully."
)
