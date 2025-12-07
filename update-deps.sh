#!/usr/bin/env bash

set -e

target="$1"

cleanup_atomic_files() {
	find . -maxdepth 1 -name ".__atomic-write*" -delete 2>/dev/null || true
	find smart-home/src -maxdepth 1 -name ".__atomic-write*" -delete 2>/dev/null || true
}

update_python() {
	truncate -s 0 smart-home/src/requirements_lock.txt
	bazel run //smart-home/src:requirements

	truncate -s 0 requirements_lock.txt
	bazel run //:requirements

	bazel run //:gazelle_python_manifest.update

	cleanup_atomic_files
}

update_maven() {
	REPIN=1 bazel run @maven//:pin
}

if [[ -z "$target" || "$target" == "all" ]]; then
	update_python
	update_maven
elif [[ "$target" == "python" || "$target" == "py" ]]; then
	update_python
elif [[ "$target" == "maven" || "$target" == "mvn" ]]; then
	update_maven
else
	echo "Usage: $0 [maven|python|all]"
	exit 1
fi
