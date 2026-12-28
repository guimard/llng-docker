ARG BASE=
FROM ${BASE}
LABEL maintainer="Yadd yadd@debian.org>" \
      name="yadd/lemonldap-ng-manager" \
      version="v1.0"

ENV PROTECTION=manager \
    AUTHBASIC= \
    MANAGER_API=no \
    MANAGER_API_OAUTH2_CLIENTS= \
    MANAGER_API_OAUTH2_SCOPE=manager-api \
    MANAGER_API_ALLOW= \
    MANAGER_API_AUTHBASIC= \
    MANAGER_API_READONLY=no \
    MANAGER_API_PORT=

RUN echo "# Install nginx and manager libs" && \
    apt-get -y update && \
    apt-get -y upgrade && \
    apt-get -y --no-install-recommends install nginx \
      fonts-font-awesome \
      lemonldap-ng-fastcgi-server${LLNGDIST} \
      liblemonldap-ng-manager-perl${LLNGDIST} \
      libglib-perl libgssapi-perl libsoap-lite-perl fonts-urw-base35 \
      libcrypt-openssl-bignum-perl libemail-sender-perl libapache-htpasswd-perl \
      libconvert-base32-perl libio-string-perl libipc-run-perl \
      libgd-securityimage-perl libmime-tools-perl libnet-ldap-perl \
      libio-socket-timeout-perl libunicode-string-perl \
      libio-string-perl libregexp-assemble-perl apache2-utils \
      linagora-lemonldap-ng-store

# Patch the LLNG package files before installing the plugins: installing
# them rebuilds the manager files (store trigger), which the patches
# expect pristine. The final "lemonldap-ng-store rebuild" below applies
# the patched sources.
COPY *.patch /

RUN set -e && for p in \
	bootstrap5.patch \
	crowdsec-stats.patch \
	manager-api-204.patch \
	manager-api-oidc-op.patch \
	auto-cfglog.patch \
	samlStrictIdpSelection.patch \
	saml-idp-api.patch \
	cas-srv-options.patch \
	new-manager-nested-nodes.patch \
    ; do echo patch $p && patch -p1 < $p || exit 1; done && \
    echo "Same change as new-manager-nested-nodes.patch, in the minified file (must give the upstream one)" && \
    perl -i -pe 's/\Qfunction(e){return Od(e,t,i,r)}\E/function(n){var a=Od(n,t,i,r);return"simpleInputContainer"===a.type&&"simpleInputContainer"===Rd(e)&&(a.nested=!0),a}/; s/\Q"root"===e.parent||t&&(\E/"root"===e.parent||e.nested||t&&(/' \
        /usr/share/lemonldap-ng/manager/htdocs/static/new/manager.min.js && \
    echo "ada18de56e17cef9efa9110bebff0e127cafd55942b3f3703dbbade2a3fbea99  /usr/share/lemonldap-ng/manager/htdocs/static/new/manager.min.js" | sha256sum -c && \
    rm -f *.patch && \
    find /usr/share/perl5/Lemonldap -name '*.orig' -delete && \
    perl -i -pe 's#^(use constant DEFAULTCONFFILE).*$#$1 => "/etc/lemonldap-ng/lemonldap-ng.ini";# && print STDERR "OK\n"' \
        /usr/share/perl5/Lemonldap/NG/Common/Conf/Constants.pm && \
    perl -i -pe 's/__DNSDOMAIN__/example.com/g; s#__CACHEDIR__#/var/cache/lemonldap-ng#g; s#__SESSIONDIR__#/var/lib/lemonldap-ng/sessions#g; s#__PSESSIONDIR__#/var/lib/lemonldap-ng/psessions#g; s#__NOTIFICATIONDIR__#/var/lib/lemonldap-ng/notifications#g;' /var/lib/lemonldap-ng/conf/lmConf-1.json

