# `dev` branch: images from upstream LemonLDAP::NG packages

This branch builds the images from **Debian packages compiled from the
upstream LemonLDAP::NG branch `v2.24`**, instead of the packages published in
Debian. It is a development/preview branch: it is not a release branch and it
does not publish `latest`, dated tags or a Helm chart.

## Pipeline

```text
push on dev
  └─ build-llng-packages
       ./build-llng-packages
         → llng-packages/ (build pod, Debian trixie + build deps)
         → make debian-packages
         → llng-debs/*.deb
       upload-artifact llng-debs
  └─ test
       download llng-debs → base/llng-debs + base-no-s6/llng-debs
       ./build-all
  └─ base / base-no-s6
       download llng-debs → <dir>/llng-debs
       docker build (local APT repository baked into the image)
  └─ portal / manager / full / cron / ...
       docker build from the `dev` base images
```

The `base` and `base-no-s6` images create a local APT repository from
`/usr/share/llng-debs`, pin it above Debian (`Pin-Priority: 1001`) and set
`LLNGDIST=""`. Every child image inherits it, so their `apt-get install
liblemonldap-ng-*` calls get the upstream packages. The repository and the
packages stay in the image (a few MB) so that the child images can use them.

## Building locally

```bash
# From the local checkout (~/dev/lemonldap), without touching it:
LLNG_SRC=~/dev/lemonldap ./build-llng-packages

# Or download the v2.24 archive from the GitLab API:
./build-llng-packages

# Then build the images; build-all copies llng-debs/ into base/ and
# base-no-s6/ when it is not already there:
./build-all
```

`build-llng-packages` accepts `BRANCH` (default `v2.24`), `LLNG_VERSION`
(default `2.24.0`), `LLNG_SRC`, `LLNG_API` (GitLab project archive URL),
`OUT` and `VERSION_SUFFIX`. The GitLab git/web endpoints currently answer 403
to non-browser clients (Anubis); the API archive endpoint works, so it is the
default source.

The packages are built as `2.24.0~dev-1` in CI (the local default adds the
date: `2.24.0~devYYYYMMDD-1`): a pre-release of the unreleased
2.24.0, which sorts before the future `2.24.0-1`. The upstream changelog on
the v2.24 branch is still `2.23.4-1`, so the pod overrides both the Debian
version (`dch`) and the orig tarball name (`make VERSION=...`). The version
is not used to tag images: the images are always tagged `dev`.

## Published image tags

Only the `dev` tag and its usual suffixes:

- `dev`
- `dev-no-s6`
- `dev-hiperf`
- `dev-no-s6-hiperf`
- `dev-non-root`

No `latest`, no `YYYY-MM-DD`, no version tag, no Helm publication.

## Differences from `master`

- `2.23.3.patch` and `2.23.4.patch` are removed: their content is in the
  upstream 2.24 branch.
- Patches already upstream in 2.24, removed:
  - base: `publish-event-own-message`, `sendhtml-template-cache`,
    `session-cache-one-read`, `session-cache-per-process`;
  - portal: `crowdsec-onreload`, `adminlogout-hashed`, `ldap-filter-escape`,
    `ppolicy`, `oidc-rfc-compliance`, `persistent-session-read-only`,
    `1155-oidc-offline-token-exchange`, `userinfo-debug-encode`;
  - manager: `autocomplete`, `manager-api-conf-metadata`,
    `manager-api-plugin-attributes`, `manager-api-casapp-defaults`,
    `manager-api-cas-srv`, `session-explorer-regexp`.
- Rebased on 2.24: `web-session` (the `Purge.pm` DBI backend list changed),
  `bootstrap5` (the carousel code changed), `saml-idp-api` (the exported
  attribute format check is upstream).
- `msg-broker-pg.patch` is **not applied** for now: upstream rewrote
  `Lemonldap::NG::Common::MessageBroker::Pg` in 2.24 and the patch needs a
  rebase. The file is kept for that work.
- `linagora-lemonldap-ng-plugin-new-manager` is **not installed**: 2.24 ships
  the new manager upstream and the plugin conflicts with
  `liblemonldap-ng-manager-perl` on
  `/usr/share/lemonldap-ng/manager/htdocs/static/new/attributes-ui.json`.
- The rest of the Linagora plugin stack (including
  `linagora-lemonldap-ng-store`) is installed. Store 0.7.4 or later accepts
  `liblemonldap-ng-common-perl (<< 2.25.0~)`, so the `2.24.0~dev-1`
  pre-release is allowed. With the old `<< 2.24.0~` guard, apt refuses it
  (`2.24.0~dev` sorts after `2.24.0~`).
