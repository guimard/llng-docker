ARG DEBIANVERSION=trixie

FROM debian:${DEBIANVERSION}-slim AS debian-backports-updated

ENV DEBIAN_VERSION=trixie

COPY install/etc/apt/keyrings/ngx-http-host-normalize.gpg /etc/apt/keyrings/

RUN echo "# Install packages from ${DEBIAN_VERSION}" && \
    apt-get -y update && \
    apt-get -y install xz-utils curl gpg && \
    apt-get -y upgrade && \
    echo "deb http://deb.debian.org/debian" ${DEBIAN_VERSION}"-backports main" > /etc/apt/sources.list.d/backports.list && \
    echo "deb [signed-by=/etc/apt/keyrings/ngx-http-host-normalize.gpg] \
    https://linagora.github.io/lemonldap-ng-plugins/debian stable main" \
    | tee /etc/apt/sources.list.d/linagora-llng-plugins.list && \
    apt-get -y update

FROM debian-backports-updated AS debian-backports-updated-with-s6

ARG S6_OVERLAY_VERSION=3.1.3.0

# S6
ADD https://github.com/just-containers/s6-overlay/releases/download/v${S6_OVERLAY_VERSION}/s6-overlay-noarch.tar.xz /tmp
ADD https://github.com/just-containers/s6-overlay/releases/download/v${S6_OVERLAY_VERSION}/s6-overlay-x86_64.tar.xz /tmp
ADD https://github.com/just-containers/s6-overlay/releases/download/v${S6_OVERLAY_VERSION}/syslogd-overlay-noarch.tar.xz /tmp
RUN tar -C / -Jxpf /tmp/s6-overlay-noarch.tar.xz && rm /tmp/s6-overlay-noarch.tar.xz && \
    tar -C / -Jxpf /tmp/s6-overlay-x86_64.tar.xz && rm /tmp/s6-overlay-x86_64.tar.xz && \
    tar -C / -Jxpf /tmp/syslogd-overlay-noarch.tar.xz && rm /tmp/syslogd-overlay-noarch.tar.xz

FROM debian-backports-updated AS llng-client
ADD https://github.com/linagora/simple-oidc-client/archive/refs/heads/master.zip /tmp
RUN apt-get install -y zip && cd /tmp && unzip master.zip

FROM debian-backports-updated-with-s6

ENV DEBIAN_VERSION="trixie"
ENV LLNGDIST=""

LABEL maintainer="Yadd yadd@debian.org>" \
      name="yadd/lemonldap-ng-base" \
      version="v1.0"

ENV S6_CMD_WAIT_FOR_SERVICES_MAXTIME=0 \
    S6_BEHAVIOUR_IF_STAGE2_FAILS=2 \
    SSODOMAIN=example.com \
    STRICT_SERVER_NAME= \
    CROWDSEC_SERVER= \
    CROWDSEC_POLICY=reject \
    CROWDSEC_KEY= \
    CROWDSEC_IGNORE_FAILURES= \
    FORWARDED_BY= \
    FORWARDED_HEADER=X-Forwarded-For \
    PORTAL=http://auth.example.com/ \
    LLNG_AUDITLOGGER=Lemonldap::NG::Common::AuditLogger::UserLoggerJSON \
    LOGLEVEL=info \
    LOGGER=stderr \
    LOKITENANT= \
    USERLOGGER=stderr \
    NGINX_LOG_JSON= \
    LOKIURL= \
    AUDITLOGGER= \
    REDIS_SERVER="" \
    REDIS_INDEXES="_whatToTrace _session_kind _utime ipAddr _httpSessionType _user" \
    LISTEN= \
    PG_SERVER="" \
    PG_DATABASE="lemonldapng" \
    PG_USER=lemonldap \
    PG_TABLE=lmConfig \
    PG_PERSISTENT_SESSIONS_TABLE=psessions \
    PG_SESSIONS_TABLE=sessions \
    PG_SAML_TABLE=samlsessions \
    PG_OIDC_TABLE=oidcsessions \
    PG_CAS_TABLE=cassessions \
    PG_OPTIONS="" \
    LDAP_URL="" \
    LDAP_CONF_BASE="" \
    LDAP_CONF_DN="" \
    LDAP_CONF_PASSWORD="" \
    DBI_CHAIN="" \
    DBI_USER="" \
    DBI_PASSWORD="" \
    HANDLER_CRON=yes \
    PORTAL_CRON=yes \
    FIXED_LOGOUT_REDIRECTION= \
    FORCE_KEY_REGENERATION=no \
    DEBIAN_FRONTEND=noninteractive \
    DEFAULT_WEBSITE=no \
    PGSSLCERT=/tmp/postgres.crt

COPY *.patch /

