ARG PORTALBASE=
FROM ${PORTALBASE}
LABEL maintainer="Yadd yadd@debian.org>" \
      name="yadd/lemonldap-ng-full" \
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

RUN echo "# Install nginx and portal and manager libs" && \
    apt-get -y update && \
    apt-get -y upgrade && \
    apt-get -y --no-install-recommends install nginx \
      linagora-llng-build-manager-files \
      liblemonldap-ng-manager-perl${LLNGDIST} apache2-utils \
    && \
    mv /etc/dpkg/dpkg.cfg.d /tmp/ && \
    apt-get -y --no-install-recommends install \
      lemonldap-ng-doc${LLNGDIST} && \
    mv /tmp/dpkg.cfg.d /etc/dpkg/ && \
    apt-get autoremove -y && apt-get clean && rm -rf /var/lib/apt/lists/*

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

# 2.24 ships the new manager upstream: the Linagora new-manager plugin is not
# installed (it conflicts with liblemonldap-ng-manager-perl on
# /usr/share/lemonldap-ng/manager/htdocs/static/new/attributes-ui.json).
COPY install /

RUN echo "Regenerating manager files (plugins installed in portal image)" && \
    echo "Fix llng-build-manager-files perl lib dir (workaround for debian/rules missing INSTALLSITELIB override)" && \
    perl -i -pe 's#^my .DEFAULT_PERLLIBDIR\s*=.*#my \$DEFAULT_PERLLIBDIR = "/usr/share/perl5";#' \
        /usr/share/lemonldap-ng/bin/llng-build-manager-files && \
    export LLNG_DEFAULTCONFFILE=/etc/lemonldap-ng/lemonldap-ng.ini && \
    /usr/share/lemonldap-ng/bin/lemonldap-ng-store rebuild && \
    grep oidcRPMetaDataOptionsTokenXAuthorizedMatrix /usr/share/perl5/Lemonldap/NG/Manager/Attributes.pm && \
    echo "# Install nginx configuration files" && \
    ln -s ../../lemonldap-ng/manager-nginx.conf /etc/nginx/sites-enabled/z_manager-nginx.conf && \
    ln -s ../../lemonldap-ng/manager-api-nginx.conf /etc/nginx/sites-enabled/zz_manager-api-nginx.conf

EXPOSE 80

CMD ["/usr/sbin/nginx"]
