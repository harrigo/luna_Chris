# Loudness map of a musicmap.js render, as a phone speaker plays it (350 Hz high-pass): one line per second with
# the section that was playing, plus a summary per section and the quiet dips (>= DIP dB under the track's median).
#   python3 tools/test/musicmap.py OUT.wav [DIP=6]
import sys, json, subprocess, numpy as np
wav = sys.argv[1]; DIP = float(sys.argv[2]) if len(sys.argv) > 2 else 6
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', wav, '-af', 'highpass=f=350:poles=2,highpass=f=350:poles=2', '-f', 'f32le', '-ac', '1', '-ar', '44100', '-'], capture_output=True).stdout
x = np.frombuffer(raw, np.float32); SR = 44100; W = SR // 2
tl = json.load(open(wav[:-4] + '.tl.json'))
db = [20 * np.log10(np.sqrt(np.mean(x[i:i + W] ** 2)) + 1e-9) for i in range(0, len(x) - W, W)]
def at(t):
    best = tl[0]
    for r in tl:
        if r[0] <= t: best = r
    return best
med = float(np.median(db[4:])) if len(db) > 8 else float(np.median(db))
secs = {}
for i, d in enumerate(db):
    r = at(i * 0.5 + 0.25); k = r[1] + ('-nolead' if r[2] else '')
    secs.setdefault(k, []).append(d)
print(f'median {med:.1f} dB  overall {20*np.log10(np.sqrt(np.mean(x**2))+1e-9):.1f} dB')
for k, v in secs.items(): print(f'  section {k:10s} {np.median(v):6.1f} dB  (min {min(v):6.1f}, {len(v)/2:.0f}s)')
dips = [(i * 0.5, d) for i, d in enumerate(db) if i > 2 and d < med - DIP]
print('dips:', ' '.join(f'{t:.1f}s:{d - med:+.0f}({at(t)[1]}{"/nolead" if at(t)[2] else ""})' for t, d in dips[:40]))
