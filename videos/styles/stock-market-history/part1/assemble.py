"""Join shot segments with 0.3s crossfades, add logo card, mix voice + score. Output part1.mp4"""
import json, subprocess, os
d = os.path.dirname(os.path.abspath(__file__)); S = json.load(open(f'{d}/shots.json'))
segs = [f'{d}/segs/{s}.mp4' for s, _, _ in S] + [f'{d}/segs/logo.mp4']
offs = [S[i + 1][1] for i in range(len(S) - 1)] + [S[-1][2]]
inp = sum((['-i', p] for p in segs), [])
f, prev = [], '0:v'
for i, o in enumerate(offs):
    out = f'v{i}'; f.append(f'[{prev}][{i + 1}:v]xfade=transition=fade:duration=0.3:offset={o}[{out}]'); prev = out
n = len(segs)
f.append(f'[{n}:a]volume=0.6[m];[{n + 1}:a]volume=1.5,asplit[v1][v2];[m][v2]sidechaincompress=threshold=0.04:ratio=5:attack=15:release=350[md];[md][v1]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]')
cmd = ['ffmpeg', '-y', '-loglevel', 'error', *inp, '-i', f'{d}/music.wav', '-i', f'{d}/voice.wav', '-filter_complex', ';'.join(f), '-map', f'[{prev}]', '-map', '[a]',
       '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'slow', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-movflags', '+faststart', '-t', '61.4', f'{d}/part1.mp4']
subprocess.run(cmd, check=True); print('ok', f'{d}/part1.mp4')
