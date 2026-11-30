---
file: docs/behaviour-profiles.md
replace: text
reason: "owner decision" given as the reason; the ground is the RFC text's arithmetic, and with no libwebrtc behaviour the default is a choice of rtci's default profile
---
<!-- original -->
This default does not follow RFC 6184 section 7.2: PDON starts at the DON before the earliest one buffered, not at 0 (owner decision 2026-11-26) |
<!-- replacement -->
This default does not follow RFC 6184 section 7.2: PDON starts at the DON before the earliest one buffered, not at 0 (with PDON 0 a NAL unit whose DON is 0 is at distance 65535 - 0 + 0 + 1 = 65536, the largest, so a stream numbered from DON 0 has its first NAL unit passed on last). With no libwebrtc behaviour and no erratum, a choice of rtci's default profile |
