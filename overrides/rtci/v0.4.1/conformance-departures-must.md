---
file: docs/conformance.md
replace: section
heading: "## Standing departures from a MUST"
reason: the released section gives "the owner has decided" and a "coordinator ruling" as reasons; restated on its grounds (standards work, then libwebrtc as shipped in Chrome, then measurements), for 0.4.x as released
---
This section lists the defaults of 0.4.x that do not take the literal form of a MUST although a
peer could take that form. It is not a list of incompatibilities: no entry asks a peer to send
or accept anything deployed peers do not already send and accept. Everywhere else the default
follows the RFC, its MUSTs first; the defaults that differ because a named browser or deployed
peer cannot take the RFC form are the audit's `setting` rows, and the clauses another
specification governing the API contradicts are its `conflict` rows (such as RFC8830-3.2.5-1,
whose W3C form is the default). The RFC forms of the first three entries, with those of the
`setting` and `conflict` rows, are selected at once by `BehaviourProfile::StrictRfc`
([behaviour-profiles.md](behaviour-profiles.md), section 1).

**Grounds.** A default that is not the RFC's literal form is justified, in this order, by the
standards bodies' own current work (errata, bis drafts, W3C candidate corrections,
working-group decisions), then by what the deployed reference implementation does (libwebrtc as
shipped in Chrome, then Firefox and WebKit), then by a measurement recorded in the repository. A
defect or self-contradiction in the RFC text, quoted, says why the literal form is not the
default. Where neither the standards bodies' work nor libwebrtc supports a default, it is called
a choice of rtci's default profile. Who decided a default, and when, is provenance, not the
ground. libwebrtc is cited at a222406d and was re-read at c048ba6a (2026-11-29). The register of
the maintainers' draft work is [conformance/draft-work.md](conformance/draft-work.md); defects
found in the specifications are in [conformance/spec-issues.md](conformance/spec-issues.md).

### RFC 9429 section 5.3.1: formats an answer adds (audit rows RFC9429-5.3.1-16 and RFC3264-6.1-7, verdict `setting`)

The MUST: "Any currently available media formats that are not present in the current remote
description MUST be added after all existing formats". The next bullet, "In either case": "the
media formats in the answer MUST include at least one format that is present in the offer but
MAY include formats that are locally supported but not present in the offer" (RFC 3264 section
6.1: the answer "MAY indicate additional media formats").

The default: since 0.3.0 an answer lists only the offered formats this endpoint supports, in the
offer's order, each repair format with its primary
(`SettingEngineBuilder::with_answer_offered_formats_only`, default `true`).

- **Ground: the RFC contradicts itself; the reference implementation; measured harm.** RFC 2119
  makes a MAY "truly optional"; the first bullet makes the same formats mandatory in one of the
  cases the second covers. The default takes the second bullet and RFC 3264 6.1, and is
  libwebrtc's form (Chrome; WebKit's WebRTC is libwebrtc): `pc/codec_vendor.cc`,
  `CodecVendor::GetNegotiatedCodecsForAnswer` (line 1415) calls `NegotiateCodecs` (line 1566),
  which keeps each local codec that `FindMatchingCodec` finds in the offer (line 813) and sorts
  them into the offer's order (`keep_offer_order`, line 876): nothing the offer lacks is
  answered. The web-platform-tests assume it (`webrtc/protocol/h265-level-id.https.html`). The
  added formats are live: WebKit switched its sender to the VP9 an answer added on 98 (test-env
  run 45878070327, job 140110123339, cell 'chrome profile: simulcast, three RIDs reach Rust'
  [webkit]: 693 packets on 98 against 13 VP8); they become the offerer's send codecs (jsep-91,
  W3C [[SendCodecs]]); and they spend dynamic payload type numbers that a browser's later offer
  may give other formats (RFC 3264 section 8.3.2). The repository has no reading of Firefox's
  answer code.
- **What a peer can observe:** the answer's format list, on the wire, in the form Chrome and
  WebKit send; any RFC 3264 offerer accepts it.
- **Standards work: none found.** No erratum on RFC 9429 or RFC 8829 (errata.json, 2026-11-29);
  no bis draft; no `rtcweb-wg/jsep` issue. An erratum draft is written, not filed.
- **The literal RFC form:** `with_answer_offered_formats_only(false)`
  (`jsep.answer-offered-formats-only`), the default up to 0.2.x; `StrictRfc` selects it.
