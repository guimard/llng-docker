# Build pod for the Debian packages of an upstream LemonLDAP::NG branch.
#
# Used by the "dev" branch. The build is driven by ./build-llng-packages:
#   - it exports the upstream source (clone or local checkout) to /src;
#   - this image copies it to /build, appends a +dev version suffix and runs
#     `make debian-packages`;
#   - the resulting .deb files are copied to /out.
#
# The image contains the build dependencies, not the source, so it can be
# reused between builds.
ARG DEBIAN_VERSION=trixie
FROM debian:${DEBIAN_VERSION}-slim

ENV DEBIAN_FRONTEND=noninteractive \
    DEBEMAIL=dev@llng-docker.invalid \
    DEBFULLNAME="LLNG Docker dev build"

# Build dependencies of LemonLDAP::NG. DEB_BUILD_OPTIONS=nocheck makes the
# <!nocheck> Build-Depends-Indep unnecessary; the rest is what `make all`
# needs (documentation, JS/CSS minification).
RUN apt-get update && apt-get -y install --no-install-recommends \
      debhelper devscripts dpkg-dev fakeroot build-essential po-debconf \
      libio-string-perl libjson-perl liblwp-protocol-psgi-perl libmouse-perl \
      libregexp-assemble-perl libregexp-common-perl python3-sphinx \
      python3-sphinx-bootstrap-theme uglifyjs yui-compressor \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

COPY build.sh /usr/local/bin/build-llng-packages
RUN chmod +x /usr/local/bin/build-llng-packages && \
    mkdir -p /build /out && chmod 1777 /build /out

WORKDIR /build
ENTRYPOINT ["/usr/local/bin/build-llng-packages"]