RUN apt-get -y -o Dpkg::Options::="--force-confold" install \
      linagora-llng-build-manager-files \
      linagora-lemonldap-ng-plugin-custom-functions \
      linagora-lemonldap-ng-plugin-fixed-logout-redirection \
      linagora-lemonldap-ng-plugin-json-file \
      linagora-lemonldap-ng-plugin-lang-mn \
      linagora-lemonldap-ng-plugin-mail-autodiscover \
      linagora-lemonldap-ng-plugin-matrix-token-exchange \
      linagora-lemonldap-ng-plugin-oidc-acr-claims \
      linagora-lemonldap-ng-plugin-oidc-ciba \
      linagora-lemonldap-ng-plugin-oidc-device-authorization \
      linagora-lemonldap-ng-plugin-oidc-device-organization \
      linagora-lemonldap-ng-plugin-oidc-federation \
      linagora-lemonldap-ng-plugin-oidc-global-scopes \
      linagora-lemonldap-ng-plugin-oidc-grant-management \
      linagora-lemonldap-ng-plugin-oidc-jar \
      linagora-lemonldap-ng-plugin-oidc-jarm \
      linagora-lemonldap-ng-plugin-oidc-par \
      linagora-lemonldap-ng-plugin-oidc-rar \
      linagora-lemonldap-ng-plugin-oidc-resource-indicators \
      linagora-lemonldap-ng-plugin-oidc-scope-applications \
      linagora-lemonldap-ng-plugin-pacc \
      linagora-lemonldap-ng-plugin-pam-access \
      linagora-lemonldap-ng-plugin-reports \
      linagora-lemonldap-ng-plugin-ssh-ca \
      linagora-lemonldap-ng-plugin-twake \
      linagora-lemonldap-ng-plugin-vault-conf-backend \
      linagora-llng-crowdsec-filters \
      linagora-lemonldap-ng-plugin-krb-provisioning \
      open-bastion-plugins \
    && \
    mv /etc/dpkg/dpkg.cfg.d /tmp/ && \
    apt-get -y --no-install-recommends install \
      lemonldap-ng-doc${LLNGDIST} && \
    mv /tmp/dpkg.cfg.d /etc/dpkg/ && \
    apt-get autoremove -y && apt-get clean && rm -rf /var/lib/apt/lists/*

COPY install /

RUN echo "Regenerating manager files (in case of patches)" && \
    mkdir -p /usr/share/perl5/Lemonldap/NG/Portal/Main/ && \
    echo "Fix llng-build-manager-files perl lib dir (workaround for debian/rules missing INSTALLSITELIB override)" && \
    perl -i -pe 's#^my .DEFAULT_PERLLIBDIR\s*=.*#my \$DEFAULT_PERLLIBDIR = "/usr/share/perl5";#' \
        /usr/share/lemonldap-ng/bin/llng-build-manager-files && \
    export LLNG_DEFAULTCONFFILE=/etc/lemonldap-ng/lemonldap-ng.ini && \
    /usr/share/lemonldap-ng/bin/lemonldap-ng-store rebuild && \
    grep oidcRPMetaDataOptionsTokenXAuthorizedMatrix /usr/share/perl5/Lemonldap/NG/Manager/Attributes.pm && \
    echo "# Install nginx configuration files" && \
    rm -f /etc/nginx/sites-enabled/* && \
    ln -s ../../lemonldap-ng/manager-nginx.conf /etc/nginx/sites-enabled/ && \
    ln -s ../../lemonldap-ng/manager-api-nginx.conf /etc/nginx/sites-enabled/zz_manager-api-nginx.conf && \
    (echo ""; echo "daemon off;") >> /etc/nginx/nginx.conf && \
    perl -i -pe 's#access_log .*;#access_log /dev/stdout;#; s#error_log .*;#error_log /dev/stdout info;#' /etc/nginx/nginx.conf

EXPOSE 80

CMD ["/usr/sbin/nginx"]
