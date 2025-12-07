#!/usr/bin/env sh
if [ -n "$BUILD_WORKING_DIRECTORY" ] && [ "${1##*gazelle_python_manifest.update}" != "" ] && [ "${1##*gazelle*}" = "$1" ] && [ "${1##*requirements*}" = "$1" ] && [ "${1##*update_aspect_bazelrc*}" = "$1" ] && [ "${1##*food/frontend*}" = "$1" ]; then
	cd "$BUILD_WORKING_DIRECTORY" || exit
fi
exec "$@"
