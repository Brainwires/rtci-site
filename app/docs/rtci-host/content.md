---
title: Using rtci-host
slug: rtci-host
lead: rtci-host {{host.version}} gives each Peer (one RTCPeerConnection) its sockets, timers, STUN/TURN clients, ICE-TCP, mDNS and media, and a queue of W3C events, behind a permission gate and a socket factory. It is the layer a front end (a JavaScript runtime's WebRTC, rtci-ffi) builds on.
---

## Install

```sh
cargo add rtci-host@{{host.version}}
```

rtci-host {{host.version}} depends on `rtci = "1.1.0"` (default features off; its manifest and
crates.io), with feature-gated crypto backends (`crypto-aws-lc-rs` enabled by default, or
`crypto-ring` for zero `aws-lc-sys` build dependencies) and an optional `deno-runtime` feature
(enabled by default; disabling it removes `deno_unsync` and spawns `!Send` tasks directly on
`tokio::task::LocalSet` for pure-Rust browser embedders). It also adds `PeerOptions`
configurability (`behaviour_profile`, `mdns_mode`, `ice_candidate_pool_size`, `media_stack`) and
`Peer::set_configuration` / `Peer::configuration` (RFC 9429 §4.1.18). Its README says: pre-1.0 and
not externally audited.

## The gate and the socket factory

Two traits stand between the engine and the network:

- **`NetGate`**: every address the engine sends to, every IP it binds on and the machine's
  interface list are asked of it first. There is no allowing default: `DenyAllGate` refuses
  everything, and every `Peer`, `Network` and `IceTransport` takes a gate.
- **`NetIo`**: the only place sockets are created and names resolved. `PlainNetIo` uses the
  operating system's.

@code rtci-host crates/rtci-host/README.md "The gate and the socket factory"

## Writing a gate

The engine asks `decide(&reach)` first (and `interfaces()` for the interface list). A `Reach` says
why (`kind`: `IceServer`, `IceServerResolved`, `RemoteCandidate`, `SendTo`, `TcpDial`, `Bind`,
`Mdns`), the direction (`Connect` or `Listen`), the transport, the host, the port and, for
`IceServerResolved`, the name it was resolved from.

- A **synchronous gate** (a runtime's permission set) always returns `Some(verdict)`; nothing
  waits, and `set_remote_description` / `add_ice_candidate` finish before they return.
- An **asynchronous gate** returns `None` when it does not know yet. The engine then calls
  `ask(reach)` once per question per connection and waits, holding back whatever needed the answer:
  no socket is bound, no name resolved and no datagram sent before an `Allow`. An answer that does
  not come within `ask_timeout()` (10 s by default), a gate that panics, and a future that ends
  without an answer all count as refusals.

`AskGate` is a ready-made asynchronous gate: questions become `GateRequest`s, answered by ticket.

@code rtci-host crates/rtci-host/README.md "`AskGate`: questions as events, answers by ticket" 1

A request serializes as the `gaterequest` event:

@code rtci-host crates/rtci-host/README.md "`AskGate`: questions as events, answers by ticket"

## Two-phase operations

`Peer::set_remote_description` and `Peer::add_ice_candidate` return an operation id; their `Err`
is only an argument error. The outcome is the `opdone` event with that id, queued in order after
the gate has answered:

@code rtci-host crates/rtci-host/README.md "Two-phase operations: `opdone`"

With a synchronous gate the `opdone` is queued before the call returns, so a front end has one
code path for both kinds of gate.

## End of candidates, and one difference from rtci's default

A connection ends its own gathering. The peer's end of candidates is the front end's to pass on
(`add_ice_candidate` with an empty candidate, or `a=end-of-candidates`). The host also reaches
`failed` when the peer's end-of-candidates never arrives, once the engine's RFC 8863
peer-reflexive wait (39.5 s by default) runs out
(`with_ice_failed_without_end_of_candidates(true)`): that is what Chrome, Safari and Firefox do,
and on rtci's default such a connection would stay `disconnected`.

## Threading

The engine is single-threaded (`Rc` / `RefCell`) and spawns `!Send` tasks on the current thread.
Run it on a current-thread tokio runtime (as Deno does), or inside a `tokio::task::LocalSet`.

## Errors

Calls fail with `rtci_host::Error { kind, message }`; `ErrorKind` names the W3C exception
(`TypeError`, `InvalidStateError`, ..., `NotCapable` for a gate refusal). Each front end maps it
to its own error classes.

## Bundled media

`src/fake_media/*.bin` (about 234 KB) are the clips the fake capture devices send, generated from
FFmpeg's synthetic sources (a test card and sine tones) with no third-party footage or audio. The
crate only replays these short bitstreams to a peer in tests and fake capture; it contains no codec
implementation, and no patent licence is granted for decoding or encoding H.264 or H.265.

## Reference

The whole README, and every public item: [rtci-host API](/docs/api/rtci-host). The changelog:
[rtci-host releases](/docs/changelog/rtci-host).
