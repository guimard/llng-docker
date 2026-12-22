#!/bin/bash
#
# Runs inside the llng-packages build pod.
#   /src  read-only upstream source tree (mounted by ./build-llng-packages)
#   /out  writable output directory for the .deb files
#   LLNG_VERSION    upstream version to build (required)
#   VERSION_SUFFIX  appended to the upstream version (default: empty)
#
set -euo pipefail

if [ ! -d /src ]; then
	echo "error: /src is not mounted" >&2
	exit 1
fi

# Never modify the caller's checkout: work on a copy. Plain -r: /build is
# owned by root in the image, so preserving the directory attributes fails.
cp -r /src/. /build/

# The packages must have the version requested by the caller. On a release tag,
# debian/changelog already has it. For a pre-release (2.24.1~dev20270101-1, which
# sorts before the future 2.24.1-1), an entry is added. A lower version means
# that the wrong version or upstream ref was requested.
version="${LLNG_VERSION:?LLNG_VERSION is not set}${VERSION_SUFFIX-}"
debian_version="${version}-1"
current="$(dpkg-parsechangelog -SVersion)"
if dpkg --compare-versions "$debian_version" lt "$current"; then
	echo "error: $debian_version is lower than the upstream changelog version" \
		"$current (to build a pre-release, set LLNG_VERSION to the next version)" >&2
	exit 1
elif dpkg --compare-versions "$debian_version" gt "$current"; then
	dch --newversion "$debian_version" \
		--distribution unstable \
		"Build of the upstream sources for llng-docker (${version})."
fi

# `make debian-packages` writes the .deb files to /tmp (debuild's parent
# directory). DEBUILD_OPTS=-d skips the build-dependency check (the pod
# installs them), --no-lintian skips a linter we do not ship.
DEB_BUILD_OPTIONS=nocheck make debian-packages \
	VERSION="$version" \
	DEBUILD_OPTS="-d --no-lintian"

mkdir -p /out
cp -v /tmp/*.deb /out/