- Tests: `tests/jsep_answer_offered_formats_only.rs::by_default_an_answer_lists_the_offered_formats_only`,
  `tests/jsep_answer_offered_formats_only.rs::every_profile_but_strict_rfc_answers_the_offered_formats_only`,
  `tests/jsep_answer_offered_formats_only.rs::without_the_setting_an_answer_adds_the_other_formats_after_the_offered_ones`.
  Recorded 2026-11-27 (jsep-95).

### RFC 6184 section 7.2.2: where PDON starts (audit row RFC6184-7.2.2-1, `partial` in 0.4.x)

The MUST: "Let PDON be a variable that is initialized to 0 at the beginning of the RTP session.
[...] If the value of DON of the NAL unit is larger than the value of PDON, the DON distance is
equal to DON - PDON. Otherwise, the DON distance is equal to 65535 - PDON + DON + 1. NAL units
are delivered to the decoder in ascending order of DON distance".

The default: **this default does not follow RFC 6184 section 7.2.** Until the first NAL unit has
been passed on, the H.264 de-interleaving buffer takes PDON as the DON just before the earliest
NAL unit it holds, not 0; after that PDON is the DON of the last NAL unit passed on, as the RFC
says. For a stream that starts at any other DON and does not wrap through 0 first, both give the
same order.

- **Ground: a defect in the RFC text.** With PDON = 0 a NAL unit whose DON is 0 is not "larger
  than PDON", so its distance is 65535 - 0 + 0 + 1 = 65536, the largest there is, while DON 1 is
  at 1; after DON k is passed on it is at 65536 - k, still the farthest. The first NAL unit in
  decoding order goes to the decoder last. Section 5.5 allows that start ("The DON value of the
  first NAL unit in transmission order MAY be set to any value"). The text is unchanged from RFC
  3984 (2005); the HEVC payload format, RFC 7798 section 6, orders by AbsDon and has no PDON.
  **No reference behaviour:** libwebrtc implements packetization modes 0 and 1 only
  (`modules/video_coding/codecs/h264/include/h264_globals.h`, `enum class
  H264PacketizationMode`; `rtp_format_h264.cc` RTC_CHECKs one of the two), so Chrome has no PDON.
  **This is a choice of rtci's default profile**; `StrictRfc` selects the RFC form.
- **What a peer can observe: nothing on the wire.** It is the receiver's order of delivery to its
  decoder, in interleaved mode (`packetization-mode=2`), which no codec the engine registers by
  default offers and no browser sends.
- **Standards work: none found.** RFC 6184's errata are 3318 (Verified, section 8.1), 4713 and
  4714 (Rejected, sections 8.1 and 8.2.2); none on section 7.2 (errata.json, 2026-11-29); no bis.
  An erratum draft is written, not filed.
- **The literal RFC form:** `MediaEngine::set_h264_literal_pdon(true)` (`h264.literal-pdon`),
  read by `MediaEngine::h264_depacketizer` and `RTCRtpReceiver::h264_depacketizer`; in
  `rtci-rtp`, `H264DeinterleavingBuffer::with_literal_pdon(true)`. `StrictRfc` selects it.
- Tests: `rtci-rtp/src/codec/h264/interleaved_test.rs::a_stream_numbered_from_don_0_leaves_in_decoding_order`,
  `rtci-rtp/src/codec/h264/interleaved_test.rs::nal_units_leave_in_the_order_of_the_rfc_procedure_from_pdon_0`,
  `rtci-rtp/src/codec/h264/interleaved_test.rs::with_the_literal_pdon_the_order_is_the_rfc_procedures_from_don_0`,
  `tests/h264_deinterleaving_profile.rs`. Recorded 2026-11-26.
- In the next release: a measurement of the engine's own interleaved sender (31 of 32 NAL units
  passed on before the SPS with the RFC's PDON, none with the default) makes the audit row
  `setting`.

### RFC 8083 section 3: the packet size s (audit row RFC8083-3-3, verdict `setting`)

The MUST: "If the RTP packets being sent vary in size, then the average size over the packet
comprising the last 4 * G frames MUST be used" (s, in the TCP throughput the circuit breaker
compares the sending rate with).

The default: s is the average over the packets of the window the sending rate is measured over,
the last CB_INTERVAL reporting intervals (`PacketSize::SendingWindow`). Constant-size flows get
the same s under both forms.

