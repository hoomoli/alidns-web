# 阿里云 DNS 管理页

[English](README.md) | 简体中文

这是一个零第三方运行时依赖的阿里云 DNS 管理工具。浏览器使用原生 <code>fetch</code>
请求同源接口，Node.js 服务端负责签名并调用阿里云 DNS API，AccessKey 不会进入网页或
前端静态文件。

## 功能

- 查询允许域名的全部解析记录，自动处理阿里云 API 分页。
- 新增和编辑常用的 A、AAAA、CNAME、TXT、MX、NS、SRV、CAA 记录。
- 启用、停用和删除记录。
- 新增、编辑或启停后从阿里云读回记录确认结果。
- 默认只监听 <code>127.0.0.1</code>，并要求显式配置允许管理的域名。
- 修改、启停或删除前校验记录所属域名，并拒绝跨站浏览器写请求。

## 保存凭据

网页不能直接读取用户目录。Node.js 服务默认从
<code>~/.config/aliyun-dns-admin/credentials.json</code> 读取凭据，再代替网页调用
阿里云 API。

~~~bash
mkdir -p ~/.config/aliyun-dns-admin
chmod 700 ~/.config/aliyun-dns-admin
cp credentials.example.json ~/.config/aliyun-dns-admin/credentials.json
chmod 600 ~/.config/aliyun-dns-admin/credentials.json
~~~

然后编辑 <code>credentials.json</code>：

~~~json
{
  "accessKeyId": "<RAM AccessKey ID>",
  "accessKeySecret": "<RAM AccessKey Secret>"
}
~~~

服务会拒绝读取组用户或其他用户可访问的凭据文件。也可以使用
<code>ALIYUN_DNS_CREDENTIALS_FILE</code> 指定另一个绝对路径。

## 本地启动

需要仍在官方支持期内的 Node.js 22 或更高版本。推荐使用仅能管理目标域名的 RAM 身份，
并定期轮换凭据。

~~~bash
export ALIYUN_DNS_ALLOWED_DOMAINS='example.com' # 替换为你管理的域名
npm start
~~~

浏览器打开 <http://127.0.0.1:32145>。

环境变量 <code>ALIYUN_ACCESS_KEY_ID</code> 和 <code>ALIYUN_ACCESS_KEY_SECRET</code>
同时存在时优先于凭据文件，适合容器或 CI 运行。不要把真实 AccessKey 写入
<code>.env</code>、Git 或前端文件。

可以用逗号配置多个允许管理的域名：

~~~bash
export ALIYUN_DNS_ALLOWED_DOMAINS='example.com,example.net'
~~~

## 容器启动

将秘密保存在已忽略的 <code>.env</code> 文件中，不要写入命令行、镜像或仓库：

~~~bash
cp .env.example .env
# 编辑 .env，配置凭据、允许管理的域名和至少 24 个字符的令牌。
docker run --rm \
  --env-file .env \
  -e DNS_ADMIN_HOST=0.0.0.0 \
  -p 127.0.0.1:32145:32145 \
  ghcr.io/hoomoli/alidns-web:latest
~~~

浏览器打开 <http://127.0.0.1:32145>。生产镜像以非 root 权限运行。
每次成功推送到 <code>main</code> 后，工作流都会发布适用于 <code>linux/amd64</code> 和
<code>linux/arm64</code> 的 <code>latest</code> 镜像。

## 远程访问

监听局域网或公网地址时必须设置至少 24 个字符的管理令牌，否则服务拒绝启动：

~~~bash
export DNS_ADMIN_HOST='0.0.0.0'
export DNS_ADMIN_PORT='32145'
export DNS_ADMIN_TOKEN='<至少 24 个字符的随机令牌>'
npm start
~~~

非本机使用时还应放在 HTTPS 反向代理和现有身份认证之后，不建议直接暴露到公网。管理令牌
只保存在当前浏览器标签页的 <code>sessionStorage</code>，关闭标签页后失效。

## 安全边界

- 本机监听模式会校验 HTTP Host 为回环主机，用于防范 DNS rebinding。
- 非本机监听必须配置至少 24 个字符的随机令牌；该令牌是共享秘密，不是多用户权限系统。
- <code>/api/config</code> 无需令牌且会返回允许域名，因此域名列表不应被视为秘密。
- 请使用最小权限 RAM 身份，不要使用阿里云主账号 AccessKey。

漏洞报告方式见 [SECURITY.md](SECURITY.md)。

## 接口

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| GET | <code>/api/config</code> | 查询允许域名及是否需要管理令牌 |
| GET | <code>/api/records?domain=&lt;域名&gt;</code> | 查询记录 |
| POST | <code>/api/records</code> | 新增记录 |
| PUT | <code>/api/records/&lt;RecordId&gt;</code> | 编辑记录 |
| PATCH | <code>/api/records/&lt;RecordId&gt;/status</code> | 启用或停用记录 |
| DELETE | <code>/api/records/&lt;RecordId&gt;</code> | 删除记录 |

配置了 <code>DNS_ADMIN_TOKEN</code> 时，除 <code>/api/config</code> 外的请求都必须携带
<code>X-Admin-Token</code> 请求头。

## 检查、贡献与变更日志

本项目没有第三方 npm 依赖，无需先执行 <code>npm install</code>。clone 后启用仓库 hooks：

~~~bash
git config core.hooksPath .githooks
~~~

提交前运行：

~~~bash
npm run check
npm test
npm run policy:test
npm run policy
npm run secrets:staged
git diff --check
~~~

<code>npm run secrets:staged</code> 使用固定 digest、无网络、只读的 Gitleaks 容器，
需要 Docker。push 前还应运行 <code>npm run policy:history</code> 和
<code>npm run secrets:history</code>。历史扫描只挂载临时裸 Git 镜像，因此扫描容器无法
读取工作区中已忽略或未跟踪的文件。

贡献前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)；未发布变更见
[CHANGELOG.md](CHANGELOG.md)。

## 许可证

Copyright 2026 hoomoli。

本项目使用 [Apache License 2.0](LICENSE)，归属声明见 [NOTICE](NOTICE)。
