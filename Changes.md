# LTS 2.21.x Changes

## v2.21.7-3 _(unreleased)_

- Portal: with several nodes and `tokenUseGlobalStorage`, tokens are no longer read
  from the local session cache of the node. The mandatory 2FA registration could
  display an error although the device was registered
  ([LLNG #4120](https://gitlab.ow2.org/lemonldap-ng/lemonldap-ng/-/issues/4120))

## v2.21.7-2 _(2026-12-28)_

- Pub/Sub server (`webpubsub` image, and `pubsubWebServer` in the base
  images):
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
- Pub/Sub server (`webpubsub` image, and `pubsubWebServer` in the base images)
  updated to the version of LemonLDAP::NG 2.24.0: non-blocking I/O, a client
  that sends an incomplete request can no longer freeze the server (#3829)
- Apache::Session::Browseable Patroni backend 1.3.19: cache of the leader
  (`PatroniCacheTTL`, 60 seconds by default), delay before calling again a
  Patroni API that failed (`PatroniCircuitBreakerDelay`, 30 seconds by
  default), and TLS certificate verification. **This verification is disabled
  by default here**, unlike upstream, to keep the clusters with self-signed
  certificates working. Set `PatroniVerifySSL` to `1` to enable it, see
  `base/README.md`
- Update DBD::Patroni to 0.04: `SELECT ... FOR UPDATE` and all the statements
  of a transaction go to the leader, and a statement is no longer replayed on a
  new connection when the leader is lost inside a transaction. A connection
  failure now returns an error instead of dying when `RaiseError` is off
- `portal` and `uwsgi-portal`: the build now stops when a patch does not apply

## v2.21.7-1 _(2026-12-22)_

- LemonLDAP::NG updated to Debian 2.21.2+ds-1+deb13u6, which has the security
  fixes of 2.21.7:
  - CVE-2026-129497: consent pages require a stamp bound to the user session
  - CVE-2026-129498: check of the URIs given at OIDC dynamic registration
  - CVE-2026-129499: restriction of the URIs that the portal requests for
    dynamically registered OIDC clients
  - CVE-2026-135672: distinct 2F login and registration token types
  - CVE-2026-135680: CAS issuer, check of the ticket type and expiration
- **Upgrade the handlers before the portal, or together with it.** The secret
  sent to the REST session server (REST session backend, AuthBasic handler) has
  a new format, and the portal refuses the old one. This also concerns the
  handlers that do not use these images: the Debian packages up to deb13u6 send
  the old format
- To check in existing configurations:
  - Manager: `/diff/`, `/prx` and `/api/` are only protected by the default
    rule of the virtual host if your "Configuration" rule does not list them.
    New rule: `^/(.*?\.(fcgi|psgi)/)?(manager\.html|confs|prx|api/|diff|$)`.
    Existing configurations are not modified
  - SAML: signature, assertion time and audience checks are enabled when the
    options of a provider do not set them. Set them explicitly to 0 for a
    provider that does not sign its messages
  - OIDC dynamic registration: `request_uris`, `jwks_uri` and
    `backchannel_logout_uri` must resolve to an address of the new "Networks
    allowed in fetched URIs" parameter (default: public addresses). Relying
    parties registered before are not checked again: review the `register-*`
    ones
  - Custom plugins: call `$self->p->stamp($req)` instead of
    `$self->p->stamp()`. A confirmation page is no longer skipped by
    `confirm=1` when a user consent is required
- Add the 2.21.7 changes missing from the Debian package (`2.21.7.patch`):
  - secret format of the REST session server (#3887)
  - 2F: only the second factors allowed by the activation rules are accepted.
    A login waiting for its second factor during the upgrade must be restarted
  - Okta 2F: check of the chosen factor (#3883)
  - DevOps handler: `rules.json` is ignored for a virtual host defined in the
    configuration, unless its type is DevOps (#3998)
  - Handler: control characters are replaced by a space in the headers sent to
    the applications (#3888)
  - SAML: a URL given in `RelayState` must be a trusted URL (#3753)
  - CheckDevOps no longer modifies the rules of the running handler (#3992)
  - SAML federation: use the macros of the federation
- Web pub/sub client: repair `Common/MessageBroker/Web.pm`, truncated since
  v2.21.6-9 by a wrong line count in `724-webpubsub.patch` (it did not load)
- Portal: `appgrid.patch` and `app-scope.patch` removed. The `applications`
  scope (list of the user's applications in the userinfo response) and OAuth2
  access to the REST routes (`restAllowOauth2`) are no longer available: this
  affects LTS users who rely on this scope
- CI: a `v*` tag that does not match `VERSION-DOCKERREVISION` is refused
  (`check-tag` job, as on master). v2.21.6-15 had republished the 2.21.6-14
  images
- CI: the image jobs are grouped into matrix jobs, as on master
- `722-adminlogout.patch` rebased; `ldap-filter-escape.patch` removed, now in
  the Debian package
- Twake::AppAccounts: use `stamp($req)`
- Web::Session 1.2.1, security fix for `Web::Session::Redis` with `reuse`: after
  an interrupted command, a process could read the replies of the previous
  commands, so give a user the session of someone else
- Portal OIDC: decode the form-urlencoded `client_id` and `client_secret` of
  `client_secret_basic` (RFC 6749 section 2.3.1). Clients that encode `-`,
  `_`, `.` or `~` (openid-client / oauth4webapi, so express-openid-connect and
  ldap-rest; mod_auth_openidc) were unknown when their `client_id` contains
  one of them. Fixed upstream in 2.23.0
- Base: fix a start-up race (#115) where containers starting together on a
  shared PostgreSQL/MySQL config backend overwrote each other's settings.
  `updateConf` now locks its read/modify/write span across containers
  (`pg_advisory_lock`, `GET_LOCK`), and the configuration key is generated
  under that lock, only when missing (unless `FORCE_KEY_REGENERATION=yes`),
  so replicas no longer diverge. LDAP backends are not covered yet

## v2.21.6-15 _(2026-11-30)_

- Rebuild (nginx updated to 1.26.3-3+deb13u12, openssl updated to 3.5.10-1~deb13u1)

## v2.21.6-14 _(2026-11-30)_

- Web::Session 1.2.0

## v2.21.6-13 _(2026-11-27)_

- Install [Web::Session](https://github.com/linagora/perl-Web-Session) 1.0.0,
  fork of Apache::Session::Browseable, from its Debian package
- New configurations use `Web::Session::PgJSON` (`PG_SERVER`) and
  `Web::Session::Redis` (`REDIS_SERVER`); existing ones keep their session
  backends
- New `/usr/share/docker-llng/convert-to-web-session` script: converts the
  compatible Apache::Session::Browseable and Apache::Session::File session
  backends of an existing configuration to Web::Session (PostgreSQL
  connection pool enabled, see the README of `base`)
- Session purge: clean the lock files of `Web::Session::File` and delete the
  corrupted sessions of the Web::Session SQL and LDAP backends with `--force`

- Apache::Session::Browseable Redis backend 1.3.19 (`Redis.pm`,
  `Store/Redis.pm`): the session purge removes the index entries of the
  sessions it deletes, which 1.3.18 left behind (index sets grew without
  limit), and a search removes the index entries of missing sessions it meets.
  Sessions without `_utime` are purged too

## v2.21.6-12 _(2026-11-24)_

- Portal: do not count a mandatory password change (`PE_PP_CHANGE_AFTER_RESET`)
  or a successful password change (`PE_PASSWORD_OK`) as failed logins.
  BruteForceProtection locked users out right after an administrator reset
  their password (backport of upstream MR !993, #3634)

## v2.21.6-11 _(2026-11-21)_

- Rebuild (base-files updated to 13.8+deb13u8, libc-bin updated to 2.41-12+deb13u5, libc6 updated to 2.41-12+deb13u5, libdbi-perl updated to 1.656-1~deb13u1, libfreetype6 updated to 2.13.3+dfsg-1+deb13u2, libgd3 updated to 2.3.3-14~deb13u3, libnet-dns-perl updated to 1.57-0+deb13u1, libnghttp2-14 updated to 1.64.0-1.1+deb13u2, libssl3t64 updated to 3.5.9-1~deb13u1, libwww-perl updated to 6.78-1+deb13u1, and 4 more packages)

## v2.21.6-10 _(2026-11-20)_

- Rebuild (Nginx,...)

## v2.21.6-9 _(2026-11-11)_

- S6: wait for init scripts without time limit
  (`S6_CMD_WAIT_FOR_SERVICES_MAXTIME=0`) and stop the container if they fail
  (`S6_BEHAVIOUR_IF_STAGE2_FAILS=2`). Previously, an init longer than 5s
  started nginx without uWSGI/FastCGI server
- Speed up startup with a SQL configuration backend: count stored
  configurations instead of downloading all of them
- Helm: add default readiness and liveness probes on portal (`/languages`)
- Remove the `more-logs` patch, which logged the OIDC client secret in clear
  text on every failed client authentication
- `manager-lite`: fix `AUTHBASIC` parsing (empty credentials were accepted and
  real credentials were refused) and the `TLS_CERT_FILE` variable in `start.sh`
- `appgrid`: require the `applications` scope or an explicit
  `restOauth2AllowedRPs` allow-list for OAuth2 REST routes
- `webpubsub` client: verify TLS certificates on subscribe (and add
  `liblwpx-paranoidagent-perl` so the publish path also verifies them)
- Update the embedded Matrix, Twake and MailAutodiscover plugins (token
  allowlist, app-account deletion, XML escaping, empty tokens)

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