- **Ground: measured harm.** A talking call (talkspurts of 750-byte frames, silences of 11-byte
  frames) over a lossy, jittery path is ceased for congestion with section 3's s, because the
  last four frames are often silence and s then is a few tens of bytes against the talkspurts'
  rate; the default keeps it running. 60 s calls at 5 % loss, 40 and 100 ms of jitter: section
  3's s ceased 5 of 6 runs, the default none (hosted run 45521916073). No defect in the text is
  claimed. **No reference behaviour:** libwebrtc has no RTP circuit breaker ("circuit" appears
  only in `modules/pacing/pacing_controller.cc`'s loop guard `SetCircuitBreakerThreshold`). **This
  is a choice of rtci's default profile**, on that measurement; `StrictRfc` selects the RFC form.
- **What a peer can observe: nothing on the wire.** s is the sender's own computation; a peer sees
  only whether the stream is ceased.
- **Standards work: none found.** No erratum on RFC 8083 (errata.json, 2026-11-29) and no bis; a
  note to the AVTCORE working group is drafted, not sent.
- **The literal RFC form:** `DefaultInterceptorOptions::circuit_breaker_packet_size` /
  `CircuitBreakerBuilder::with_packet_size(PacketSize::LastFrames)` (`cb.packet-size`);
  `StrictRfc` selects it.
- Tests: `tests/circuit_breaker_reordering_rtc2rtc.rs::the_last_frames_packet_size_ceases_a_talking_call_the_default_keeps`,
  `rtci-interceptor/tests/circuit_breaker.rs::the_packet_size_is_that_of_the_window_the_rate_is_measured_over`.

### RFC 6347 section 4.2.1: the HelloVerifyRequest's version (audit row RFC6347-4.2.1-8, `partial`; the RFC contradicts itself)

The clauses: "DTLS 1.2 server implementations SHOULD use DTLS version 1.0 regardless of the
version of TLS that is expected to be negotiated", and in the next paragraph "The server MUST use
the same version number in the HelloVerifyRequest that it would use when sending a ServerHello".
A DTLS 1.2 server cannot follow both.

The default in 0.4.x: a DTLS 1.2 server's HelloVerifyRequest says DTLS 1.0 (fe ff), its
ServerHello DTLS 1.2 (fe fd): the SHOULD.

- **Ground: the RFC contradicts itself; deployed stacks; standards work in progress.** OpenSSL
  3.6.3 writes DTLS 1.0 (`ssl/statem/statem_srvr.c`, `dtls_raw_hello_verify_request`: "Always use
  DTLS 1.0 version: see RFC 6347"). There is no reference behaviour from Chrome: BoringSSL sends
  no HelloVerifyRequest as a server, and its client does not check the version. Erratum 4103 to
  RFC 6347 (Reported 2014-09-08, still Reported) proposes "MAY use DTLS version 1.0 [...] or the
  version that is expected to be negotiated", deleting the MUST. Clients ignore the field either
  way (RFC 6347 4.2.1: "solely to indicate packet formatting").
- **What a peer can observe:** two bytes of the HelloVerifyRequest, which clients ignore.
- **The other form:** `rtci-dtls` `ConfigBuilder::with_hello_verify_request_version(PROTOCOL_VERSION1_2)`
  writes the ServerHello's version (the MUST); the peer connection does not expose it, and
  `StrictRfc` does not select it in 0.4.x.
- Test: `rtci-dtls/src/endpoint/endpoint_test.rs::hello_verify_request_says_dtls_1_0_unless_configured_to_say_1_2`.
  Recorded 2026-11-26.
- In the next release: the MUST's form is the default (a MUST outranks a SHOULD of the same
  section, RFC 2119), with the SHOULD's form as the `rtci-dtls` setting.

### RFC 8446 section 4.2.3: an opt-in, of another kind (audit row RFC8446-4.2.3-21, `tested` for the default)

The MUST NOT: for TLS 1.2 negotiated by a TLS 1.3 implementation, the legacy hash/signature
pairs "MUST NOT be offered or negotiated by any implementation. In particular, MD5 [SLOTH],
SHA-224, and DSA MUST NOT be used." The default is the RFC form: MD5 (and SHA-1) schemes in a
configured signature scheme list are dropped; SHA-224 and DSA have no scheme in this crate. The
opt-in `rtci-dtls` `ConfigBuilder::with_insecure_hashes(true)` keeps an MD5 scheme the
application lists, which a DTLS 1.2 handshake would then offer: it permits the MUST NOT. It is
kept from the upstream API for applications that must reach legacy peers (no such peer is named),
is in no profile and is not exposed by the peer connection. Test:
`rtci-dtls/src/signature_hash_algorithm/signature_hash_algorithm_test.rs::test_parse_signature_schemes`
(cases "Md5DeniedByDefault" and "Md5KeptWithInsecureHashes").
