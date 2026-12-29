# Workout music

Free songs for the background of a workout (`MU_SONGS` in `index.html`). Every song is **CC0 1.0** (public domain dedication, https://creativecommons.org/publicdomain/zero/1.0/): free to use, change and share, also in a paid app, and no credit is needed. Each song's own page was checked on 2026-12-29: licence CC0 1.0 Universal, "Instrumental: Yes", "AI generated? No".

The mood decides when a song plays (`muMood()`): strong, fast, dance or calm (stretching, balance and every cool-down).

| Mood | File | Song | Artist | Page |
|---|---|---|---|---|
| strong | pantheon.mp3 | Pantheon | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/phonk-aura-farming/pantheon/ |
| strong | phonk-ish.mp3 | Phonk ish | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/phonk-aura-farming/phonk-ish/ |
| strong | jams.mp3 | Jams | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/rock-montage/jams/ |
| strong | punk.mp3 | Punk | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/rock-montage/punk/ |
| fast | 50-over-the-speed-limit.mp3 | 50 Over The Speed Limit | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/power-pop/50-over-the-speed-limit/ |
| fast | mercury.mp3 | Mercury | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/interstellar-pop-songs/mercury-1/ |
| fast | mars.mp3 | Mars | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/interstellar-pop-songs/mars-4/ |
| fast | high-technologic-beat-explosion.mp3 | High Technologic Beat Explosion | Loyalty Freak Music | https://freemusicarchive.org/music/Loyalty_Freak_Music/ROBOT_DANCE_/Loyalty_Freak_Music_-_ROBOT_DANCE__-_02_High_Technologic_Beat_Explosion/ |
| dance | happy-dance.mp3 | Happy Dance | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/power-pop/happy-dance-2/ |
| dance | funky-pop.mp3 | Funky Pop | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/power-pop/funky-pop/ |
| dance | everything-is-groovy.mp3 | Everything is groovy (How to move your body) | Komiku | https://freemusicarchive.org/music/Komiku/Helice_Awesome_Dance_Adventure_/everything-is-groovy-how-to-move-your-body/ |
| dance | make-funk.mp3 | Make Funk | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/bassic/make-funk/ |
| calm | roof-tops.mp3 | Roof Tops | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/summer-air-lo-fi/roof-tops/ |
| calm | the-last-long-day.mp3 | The Last Long Day | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/summer-air-lo-fi/the-last-long-day/ |
| calm | august-never-lasts.mp3 | August Never Lasts | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/summer-air-lo-fi/august-never-lasts/ |
| calm | faded-in-the-sunlight.mp3 | Faded in the Sunlight | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/summer-air-lo-fi/faded-in-the-sunlight/ |

## Adding a song

1. Only CC0 songs, checked on the song's own page (an album can mix licences). Songs with "NC" (non-commercial) can't be used: Novamo is planned to have a paid plan. No singing with words nobody has listened to.
2. Cut the silence, set the loudness to -16 LUFS, mono, 96 kbps, no tags:
   `ffmpeg -i in.mp3 -map 0:a -map_metadata -1 -af "silenceremove=start_periods=1:start_threshold=-38dB,areverse,silenceremove=start_periods=1:start_threshold=-38dB,areverse,loudnorm=I=-16:TP=-1.5" -ac 1 -ar 44100 -b:a 96k music/name.mp3`
3. Add the line to `MU_SONGS` and to the table above. Test: `node tools/teentest/music.js .`
