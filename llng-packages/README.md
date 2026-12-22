# LemonLDAP::NG packages

The images are built from **Debian packages compiled from the upstream
LemonLDAP::NG release**, not from the packages published in Debian (the
backports are usually late). This directory is the build pod: a Debian trixie
image with the build dependencies, driven by `../build-llng-packages`.

```text
./build-llng-packages
  -> upstream sources of tag v${VERSION} (GitLab archive API)
  -> make debian-packages, in the pod
  -> llng-debs/*.deb (X.Y.Z-1)
./build-all, or the CI (artifact llng-debs)
  -> base/llng-debs + base-no-s6/llng-debs
  -> local APT repository in the base images
```

`base` and `base-no-s6` keep the packages and their APT repository
(`/usr/share/llng-debs`) in the image, pin it above Debian
(`Pin-Priority: 1001`) and set `LLNGDIST=""`. The child images inherit it, so
their `apt-get install liblemonldap-ng-*` calls get the same packages.

## Building locally

`./build-all` builds the packages when `llng-debs/` does not contain the
expected version, so there is usually nothing to do. To build only the packages:

```bash
# Released version: VERSION of .github/workflows/docker-publish.yml
./build-llng-packages

# The same from a local checkout, without touching it
LLNG_SRC=~/dev/lemonldap ./build-llng-packages
```

To test a pre-release, build it from a branch. The version must be greater than
the one of the upstream `debian/changelog`: use the next version. Export the
variables, so that `build-all` expects the same version:

```bash
export LLNG_VERSION=2.24.1 BRANCH=v2.24 VERSION_SUFFIX=~dev1
./build-llng-packages     # 2.24.1~dev1-1, sorts before 2.24.1-1
./build-all
```

Without `VERSION_SUFFIX`, the suffix of a branch build is `~devYYYYMMDD`.
`build-all` only compares versions: run `./build-llng-packages` again to pick
up new commits of the branch under the same version. All variables are described
in `../build-llng-packages`.

The GitLab git/web endpoints currently answer 403 to non-browser clients
(Anubis); the API archive endpoint works, so it is the default source.
