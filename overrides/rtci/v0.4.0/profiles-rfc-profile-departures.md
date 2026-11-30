---
file: docs/behaviour-profiles.md
replace: text
reason: "which the owner decided" given as the reason for the standing departures; each has a stated ground in docs/conformance.md
---
<!-- original -->
  text listed in `docs/conformance.md`, which the owner decided (`h264.literal-pdon`: this default does not follow RFC 6184 section 7.2.2; `jsep.answer-offered-formats-only`: nor RFC 9429 section 5.3.1; `cb.packet-size`: nor RFC 8083 section 3).
<!-- replacement -->
  text listed in `docs/conformance.md`, each with its ground there: the standards bodies' work, then libwebrtc as shipped in Chrome, then a measurement (`h264.literal-pdon`: this default does not follow RFC 6184 section 7.2.2, and libwebrtc has no interleaved mode, so it is a choice of rtci's default profile; `jsep.answer-offered-formats-only`: nor RFC 9429 section 5.3.1, whose two bullets contradict each other, and libwebrtc answers this way; `cb.packet-size`: nor RFC 8083 section 3, and libwebrtc has no RTP circuit breaker, so it is a choice of rtci's default profile, on a measurement).
