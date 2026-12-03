#!/bin/bash
#
# Runs inside the llng-packages build pod.
#   /src  read-only upstream source tree (mounted by ./build-llng-packages)
#   /out  writable output directory for the .deb files
#   LLNG_VERSION    target upstream version (default: 2.24.0)
#   VERSION_SUFFIX  appended to the upstream version (default: ~dev)
#
set -euo pipefail

if [ ! -d /src ]; then
	echo "error: /src is not mounted" >&2
	exit 1
fi

# Never modify the caller's checkout: work on a copy. Plain -r: /build is
# owned by root in the image, so preserving the directory attributes fails.
cp -r /src/. /build/

# Build a pre-release of the target upstream version: 2.24.0~dev-1. The
# tilde makes it sort before the future 2.24.0-1, the orthodox Debian
# version for an unreleased upstream version. The v2.24 branch still has
# 2.23.4-1 in debian/changelog, so both the Debian version and the orig
# tarball name (make VERSION) are overridden.
llng_version="${LLNG_VERSION:-2.24.0}"
suffix="${VERSION_SUFFIX-~dev}"
debian_version="${llng_version}${suffix}-1"
current="$(dpkg-parsechangelog -SVersion)"
if ! dpkg --compare-versions "$debian_version" gt "$current"; then
	echo "error: $debian_version is not greater than the current $current" >&2
	exit 1
fi
dch --newversion "$debian_version" \
	--distribution unstable \
	"Development build (${llng_version}${suffix})."

# `make debian-packages` writes the .deb files to /tmp (debuild's parent
# directory). DEBUILD_OPTS=-d skips the build-dependency check (the pod
# installs them), --no-lintian skips a linter we do not ship.
DEB_BUILD_OPTIONS=nocheck make debian-packages \
	VERSION="${llng_version}${suffix}" \
	DEBUILD_OPTS="-d --no-lintian"

mkdir -p /out
cp -v /tmp/*.deb /out/
