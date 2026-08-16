# Changelog

All notable changes to this project are documented in this file. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

- Publish the multi-architecture GHCR <code>latest</code> image from successful
  <code>main</code> builds without requiring a version tag or creating a GitHub Release.

## [0.0.1] - 2026-08-07

- Added English and Simplified Chinese interface support.
- Added an unprivileged production container image.
- Added GitHub Actions validation and GHCR release publishing.
- Isolated Git history secret scanning from ignored and untracked worktree files.
- Required explicit allowlisted-domain configuration and added DNS rebinding protection.
- Added security regression tests, contribution guidance, and Apache License 2.0 metadata.