# LemonLDAP::NG packages, built from the upstream sources by
# ./build-llng-packages. A local APT repository is kept in the image so
# that the child images (portal, manager, ...) install the same packages.
# The pin makes apt prefer it over Debian's +deb13uN rebuilds.
COPY llng-debs/ /usr/share/llng-debs/
RUN set -e && \
    test -n "$(ls /usr/share/llng-debs/*.deb 2>/dev/null)" || \
      { echo "llng-debs/ is empty: run ./build-llng-packages first" >&2; exit 1; } && \
    apt-get update && \
    apt-get -y --no-install-recommends install apt-utils && \
    cd /usr/share/llng-debs && \
    apt-ftparchive packages . > Packages && \
    gzip -kf Packages && \
    apt-ftparchive \
      -o APT::FTPArchive::Release::Origin=LLNG-local \
      -o APT::FTPArchive::Release::Label=LLNG-local \
      -o APT::FTPArchive::Release::Suite=local \
      -o APT::FTPArchive::Release::Codename=local \
      release . > Release && \
    echo "deb [trusted=yes] file:/usr/share/llng-debs ./" \
      > /etc/apt/sources.list.d/llng-local.list && \
    printf 'Package: *\nPin: release o=LLNG-local\nPin-Priority: 1001\n' \
      > /etc/apt/preferences.d/llng-local && \
    apt-get update

# Web::Session (fork of Apache::Session::Browseable), Debian package of its
# GitHub release
ARG WEB_SESSION_VERSION=1.2.1
ADD https://github.com/linagora/perl-Web-Session/releases/download/v${WEB_SESSION_VERSION}/libweb-session-perl_${WEB_SESSION_VERSION}-1_all.deb /tmp/

COPY --from=llng-client /tmp/simple-oidc-client-master/sh/llng /usr/local/lib
COPY --from=llng-client /tmp/simple-oidc-client-master/sh/llng-lib.sh /usr/local/lib

RUN echo "# Install packages from ${DEBIAN_VERSION} (${LLNGDIST})" && \
    mkdir /over && \
    apt-get update && \
    apt-get -y --no-install-recommends install procps cron curl openssl jq liburi-perl \
    liblemonldap-ng-common-perl${LLNGDIST} \
    liblemonldap-ng-handler-perl${LLNGDIST} \
    libapache-session-browseable-perl libapache-session-ldap-perl \
    /tmp/libweb-session-perl_${WEB_SESSION_VERSION}-1_all.deb \
    libapache-session-mongodb-perl libapache-session-sqlite3-perl \
    libapache-session-wrapper-perl libsoap-lite-perl \
    libdbi-perl libdbd-pg-perl libnet-cidr-perl \
    libhttp-parser-xs-perl liblwp-protocol-https-perl libstring-random-perl \
    libconvert-base32-perl libnet-ldap-perl libxml-libxml-perl libxml-simple-perl \
    libdbd-cassandra-perl libprotocol-websocket-perl \
    libredis-perl libyaml-perl libencode-perl patch \
    linagora-lemonldap-ng-store \
    && \
    /usr/share/lemonldap-ng/bin/lemonldap-ng-store add-store https://linagora.github.io/lemonldap-ng-plugins/ && \
    rm -f /tmp/libweb-session-perl_*.deb && \
    apt-get autoremove -y && apt-get clean && rm -rf /var/lib/apt/lists/* && \
    mkdir -p /var/lib/lemonldap-ng/cache && \
    chown www-data:www-data /var/lib/lemonldap-ng/cache && \
    chmod 750 /var/lib/lemonldap-ng/cache && \
    chown root:www-data /etc/lemonldap-ng/lemonldap-ng.ini && \
    chmod 640 /etc/lemonldap-ng/lemonldap-ng.ini && \
    perl -000 -MJSON -i -ne '$_=JSON::from_json($_);$_->{reloadUrls}={};print JSON->new->pretty->canonical->encode($_)' /var/lib/lemonldap-ng/conf/lmConf-1.json && \
    perl -i -pe 's/\r//g' /usr/share/perl5/Lemonldap/NG/Common/Conf/DefaultValues.pm && \
    echo "#patch msg-broker-pg.patch" && patch -p1 <msg-broker-pg.patch && \
    echo "#patch web-session.patch" && patch -p1 <web-session.patch && \
    echo "#patch 4063-protect-session.patch" && patch -p1 <4063-protect-session.patch && \
    echo rm -f *.patch && \
    cd /usr/bin && \
    perl -i -pe 's/bootstrap/bootstrap5/;s/"portalSkinBackground"\s*:\s*"[^"]+"/"portalSkinBackground":""/' /var/lib/lemonldap-ng/conf/lmConf-1.json && \
    ln -s /usr/local/lib/llng

#COPY syslogopt.patch .
#
#RUN patch -p1 < syslogopt.patch && rm -f syslogopt.patch && \
#    echo "# Drop comments" && \
#    perl -i -ne 'print unless /^\s*;/ or /^\s*$/' /etc/lemonldap-ng/lemonldap-ng.ini

VOLUME ["/etc/lemonldap-ng","/var/lib/lemonldap-ng/conf", "/var/lib/lemonldap-ng/sessions", "/var/lib/lemonldap-ng/psessions"]

COPY install /

# DEBUG
#CMD ["cat","/var/lib/lemonldap-ng/conf/lmConf-1.json"]

CMD ["echo", "This is a base image, not usable directly"]
#CMD ["/bin/bash" ]

ENTRYPOINT ["/init"]
