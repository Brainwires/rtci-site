---
file: rtci-sctp/README.md
replace: text
reason: says I-DATA is not implemented; 0.4.0 implements it (rtci-sctp/src/association/interleaving.rs, chunk_i_forward_tsn.rs; docs/conformance/w1.md RFC 8260 2.1-2.3 rows at v0.4.0)
---
<!-- original -->
- RFC 8260, stream schedulers (user message interleaving, I-DATA, is not implemented)
<!-- replacement -->
- RFC 8260, stream schedulers and user message interleaving (I-DATA and I-FORWARD-TSN; off by default in this crate, `TransportConfig::with_message_interleaving`; the `rtci` peer connection announces it by default, `SettingEngineBuilder::with_sctp_message_interleaving`)
