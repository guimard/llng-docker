# yadd/lemonldap-ng-base

Base image for `yadd/lemonldap-ng-*` dockers. Does nothing except configuring
LemonLDAP::NG.

## Tags

- `lts-2.21`: LTS version until 2030
- `stable`: alias of `lts-2.21`, the current LTS release
- `stable-no-s6`: the same without [S6-overlay](https://github.com/just-containers/s6-overlay)
- `2.x.x-y`: versioned lemonldap-ng\* packages from Debian backports with patches version "y"
- `2.x.x-y-no-s6`: the same without [S6-overlay](https://github.com/just-containers/s6-overlay)

There are also date-based tags.

## Features

- Always use "Overlay" configuration backend.
  See [Override configuration parameters](#override-configuration-parameters)
- Update current configuration using given variables :
  - set domain (`SSODOMAIN`)
  - set portal (`PORTAL`)
  - set log level (`LOGLEVEL`)
  - if `REDIS_SERVER` is set, change `globalStorage` to `Web::Session::Redis`
    _(`Apache::Session::Browseable::Redis` while `globalStorage` uses
    Apache::Session::Browseable, see [Session backends](#session-backends-websession))_
    and configure it _(indexes given by `REDIS_INDEXES`, default: "uid mail")_
- Upload local configuration into PostgreSQL database if:
  - `PG_SERVER` is given AND
  - PostgreSQL table is empty
- Initialize LLNG configuration key to a random value if not already initialized or if
  `FORCE_KEY_REGENERATION` is set to `yes`. The key is generated under a
  cross-container lock and, unless forced, only when it is still empty, so an
  existing key is never overwritten on start-up.

> Leave `FORCE_KEY_REGENERATION` at `no` when you run several containers
> (portal, manager, handler or replicas) against a shared configuration
> backend: forcing regeneration makes each container write its own key and
> the containers would no longer share the same one. Set it to `yes` only for
> a deliberate, coordinated key rotation.

## Variables and default values

- `STRICT_SERVER_NAME` = _(any value will set the Debian default website to catch requests without good `Host` header, this ensure respect of manager rules)_
- `SSODOMAIN` = `example.com`
- `CROWDSEC_SERVER` = _(full base url, example: http://myserver:8080)_
- `CROWDSEC_POLICY` = `reject` _(possible values: warn, reject)_
- `CROWDSEC_KEY` = _(required, given by `cscli bouncers add mylemon`)_
- `CROWDSEC_IGNORE_FAILURES` = _(possible values: <empty> 1)_
- `FORWARDED_BY` = _(set here the IP address of reverse proxy if any)_
- `FORWARDED_HEADER` = `X-Forwarded-For`
- `PORTAL` = `http://auth.example.com/` _(full URL needed here)_
- `LISTEN` = _(set `:PORTNUMBER` here if you want to access directly to FastCGI server)_
- `LLNG_AUDITLOGGER` = `Lemonldap::NG::Common::AuditLogger::UserLoggerJSON`
  _(alternative value: `Lemonldap::NG::Common::AuditLogger::UserLoggerCompat` to keep logs as text)_
- `LOGLEVEL` = `info` _(possible values: debug, info, notice, warn, error)_
- `LOGGER` = `syslog` _(possible values: stderr, syslog, loki)_
- `USERLOGGER` = `syslog` _(possible values: stderr, syslog, loki)_
- `S6_CMD_WAIT_FOR_SERVICES_MAXTIME` = `0` _(S6 images only: maximum time in
  milliseconds for init scripts and services startup, `0` means no limit)_
- `S6_BEHAVIOUR_IF_STAGE2_FAILS` = `2` _(S6 images only: stop the container if
  an init script or a service fails to start)_
- `AUDITLOGGER` =
- `NGINX_LOG_JSON` = _(if a value is set, then default llng format is changed into JSON)_
- `LOKIURL` = `http://localhost:3100/loki/api/v1/push`
- `LOKITENANT` =
- `FORCE_KEY_REGENERATION` = `no`
- `LANGUAGES` = default LLNG list _(set here the wanted languages separated by comma. Example: `fr,en`)_, for both the portal and the manager
- `PORTAL_LANGUAGES` = _(languages of the portal only, takes precedence over `LANGUAGES`. Example: `fr,en,mn`)_
- `MANAGER_LANGUAGES` = _(languages of the manager only, takes precedence over `LANGUAGES`)_
- `MANAGER_MODULES` = _(modules of the manager, `enabledModules` of lemonldap-ng.ini. Example: `conf, sessions, notifications, 2ndFA, viewer`)_
- Configuration and persistent session storage
  - `PG_SERVER` =
  - `PG_DATABASE` = `lemonldapng`
  - `PG_USER` = `lemonldap`
  - `PG_PASSWORD` = `lemonldap`
  - `PG_TABLE` = `lmConfig`
  - `PG_OPTIONS` =
  - Advanced _(see DBI(3pm) for more)_
    - `DBI_CHAIN` = **if** `$PG_SERVER` **then** `DBI:Pg:database=$PG_DATABASE;host=$PG_SERVER;$PG_OPTIONS` **else** `""`
    - `DBI_USER` = `$PG_USER`
    - `DBI_PASSWORD` = `$PG_PASSWORD`
- Session storage:
  - `REDIS_SERVER` =
  - `REDIS_INDEXES` = `_whatToTrace _session_kind _utime ipAddr _httpSessionType _user` _(see Web::Session::Redis)_
  - Used only if `REDIS_SERVER` is empty and configuration database is empty:
    - `PG_PERSISTENT_SESSIONS_TABLE` = `psessions`
    - `PG_SESSIONS_TABLE` = `sessions`
    - `PG_SAML_TABLE` = `samlsessions`
    - `PG_OIDC_TABLE` = `oidcsessions`
    - `PG_CAS_TABLE` = `cassessions`
- Session purge tasks:
  - `HANDLER_CRON` = `yes`
  - `PORTAL_CRON` = `yes`

**LemonLDAP::NG logs**: when using default values _(syslog)_, logs are stored in `/var/log/syslogd/` _(default S6 behavior)_

### Advanced PostgreSQL configuration

Use `PG_OPTIONS` to set additional parameters. Examples:

- Change default port: `PG_OPTIONS=port=23456`
- Change SSL mode: `PG_OPTIONS=sslmode=require`
- Both: `PG_OPTIONS=port=23456;PG_OPTIONS=sslmode=require`

Or use `DBI_CHAIN` directly _(and then `DBI_USER` and `DBI_PASSWORD`)_:

```
DBI_CHAIN=dbi:Pg:dbname=lemonldapng;host=postgresql.host.tld;port=23456;sslmode=require
DBI_USER=pguser
DBI_PASSWORD=pgpassword
```

### Session backends: Web::Session

The image includes [Web::Session](https://github.com/linagora/perl-Web-Session)
(`libweb-session-perl`), a fork of Apache::Session::Browseable, next to
Apache::Session::Browseable. A new configuration uses `Web::Session::PgJSON`
(`PG_SERVER`) and `Web::Session::Redis` (`REDIS_SERVER`). An existing
configuration keeps its session backends: `REDIS_SERVER` still sets
`Apache::Session::Browseable::Redis` while `globalStorage` uses
Apache::Session::Browseable, so that containers of an older image sharing the
configuration keep working.

To convert an existing configuration, once every container sharing it uses
this image:

```shell
docker exec <container> /usr/share/docker-llng/convert-to-web-session --dry-run
docker exec <container> /usr/share/docker-llng/convert-to-web-session
```

Every session backend (`globalStorage`, `persistentStorage`, `samlStorage`,
`oidcStorage`, `casStorage`...) using Apache::Session::Browseable, or a plain
`Apache::Session::File`, is replaced by its Web::Session equivalent when the
stored sessions are compatible. The others are kept and reported: the
column-based `Apache::Session::Browseable::Postgres` and `::MySQL` (their table
must first be converted to JSON), and the backends that Web::Session doesn't
provide. The result is saved as a new configuration: the previous one can be
restored in the manager.

With `Web::Session::PgJSON` and `Web::Session::Patroni`, each process uses a
pool of PostgreSQL connections: up to 4 idle connections (`MaxIdle`) plus one
for each session in use. Size the `max_connections` of the server for the
number of processes. To change the size of the pool or to disable it, set
`MaxIdle` or `KeepConnections` to `0` in the options of each session backend,
for example:

```shell
OVERRIDE_globalStorageOptions_KeepConnections=0
OVERRIDE_persistentStorageOptions_KeepConnections=0
```

### Patroni: TLS verification

When `PatroniUrl` uses `https`, the certificate of the Patroni API can be
verified. Without this verification, someone able to intercept the traffic
between LemonLDAP::NG and Patroni can redirect the session backend to their own
server, and collect the password of the database.

| Session backend | Verification by default |
| --- | --- |
| `Apache::Session::Browseable::Patroni` | disabled |
| `Web::Session::Patroni` | enabled |

To choose, set `PatroniVerifySSL` to `1` or `0` in the options of each session
backend. With a self-signed certificate or a private CA, keep the verification
and give the certificate in `PatroniSSLCAFile`:

```shell
OVERRIDE_globalStorageOptions_PatroniVerifySSL=1
OVERRIDE_globalStorageOptions_PatroniSSLCAFile=/etc/ssl/patroni-ca.pem
```

The host name of `PatroniUrl` must match the certificate.

### Override configuration parameters

You can easily override any Lemonldap::NG configuration parameter using the
[overlay system](https://lemonldap-ng.org/documentation/latest/overlayconfbackend.html)
_(starting from 2.19.0-1 tag)_. Simply push files into `/over` directory:

- filename is the configuration parameter name
- content is the raw content or a JSON content

You can also easily override any Lemonldap::NG configuration parameter using a
environment variable set to `OVERRIDE_<parameter name>`. For example, to set
`checkXSS`to 0 and `exportedVars` to `{"Name":"cn"}` in a docker-compose.yml
file, use:

```yaml
environment:
  - OVERRIDE_checkXSS=0
  - OVERRIDE_exportedVars={"Name":"cn"}
```

Note that JSON notation is supported only for objects and arrays.

To modify subkeys, use "\_" separator. For example to set the subkey "uid" of
key "ldapExportedVars" to "cn", use:

```yaml
environment:
  - OVERRIDE_ldapExportedVars_uid=cn
```

Note that the container key _(here ldapExportedVars)_ must exist.

## Docker-compose example

Example with yadd/lemonldap-ng-portal and crowdesc enabled

```yaml
version: "3.4"

services:
  pgdb:
    image: yadd/lemonldap-ng-pg-database
    environment:
      - POSTGRES_PASSWORD=zz
    healthcheck:
      test: ["CMD-SHELL", "pg_isready"]
      interval: 10s
      timeout: 5s
      retries: 5
  redis:
    image: redis
  base:
    image: yadd/lemonldap-ng-portal
    environment:
      - PG_SERVER=pgdb
      - REDIS_SERVER=redis:6379
      - LOGGER=stderr
      - USERLOGGER=stderr
      - OVERRIDE_exportedVars={"cn":"cn","mail":"mail","uid":"uid"}
      - CROWDSEC_SERVER=http://crowdsec:8080
      - CROWDSEC_KEY=myrandomstring
      - CROWDSEC_ACTION=reject
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_started
  crowdsec:
    image: crowdsecurity/crowdsec
    environment:
      - BOUNCER_KEY_llng=myrandomstring
```

## Repository and bug reports

- Repository: [github.com/guimard/llng-docker](https://github.com/guimard/llng-docker/tree/master/base)
- [Dockerfile](https://github.com/guimard/llng-docker/blob/master/base/Dockerfile)
- [Issues database](https://github.com/guimard/llng-docker/issues)

## Copyright and license

Copyright:

- 2018-2024, Xavier Guimard <yadd@debian.org>
- 2023-2024, LINAGORA <https://linagora.com>

License: [GNU General Public License v2.0](https://github.com/guimard/llng-docker/blob/master/LICENSE)
