# Changes

## v2.24.0-4 _(UNRELEASED)_

- Update plugins to 0.8.1-beta1

## v2.24.0-3 _(2026-12-31)_

- Portal: with several nodes and `tokenUseGlobalStorage`, tokens are no longer read
  from the local session cache of the node. The mandatory 2FA registration could
  display an error although the device was registered
  ([LLNG #4120](https://gitlab.ow2.org/lemonldap-ng/lemonldap-ng/-/issues/4120))
- Rebuild with plugins 0.8.0

## v2.24.0-2 _(2026-12-28)_

- Pub/Sub server (`webpubsub` image):
  - a message that is not a JSON object no longer stops the server
  - new `PUBSUB_MAX_CONNECTIONS` parameter (4096 by default); subscribers that
    disappeared are detected (TCP keepalive)
  - without `PUBSUB_TOKEN`, requests sent by a web page of another site are
    refused, and a message is always displayed at startup. **Set a token**: this
    is required if the server is behind a reverse-proxy that changes the `Host`
    header
- Start-up scripts no longer write configuration values to the container logs:
  they could contain secrets (database and LDAP passwords, private keys,
  `CROWDSEC_KEY`, `OVERRIDE_*` values, and the whole `/llng-conf/conf.json` when
  the database is initialized). Only the names of the modified keys are logged.
  **If your logs are collected or shared, consider changing these secrets**
- Update DBD::Patroni to 0.04: `SELECT ... FOR UPDATE` and all the statements
  of a transaction go to the leader, and a statement is no longer replayed on a
  new connection when the leader is lost inside a transaction. A connection
  failure now returns an error instead of dying when `RaiseError` is off
- Base: remove a duplicate copy of DBD::Patroni (`DBD/Patroni/Patroni*`)
- New manager: display the parameters that were missing from some forms, such as
  the authorization rules of `pam-access`, the OpenBao parameters of `ssh-ca` or
  the URLs of the REST second factor
  ([LLNG !1323](https://gitlab.ow2.org/lemonldap-ng/lemonldap-ng/-/merge_requests/1323),
  #131)
- Manager: fix the path of the embedded documentation (404 errors)

## v2.24.0-1 _(2026-12-22)_

- LemonLDAP::NG 2.24.0. The images are now built from Debian packages compiled
  from the upstream release tag (`make debian-packages`) instead of the Debian
  backports, which are not up to date. The packages are built once in a
  dedicated pod (`llng-packages/`, `./build-llng-packages`), passed to the CI
  jobs as an artifact and installed from a local APT repository in
  `base`/`base-no-s6`. `./build-all` builds them on demand
- Patches removed because they are upstream in 2.24: `2.23.3`, `2.23.4`,
  `publish-event-own-message`, `sendhtml-template-cache`,
  `session-cache-one-read`, `session-cache-per-process`,
  `crowdsec-onreload`, `adminlogout-hashed`, `ldap-filter-escape`, `ppolicy`,
  `oidc-rfc-compliance`, `persistent-session-read-only`,
  `1155-oidc-offline-token-exchange`, `userinfo-debug-encode`,
  `autocomplete`, `manager-api-conf-metadata`,
  `manager-api-plugin-attributes`, `manager-api-casapp-defaults`,
  `manager-api-cas-srv`, `session-explorer-regexp`. `web-session`,
  `bootstrap5`, `fix-oidc-redirect` and `saml-idp-api` are rebased on 2.24
- `msg-broker-pg` is rebased on 2.24: a reconnection or a lost subscription is
  now reported through the upstream `lostMessages` method (which checks the
  configuration) instead of a local `newConf` event. A forked process opens its
  own connection instead of sharing the one of its parent, and a failed publish
  reports its error
- The `linagora-lemonldap-ng-plugin-new-manager` plugin is no longer installed:
  2.24 ships the new manager, and the plugin conflicts with
  `liblemonldap-ng-manager-perl` on `attributes-ui.json`. Its `newManager`
  module is removed from `enabledModules` (remove it from `MANAGER_MODULES`
  too): the classic manager has a menu entry to switch to the new one
- Requires `linagora-lemonldap-ng-store` 0.7.4 or later (accepts
  `liblemonldap-ng-common-perl (<< 2.25.0~)`)
- Portal: patch Crypt::JWT 0.037 so that other JOSE implementations can
  decrypt the tokens encrypted with ECDH-ES: the `epk` header is a JSON
  object (DCIT/perl-Crypt-JWT#47), and the Concat KDF counter is incremented
  (fixed in Crypt::JWT 0.038), which `A192CBC-HS384` and `A256CBC-HS512` need.
  To drop once the Debian package has both fixes
- Base, Portal: additional protections against data errors (upstream #4063,
  MR 1317 and 1318, not yet in 2.24.0): a session that is not the requested
  one is refused, an unreadable session is no longer taken for a missing one
  (nor overwritten), login fails if the persistent session can't be read, and
  a refresh token is refused if its user has changed
- Base: Web::Session 1.2.1. Security fix for Redis with the `reuse` option:
  after an interrupted command, a process could read or update the session of
  someone else
- Answer 404 for unknown .well-known
- CI: the image jobs are matrix jobs; the published tags do not change. The
  publish workflow can be started manually on `master`

## v2.23.4-13 _(2026-12-05)_

- Portal: with Choice, the JSON response of the login form (`GET /` with
  `Accept: application/json`, or a failed login) lists the authentication
  choices (`choiceParam`, `choices`: key, name, module, display, logo,
  target, active), not only the token and the error code. Backport of the
  Choice part of upstream MR 1198
- Import store 0.7.5
- Add twake-icons for menu
- Base: fix a start-up race (#115) where containers starting together on a
  shared PostgreSQL/MySQL config backend overwrote each other's settings.
  `updateConf` now locks its read/modify/write span across containers
  (`pg_advisory_lock`, `GET_LOCK`), and the configuration key is generated
  under that lock, only when missing (unless `FORCE_KEY_REGENERATION=yes`),
  so replicas no longer diverge. LDAP backends are not covered yet.

## v2.23.4-12 _(2026-11-30)_

- cron-task: fix the session purge, broken since v2.23.4-8 (syslogd can't
  start as `www-data` and S6 stopped the container). syslogd is removed, the
  purge logs to stdout. Workaround for older images: the `-no-s6` variant
- Sessions: [Web::Session](https://github.com/linagora/perl-Web-Session)
  1.2.0 (Debian package) replaces the bundled Apache::Session::Browseable:
  - its Web::Session-format modules (`PgJSON`, `Patroni`, `MySQLJSON`,
    `Redis`, `SQLite`, `File`, `LDAP`, `Cassandra`) become aliases of
    Web::Session: fixes the SQL injection through session field names in the
    session explorer and brings the PostgreSQL connection pool to existing
    configurations; the other modules come from the Debian package
  - new configurations use `Web::Session::PgJSON` (`PG_SERVER`) and
    `Web::Session::Redis` (`REDIS_SERVER`)
  - new `/usr/share/docker-llng/convert-to-web-session` script to convert an
    existing configuration (see the README of `base`)
  - purge: clean `Web::Session::File` lock files; `--force` deletes corrupted
    SQL and LDAP sessions
- Performance patches:
  - Handler: no more 100 ms sleep in `publishEvent` at login and logout
    ([#105](https://github.com/guimard/llng-docker/issues/105))
  - Portal: the persistent session is no longer rewritten at login
    ([#106](https://github.com/guimard/llng-docker/issues/106))
  - `sendHtml`: parsed templates are cached
    ([#107](https://github.com/guimard/llng-docker/issues/107))
  - Local session cache: fewer reads
    ([#108](https://github.com/guimard/llng-docker/issues/108),
    [#109](https://github.com/guimard/llng-docker/issues/109))
  - OIDC userinfo: debug JSON encoded only at `logLevel = debug` (upstream
    issue 3932, [#110](https://github.com/guimard/llng-docker/issues/110))

## v2.23.4-11 _(2026-11-21)_

- Rebuild (base-files updated to 13.8+deb13u8, libc-bin updated to 2.41-12+deb13u5, libc6 updated to 2.41-12+deb13u5, libdbi-perl updated to 1.656-1~deb13u1, libfreetype6 updated to 2.13.3+dfsg-1+deb13u2, libgd3 updated to 2.3.3-14~deb13u3, libnet-dns-perl updated to 1.57-0+deb13u1, libnghttp2-14 updated to 1.64.0-1.1+deb13u2, libssl3t64 updated to 3.5.9-1~deb13u1, libwww-perl updated to 6.78-1+deb13u1, and 4 more packages)

## v2.23.4-10 _(2026-11-20)_

- Manager API: accept the provider options declared by plugins (e.g.
  `authorizationDetailsEnabled`): they were returned by GET but refused on
  POST/PUT/PATCH ("Attribute ... does not exist")
- Manager API: apply default values when replacing (PUT) a CAS application
- Manager API: add CAS server routes (`/api/v1/providers/cas/srv`), thanks
  to Khaled Ferjani (upstream MR !1186)
- CAS authentication, thanks to Khaled Ferjani:
  - new per-server options `casSrvMetaDataOptionsValidateP3` (validate
    tickets on `/p3/serviceValidate`) and `casSrvMetaDataOptionsUserAttribute`
    (CAS attribute holding the user, default principal);
  - new option `casStrictSrvSelection`: refuse a missing or unknown CAS server
    and a ticket received without the server cookie;
  - ticket validation without redirects, in bounded time and size;
  - skip the CAS logout when the session's server no longer exists;
  - log the name of a user attribute missing from the validation response
- Session explorer: fix the display of sessions containing a key with regexp
  metacharacters (e.g. `_pamEphCert::SHA256:...+...` from the PAM plugin):
  the key was used unescaped in a RegExp ("Nothing to repeat")
- Rebuild _(Nginx,...)_

## v2.23.4-9 _(2026-11-14)_

- Rebuild with plugins 0.7.2

## v2.23.4-8 _(2026-11-11)_

- Fix OIDC token exchange when issued from an offline refresh_token
- S6: wait for init scripts without time limit
  (`S6_CMD_WAIT_FOR_SERVICES_MAXTIME=0`) and stop the container if they fail
  (`S6_BEHAVIOUR_IF_STAGE2_FAILS=2`). Previously, an init longer than 5s
  started nginx without uWSGI/FastCGI server
- Speed up startup with a SQL configuration backend: count stored
  configurations instead of downloading all of them
- Helm: add default readiness and liveness probes on portal (`/languages`)
- **Breaking change**: `pg` and `base` images no longer default `PG_PASSWORD`
  to `lemonldap`. Set `PG_PASSWORD` explicitly (or `DBI_PASSWORD`); the images
  now refuse to start when a PostgreSQL/DBI backend is configured without it.

## v2.23.4-7 _(2026-11-08)_

- Rebuild with plugins 0.7.1 _(various fixes for Matrix and other plugins)_
- Fix OIDC redirects

## v2.23.4-6 _(2026-11-04)_

- Rebuild with plugins 0.6.1 _(security fix for ssh-ca)_
- Fix RFC compliance of OIDC error responses
- Add SAML-strict-IDP-selection
- Add SAML IdP in manager APIs

## v2.23.4-5 _(2026-11-02)_

- Rebuild _(imagemagick, libbrotli,... updated)_

- Manager API: OpenID Connect provider routes

## v2.23.4-4 _(2026-10-22)_

- bootstrap5 skin: new look and feel from LLNG master
- Rebuild to get nginx 1.26.3-3+deb13u10

## v2.23.4-3 _(2026-10-20)_

### Breaking changes

- rebuild with Linagora's plugins 0.6.0, this breaks open-bastion < 0.7.0

### Other changes

- Add `_ldapadd` command (`ldapadd`/`ldapmodify`)
- Fix `-h` option of `_ldapsearch`
- rebuild with plugins 0.5.3 to have the new manager
- Add Mongolian language to the portal (plugins 0.5.4, `lang-mn`)
- Add `PORTAL_LANGUAGES` and `MANAGER_LANGUAGES` to set the languages of the portal or of the manager only
- helm: `config.languages`, `config.portal.languages` and `config.manager.languages`
- Add `MANAGER_MODULES` to set the modules of the manager (`enabledModules`)
- helm: `config.manager.modules`
- Fix Mongolian translations (OIDC consent, directory, compromised password, federation, SSO, session upgrade)
- AdminLogout with hashed session storage: the logout token sent by the SSO
  logout the Manager requests (`raw=1`) carries the `sid` of the ID tokens
- Update new-manager (plugins version 0.5.5)
- patches:
  - Manager: generate a summary of changes when the log message is empty

## v2.23.4-2 _(2026-09-29)_

- Add optional Manager API in manager and full images (and helm chart)
  - protected by OAuth2 client credentials
  - optional dedicated port (`MANAGER_API_PORT`)
  - set configuration metadata and audit changes
- Hide secrets during startup
- Fix cron-task (conf not rewritable by www-data)
- patches:
  - Fix MessageBroker::Pg
  - Fix CrowdSec filter on reload
  - Fix manager autocomplete
  - Fix empty Content-Length in Manager API 204 responses

## v2.23.4-1 _(2026-09-25)_

- Update to 2.23.4 (CVE-2026-92288, CVE-2026-92289, CVE-2026-95811)
- Update plugins to 0.5.2
- patches:
  - Fix MessageBroker::Pg
  - Fix mails format

## v2.23.3-3 _(2026-08-30)_

- Update plugins to 0.5.1

## v2.23.3-2 _(2026-08-21)_

- Update plugins to 0.4.1

## v2.23.3-1 _(2026-08-14)_

- Import 2.23.3 changes

## v2.23.2-1 _(2026-07-28)_

- Add perlHtPasswd utility
- Accept "false" as value for CRON variables
- Update to 2.23.2
- Updates from store:
  - crowdsec-filters: add CVE-2026-63030 detection
  - add linagora-lemonldap-ng-plugin-custom-functions
  - pam-access, twake, json-file: fix for future 3.0.0

## v2.23.0-2 _(2026-07-01)_

- Update pam-access plugin to 0.3.10
- Update mail-autodiscover plugin to 0.3.11
- Force useServerEnv=1
- Add helm chart

## v2.23.0-1 _(2026-06-17)_

- Use LLNG 2.23.0
- Replace patches by Linagora store entries when exist
- Import Crowdsec filter from 2.23.0
- Install named Crowdsec scenarii
- Enable autoLoader plugin
- Install all plugins from https://linagora.github.io/lemonldap-ng-plugins
  - Version: 0.3.8
- Default to bootstrap5
- Add Crowdsec statistics patch
- Update DBD::Patroni

## v2.21.6-8 _(2026-11-08)_

- Fix OIDC redirects
- Rebuild (imagemagick-7-common updated to 8:7.1.1.43+dfsg1-1+deb13u14, libdatetime-timezone-perl updated to 1:2.65-1+2026f, libimage-magick-perl updated to 8:7.1.1.43+dfsg1-1+deb13u14, libimage-magick-q16-perl updated to 8:7.1.1.43+dfsg1-1+deb13u14, libmagickcore-7.q16-10 updated to 8:7.1.1.43+dfsg1-1+deb13u14)

## v2.21.6-7 _(2026-11-02)_

- Rebuild (imagemagick-7-common updated to 8:7.1.1.43+dfsg1-1+deb13u13, libdatetime-timezone-perl updated to 1:2.65-1+2026e, libimage-magick-perl updated to 8:7.1.1.43+dfsg1-1+deb13u13, libimage-magick-q16-perl updated to 8:7.1.1.43+dfsg1-1+deb13u13, libmagickcore-7.q16-10 updated to 8:7.1.1.43+dfsg1-1+deb13u13, tzdata updated to 2026f-0+deb13u1)

## v2.21.6-6 _(2026-10-28)_

- Enforce LDAP filter parsing _(part of future 2.21.7)_
- Report all Ppolicy errors _(part of future 2.21.7)_
- Rebuild (libbrotli1, tzdata,... updated on Debian side)

## v2.21.6-5 _(2026-10-12)_

- Rebuild (nginx updated to 1.26.3-3+deb13u10)

## v2.21.6-4 _(2026-10-12)_

- AdminLogout with hashed session storage (backport of upstream eab4f18d14
  and #3717): the SSO logout requested by the Manager (`raw=1`) now finds
  and deletes the session, and the OIDC `sid` is computed from the storage
  ID, so that back-channel logout tokens match the ID tokens

## v2.21.6-3 _(2026-10-12)_

- Add `MANAGER_MODULES` to set the modules of the manager (`enabledModules`)
- helm: `config.manager.modules`
- Fix Mongolian translations (OIDC consent, directory, compromised password, federation, SSO, session upgrade)

## v2.21.6-2 _(2026-10-12)_

- Add Mongolian language (linagora-lemonldap-ng-plugin-lang-mn)
- Add `PORTAL_LANGUAGES` and `MANAGER_LANGUAGES` to set the languages of the portal or of the manager only
- helm: `config.languages`, `config.portal.languages` and `config.manager.languages`

## v2.21.6-1 _(2026-09-27)_

- Rebuild with 2.21.2+ds-1+deb13u4 (includes 2.21.6 changes)

## v2.21.5-1 _(2026-08-14)_

- Import 2.21.5 changes

## v2.21.4-6 _(2026-07-30)_

- Rebuild with recents Debian updates (imagemagick, Crypt::Urandom)

## v2.21.4-5 _(2026-06-30)_

- Embed MailAutodiscover (not enabled)
- Force useServerEnv=1

## v2.21.4-4 _(2026-05-20)_

- Use cached configuration when available if DB is down
- Update Patroni driver

## v2.21.4-3 _(2026-05-16)_

- Rebuild with Debian 13.4

## v2.21.4-2 _(2026-05-14)_

- Import CVE-2026-8503 fix

## v2.21.4-1 _(2026-04-20)_

- Update to 2.21.4

## v2.21.3-4 _(2026-03-13)_

- Rebuild with recents Debian updates (imagemagick)
- Update Nginx configuration

## v2.21.3-3 _(2026-03-04)_

- Fix updateConf script when value is multiline
- Improve Patroni patch
- Add device-pam
- Add `STRICT_SERVER_NAME`
- Add DBD::Patroni
- Update Crowdsec plugins
- Add patch for LocationDetect to use any compatible DB
- Add externalMenu plugin
- Fix adminLogout

## v2.21.3-2 _(2025-11-14)_

- Add Twake app-accounts plugin
- Import 3478 fix (OIDC)
- Import Patroni
- Add non-root images

## v2.21.3-1 _(2025-09-13)_

- Switch to Debian Trixie
- Switch to PostgreSQL 17
- Update to 2.21.3

## v2.21.2-3 _(2025-09-05)_

- Replace adminLogout (MR 644) by MR 722
- Patch SessionExplorer for nodes with only one dest
- Import path to fiw Google authentication (mr 777)
- Import Crowdsec enhancements (mr 784 787 797)
- add plugin Twake::Wellknown.pm
- Import 2.21.3 fix

## v2.21.2-2 _(2025-07-23)_

- Render mail2f accessible via API
- Fix Loki export in hiperf

## v2.21.2-1 _(2025-07-11)_

- Install llng client
- Launch automatically lokiSender when a loki logger is configured
- Switch to 2.21.2 (with patch due to freeze)

## v2.21.1-1 _(2025-06-17)_

- Fix introspection patch
- Add llng pub/sub server
- Switch to 2.21.1 (with patch due to freeze)

## v2.21.0-2 _(2025-04-26)_

- Fix prompt=none
- Add "aud", "iat" and "nbf" into introspection

## v2.21.0-1 _(2024-04-11)_

- Add sid in userinfo response
- Update Apache::Session::Browseable::Redis to 1.3.15
- Update to LLNG 2.21.0

## v2.20.2-3 _(2024-03-29)_

- Fix CVE-2025-31510

## v2.20.2-2 _(2024-03-27)_

- Don't use cache when getting a refresh_token
- Improve global logout by calling portal
- Add patch for JWKS refresh
- Add login_hint management
- Fix Forwarded-For script
- Add JSON auditLogger (enabled by default)
- Set "user" when possible in all auditLogs
- Add loki logger

## v2.20.2-1 _(2024-02-02)_

- Add "Last-Modified" header for OIDC metadata
- Add hook to modify refresh_token
- Fix offline sessions count
- Add patch for buggy OIDC providers
- Close conf files
- Improve logs
- allow maintainance mode for portal
- Update to 2.20.2

## v2.20.1-1 _(2024-11-19)_

- Update to 2.20.1

## v2.20.0-4 _(2024-11-14)_

- Fix SAML regression
- Fix Captcha rule bug
- Add admin global logout
- Add oidcServiceMetadataTtl

## v2.20.0-3 _(2024-10-25)_

- Add ReCaptcha v3

## v2.20.0-2 _(2024-10-22)_

- Fix upstream regression on Nginx handler

## v2.20.0-1 _(2024-10-21)_

- Drop "none" from OIDC metadata
- Update to 2.20.0

## v2.19.2-1 _(2024-09-07)_

- Update to LLNG 2.19.2

## v2.19.1-5 _(2024-08-31)_

- Update to Debian 12.7

## v2.19.1-5 \_(2024-08-29)(

- Add security patch (CVE-2024-45160)
- Add `_ldapsearch` command
- Add Mauritian Creole translation
- Add `LANGUAGES` variable

## v2.19.1-4 _(2024-08-19)_

- add `libconvert-pem-perl` package into portal
- add `FORWARDED_BY`
- add AUTHBASIC for manager
- add --json option to lmConfigEditor
- add message-broker

## v2.19.1-3 _(2024-08-18)_

- add `TLS_CERT_FILE` and `TLS_KEY_FILE` variables
- preserve requests in RELAY

## v2.19.1-2 _(2024-08-14)_

- add RELAY variable
- add reCaptcha plugin

## v2.19.1-1 _(2024-07-24)_

- update to 2.19.1

## v2.19.0-9 _(2024-07-15)_

- add sessions-backup task docker
- add "backup/restore" commands into session cli
- add "count" command into session cli
- update default Redis indexes
- add patch to ignore crowdsec errors
- don't override other globalStorageOptions keys
- drop default Nginx website

## v2.19.0-8 _(2024-06-20)_

- add yadd/lemonldap-ng-cron-task
- custom cron string

## v2.19.0-7 _(2024-05-29)_

- add more debug in Back-Channel-Logout

## v2.19.0-6 _(2024-05-27)_

- 2024-05-27: fix fixedLogout.patch (v2.19.0-6)

## v2.19.0-5 _(2024-05-22)_

- add yadd/lemonldap-ng-portal-hiperf

## v2.19.0-4 _(2024-05-21)_

- add libfcgi-engine-perl, libfcgi-procmanager-maxrequests-perl, FCGI::ProcManager::Dynamic

## v2.19.0-3 _(2024-05-14)_

- Add introspection patch to allow authenticated public client
- Add OIDC token exchange (internal and Matrix), not enabled by default

## v2.19.0-2 _(2024-05-09)_

- Update lemonldap-ng-pg to support external DB init (ducnm0711)
- More logs

## v2.19.0-1 _(2024-05-04)_

- Update to 2.19.0
- use "Overlay" configuration backend

## v2.18.2-12 _(2024-05-02)_

- drop libredis-fast-perl

## v2.18.2-11 _(2024-05-01)_

- add FixedRedirectOnLogout plugin

## v2.18.2-10 _(2024-04-26)_

- add llngUserAttributes tool

## v2.18.2-9 _(2024-04-18)_

- add IgnorePollers plugin
- add package libhttp-browserdetect-perl for Lemonldap::NG::Portal::Plugins::LocationDetect
- add `DEFAULT_WEBSITE` and `PROTECTION` env var
- add docker revision in version string
- fix cache patch
- add missing Jitsi/logout method
- add PGSSLCERT=/tmp/postgres.crt
- add patch to workaround local cache failures
- add `PG_OPTIONS` env var
- Add Jitsi support
- OIDC Auth PKCE

## v2.18.2 _(2024-02-12)_

- Add `SERVERNAME`
- Add patch to provide applications scope
- Add patch to fix OIDC logout when any relyong party failed
- Add fix-dropcsp.patch
- Add patches to authenticate via JWT on authn endpoint + ANSSI patch

## v2.18.1 _(2023-12-26)_

- 2023-12-06: add SAML patch to workaround Forgerock bug
- 2023-11-28: add crowdec in docs

## v2.17.2 _(2023-11-20)_

- able to redirect on unauthenticated logout
- clean reloadUrls list
- add libdbd-cassandra-perl
- add patch to fix offline/choice (#3018)
- add YAML support
- Build alternative "no-s6" and add related tags
- force create /run/llng-fastcgi-server
- improve override system (subkeys)
- import some little security fixes from 2.18.0
- add experimental LDAP support for configuration
- add override system for any Lemonldap-NG configuration key
- keep old /var/lib/lemonldap-ng/cache
- Add crowdsec parameters
- Switch to Bookworm
- JWT type
- languages API
- auth by API
- Propage env variales to FastCGI server
- revert + add appgrid.patch
- add libapache-session-mongodb-perl
- add switch "oidcDropCspHeaders"
- add libapache-session-ldap-perl
- update backlogout patch for 2.0.16+ds-4~bpo11+2
- force rebuild
