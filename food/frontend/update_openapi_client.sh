#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "${SCRIPT_DIR}/../.." && pwd)"

echo "Building OpenAPI client..."
(
	cd "${REPO_ROOT}"
	bazel build //food/frontend:generate_openapi_client
)

OUTPUT_DIR="${REPO_ROOT}/bazel-bin/food/frontend/generated_openapi"
DEST_DIR="${SCRIPT_DIR}/src/api/gen"

echo "Syncing generated client to ${DEST_DIR}..."
if [ -d "${DEST_DIR}" ]; then
	chmod -R u+w "${DEST_DIR}"
	rm -rf "${DEST_DIR}"
fi
mkdir -p "${DEST_DIR}"
cp -R "${OUTPUT_DIR}"/. "${DEST_DIR}"

chmod -R u+w "${DEST_DIR}"

echo "OpenAPI client files updated. Don't forget to commit the changes in ${DEST_DIR}."
