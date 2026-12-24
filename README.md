# Alibaba Cloud DNS Admin

English | [Simplified Chinese](README.zh-CN.md)

This is a zero-runtime-dependency web interface for managing Alibaba Cloud DNS records. The
browser uses native <code>fetch</code> calls to same-origin endpoints. The Node.js server signs
requests and calls the Alibaba Cloud DNS API, so AccessKey credentials never enter browser code
or static assets.

## Features

- List every record for an allowlisted domain, including automatic API pagination.
- Create and edit A, AAAA, CNAME, TXT, MX, NS, SRV, and CAA records.
- Enable, disable, and delete records.
- Read records back from Alibaba Cloud after create, edit, or status changes.
- Listen on <code>127.0.0.1</code> by default and require an explicit domain allowlist.
- Verify record ownership before mutations and reject cross-origin browser writes.

## Store Credentials

The browser cannot read the user configuration directory. By default, the Node.js service reads
<code>~/.config/aliyun-dns-admin/credentials.json</code> and calls the Alibaba Cloud API on the
browser's behalf.

~~~bash
mkdir -p ~/.config/aliyun-dns-admin
chmod 700 ~/.config/aliyun-dns-admin
cp credentials.example.json ~/.config/aliyun-dns-admin/credentials.json
chmod 600 ~/.config/aliyun-dns-admin/credentials.json
~~~

Edit <code>credentials.json</code>:

~~~json
{
  "accessKeyId": "<RAM AccessKey ID>",
  "accessKeySecret": "<RAM AccessKey Secret>"
}
~~~

The service refuses credential files that are accessible to the group or other users. Set
<code>ALIYUN_DNS_CREDENTIALS_FILE</code> to use another absolute path.

## Start Locally

Use a supported Node.js 22 or later release. Use a least-privilege RAM identity restricted to the
target domains, and rotate credentials regularly.

~~~bash
export ALIYUN_DNS_ALLOWED_DOMAINS='example.com' # Replace with a domain you manage
npm start
~~~

Open <http://127.0.0.1:32145>.

When <code>ALIYUN_ACCESS_KEY_ID</code> and <code>ALIYUN_ACCESS_KEY_SECRET</code> are both present,
they take precedence over the credential file. This is useful in containers or CI. Never place
real AccessKeys in an <code>.env</code> file, Git, or frontend code.

Separate multiple allowed domains with commas:

~~~bash
export ALIYUN_DNS_ALLOWED_DOMAINS='example.com,example.net'
~~~

## Start a Container

Keep secrets in the ignored <code>.env</code> file rather than in a command line, image, or
repository:

~~~bash
cp .env.example .env
# Edit .env and set credentials, allowlisted domains, and a 24+ character token.
docker run --rm \
  --env-file .env \
  -e DNS_ADMIN_HOST=0.0.0.0 \
  -p 127.0.0.1:32145:32145 \
  ghcr.io/hoomoli/alidns-web:latest
~~~

Open <http://127.0.0.1:32145>. The production image runs without root privileges.
Every successful push to <code>main</code> publishes the <code>latest</code> image for
<code>linux/amd64</code> and <code>linux/arm64</code>.

## Remote Access

Listening on a LAN or public address requires a random management token of at least 24 characters:

~~~bash
export DNS_ADMIN_HOST='0.0.0.0'
export DNS_ADMIN_PORT='32145'
export DNS_ADMIN_TOKEN='<random token with at least 24 characters>'
npm start
~~~

Place non-local deployments behind an HTTPS reverse proxy and an existing identity provider.
Direct public exposure is not recommended. The browser keeps the management token only in the
current tab's <code>sessionStorage</code>.

## Security Boundaries

- Loopback mode validates that the HTTP Host is a loopback host to mitigate DNS rebinding.
- Non-local listeners require a random token of at least 24 characters. This is a shared secret,
  not a multi-user authorization system.
- <code>/api/config</code> is unauthenticated and returns the allowed domains, so the domain list
  must not be treated as secret.
- Use a least-privilege RAM identity. Do not use an Alibaba Cloud account owner AccessKey.

See [SECURITY.md](SECURITY.md) for vulnerability reporting.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | <code>/api/config</code> | Get allowed domains and token requirements |
| GET | <code>/api/records?domain=&lt;domain&gt;</code> | List records |
| POST | <code>/api/records</code> | Create a record |
| PUT | <code>/api/records/&lt;RecordId&gt;</code> | Update a record |
| PATCH | <code>/api/records/&lt;RecordId&gt;/status</code> | Enable or disable a record |
| DELETE | <code>/api/records/&lt;RecordId&gt;</code> | Delete a record |

When <code>DNS_ADMIN_TOKEN</code> is configured, every endpoint except
<code>/api/config</code> requires an <code>X-Admin-Token</code> request header.

## Checks, Contributing, and Changelog

The project has no third-party npm dependencies, so <code>npm install</code> is not required.
Enable the repository hooks after cloning:

~~~bash
git config core.hooksPath .githooks
~~~

Run before committing:

~~~bash
npm run check
npm test
npm run policy:test
npm run policy
npm run secrets:staged
git diff --check
~~~

<code>npm run secrets:staged</code> uses a pinned, network-disabled, read-only Gitleaks container
and requires Docker. Run <code>npm run policy:history</code> and
<code>npm run secrets:history</code> before pushing. The history scan mounts only a temporary bare
Git mirror, so ignored and untracked worktree files are not exposed to the scanner container.

Read [CONTRIBUTING.md](CONTRIBUTING.md) before contributing. Unreleased changes are recorded in
[CHANGELOG.md](CHANGELOG.md).

## License

Copyright 2026 hoomoli.

Licensed under the [Apache License 2.0](LICENSE). Attribution information is in [NOTICE](NOTICE).
