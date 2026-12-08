Audio assets directory for Dodo Dodo:

1. Continuous Rhythm Track (recommended, plays across all 19 levels 1-10 to 1-100):
   public/audio/dodo_rythm.mp3
   (Should contain only the repeated "Dodo Dodo" beat without spoken numbers.)

2. Optional Individual Spoken Number Clips (1 to 100):
   public/audio/numbers/1.mp3 ... public/audio/numbers/100.mp3
   (If omitted, the game uses browser Text-to-Speech when Spoken Numbers is enabled.)

3. Optional Level-Specific Tracks (fallback when dodo_rythm.mp3 is absent):
   public/audio/Level_1-10.mp3, Level_1-15.mp3, Level_1-20.mp3, Level_1-25.mp3 ...

If no files match, Dodo Dodo uses its built-in Web Audio API synthesized rhythm.
