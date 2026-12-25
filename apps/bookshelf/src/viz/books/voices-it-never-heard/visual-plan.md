# Voices It Never Heard: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

A near-black stage, still and quiet. Thin glowing lines, no faces, no robots, no people. Most of the time only the ring and the ribbons are on stage. Counters are grids of 100 small dots, with red dots for mistakes. Mistakes have two names only: 'fake called real' (a missed fake, amber ribbon, ring flashes mint) and 'real called fake' (a false alarm, mint ribbon, ring flashes amber). Never 'real x wrong' or 'fake x wrong'. Made-up things say 'an example' or 'a sketch, not data'.

- **The ring**: A thin pale ring, like a hoop, standing in the middle of the stage. Clips slide through it from left to right. It flashes mint when it judges a clip real and amber when it judges it fake. Its inner wall is lined with small square swatches. (#e8eef2)
- **Real clip**: A smooth waveform ribbon, one clean line with no texture on its edge. (#7fd6c1)
- **Fake clip**: A waveform ribbon with a fine grain along its edge. Each fake-voice maker has its own grain pattern, so two makers look visibly different. (#f2a65a)
- **Swatch**: A small square tile showing one maker's grain. One swatch on the ring's wall means the detector has met that maker. (#f2a65a)

## 1. The test it passed

A single pale ring stands in the middle of a black stage like a hoop. Clips, drawn as waveform ribbons, slide through it from left to right: real ones smooth and mint, fakes amber with a fine grain. At first every clip is judged right and the ring flashes the right color. By the end a fake from a maker the ring has never met slides through and the ring flashes mint, wrongly. Last frame: the big pale ring, its inner wall split into two halves (one sparse, one dense with small swatches), and an amber ribbon waiting at the left edge.

0. “A call comes in and it sounds exactly like your sister. A few seconds of her real voice were enough to fake it.”
   Black stage. A mint waveform ribbon draws itself in from the left on [call]. On [fake it] its shape ripples and re-forms into an amber ribbon with a fine grain along its edge. Nothing else on stage.
1. “A program can listen to a clip and decide whether a person said it or a machine did. Call it the detector.”
   The pale ring fades in at the center on [detector], big, thin and empty. A mint ribbon slides through and the ring flashes mint on [a person said it]. An amber ribbon slides through and the ring flashes amber on [a machine did].
2. “A test set is a fixed pile of clips with known answers. On the classic one, the typical detector on a public leaderboard is wrong about 1 percent of the time.”
   A stack of clips queues up on the left on [fixed pile of clips]. Under the ring a grid of 100 small dots appears on [known answers], with a single red dot on [wrong about 1 percent]. Ribbons keep passing and all are judged right.
3. “That's its error rate. The detector scores each clip and a cutoff makes the call. The rate is read where missed fakes and false alarms are equally common, with the cutoff tuned on that test set.”
   Each passing ribbon gets a small score tag on [scores each clip]. A thin cutoff bar is set across the ring on [cutoff], splitting the tags into 'real' above and 'fake' below. On [missed fakes] an amber ribbon slides through and the ring stays dim: a red dot lights on the left of the grid. On [false alarms] a mint ribbon slides through and the ring flashes amber: a red dot lights on the right. On [tuned on that test set] the bar slides until the two red dots are the same size, and a tag 'cutoff tuned on this set' appears beside it.
4. “Now give released detectors nine test sets none of them trained on. Pooled over the nine, their error rates run from 10 to 44 percent.”
   Nine small test-set cards slide in on [nine test sets]. Ribbons with unfamiliar grain stream through the ring on [none of them trained on]. A grid of 100 dots fills with red: first 10 dots, then sweeping up to 44 on [10 to 44 percent].
5. “Why does a detector that looks solved on its home test fall apart on a new one?”
   The words 'looks solved' hang above the ring on [looks solved]. On [fall apart] a crack runs across the ring's rim and the words are struck through.
6. “The fakes that matter most are new ones: a new voice maker, a new language, a noisy phone line.”
   Three amber ribbons with different grain arrive from three edges of the stage: one on [new voice maker], one on [new language], and the third, smeared with static, on [noisy phone line].
7. “From outside, you can't tell why. A new detector usually changes the model, the data and the training tricks all at once.”
   Three small knobs appear on the ring's rim, labeled in turn on [model], [data] and [training tricks]. On [all at once] all three knobs spin together in a blur.
8. “This paper changes one thing at a time. The authors trained more than 80 detectors and scored each on the same test clips.”
   Two knobs lock still and one turns alone on [one thing at a time]. On [more than 80] a fan of 80 faint copies of the ring spreads out behind the main ring, each with its one knob at a different setting.
9. “In their sharpest test, the same design is trained on two different piles of audio. It isn't a perfectly clean comparison, since the released model used fewer training tricks, but it comes closest.”
   The faint copies fade, leaving the one big ring. On [two different piles of audio] its inner wall lights in two halves: the left half sparse with a single swatch, the right half dense with many small swatches. An amber ribbon waits at the left edge.

## 2. Fingerprints of makers

The same ring, seen from inside. Its wall is a band of small square swatches, each a patch of fine grain, one per fake-voice maker the detector has met. First the wall is nearly bare and amber clips slide through unflagged. Then the wall fills and the same clips are flagged. Two named rings (the released Wav2Vec2-AASIST and the authors' copy) are scored on the same clips. Last frame: the wall split in two, the left half crowded with copies of the same few swatches stamped over and over (labeled 'more hours'), the right half with many different swatches (labeled 'more kinds').

0. “Many machines that make speech leave marks in the sound. Think of them as fingerprints, one set for each kind of maker.”
   The camera moves into the ring. Its inner wall is blank. An amber ribbon drifts in and on [marks] the grain along its edge glows. On [fingerprints] the grain lifts off the ribbon as a swirl and flattens into a square swatch. A second ribbon's swatch is visibly different on [each kind of maker].
1. “A detector learns to spot those marks. The ones it has met, it catches. Marks that are new to it, it can miss.”
   A swatch pins itself to the wall on [spot those marks]. A ribbon with that grain slides through and the ring flashes amber on [catches]. Then a ribbon with different grain approaches on [new to it]: no swatch matches it and the ring stays dim as it passes on [can miss].
2. “That's a theory. To test it, take the same design, train it on different piles of audio, and score both on the same clips.”
   Two identical rings stand side by side on [same design]. The left is given a small heap of audio and the right a large heap on [different piles of audio]. The same stack of test clips sits in front of both on [same clips].
3. “One released detector, Wav2Vec2-AASIST, learned only from that classic collection of clips. On the paper's own test sets, its error rate is 19 percent.”
   Only the left ring now, tagged [Wav2Vec2-AASIST]. Its wall holds a single swatch, the one collection it learned from [classic collection]. A row of test clips passes and a grid of 100 dots shows 19 red dots on [19 percent].
4. “The authors trained the same design on their own mix of 26,000 hours, with more training tricks too. Its error rate falls to 7 percent.”
   The right ring now, tagged 'authors' copy'. On [own mix of 26,000 hours] its wall floods with many different swatches, and a few extra small dials (the tricks) appear on its rim on [more training tricks]. The same row of test clips passes and the grid shows only 7 red dots on [7 percent].
5. “Across three head-to-head comparisons with released detectors, the error was 2.4 to 4.6 times smaller.”
   The 19 red dots of the left grid flow across and shrink into the 7 of the right grid on [smaller]. A caption appears over the ring on [2.4 to 4.6 times].
6. “Only one of the three is the very same design. The other two share just part of it, so those comparisons are looser.”
   Of the three paired rings, one pair stays identical on [very same design]. The other two pairs are drawn with their right-hand rings slightly different in shape on [share just part of it], and a faint haze settles over their caption on [looser].
7. “Compare the swings. Swapping the part that makes the final call, or switching off every training trick, moved the error about 4 points at most. Changing the data moved it by 10 or more.”
   Two needles appear on the ring's rim. A small needle twitches on [the part that makes the final call] and again on [switching off every training trick], both stopping at a mark labeled 4. A large needle swings far on [changing the data], stopping at a mark labeled 10.
8. “The authors call the gap to released systems mostly a data effect. Two readings remain: more hours of audio help, or more kinds of fake-voice maker help. The paper pulls them apart.”
   The wall splits down the middle on [Two readings]. The left half fills with copies of the same few swatches, stamped over and over, on [more hours of audio]. The right half fills with many different swatches, each its own color and shape, on [more kinds of fake-voice maker]. Last frame: the split wall with 'more hours' on the left and 'more kinds' on the right.

## 3. Held out

The same ring, wall lit. The swatches are grouped in labeled bays. One swatch is pulled out and set aside, leaving a dark gap. Clips carrying that swatch's grain slide through the gap and the ring flashes the wrong color. Later a thin row of dots measures the audio piled into the wall and the error barely moves, while variety keeps pulling it down. Last frame: the ring with a wall full of swatches except for one dark gap, and an amber ribbon with unfamiliar grain approaching it.

0. “They sorted the fakes into four families by how each was made: programs that read text, voice changers, codecs that shrink sound and rebuild it, and vocoders, which turn a sketch of the sound into audio.”
   The wall's swatches slide into four labeled bays on [four families]: 'reads text' on [read text], 'changes voice' on [voice changers], 'codec' on [codecs] and, on [vocoders], a fourth bay 'vocoder' that glows briefly while a small sketch-shaped scribble inside it turns into a smooth ribbon on [into audio].
1. “Each family has types inside it. They held one type out at a time: the detector trains on every other type in the family, and is scored on the one it never saw.”
   One swatch is pulled out of the vocoder bay on [held one type out] and set aside, leaving a dark gap. The remaining swatches in that bay glow on [every other type]. The removed swatch's grain is loaded into a ribbon that waits at the left on [never saw].
2. “Take the vocoders. The most common kind in modern speech pipelines is the GAN: a forger and a critic, trained to push each other to improve.”
   The vocoder bay opens on [Take the vocoders]. Its largest group of swatches glows on [most common]. On [GAN] one swatch splits into two small figures facing each other: a forger drawing a ribbon and a critic marking it, passing the ribbon back and forth on [push each other to improve] until it comes out smooth.
3. “Vocoder types it had seen, it got wrong at most 4 percent of the time. With the GANs held out, it got them wrong 38 percent of the time.”
   Ribbons with the seen grains pass the ring and it flashes right, with a grid showing at most 4 red dots on [at most 4 percent]. Then the held-out GAN ribbon slides straight through the dark gap and the ring flashes mint on [held out]; the grid fills to 38 red dots on [38 percent].
4. “Train it only on flow vocoders, a rival design, and it gets GANs wrong 45 percent of the time. That's close to a coin flip.”
   The detector's wall is filled only with swatches from the flow bay on [only on flow vocoders], and a tag 'a rival vocoder design' sits beside that bay on [a rival design]. A GAN ribbon passes and a grid fills to 45 red dots on [45 percent], while a coin flicks in the air beside it on [coin flip].
5. “Voice changers failed too. Hold out any one of their three types and it was wrong 22 to 41 percent of the time. Each type came from only a few systems.”
   The 'changes voice' bay opens and its three swatches are pulled out one at a time on [any one of their three types]. After each, the ring flashes the wrong color and a grid fills to between 22 and 41 red dots on [22 to 41 percent]. The bay stays visibly thin, with only a few swatches in it, on [only a few systems].
6. “More audio barely moves the overall score. Going from a tenth of it to all of it cut error by under one point, partly from a model change.”
   A tall stack of audio blocks rises beside the wall on [More audio], ten times higher on [all of it]. The error needle on the rim barely moves on [under one point]. On [partly from a model change] a small tag 'part of this is a model change, not data' appears on the needle.
7. “The tests that kept improving with more audio were the ones with the most varied fakes. Hours of the same kinds of fake can't close the gap; new kinds can.”
   Two of the ring's rim marks keep creeping down on [kept improving]. Both are labeled 'varied fakes', while the other marks stay flat. On [new kinds] fresh swatches, each different from its neighbor, light up on the wall.
8. “So the rule is coverage: put as many kinds of fake as you can find into training, and favour the kinds whose clues still work on new fakes.”
   Swatches pour in from all sides and fill the wall on [as many kinds of fake as you can find]. The ones from the GAN and text-to-speech bays glow brighter on [still work on new fakes], arrows radiating from them to neighboring swatches.
9. “Follow that rule as far as it goes, and you have a detector worth testing on makers nobody trained it on.”
   The wall is nearly complete. A single dark gap remains on [nobody trained it on]. Last frame: the ring with a full wall and one dark gap, and an amber ribbon with unfamiliar grain approaching the ring.

## 4. What it buys

The ring with its wall full of swatches. Unfamiliar amber ribbons arrive one after another and the ring flags each. A few ribbons slip through, and on the wall the swatches that would have caught them are visibly faint. Last frame: the full ring with one unlit swatch, an amber ribbon approaching it, and the line 'A detector is reliable on makers it has met.'

0. “So they built one detector around that rule and trained it on 42 datasets of real and fake speech, in many languages. They named it AASIST4.”
   The wall fills completely with 42 swatch groups on [42 datasets]. Around the ring a scatter of small language tags spreads out on [many languages]. The ring's name appears under it on [AASIST4].
1. “Then they scored fifteen released detectors; six had trained on some of the test sets.”
   Fifteen faint copies of the pale ring line up behind the big ring on [fifteen released detectors]. One stack of the same test clips passes through all of them and the big ring. On [six had trained on some of the test sets] six of the faint rings grey out with a small 'n/a' on the sets they trained on, while the other nine keep a full score.
2. “The best released detector scored on every test set was wrong about 16 percent of the time. This one was wrong about 4 percent.”
   The faint copies fade except the best one. Its grid fills to 16 red dots on [16 percent]. The big ring's grid sits beside it with just 4 red dots on [about 4 percent].
3. “It's not perfect. The authors name its weak spots. First, fakes filtered to fool a target system: on one test set they averaged 11 percent error, against 7 percent for the rest.”
   The wall dims at one corner on [weak spots]. An amber ribbon with a bright filter-like sheen passes through the ring on [filtered to fool a target system] and the ring flashes mint, wrongly. Two grids appear: 11 red dots for the filtered fakes on [11 percent], 7 for the rest on [7 percent].
4. “Speech stitched together from snippets of real recordings, called unit selection, leaves no vocoder marks to find. It was the hardest single fake to catch.”
   Snippets of mint ribbon are stitched together into an amber-labeled ribbon on [stitched together], with no grain at all on its edge on [no vocoder marks]. It passes the ring and the ring flashes mint on [hardest single fake to catch]. The vocoder bay on the wall stays dark as it goes by.
5. “Commercial voice services were hard too. On the English clips of one test set, OpenAI's voices were the worst, wrong more often than any research system's.”
   Three bright polished ribbons labeled 'paid services' slide in on [commercial voice services]. The ring flashes mint on one of them on [OpenAI's voices]. Beside them a bundle of rougher research ribbons passes and the ring flags each on [research system's].
6. “Those rates used a cutoff tuned per test set. Fix one in advance and on one set it called about one real voice in six fake, so it needs re-tuning.”
   The tag 'tuned on each set' from chapter 1 crosses out on [Fix one in advance], and a single thin cutoff bar stays across the ring. On [about one real voice in six fake] a row of six mint ribbons slides through and the ring flashes amber on one of them, wrongly, with '1 in 6' on screen. On [re-tuning] the bar slides to a new position beside a label 'local real speech'.
7. “Look at the weak spots together. Commercial voices and filtered fakes are gaps in training. Stitched speech has no vocoder marks. The cutoff is a setting, not a gap.”
   Two faint gaps glow on the wall on [gaps in training], one for paid services and one for filters, drawn as faint swatch outlines, barely there. On [no vocoder marks] a third, differently shaped hollow glows, with nothing to fill it. On [a setting] the cutoff bar flickers beside the wall, off to one side.
8. “The answer, in this study: detectors were reliable on makers they had seen, not on most they hadn't. Hours of the same makers can't close that gap; the missing kind can.”
   On [reliable on makers they had seen] only the swatches the detector has met glow, and the ring flags their ribbons correctly. On [not on most they hadn't] everything else stays dim and ribbons with other grain slip through. On [the missing kind can] the faint gaps fill in one by one with new swatches, and the ring flags the formerly missed ribbons.
9. “Back to your sister's call. A detector is reliable on makers it has met and usually not on the rest, whatever its home score.”
   The big ring alone on the black stage with a full wall and one unlit swatch. The amber ribbon from the first chapter, the sister's call, returns and approaches on [sister's call]. The wall's lit swatches glow on [makers it has met]. The unlit swatch and the ribbon's unfamiliar grain stay dim on [usually not on the rest]. On [home score] the small '1%' from chapter 1 flickers beside the ring and fades. Last frame: the ring and the ribbon about to pass through, and under them the words 'A detector is reliable on makers it has met.'
