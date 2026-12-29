# Workout music

Free songs for the background of a workout (`MU_SONGS` in `index.html`). Every song is **CC0 1.0** (public domain dedication, https://creativecommons.org/publicdomain/zero/1.0/): free to use, change and share, also in a paid app, and no credit is needed. Each song's own page was checked on 2026-12-29: licence CC0 1.0 Universal, "Instrumental: Yes", "AI generated? No".

| File | Song | Artist | Page |
|---|---|---|---|
| everyone-is-so-alive.mp3 | Everyone is so alive | Loyalty Freak Music | https://freemusicarchive.org/music/Loyalty_Freak_Music/ROBOT_DANCE_/Loyalty_Freak_Music_-_ROBOT_DANCE__-_01_Everyone_is_so_alive/ |
| high-technologic-beat-explosion.mp3 | High Technologic Beat Explosion | Loyalty Freak Music | https://freemusicarchive.org/music/Loyalty_Freak_Music/ROBOT_DANCE_/Loyalty_Freak_Music_-_ROBOT_DANCE__-_02_High_Technologic_Beat_Explosion/ |
| after-party.mp3 | After Party | Loyalty Freak Music | https://freemusicarchive.org/music/Loyalty_Freak_Music/ROBOT_DANCE_/Loyalty_Freak_Music_-_ROBOT_DANCE__-_03_After_Party/ |
| it-feels-good-to-be-alive-too.mp3 | It feels good to be alive too | Loyalty Freak Music | https://freemusicarchive.org/music/Loyalty_Freak_Music/ROBOT_DANCE_/Loyalty_Freak_Music_-_ROBOT_DANCE__-_04_It_feels_good_to_be_alive_too/ |
| make-funk.mp3 | Make Funk | HoliznaCC0 | https://freemusicarchive.org/music/holiznacc0/bassic/make-funk/ |

## Adding a song

1. Only CC0 songs, checked on the song's own page (an album can mix licences). Songs with "NC" (non-commercial) can't be used: Novamo is planned to have a paid plan. No singing with words nobody has listened to.
2. Cut the silence, set the loudness to -16 LUFS, mono, 96 kbps, no tags:
   `ffmpeg -i in.mp3 -map 0:a -map_metadata -1 -af "silenceremove=start_periods=1:start_threshold=-38dB,areverse,silenceremove=start_periods=1:start_threshold=-38dB,areverse,loudnorm=I=-16:TP=-1.5" -ac 1 -ar 44100 -b:a 96k music/name.mp3`
3. Add the line to `MU_SONGS` and to the table above. Test: `node tools/teentest/music.js .`
