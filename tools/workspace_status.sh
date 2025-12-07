#!/usr/bin/env bash
echo "STABLE_BUILD_GIT_DESCRIBE $(git describe --long --match="[0-9][0-9][0-9][0-9].[0-9][0-9]" --dirty | sed -e 's/-/./;s/-g/+/')"
