Bunty voice (eleven_v4): `python3 ../../../engine/voice.py bunty` generates vo/line_N.mp3;
then lines are silence-trimmed (pauses capped 0.3s), tempo >=1.04, and placed at the shot-aligned
starts [0.3,5.25,15.99,25.17,34.88,46.0,52.6] into ../voice.wav. Then `python3 assemble.py`.
