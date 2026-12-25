# Voices It Never Heard

**Paper:** [AASIST4: A Large-Scale Study of Speech Deepfake Detection across Foundation Models, Data and Benchmarks](https://arxiv.org/abs/2612.23279) by Kirill Borodin, Maxim Maslov, Vasilii Kudryavtsev and 5 others · [Hugging Face](https://huggingface.co/papers/2612.23279), paper of the day for December 18, 2026 · [code](https://github.com/lab260ai/AASIST4)

A few seconds of someone's real voice are enough to clone it. Software that decides whether a clip is real or fake looks nearly perfect on the tests it was built for, and then often fails on voices from makers it has never met. This book follows one large study that took that failure apart by changing one thing at a time.

### The test it passed

Start with how good these detectors look at home. On the classic test set, the median system on the paper's public leaderboard has an error rate of about 1 percent. That is the equal error rate: the error at the cutoff where missed fakes and false alarms are equally common, with the cutoff tuned on that test set.

{% viz scene="books/voices-it-never-heard/chapter-1" section="chapter-1" cue="0" from="0.000" to="102.883" title="The test it passed" %}
{% endviz %}

Give released detectors nine test sets none of them trained on and the picture changes: pooled error rates of 10 to 44 percent. The paper's own point is that a low score on one test says little about new voice makers, languages and channels.

### Fingerprints of makers

Many kinds of speech generator leave marks in the audio, and the paper's evidence suggests a detector learns the marks of the generators it was shown. To test that, the authors took released designs and trained the same designs on their own mix of 26,000 hours.

{% viz scene="books/voices-it-never-heard/chapter-2" section="chapter-2" cue="0" from="0.000" to="95.470" title="Fingerprints of makers" %}
{% endviz %}

The pooled test error of the released Wav2Vec2-AASIST fell from 18.93 percent to 7.31 percent for the authors' copy. Across three matchups it fell 2.4 to 4.6 times, though only one of the three shares its back-end; the other two share just the front-end, so they are looser matches. A fourth, the released AASIST3, was left out of the ratio because it scored near chance, which the authors think reflects a preprocessing mismatch. The comparison is not perfectly clean either: the released model was trained with RawBoost augmentation only, while the authors' copy used the full augmentation pipeline. Switching off all augmentation costs the authors' model about 4 points (6.77 to 10.77 percent), swapping among AASIST-style back-ends moved the error by about 2 points at most, and a generic back-end (ECAPA-TDNN) by about 4. Swapping the data moved it by 10 or more, and the authors call the gap mostly a data effect.

### Held out

To separate hours of audio from kinds of fake, the authors sorted every fake into four families (text-to-speech, vocoders, voice conversion and neural codecs) by the system that made it, then held one type out of training at a time.

{% viz scene="books/voices-it-never-heard/chapter-3" section="chapter-3" cue="0" from="0.000" to="114.447" title="Held out" %}
{% endviz %}

Held-out GAN vocoders were wrong 37.8 percent of the time against at most 4.0 percent for vocoders the detector had seen, and transfer runs one way: GAN to flow vocoders is 8.7 percent, flow to GAN is 45 percent. These runs use a smaller front-end (XLS-R 300M) and the authors expect the patterns, not the exact numbers, to carry over. Going from a tenth of the training audio to all of it cut the pooled error by 0.8 points, and part of that last step comes from a change in layer weighting rather than data. They also did not check speaker and content overlap between training and test parts, so in-domain results may be optimistic.

### What it buys

The authors built AASIST4 on that rule and trained it on 42 datasets of real and fake speech in more than 40 languages, then compared it with fifteen released detectors on the same clips (one of them the authors' own earlier AASIST3). Six of the fifteen were trained on some of the test sets, so they have no score over all fifteen.

{% viz scene="books/voices-it-never-heard/chapter-4" section="chapter-4" cue="0" from="0.000" to="113.522" title="What it buys" %}
{% endviz %}

On the fifteen test sets the best released detector scored on all of them had a pooled error of 16.29 percent against 4.05 percent for AASIST4. On the nine sets every system shared, the best rival was at 10.34 percent against 3.44. Where it fails: filtered fakes (10.8 percent against 7.4 on the ASVspoof 5 attacks), unit selection (16.3 percent, its worst attack), commercial voices (OpenAI 13.8 percent on the English part of VoiceWukong) and a fixed cutoff, which on ASVspoof 5 rejected 17.0 percent of real speech (about one in six), where the equal error rates above use a cutoff tuned on each test set.

### Where this comes from

The paper is 'AASIST4: A Large-Scale Study of Speech Deepfake Detection across Foundation Models, Data and Benchmarks' by Kirill Borodin, Maxim Maslov, Vasilii Kudryavtsev, German Berezin, Ksenia Lysikova, Nikita Vasiliev, Ivan Viakhirev and Grach Mkrtchian, from lab260 and BitmanagerAI, December 2026. The code is at github.com/lab260ai/AASIST4, with the model on Hugging Face. What is still open: the detector decides on whole clips only, so partly faked speech, singing, replayed audio and live streaming were not tested; filtered, stitched-together and commercial voices remain its weak spots; and a single cutoff does not balance the two kinds of mistake across different sources, so the authors advise tuning it on local data and never using the score alone to judge a person.
