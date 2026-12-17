---
title: Lean 4 formal verification & differential oracle
slug: formal-verification
lead: Five pure Lean 4 modules proving 37 machine-checked theorems (0 sorry, 0 custom axioms, zero Mathlib) over rtci's security-critical RFC state machines and codecs, continuously cross-checked against the Rust crates by rtci-oracle.
---

Alongside the [RFC conformance audit](/docs/conformance) and 167+ fuzz targets, `rtci` {{rtci.version}} ships machine-checked **Lean 4** (`leanprover/lean4:v4.20.0`) proofs under [`formal/lean/`](https://github.com/Brainwires/rtci/tree/{{rtci.tag}}/formal/lean). Every proof targets a security-critical invariant where a single off-by-one bug causes nonce reuse, replay bypass, authentication bypass, livelock, or congestion-window corruption.

## Verification guarantees

- **37 headline theorems** across **5 Lean 4 modules** (`RtciFormal.Srtp`, `RtciFormal.Sframe`, `RtciFormal.Dtls`, `RtciFormal.Ice`, `RtciFormal.Sctp`).
- **Zero `sorry` and zero custom axioms**: `formal/lean/verify.sh` scans `RtciFormal/` for any `axiom` declaration and runs `#print axioms` on all 37 theorems in `check_axioms.lean`, permitting only Lean 4's standard trusted core axioms (`propext`, `Quot.sound`, `Classical.choice`, `Lean.ofReduceBool`, `Lean.trustCompiler`).
- **Zero Mathlib dependency**: pure Lean 4 core + `Std.Tactic.BVDecide`, so a cold build, full 37-theorem axiom audit, and native `rtci-oracle` binary compilation complete in ~10 seconds in CI.
- **Bit-vector exhaustiveness**: bit-packing and modular arithmetic theorems (`PackedSentSlot`, `sna32*`, `sna16lt`) are discharged with `bv_decide` over the full `2^32 × 2^32` and `2^64` input spaces rather than sampled tests.

## The five Lean 4 modules (37 theorems)

### 1. `RtciFormal.Srtp` — [`rtci-srtp`](/docs/api/rtci-srtp) (11 theorems)

Mirrors `rtci-srtp/src/context/mod.rs` and `rtci-srtp/src/keying.rs` (RFC 3711 §3.3.1, §4.3.1, §9.1–9.2; RFC 7714 §8.1, §10):

| Theorem                                  | Invariant proved                                                                                                                                                       |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packedSentSlot_isOccupied`              | Every packed `PackedSentSlot` has its occupied tag bit set (`bv_decide`)                                                                                               |
| `packedSentSlot_roundtrip_index`         | Lossless 48-bit packet index round-trip for all `index < 2^48` (`bv_decide`)                                                                                           |
| `packedSentSlot_roundtrip_epoch`         | Lossless 15-bit send epoch round-trip for all `epoch < 2^15` (`bv_decide`)                                                                                             |
| `SentIndexes.no_nonce_reuse`             | Once an SRTP index protects a packet, no arbitrary future send trace can ever return `.new` for that index again (prevents AES-GCM / AES-CTR two-time-pad nonce reuse) |
| `updateRolloverCount_monotonic`          | Rollover counter (ROC) never decreases across valid updates                                                                                                            |
| `nextRolloverCount_forward_wrap`         | Exact forward wraparound (`0xFFFF → 0x0000`) increments ROC by 1                                                                                                       |
| `nextRolloverCount_backward_wrap`        | Exact backward wraparound (`0x0000 → 0xFFFF`) selects previous ROC for late-arriving packets                                                                           |
| `nextRolloverCount_detects_roc_overflow` | Explicitly detects 32-bit ROC overflow (`u32::MAX → 0`) instead of silently wrapping                                                                                   |
| `kdrEpoch_monotonic`                     | Key Derivation Rate (KDR) epoch is monotonic in packet index                                                                                                           |
| `keyLifetime_enforces_srtp_ceiling`      | Hard `2^48` packet key-lifetime cutoff for SRTP                                                                                                                        |
| `keyLifetime_enforces_srtcp_ceiling`     | Hard `2^31` packet key-lifetime cutoff for SRTCP                                                                                                                       |

### 2. `RtciFormal.Sframe` — [`rtci-sframe`](/docs/api/rtci-sframe) (6 theorems)

Mirrors `rtci-sframe/src/header.rs` and `rtci-sframe/src/replay.rs` (RFC 9605 §4.3, §9.3):

| Theorem                        | Invariant proved                                                                                                                                                                    |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `encodeHeader_length_bounds`   | Every encoded SFrame header is between `1` and `17` bytes                                                                                                                           |
| `decodeHeader_encodeHeader`    | `decode (encode h ++ suffix) = .ok (h, (encode h).length)` for all 64-bit `(kid, ctr)` and arbitrary trailing AEAD ciphertext                                                       |
| `decodeHeader_canonical`       | Strict non-malleability: if `decode bytes = .ok (h, len)`, then `bytes.take len = encode h` (no two distinct wire encodings decode to the same header, preventing AAD malleability) |
| `ReplayWindow.wf_accept`       | Sliding-window well-formedness is preserved across `accept`                                                                                                                         |
| `ReplayWindow.no_replay_ever`  | Once counter `ctr` is accepted, `isFresh ctr` can never return `true` across any future trace of `accept` calls                                                                     |
| `ReplayWindow.above_top_fresh` | Any counter strictly above the window top is always fresh                                                                                                                           |

### 3. `RtciFormal.Dtls` — [`rtci-dtls`](/docs/api/rtci-dtls) (5 theorems)

Mirrors the exact 12-state DTLS 1.3 handshake machine (`HandshakeState`) in `rtci-dtls/src/dtls13/conn.rs` (RFC 9147 §6.1, §8; RFC 5764 §4.2):

| Theorem                                   | Invariant proved                                                                                                                                                                                                                                                                                             |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Conn13State.inv_initClient`              | Initial client state satisfies the full protocol security invariant                                                                                                                                                                                                                                          |
| `Conn13State.inv_initServer`              | Initial server state satisfies the full protocol security invariant                                                                                                                                                                                                                                          |
| `Conn13State.inv_runTrace`                | The security invariant holds inductively across arbitrary event traces                                                                                                                                                                                                                                       |
| `Conn13State.epoch_monotonic_trace`       | `writeEpoch` and `readEpoch` never decrease across handshake or `KeyUpdate` traces, and `writeEpoch` never exceeds `MAX_SEND_EPOCH = 2^48 - 1`                                                                                                                                                               |
| `established_implies_full_authentication` | Zero SRTP key export (`canExportSrtp`) or application-data acceptance (`canAcceptAppData`) before peer `Finished` MAC, certificate fingerprint, `CertificateVerify` signature verification, and—when `requireHybridPq = true` ([CNSA 2.0](/docs/cnsa-2-0))—ML-KEM hybrid key-share binding in the transcript |

### 4. `RtciFormal.Ice` — [`rtci-ice`](/docs/api/rtci-ice) (6 theorems)

Mirrors `rtci-ice/src/agent/mod.rs` and `rtci-ice/src/candidate/candidate_pair.rs` (RFC 8445 §6.1.2.6, §7.2.5.1, §7.3.1.1; RFC 7675 §5.1):

| Theorem                                  | Invariant proved                                                                                                                                                              |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `roleConflict_opposite_noop`             | Opposite roles (`controlling` vs. `controlled`) never conflict or mutate role                                                                                                 |
| `roleConflict_resolves_in_one_rtt`       | Same-role peers resolve into opposite roles within at most one STUN request/response round trip                                                                               |
| `roleConflict_simultaneous_antisymmetry` | Simultaneous binding requests with distinct 64-bit tie-breakers (`tbA ≠ tbB`) cause exactly one peer to switch and the other to send `487`, ruling out role-conflict livelock |
| `CandidatePairState.failed_absorbing`    | Once a candidate pair reaches `Failed`, no check, unfreeze, or response event can resurrect it                                                                                |
| `ConsentState.hard_stop_after_30s`       | After `30_000 ms` without an authenticated consent response, media transmission halts unconditionally                                                                         |
| `ConsentState.unauth_never_refreshes`    | Unauthenticated packets can never extend the RFC 7675 consent deadline                                                                                                        |

### 5. `RtciFormal.Sctp` — [`rtci-sctp`](/docs/api/rtci-sctp) (9 theorems)

Mirrors `rtci-sctp/src/util.rs` and `rtci-sctp/src/association/` (RFC 9260 §3.3.4, §7.2; RFC 1982):

| Theorem                             | Invariant proved                                                                                                                                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sna32lt_irrefl`                    | 32-bit RFC 1982 `sna32lt` is irreflexive across all `2^32` values (`bv_decide`)                                                                                                                   |
| `sna32lt_asymm`                     | `sna32lt` is strictly asymmetric across all `2^32 × 2^32` pairs (`bv_decide`)                                                                                                                     |
| `sna32gt_iff_sna32lt_non_antipodal` | Exact duality `sna32gt a b = sna32lt b a` everywhere off the undefined antipodal boundary `(b - a = 2^31)` (`bv_decide`)                                                                          |
| `sna32lt_trans_window`              | Local transitivity within any `< 2^30` TSN window (`bv_decide`)                                                                                                                                   |
| `sna16lt_irrefl` / `sna16lt_asymm`  | Irreflexivity and asymmetry of 16-bit SSN comparisons across all `2^16 × 2^16` pairs (`bv_decide`)                                                                                                |
| `validGapBlocks_implies_bounds`     | Valid SACK gap-ack blocks satisfy `start ≤ end`, offset `≥ 2`, and strict disjoint ordering                                                                                                       |
| `advanceCumulativeTsn_monotonic`    | Cumulative TSN acknowledgement point never regresses                                                                                                                                              |
| `FlightState.flight_size_conserved` | Across arbitrary `send`, `ack`, `markForRetransmit`, and `retransmit` traces, `flight_size` equals the exact sum of wire bytes of all currently in-flight chunks (zero drift, leak, or underflow) |

## Bridging proofs to Rust: `rtci-oracle`

Proving properties of a Lean model only protects the production code if the Rust implementation agrees with the Lean model. `formal/lean/Main.lean` compiles the verified Lean definitions directly into a fast native executable, **`rtci-oracle`**, with a line-oriented `batch` mode over stdin/stdout:

| Oracle command                    | Verified Lean definition                                    | Rust crate differential test                                                      |
| --------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `sframe-encode` / `sframe-decode` | `RtciFormal.Sframe.encodeHeader` / `decodeHeader`           | `rtci-sframe/src/lean_oracle_test.rs` (including truncated & non-minimal headers) |
| `sframe-replay`                   | `RtciFormal.Sframe.ReplayWindow.isFresh` / `accept`         | `rtci-sframe/src/lean_oracle_test.rs`                                             |
| `srtp-pack` / `srtp-roc`          | `RtciFormal.Srtp.PackedSentSlot.pack` / `nextRolloverCount` | `rtci-srtp/src/context/lean_oracle_test.rs`                                       |
| `sctp-sna32` / `sctp-sna16`       | `RtciFormal.Sctp.sna32*` / `sna16lt`                        | `rtci-sctp/src/lean_oracle_test.rs`                                               |
| `ice-role`                        | `RtciFormal.Ice.detectRoleConflict`                         | `rtci-ice/src/agent/lean_oracle_test.rs`                                          |

In CI, every pull request builds the Lean proofs, runs the 37-theorem axiom audit, compiles `rtci-oracle`, and executes the white-box Rust differential tests against it. Any behavioral divergence between the Rust implementation and the verified Lean specification fails the build immediately.

## Running locally

Install [elan](https://github.com/leanprover/elan) (which automatically picks up `leanprover/lean4:v4.20.0` from `formal/lean/lean-toolchain`), then run:

```bash
# 1. Check for custom axioms, build all 5 Lean modules + rtci-oracle,
#    and audit the axioms of all 37 headline theorems (~10 s cold)
./formal/lean/verify.sh

# 2. Run the Rust differential oracle tests against the verified Lean 4 binary
RTCI_LEAN_ORACLE="$PWD/formal/lean/.lake/build/bin/rtci-oracle" \
  cargo test -p rtci-sframe -p rtci-srtp -p rtci-sctp -p rtci-ice lean_oracle
```

You can also invoke `rtci-oracle` directly for ad-hoc inspection:

```bash
./formal/lean/.lake/build/bin/rtci-oracle sctp-sna32 4294967295 0
# Output: 1 1 0 0  (lt=1, lte=1, gt=0, gte=0)

./formal/lean/.lake/build/bin/rtci-oracle ice-role controlling 100 controlling 200
# Output: controlled 0  (local switches to controlled, does not send 487)
```

## Related pages

- [Conformance](/docs/conformance) — the specification-by-specification MUST/SHOULD audit.
- [CNSA 2.0 & FIPS 140-3](/docs/cnsa-2-0) — hybrid post-quantum policy verified by `RtciFormal.Dtls`.
- [DTLS, SRTP and crypto providers](/docs/crypto) — cryptographic architecture of `rtci-dtls`, `rtci-srtp`, and `rtci-sframe`.
