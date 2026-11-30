---
file: docs/conformance.md
replace: section
heading: "## Standing departures from a SHOULD"
reason: the released introduction says StrictRfc leaves the RFC form off, which its own row contradicts (StrictRfc turns it on); restated on its grounds with libwebrtc's behaviour cited
---
A default follows the RFC, its SHOULDs included. Listed here is a default of 0.4.0 that departs
from a SHOULD for a reason other than a named peer that cannot take the RFC form (those are the
audit's `setting` rows, in [behaviour-profiles.md](behaviour-profiles.md)), with its ground in the
order given under "Standing departures from a MUST". The RFC form is an explicit setting, and
`BehaviourProfile::StrictRfc` selects it.

### RFC 5764 section 3: one DTLS association first (audit row RFC5764-3-4)

The SHOULD: "As an optimization, the DTLS-SRTP implementation SHOULD use the following strategy:
a single DTLS association is established, and all other DTLS associations wait until that
connection is established before proceeding with their handshakes", then resume its session.

The default: every DTLS transport of a connection starts its handshake as soon as its ICE path is
there, and none resumes.

- **Ground: the reference implementation, and measured harm.** libwebrtc runs the handshakes of
  unbundled transports in parallel and resumes none: each `DtlsTransportInternalImpl` starts its
  own handshake when its own ICE transport first becomes writable (`p2p/dtls/dtls_transport.cc`,
  `OnWritableState` -> `MaybeStartDtls` -> `StartSSL`), with an `SSL_CTX` per stream adapter and
  `SSL_CTX_set_options(ctx, SSL_OP_NO_TICKET)` (`rtc_base/openssl_stream_adapter.cc`, lines 1149
  and 1223). Firefox's `TransportLayerDtls::Setup()` turns session tickets and the session cache
  off (as the repository cites it). The strategy trades connection time for signatures: with three
  unbundled transports every transport is connected about 3 round trips later against a peer that
  issues no ticket and about 2.5 later between two engines that resume (round trip 100 ms: 453 ms
  off, 753 ms, 703 ms; 300 ms: 1.353 s, 2.253 s, 2.103 s), and one datagram lost on the first
  handshake delays every transport. It saves one signature and one verification per other
  transport. Against a browser only the wait is left; with BUNDLE there is one transport and
  nothing to share. Two security reviews found no authentication bypass: it is safe, and not
  cheap.
- **What a peer can observe:** with the default, a full handshake on each transport as soon as its
  path is up, as browsers send and expect.
- **Standards work: none found.** RFC 5764's errata 3913, 3971, 4788 and 4873 are on sections
  5.1.2, 4.1.3, 4.2 and 5.1.1; nothing on section 3.
- **The RFC form:** `SettingEngineBuilder::with_dtls_session_resumption(true)` (DTLS 1.3 tickets
  with `psk_dhe_ke`; the wait bounded by three flight intervals and 3 s;
  `dtls.session-resumption`); `BehaviourProfile::StrictRfc` turns it on.
- Tests: `multi_transport_rtc2rtc.rs::the_session_costs_the_other_transports_the_first_handshake_on_links_with_latency`,
  `multi_transport_rtc2rtc.rs::a_datagram_lost_on_the_first_handshake_delays_every_transport_with_the_session_on`,
  `multi_transport_rtc2rtc.rs::unbundled_transports_wait_for_the_first_and_resume_its_dtls_session`,
  `multi_transport_rtc2rtc.rs::without_dtls_session_resumption_every_transport_runs_a_full_handshake`.
