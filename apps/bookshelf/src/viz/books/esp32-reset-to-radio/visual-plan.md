# From Reset to Radio: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark, calm and large. One big object fills the stage in each chapter and keeps changing. Labels are big enough to read on a phone, at most a few words each, and the camera stays slow. Something is always moving: a now-line, a pulse, a byte. A thin question tag stays pinned in the corner of every chapter: 'What sits under one packet?'. Example values are drawn dashed or tagged 'example'.

- **Flash strip**: A long, wide rounded bar across the middle of the stage. Its blocks are named partitions, each in its own fixed colour. It is the only big thing in chapter 1. (panel grey with crimson #a01f3c edge)
- **Core rail**: A long horizontal lane labelled CPU 0 or CPU 1. A bright 'now' line sweeps left to right along it, so time is always visible. Coloured task blocks sit on it only while that task runs. (grey lane, crimson now-line)
- **Task block**: A rounded tag sitting on a rail. main is crimson, event loop is amber, timer is green, idle is grey, Wi-Fi work is blue. Always the same colour in every chapter. (crimson / amber / green / grey / blue)
- **Byte**: A small square with two hex digits, for example 45. Bytes always move as a line of these squares. (white on dark)
- **Event token**: A small amber diamond with a short name. It is far smaller than the bytes or packet it announces. (amber)
- **Packet**: A green capsule going down the shaft in chapter 4. The received frame is the same capsule in blue going up. (green going down, blue going up)

## 1. The Boot Conveyor

One long flash strip fills the middle of the stage for the whole chapter. It starts dim and empty, with a tiny ROM stamp at its left end. A bright pulse lifts the bootloader out of the strip's left end. Then the strip fills with named blocks, a pointer picks one, and that block opens into pieces that land in memory and get checked. In the last frame everything else fades and the chosen block is a solid crimson ribbon of running instructions.

0. “Reset does not begin in your program. It begins in tiny mask read-only memory code baked into the chip.”
   Dark stage. A big dim flash strip lies across the middle, tagged 'external flash'. At its far left a small block, [mask read-only memory], drops in and glows crimson, and a stamp reading [baked into the chip] presses onto it. The first pulse of light starts at that block. Far right, a grey dashed outline marks [your program]: it stays dark, because reset has not reached it.
1. “That read-only memory pulls a second-stage bootloader from external flash, while the application core and flash cache still wait.”
   A bright thread runs from the ROM block along the strip and [pulls] a block named 'bootloader' out of the strip's left end, up into a RAM tray above the strip: the [second-stage bootloader]. At the right, two small grey tags, 'app core: waiting' and 'flash cache: waiting', each with a clock hand that does not move, show who must [still wait]. Next to the cache tag, a few words: 'recent flash reads, kept in fast RAM'.
2. “The bootloader initializes just enough hardware to read the flash safely and decide what can run.”
   The bootloader block in the tray flexes. A bank of three small toggles flips on, [just enough hardware], and the flash strip below brightens from dim to readable: [read the flash safely]. A big question mark floats above the strip, [decide what can run], and the pointer waits at the strip's left edge.
3. “It reads the partition table: storage, update metadata, a factory image, and over-the-air update slots.”
   A scanning line sweeps left to right [reads the partition table]. As it passes, five big blocks fill the strip, each named just as the voice reaches it: [storage] is 'nvs', [update metadata] is 'otadata', [a factory image] is 'factory', and [over-the-air update slots] are 'ota_0' and 'ota_1'. A dashed tag, 'an example layout', sits above the strip.
4. “Update metadata moves the selector to the chosen boot partition. Here, the first update slot wins.”
   A green pointer starts on the 'otadata' block, which pulses: [update metadata]. The pointer [moves the selector] right along the strip and stops under 'ota_0'. That block brightens and the other blocks dim: [the first update slot wins]. A label under the pointer reads 'boot this one'.
5. “The loader copies segments bound for internal memory and maps flash code and data through the memory management unit. Then it checks the whole image before running it.”
   The 'ota_0' block lifts out of the strip and opens like a drawer into two rows. Row one: the segments meant for internal memory slide into a RAM tray [copies segments bound for internal memory]. Row two: the flash code and data stay in flash, and a bright window frame appears around them [maps flash code and data]. The frame is labelled MMU, and [memory management unit] expands to 'MMU: a window onto flash'. Last, a sweep of light runs over the whole opened block, [checks the whole image], and ends in a green check mark.
6. “Application startup clears uninitialized memory, brings up caches and external memory, then releases the system initializer.”
   The camera moves to the RAM tray. Four steps light in a row along its bottom edge, each as the voice reaches it: a patch of RAM wipes to blank, [clears uninitialized memory]; a small box 'cache' fills with recently read flash, [caches]; an 'external RAM' chip slides in and lights, [external memory]; then a gate at the right end swings open, [releases the system initializer].
7. “Only now is the selected image a running program. Reset has become a trustworthy stream of instructions.”
   Everything on the strip fades except 'ota_0'. It turns solid crimson, a [running program], and stretches into a thin bright ribbon that runs off the right edge: a [stream of instructions]. In the last frame there is one lit block, one ribbon, and the caption 'Reset → a checked program, running'.

## 2. The Scheduler Loom

Two long horizontal rails, CPU 0 above and CPU 1 below, fill the stage for the whole chapter. A bright 'now' line sweeps left to right along them, so time is visible. Coloured task blocks sit on a rail only where that task is running. The rails start dark, light up, and get tasks. By the end main, event loop, timer and idle share the same two rails, and your code is one stripe among them.

0. “The application image wakes on processor core zero. It handles shared initialization while the second core waits at the gate.”
   The CPU 0 rail lights crimson, [core zero], and a long block 'shared setup' slides onto it, [shared initialization]. The CPU 1 rail stays dark behind a closed gate marker at its left end, [waits at the gate]. The now-line sweeps along CPU 0 only.
1. “Early system initialization prepares both cores, then releases processor core one into its own startup entry point.”
   Both rails get a small 'ready' tick, [prepares both cores]. The gate on CPU 1 swings open, [releases processor core one], and a bright arrow drops from CPU 0's rail to CPU 1's rail, landing on a tag 'its own start: call_start_cpu1', [its own startup entry point]. The CPU 1 rail lights up.
2. “Startup creates a task named main, pinned according to configuration, before either core begins ordinary scheduling.”
   A block labelled 'main' pops onto the CPU 0 rail, [creates a task named main], with a small pin icon, [pinned according to configuration]. The now-line pauses at the left edge, and a sign across both rails reads 'scheduler: not yet', [before either core begins]. Nothing else runs yet.
3. “Free R T O S, the chip's small operating system, starts the scheduler. It runs the highest-priority ready task that is allowed on that core.”
   A caption reads 'FreeRTOS = a small operating system', [small operating system]. A switch on each rail flips, [starts the scheduler], and the now-line starts sweeping both rails. Above each rail, waiting blocks stand at different heights: main, event loop, timer. A bright selector hops to the tallest ready block, [highest-priority ready task], and drops it onto the rail. One block carries a tag 'CPU 1 only' and is skipped on CPU 0, [allowed on that core].
4. “When urgent Wi-Fi work becomes ready, it preempts lower-priority work instead of waiting for a polite opening.”
   'main' is running on the CPU 0 rail. A tall blue block 'Wi-Fi work' appears above the rail, [becomes ready]. It drops straight in and shoves main aside mid-run. Main freezes with a pause mark, [preempts lower-priority work], without waiting for its turn to end, [polite opening]. When the Wi-Fi block ends, main resumes.
5. “When a task waits for a queue or timer, it leaves the rail. Another ready task immediately uses the core.”
   An 'event loop' block on the rail turns grey and gets a small hourglass tag 'waiting: queue', [waits for a queue or timer]. It lifts off the rail onto a waiting shelf above, [leaves the rail]. In the same instant the next ready block slides into its place on the rail, [immediately uses the core], so the rail never shows a gap.
6. “The main task finally calls your application entry point. If it returns, that task deletes itself.”
   The 'main' block on CPU 0 swells. Inside it a smaller crimson box 'app_main()' appears with the words 'your code', [calls your application entry point]. The inner box ends and shrinks to a dot, [returns]. A faint ghost copy of main crumples away to show what would happen, [deletes itself]; the real main block stays.
7. “Your code is not the whole machine. It shares the cores with the event loop task, the timer task, and the idle task.”
   The camera pulls back. Both rails are full, and four coloured stripes share the same now-line: main with 'your code' in crimson, an amber 'event loop', a green 'timer' and a grey 'idle'. They interleave across both cores, [shares the] two cores. The 'your code' stripe stays highlighted as one stripe among the other three: the [event loop task], the [timer task], and the [idle task]. Last frame: two rails, four coloured stripes, and the text 'Your code shares the cores'.

## 3. The Interrupt Handoff

One wide receive buffer, the hardware FIFO, spans the stage for the whole chapter. Serial bytes pour into it from a wire at the left. Later its threshold marker trips and a signal runs through a switchboard to one core. The slots drain into a ring buffer beneath, a small event token drops into a queue, and a sleeping task wakes. In the last frame the FIFO is empty, the ring buffer is full of bytes, and a thin sliver of interrupt sits beside a long task bar.

0. “Peripherals do not wait for your loop. Serial bytes can arrive while both cores are busy elsewhere.”
   At the left, a 'serial wire' pulses. Six byte squares, 45 53 50 33 32 0A, slide into the big FIFO slots one by one, [serial bytes can arrive], and nothing touches them. Above the FIFO, two core tags show moving task stripes: 'CPU 0: busy' and 'CPU 1: busy', [both cores are busy elsewhere]. A line from the FIFO toward them stays unconnected, [do not wait for your loop].
1. “A hardware first-in, first-out buffer catches the burst, buying software a small pocket of time.”
   The FIFO strip is outlined and named, a [hardware first-in, first-out buffer]. Bytes stack inside it in arrival order, with the first byte at the exit end, [first-in, first-out]. A small time bar over the FIFO fills as the slots fill, [small pocket of time]. A red mark at the full end reads 'overflow if full'.
2. “The interrupt allocator chooses a compatible processor interrupt and reserves the route for this source.”
   A row of numbered interrupt hooks appears above the FIFO, some already taken (grey), [compatible processor interrupt]. A hand labelled esp_intr_alloc picks one free, compatible hook and turns it crimson, [chooses] and [reserves the route]. A tag 'UART receive' is stamped on it, [for this source].
3. “When the receive-buffer threshold trips, the interrupt matrix carries that source to the chosen core.”
   A dashed 'threshold' marker sits across the FIFO. As bytes pass it, [threshold trips], a bell flashes on the FIFO. A bright pulse leaves it and runs through a switchboard grid labelled 'interrupt matrix', [interrupt matrix carries that source]. It turns a corner and lands on the reserved hook of CPU 0, [the chosen core], and CPU 0's task stripe stops.
4. “The interrupt service routine runs immediately, but it stays short: acknowledge, drain, record, leave.”
   A timer ring on CPU 0 snaps, [runs immediately]. The task stripe pauses and a small crimson block 'ISR' takes its place. Four short steps tick in a row: the bell stops flashing, [acknowledge]; the FIFO slots empty as byte squares fly out to a loop strip beneath, [drain]; the bytes settle in that strip, [record]; the ISR block vanishes and the task stripe resumes, [leave]. The ISR block is tiny next to the task stripes.
5. “The interrupt copies the bytes into a ring buffer. Then it sends a small event to a queue, and that wakes a blocked task.”
   The byte squares sit in a loop-shaped strip, the [ring buffer]. Next to it a small amber token 'bytes ready', tiny next to the bytes, drops into a tube labelled 'queue', a [small event]. At the tube's far end a sleeping 'consumer task' (Zzz) lights up, [wakes a blocked task]. A faint note says the bytes stay in the ring buffer and only the token goes through the queue.
6. “The event loop uses the same idea: posting copies an event into a queue; the loop task dispatches handlers later.”
   A second, smaller copy of the same layout slides in on the right. An amber token 'event' is copied, [copies an event into a queue], and the copy drops into a tube 'event loop queue'. Later a 'loop task' block takes it out and calls two small 'handler' tags with a clock mark 'later', [dispatches handlers later]. The layout mirrors the UART one so the repeat is obvious.
7. “Fast interrupts capture the moment. Scheduled tasks spend the time. That handoff keeps the chip responsive.”
   Everything folds into one picture. A very thin crimson sliver sits on a time bar, [fast interrupts capture the moment]. Next to it a long green bar, [scheduled tasks spend the time]. The two are linked by an arrow, the [handoff]. Last frame: the thin sliver, the long bar, and the words 'Capture now. Work later.'

## 4. The Packet Elevator

A tall vertical shaft, five floors from top to bottom (your app, lwIP, esp-netif, Wi-Fi driver, radio), fills the stage for the whole chapter. First the shaft is built and events run through a queue lane at its right side. Then one green packet rides down the shaft and a blue reply rides up. In the last frame all five floors are lit, with four small icons from the earlier chapters beside the shaft.

0. “A Wi-Fi connection begins by building a software stack: an event loop, a station interface, and the radio driver.”
   The five floors of the shaft rise one by one, [building a software stack]. At the side a small box 'event loop' is created, [an event loop]. The esp-netif floor lights with the tag 'station interface', [a station interface]. The 'Wi-Fi driver' floor lights, [the radio driver]. The app and lwIP floors stay grey for now.
1. “Starting Wi-Fi posts events into a queue. A dedicated loop task removes them and calls registered handlers.”
   At the shaft's right side a tube labelled 'event queue' appears. A token 'WIFI_EVENT_STA_START' drops into it, [posts events into a queue]. At the other end a 'loop task' block pulls it out, [removes them], and taps a handler tag, [calls registered handlers], reading 'handler registered earlier'.
2. “A station-connected event brings the network interface up and begins the address negotiation.”
   The next token, 'WIFI_EVENT_STA_CONNECTED', runs through the queue, [station-connected event]. The esp-netif floor switches on with the tag 'interface up', [brings the network interface up]. A short back-and-forth between esp-netif and an 'access point' tag on the side reads 'asking for an address', [address negotiation].
3. “When that negotiation completes, the got-address event marks the boundary between radio association and usable networking.”
   A divider line stretches across the shaft. Under it a label reads 'radio association', and over it 'usable networking', [the boundary]. A token 'IP_EVENT_STA_GOT_IP' drops through the queue, the [got-address event]. The divider turns from grey to green and the top floors light, [usable networking].
4. “Now follow one outgoing packet. The network stack stores its bytes in a packet buffer and lowers it toward the driver.”
   A green capsule enters at the app floor, [one outgoing packet], and travels down. At the lwIP floor it is wrapped in a labelled box 'pbuf' holding its bytes, [packet buffer]. It keeps going down, [lowers it toward the driver], and stops at the boundary of the esp-netif floor at 'low_level_output()'.
5. “The wireless interface calls the network-interface transmit wrapper, which hands those bytes to the Wi-Fi driver.”
   A call arrow labelled 'esp_netif_transmit_wrap()' fires, [transmit wrapper], at the handoff from lwIP into esp-netif. The pbuf's bytes slide through the esp-netif floor, [network-interface], and into the Wi-Fi driver floor, [hands those bytes to the Wi-Fi driver]. The capsule rests at the driver floor with a faint arrow to the radio below.
6. “A received frame climbs the reverse path: the driver callback enters the network interface, then feeds the stack input function.”
   A second, blue capsule 'received frame' appears at the radio floor, [received frame], and climbs up the shaft, [climbs the reverse path]. At the driver floor a callback arrow 'wlanif_input()' pushes it into esp-netif, [driver callback enters the network interface]. It rises on into lwIP's door, [stack input function].
7. “That packet rides on everything we built: verified flash, scheduled tasks, short interrupts, queued events, and a layered network stack.”
   The camera pulls back. Along the left side of the shaft four small icons light in order as the voice names them: the flash strip, [verified flash]; two rails, [scheduled tasks]; a thin sliver, [short interrupts]; a tube with a token, [queued events]. Then the shaft glows, a [layered network stack], with the packet capsule at its centre. Last frame: the shaft with all five floors lit, the four icons beside it, and the caption 'From reset to radio'.
