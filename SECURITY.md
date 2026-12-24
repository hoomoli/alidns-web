# Security Policy

## Supported Versions

Before the first tagged release, security fixes apply to the current <code>main</code> branch.
After tagged releases begin, fixes apply to the latest release and current <code>main</code>.

## Reporting a Vulnerability

Do not open a public issue for a suspected vulnerability or include credentials, exploit details,
private domains, DNS record values, or deployment data in an issue.

Use [GitHub Private Vulnerability Reporting](https://github.com/hoomoli/alidns-web/security/advisories/new)
to report the issue privately. Include the affected version or commit, impact, minimal reproduction
steps, and any suggested mitigation.

If Private Vulnerability Reporting is unavailable, open a public issue that contains no
vulnerability details and asks the maintainer to enable a private reporting channel.

If an AccessKey or management token has been exposed, disable and rotate it before reporting.
Changing application code cannot make an exposed credential safe again.

## Deployment Responsibility

Operators are responsible for RAM permissions, credentials, TLS termination, reverse-proxy
authentication, and network exposure. Non-local deployments must use the management token and
should remain behind HTTPS and an existing identity provider.
