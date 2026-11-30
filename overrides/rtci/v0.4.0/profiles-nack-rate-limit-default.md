---
file: docs/behaviour-profiles.md
replace: text
reason: states a default (UpToTarget) that 0.4.0 does not have: v0.4.0 rtci-interceptor/src/nack/responder.rs marks WithinTarget #[default]
---
<!-- original -->
the engine default (UpToTarget on master, the measured choice in tests/capacity_cap_video_rtc2rtc.rs; WithinTarget, RFC 4588 7, once conf/gcc-2-rfc-retransmission lands).
<!-- replacement -->
the engine default, WithinTarget (RFC 4588 7: retransmissions count against the target and the original stream gives them room; `#[default]` in rtci-interceptor/src/nack/responder.rs at v0.4.0).
