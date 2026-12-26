# Linux in a Tab

*Grounded in [`~/Dev/wasm-vm`](https://github.com/BLamy/wasm-vm) — the RISC-V machine that boots unmodified Alpine riscv64 in a browser tab. Five chapters: the chunked disk and the tailnet swarm that mirrors it, the network, the snapshot, the durable stream that makes the machine rewindable — and the cluster that stores your private half without being able to read it.*

### Chapter 1 · Only the Blocks You Touch

The Alpine root filesystem wasm-vm boots is `alpine-rootfs.ext4` — 805,306,368 bytes of real ext4. Downloading that before showing a login prompt is the obvious design and a bad one: it is a minute of progress bar on a good connection and a closed tab on a bad one.

So the image is cut. `tools/build_image/build.sh` produces the artifact set described in `docs/design/image-pipeline.md`: a `manifest.json` with `image_len`, `chunk_size` and the ordered SHA-256 of every chunk, plus one immutable file per chunk under `chunks/`. At the committed 128 KiB chunk size that is 6,144 chunks — and because each is named by its own hash, identical chunks collapse: the real `releases/chunked-alpine/chunks/` holds **3,765 distinct objects**, every one of them safe to serve `Cache-Control: immutable` forever, since its name *is* its content.

{% viz scene="books/wasm-vm-internals/chapter-1" section="chapter-1" cue="0" from="0.000" to="362.358" title="Only the Blocks You Touch" %}
{% endviz %}

What makes this work is that Linux never asks for a disk image. It asks virtio-blk for a few kilobytes at an offset, and `ChunkIndex` (in `crates/storage`) turns that into one division: `offset / chunk_size` is the chunk, `offset % chunk_size` is how far into it.

That chunk is fetched, hashed, and checked against the manifest before any byte reaches the guest. Every failure mode in `crates/storage` is a typed `ImageError` — `HashMismatch`, `TruncatedChunk`, `OffsetOutOfRange` — never a panic and never silently wrong data, because a hand-edited manifest and a flipped byte are both things a browser can be handed.

Then the payoff. `tools/build_image/record_boot_profile.sh` boots the image on the native CLI with `--profile-boot --blk-log`, stops at getty's `login:`, and writes the ordered first-touch chunk list to `boot-profile.json`. That file has **100 entries**.

Two refinements keep it honest under load. `Readahead` in `crates/storage/src/prefetch.rs` treats three consecutive chunks as a stream (not a coincidence) and fetches the next four ahead of the guest, so copying a large file does not pay a round trip per block. And writes never invalidate any of it: the base image is immutable, so a write lands in a copy-on-write overlay at 4 KiB granularity (`OVERLAY_BLOCK = 4096`) and reads merge the overlay over the chunks beneath — the size chosen because dirtying a 128 KiB chunk for a 512-byte write would be roughly 256× write amplification.

### The swarm is the mirror

Chapter 1 solved *how much* to download; this chapter is a design proposal about *where from*. Today the answer is one place: every chunk of `chunked-alpine` is fetched from the public R2 bucket (`web/main.js` points `R2_ASSETS` at it, with a CDN in front). That is fine until the image is popular. A thousand tabs booting means a thousand fetches of the *same* hundred hot chunks — the origin ships identical bytes a hundred thousand times, and both the bill and the tail latency scale with exactly the thing you want most: readers.

The observation that unlocks the chapter is structural: **the chunk store already is a torrent.** A torrent is fixed-size pieces, each identified by its hash, listed in order — which is a field-for-field description of `ImageManifest` (`chunk_size: 131072`, ordered SHA-256 per chunk). BitTorrent v2 even hashes pieces with SHA-256, the same function the manifest already uses. Publishing the image as a torrent is not a re-architecture; it is a second transport for an artifact that was accidentally born torrent-shaped.

So the design: a WebTorrent-style swarm — **scoped to your tailnet**. The peers are not strangers on the internet; they are the tabs and machines chapter 2 gave identities, and the tailnet's ACLs decide who may join the swarm at all: no trackers, no DHT strangers, just your own network trading pieces. Every tab that has booted this image already holds the hot set in its cache; peers announce which pieces they hold, and a chunk comes from the nearest teammate instead of a distant origin. Crucially, R2 does not go away — it is demoted to the **web seed**, the permanent peer of last resort that speaks plain HTTP. An empty swarm at three in the morning degrades into exactly what ships today. The swarm is an accelerator, never a dependency.

And the seed itself is just an object store speaking plain HTTP — R2 today, S3 alongside or instead, or both seeding the same manifest. The economics follow the swarm: R2's free egress wins while the origin serves every boot, but a busy tailnet serves the hot chunks itself and the seed goes quiet. Once egress stops dominating the bill, S3's cheaper infrequent-access tiers make it the better seat — the busier your swarm, the cheaper the seed.

The lazy filesystem is what makes this client different from a stock torrent client. A stock client downloads pieces in whatever order suits the swarm; our guest issues reads with a *deadline* attached. So piece selection gets two tiers: a `virtio-blk` read promotes its piece to **critical** — requested from several peers *and* the web seed in parallel, first verified answer wins — while the background tier prefetches nearby or profiled chunks whenever no read is blocked, and can be cancelled the moment a read arrives. The guest only ever waits on its own reads, and those always jump the queue. `Readahead`'s run-of-three promotion slots straight into this: a detected stream promotes the next pieces out of the background tier before the guest asks.

The swarm also produces a signal the origin never could: **per-piece availability** — how many peers hold each piece. The chunks on the boot path are held by nearly everyone, so the availability map is a crowd-sourced heat map of the image that rediscovers `boot-profile.json` on its own — and generalizes it, because it keeps learning after `login:`, covering whatever readers actually run. Read backwards, seeder counts are prefetch advice.

None of this touches the trust story, which is why it is cheap to entertain. Every chunk — from a peer or from R2 — passes `ImageManifest::verify_chunk` before a byte reaches the guest: length check, then SHA-256 against the manifest, with `HashMismatch` a typed error that drops the piece and re-requests. A malicious peer can waste a little time; it cannot corrupt the disk. And the moment a tab has verified a chunk, it can serve it: after one boot you hold the exact hundred pieces the next tab needs first. Every reader becomes a mirror of the hottest part of the image — the popular chunks become the cheapest ones.

### Chapter 2 · The Tab Is the Node

The guest is stock Alpine, which means it expects a network card, a DHCP server, a gateway and a resolver. It gets all four — from `crates/slirp`, a TCP/IP stack compiled into the emulator, using the QEMU-user conventions so guest images "just work": guest `10.0.2.15`, gateway `10.0.2.2`, DNS `10.0.2.3`, and a NAT flow table with idle timeouts. No TUN device, no privileged host networking, nothing that a browser could not do.

{% viz scene="books/wasm-vm-internals/chapter-2" section="chapter-2" cue="0" from="0.000" to="197.088" title="The Tab Is the Node" %}
{% endviz %}

The important architectural move is that guest packets **terminate** at slirp. Nothing forwards raw ethernet out of the tab; a connection is unwrapped down to what it actually is — a request to reach one host on one port — and handed to a provider through the `OutboundConnector` seam.

Which provider is a choice: `offline` fails cleanly, `relay` goes through a WebSocket proxy (E3-T16), and `tailscale` hands the flow to a Worker that is itself a node on your tailnet (E3-T17). All three speak the same framed session protocol — `OPEN`, `OPEN_OK`, `DATA`, `WINDOW`, `SHUTDOWN_WR`, `CLOSE`, `RST`, plus `UDP_OPEN`/`UDP_DATA`/`UDP_CLOSE` — so the transport underneath is genuinely replaceable.

Backpressure is not optional in a tab. Each stream starts with `INITIAL_WINDOW = 256 KiB` of credit; a guest that stops reading spends its credit and the sender stalls, bounding the memory one bad flow can pin while every other stream keeps moving. `MAX_STREAMS` is 1024 and datagrams are capped at 1,252 bytes — Tailscale's 1,280-byte TUN MTU minus the inner IPv4 and UDP headers.

Names ride the same path. The guest queries `10.0.2.3` because that is what its DHCP lease said, and slirp resolves it through the active provider — so a MagicDNS name works inside an Alpine that has never heard of Tailscale, with browser DoH as the fallback when the provider is off. Select an exit node and the same machinery reaches the public internet (which is how `apk` works at all); select none and an outbound connection fails at the connector timeout instead of hanging.

And the identity on the wire is the tab's own. The browser registers as exactly one named node with its own key; no backend impersonates it, and no tailnet credential is ever visible to the guest OS. E3-T17's adversarial check is the good kind: deny the browser node in the ACLs while leaving the relay allowed, and predict the outcome before reading the logs — anything that still gets through proves the identity was laundered, and refutes the design.

One practical note: the Tailscale runtime is a ~25 MB artifact, and selecting `relay` or `offline` must not request it at all — a stated acceptance criterion, not an aspiration.

### Chapter 3 · Freeze the Machine, Restore It Anywhere

A running VM is a program counter, thirty-two registers, guest RAM, and some devices holding a little state each — so all of it can be written down. `crates/core/src/resume.rs` defines the container: magic `WVMRESU1`, a version, and a sequence of tagged sections — CPU, RAM, CLINT, PLIC, UART, VIRTIO_BLK, VIRTIO_NET, RTC, CLOCK. A tag this build does not know is a loud failure, never a half-applied restore.

RAM is the awkward part, since most of it is zero. The container's codec collapses zero runs into `[kind 0][len]` with no payload, so a mostly-empty 128 MiB shrinks to roughly the size of its non-zero spans. The shipped busybox snapshot is 11,530,215 bytes — about 11.5 MB holding an entire operating system in mid-thought.

{% viz scene="books/wasm-vm-internals/chapter-3" section="chapter-3" cue="0" from="0.000" to="168.937" title="Freeze the Machine, Restore It Anywhere" %}
{% endviz %}

Restoring is where it gets dangerous, so the header binds three things: `core_hash` (which emulator build wrote it), `base_image_hash` (which kernel and initramfs it belongs to), and `overlay_generation` (which generation of your disk writes it saw). `SnapshotHeader::validate_for` refuses a mismatch with a typed error and the caller cold-boots. The reasoning is stated plainly in the source: restoring a snapshot whose overlay generation no longer matches the disk means the guest's page cache and the disk disagree — silent corruption, which is the one outcome worth an entire guard for.

Persisting 11 MB in a browser has its own rule: never hold a second whole copy. `crates/storage/src/snapmeta.rs` streams the blob into IndexedDB in `SNAPSHOT_CHUNK` (1 MiB) pieces inside batched transactions, and the `meta` record binds the chunk set to its base image so a torn or half-published store is a typed `SnapshotStoreError` on the way back out — again, a reason to cold boot rather than resume something truncated.

`web/boot-path.js` then reduces every page load to one ordered question, unit-tested as a pure function: is there a **user snapshot**? Else is the shipped **boot snapshot** coherent with this build? Else **cold boot**.

And that is the number that changes how the thing feels. Executing the boot is a kernel doing about forty seconds of real work; restoring the same machine takes about one, and the page says so: `[fast-boot: host ready in 1s (restored, no Linux boot)]`.

Some state is deliberately *not* restored from the blob: wall-clock time and entropy are live browser-backed sources read on demand, so a machine that wakes an hour later knows what time it is, and a fresh DHCP lease re-establishes the network rather than resuming a frozen one.

Which leaves portability. The blob is self-contained and identity-checked, so where it lives is an implementation detail — today `tools/build-boot-snapshot.sh` produces it at build time and `web/artifacts.json` publishes it as `releases/boot-snapshot/busybox-ready.snap.gz` for the page to fetch. Put the identical bytes in object storage and any browser running the matching build restores to the exact instruction you froze. Freezing a *user's* session and uploading it is the same mechanism with a different destination.

### Chapter 4 · Rewind: The Machine Is a Stream

The project's stated goal, at the very top of `ROADMAP.md`, is a machine that is **time-travelable** — that's the "singularity condition". So it is worth asking plainly how far away that is, starting with the version of the idea that does not work.

Freeze the whole machine after every instruction. Each freeze is about 11 MB (11,530,215 bytes), and even a deliberately slow guest retires ten million instructions a second: over **100 TB per second** of history. It is not a storage problem, it is a category error — and almost every byte of each freeze is identical to the byte before it.

{% viz scene="books/wasm-vm-internals/chapter-4" section="chapter-4" cue="0" from="0.000" to="278.636" title="Rewind: The Machine Is a Stream" %}
{% endviz %}

The way out is the observation the whole emulator is built on: a machine is a *function*. Same state plus same inputs produces the same next state, so you don't record the machine — you record the arrows coming in from outside it. What was typed. When a disk read completed. What arrived from the network. The random bytes. Exactly when each interrupt landed.

That only works if the machine really is a function, and this is the part wasm-vm already did. `crates/core/tests/determinism.rs` reduces an entire run to one fingerprint — a rolling hash over every guest-visible retire effect, plus a SHA-256 of RAM, plus a final-state hash over the float registers, `fcsr`, privilege and CSRs — and asserts it against a frozen golden **natively and on wasm32**, over the whole riscv-tests corpus. Determinism here is a build gate, not an aspiration. `ROADMAP.md` puts the reason bluntly: *"a system that is only made deterministic at the end was never deterministic."*

One more decision makes a recording addressable: time is measured in **retired instructions**, never in seconds. "Instruction four billion" is a place you can return to; "half past two" is not. The trace format already defines retirement precisely — a faulting instruction does not retire and emits nothing — and the resume container already carries a `CLOCK` section so timer placement is instruction-exact across a restore.

Then the real design fits on a line: **keyframes every so often, a thin log of inputs in between.** Megabytes a minute instead of terabytes a second, because the expensive thing happens rarely and the cheap thing happens often.

Every operation you'd want is then the same operation. To reach any moment: restore the nearest keyframe before it and replay the log forward. Reverse-step is just asking for the moment before this one. Reverse-continue is a bounded backwards search built from the same primitive.

The keyframes can be much cheaper than they look, using two mechanisms already built for entirely different reasons: **E4-T17's page-granular dirty bitmaps** (added so the JIT can spot self-modifying code) say exactly which pages a delta keyframe must contain, and the **content-addressed `BlobStore`** (the thing that deduped 6,144 disk chunks to 3,765 objects) shares unchanged pages between keyframes for free.

There is exactly one deliberate decision pointing the wrong way, and it's worth naming rather than discovering later. `web/loader.js` documents that after a restore the wall clock and `crypto.getRandomValues` are **live browser-backed sources**, and a fresh DHCP lease is taken — so a resumed session knows what time it is. That is correct for *resume* and fatal for *replay*, which must take those values from the log. So it becomes an explicit mode, not a default.

Which leaves an honest ledger. **Already here:** deterministic execution gated in CI; identical fingerprints native and in-browser; whole-machine keyframes at an instruction boundary; page-granular dirty bitmaps; a content-addressed store that dedupes; and a single hart — which is the version of this problem that is actually tractable, since SMP is where rr-style replay gets hard. **Still missing:** the input log and recorder, a full replay mode that refuses live clocks (only an input-firewall seam exists so far), and seek/reverse-step with a surface to scrub.

So this is not a time-traveling Linux yet. It is the *hard half* of one — the half most attempts get wrong by bolting determinism on at the end — and what remains is a recorder, not a rewrite. That work is now written down as **Epic 4.5 — Time Travel** in the wasm-vm backlog, sited immediately after the JIT epic, because the roadmap's own constraint is that determinism must survive translation.

### The machine is a stream

Give the keyframes and the log somewhere durable to live and the recording stops being a debugging artifact. An **append-only, replicated stream** — every keyframe and every input, in order — *is* the machine: suspend at any instruction by simply not appending; resume anywhere by restoring the last keyframe and replaying the tail. This is the electric-agents thesis ("the agent is the stream") grown up: an agent driving this machine is just another input source, its keystrokes and requests landing in the log beside the interrupts, so one recording holds the agent *and* the entire operating system it acted on.

Because the stream is ordinary data, following it live is watching the machine. Every tailnet device that subscribes holds a live replica — the user's filesystem replicated across everyone using the VM, carried by the same content-addressed chunks the disk already speaks. The stream is the truth; every copy is a cache. And rr/Replay-style time-travel debugging falls out of the same primitive: run to any instruction, reverse-step, watch a value change — except the recording does not stop at one process. Kernel, filesystem, agent: one address space of moments, replayable once the recorder exists, from saved checkpoints and wherever replay is proven.

### Chapter 5 · A Cluster Only You Can Read

Chapter 1's tailnet torrent moves bytes but holds them *accidentally* — each peer has whatever its own boot touched, and nobody is responsible for anything. IPFS has lived with this problem for years, and three of its ideas turn the loose swarm into a cluster. **Provider records:** each tab announces the chunk set it holds (a bitmap under a kilobyte for 6,144 chunks), so any tab can look up who holds a chunk before falling back to the bucket. **Pinning, upgraded to desired state:** declare "every hot chunk lives on at least three tabs" and run a reconciler that compares announced-actual against the spec — a Kubernetes controller loop where the pods are chunks. **Erasure coding:** stripe a hot region into four data shards plus two parity shards across six tabs — RAID-6 whose disks are browser tabs, so any four of the six rebuild the region. When someone closes a tab (they always do), parity covers the hole while the reconciler notices actual has drifted below spec, rebuilds the missing shard from the survivors, and re-places it. No coordinator ever touches the data; it only compares two lists.

All of that machinery moves the *public* half — the base image anyone may hold. The machine you actually care about is the other half: your overlay writes and your snapshots. That data cannot ride the swarm as plaintext, so it goes through a pipeline whose order is forced by information theory: **compress first** (ciphertext is incompressible — an overlay chunk full of filesystem structure shrinks to roughly a third under zstd), **then encrypt** with a key that exists only on your devices (what leaves the machine is ciphertext, content-addressed by the hash of the ciphertext itself, so the network can verify and route bytes it cannot read), **then erasure-shard** the sealed chunk six ways across the same tailnet peers.

From a peer's side the deal is stark: it stores a fixed-size block of uniform noise with a hash for a name — no filename, no owner, no structure. Three of six shards are only slices of ciphertext, and without the key they mean nothing; a compromised peer learns nothing useful. From your side, the payoff is restore-anywhere: sit down at a new device, unlock your key, pull any four shards of each chunk in parallel (one peer offline simply doesn't matter), decode → decrypt → decompress → hash-verify. Your machine reassembles from the network. The one honest cost: per-user keys kill cross-user deduplication — so the cleverness is spent *before* the lock, deduping and delta-encoding snapshots against their parents within your own history, sealing only the minimal diff. Everyone stores it; only you can read it.
