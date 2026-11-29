# Changelog

All notable changes to `rtci-ffi` are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the crate follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### 0.1.0

First release as its own crate and repository (it grew inside
`Brainwires/rtci-host`; its history comes with it). Tested with `rtci-host` 0.2
and `rtci` 0.4.

- `Engine` (an engine thread of its own, or `Engine.shared` across realms), wake
  + drain event delivery, integer error codes, panics caught at the C boundary.
- Every value crosses in caller-provided buffers, so a host needs only
  `Deno.dlopen` and symbol calls under a path-scoped `--allow-ffi`; the push
  waker (`Deno.UnsafeCallback.threadSafe`) is optional.
- The permission gate: every bind, connect, DNS lookup and first send to a new
  address is asked of the host, refused when unanswered.
- Data channels, media (transceivers, senders, receivers, encoded frames, fake
  devices), a standalone ICE transport, stats and certificates.
