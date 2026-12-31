ARG BASE=
FROM ${BASE}
LABEL maintainer="Yadd yadd@debian.org>" \
      name="yadd/lemonldap-ng-portal:latest-hiperf" \
      version="v1.0"

ENV SERVERNAME= \
    UWSGI_ARGS="--log-date --log-slow 1000 --log-5xx --disable-logging --master --enable-threads --vacuum --single-interpreter --perl-no-die-catch -b 65535 -l 1024 --processes=100 --cheaper=8 --auto-procname --procname-prefix-spaced=llng"

RUN echo "# Install nginx and portal libs" && \
    apt-get -y update && \
    apt-get -y upgrade && \
    export DEBIAN_FRONTEND=noninteractive && \
    apt-get -y -o Dpkg::Options::="--force-confold" --no-install-recommends install nginx \
        lemonldap-ng-uwsgi-app"${LLNGDIST}" \
        liblemonldap-ng-portal-perl"${LLNGDIST}" \
        gsfonts patch libconvert-pem-perl \
        libcrypt-u2f-server-perl libgeoip2-perl \
        libglib-perl libgssapi-perl libhttp-browserdetect-perl \
        libimage-magick-perl liblasso-perl libnet-facebook-oauth2-perl \
        libnet-openid-consumer-perl libnet-openid-server-perl \
        libnet-oauth-perl libsoap-lite-perl fonts-urw-base35 \
        libauthen-webauthn-perl libcrypt-openssl-bignum-perl \
        libconvert-base32-perl libio-string-perl libipc-run-perl \
        libgd-securityimage-perl libmime-tools-perl libnet-ldap-perl \
        libio-socket-timeout-perl libunicode-string-perl liblasso-perl \
        libio-string-perl libemail-sender-perl libregexp-common-perl \
        libcrypt-jwt-perl libdigest-hmac-perl libdata-password-zxcvbn-perl \
        libhttp-browserdetect-perl libnet-dns-perl \
        uwsgi uwsgi-plugin-psgi \
	openssh-client \
	linagora-lemonldap-ng-plugin-lang-mn \
        && \
	rm -f /usr/bin/scp /usr/bin/sftp /usr/bin/ssh /usr/bin/ssh-add /usr/bin/ssh-agent /usr/bin/ssh-argv0 /usr/bin/ssh-copy-id /usr/bin/ssh-keyscan && \
    apt-get autoremove -y && apt-get clean && rm -rf /var/lib/apt/lists/*

COPY *.patch /

RUN set -e && for p in \
    ignorepollers.patch \
    fixedLogout.patch \
    matrix-token.patch redirect-ajax.patch \
    getreftoken.patch 708-sid-in-userinfo.patch \
    717-introspection.patch 718-iat-and-nbf-in-at.patch \
    779-mail2f-api.patch \
    722-adminlogout.patch \
    twake-wellknown.patch \
    crowdsec.patch \
    874-geoip.patch \
    875-externalMenu.patch \
    2.21.5.patch \
    2.21.7.patch \
    fix-mail-mime.patch \
    mn-translations.patch \
    adminlogout-hashed.patch \
    ppolicy.patch \
    fix-oidc-redirect.patch \
    history-password-events.patch \
    web-session-purge.patch \
    oidc-basic-urldecode.patch \
    4120-token-local-cache.patch \
    ; do echo patch $p && patch -p1 < $p || exit 1; done && \
    cp -f /usr/share/lemonldap-ng/portal/htdocs/static/common/js/kerberosChoice.js /usr/share/lemonldap-ng/portal/htdocs/static/common/js/kerberosChoice.min.js && \
    rm -f /*.patch && \
    find /usr/share/perl5/Lemonldap -name '*.orig' -delete && \
    echo "# Install nginx configuration files" && \
    rm -f /etc/nginx/sites-enabled/* && \
    ln -s ../../lemonldap-ng/portal-nginx.conf /etc/nginx/sites-enabled/ && \
    (echo ""; echo "daemon off;") >> /etc/nginx/nginx.conf && \
    perl -i -pe 's#access_log .*;#access_log /dev/stdout;#; s#error_log .*;#error_log /dev/stdout info;#' /etc/nginx/nginx.conf

COPY install /

EXPOSE 80

CMD ["/usr/sbin/nginx"]
