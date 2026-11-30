---
file: README.md
replace: text
reason: the released sentence gives "the owner's decision" as the reason; restated on its grounds (libwebrtc source, the RFC text, measurements)
---
<!-- original -->
Three defaults depart from a MUST by
the owner's decision, not for interoperability, and are listed in docs/conformance.md ("Standing departures from a
MUST"), each with the setting that gives the RFC form (the `StrictRfc` profile sets all three): the H.264
de-interleaving order (**this default does not follow RFC 6184 section 7.2**: PDON does not start at 0, which would
deliver a stream's DON 0 last; `MediaEngine::set_h264_literal_pdon(true)`), the formats of an answer (RFC 9429
section 5.3.1, whose "MUST be added after all existing formats" the next bullet's "MAY include formats that are
locally supported but not present in the offer" contradicts: answers list only the offered formats;
`SettingEngineBuilder::with_answer_offered_formats_only(false)`) and the RTP circuit breaker's packet size (RFC 8083
section 3; `DefaultInterceptorOptions::circuit_breaker_packet_size`, the `LastFrames` form).
<!-- replacement -->
Three defaults depart from a MUST although a peer could take the RFC form; docs/conformance.md
("Standing departures from a MUST") gives each one's ground (the standards bodies' work first, then what libwebrtc
as shipped in Chrome does, then a measurement in the repository) and the setting that gives the RFC form (the
`StrictRfc` profile sets all three): the formats of an answer (RFC 9429 section 5.3.1, whose "MUST be added after
all existing formats" the next bullet's "MAY include formats that are locally supported but not present in the
offer" contradicts: answers list only the offered formats, as libwebrtc's do;
`SettingEngineBuilder::with_answer_offered_formats_only(false)`), the H.264 de-interleaving order (**this default
does not follow RFC 6184 section 7.2**: PDON does not start at 0, which would deliver a stream's DON 0 last;
libwebrtc has no interleaved mode, so this is a choice of rtci's default profile;
`MediaEngine::set_h264_literal_pdon(true)`) and the RTP circuit breaker's packet size (RFC 8083 section 3;
libwebrtc has no RTP circuit breaker, so this is a choice of rtci's default profile, on a measurement;
`DefaultInterceptorOptions::circuit_breaker_packet_size`, the `LastFrames` form).
