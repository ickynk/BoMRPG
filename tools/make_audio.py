"""Makes PLACEHOLDER music and sound effects so the game has something to play.

Run from the repo folder:  python3 tools/make_audio.py
(It only makes files that are missing. Add --force to rebuild every placeholder.)
Needs: numpy (pip install numpy) and ffmpeg (https://ffmpeg.org) on your PATH.

It writes OGG files into assets/audio/music/ and assets/audio/sfx/, using the names
listed in data/audio.json. Running it again OVERWRITES those files, so don't run it
after you've added your own sounds (or move yours somewhere safe first).
"""
import json
import os
import sys
import subprocess
import tempfile
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RATE = 44100


def note(n):
    """MIDI note number to frequency."""
    return 440.0 * 2 ** ((n - 69) / 12)


def env(length, attack=0.01, release=0.2):
    n = int(length * RATE)
    e = np.ones(n)
    a, r = int(attack * RATE), int(release * RATE)
    if a: e[:a] = np.linspace(0, 1, a)
    if r: e[-r:] *= np.linspace(1, 0, r)
    return e


def tone(freq, length, kind="sine", attack=0.01, release=0.2, vol=0.5):
    t = np.arange(int(length * RATE)) / RATE
    if kind == "sine":
        w = np.sin(2 * np.pi * freq * t)
    elif kind == "tri":
        w = 2 * np.abs(2 * ((freq * t) % 1) - 1) - 1
    elif kind == "square":
        w = np.sign(np.sin(2 * np.pi * freq * t)) * 0.5
    else:  # noise
        w = np.random.default_rng(1).uniform(-1, 1, len(t))
    return w * env(length, attack, release) * vol


def mix(total, parts):
    out = np.zeros(int(total * RATE))
    for start, sig in parts:
        i = int(start * RATE)
        j = min(len(out), i + len(sig))
        out[i:j] += sig[: j - i]
    return out


def sweep(f0, f1, length, vol=0.4, kind="sine"):
    t = np.arange(int(length * RATE)) / RATE
    f = np.linspace(f0, f1, len(t))
    phase = 2 * np.pi * np.cumsum(f) / RATE
    w = np.sin(phase) if kind == "sine" else np.sign(np.sin(phase)) * 0.5
    return w * env(length, 0.005, length * 0.6) * vol


# ---------- music: soft looping arpeggios, one mood per track ----------
def music(chords, bpm, bars_per_chord=1, kind="tri", vol=0.18, pad=0.08):
    beat = 60 / bpm
    parts, t = [], 0.0
    for root, quality in chords:
        third = 3 if quality == "m" else 4
        tones = [root, root + third, root + 7, root + 12]
        for _ in range(bars_per_chord):
            for i in range(8):  # eighth notes
                parts.append((t + i * beat / 2, tone(note(tones[[0, 1, 2, 3, 2, 1, 2, 3][i]]), beat * 0.9, kind, 0.01, beat * 0.6, vol)))
            for n in (root - 12, root + third - 12 + 12, root + 7):  # soft pad
                parts.append((t, tone(note(n), beat * 4, "sine", 0.3, 0.5, pad)))
            t += beat * 4
    return mix(t, parts)


MUSIC = {
    "title":      lambda: music([(57, "m"), (53, ""), (55, ""), (52, "m")], 72),
    "home":       lambda: music([(60, ""), (65, ""), (57, "m"), (67, "")], 84),
    "city":       lambda: music([(62, "m"), (60, ""), (58, ""), (57, "")], 100, kind="square", vol=0.08),
    "sacred":     lambda: music([(60, ""), (65, ""), (60, ""), (67, "")], 56, kind="sine", vol=0.14, pad=0.12),
    "wilderness": lambda: music([(52, "m"), (50, ""), (48, ""), (47, "")], 92),
    "battle":     lambda: music([(57, "m"), (57, "m"), (53, ""), (55, "")], 150, kind="square", vol=0.09),
    "camp":       lambda: music([(55, ""), (60, ""), (62, ""), (55, "")], 76, kind="sine", vol=0.16),
    "temptation": lambda: music([(50, "m"), (49, ""), (50, "m"), (46, "")], 60, kind="sine", vol=0.12, pad=0.12),
    "victory":    lambda: mix(2.6, [(i * 0.16, tone(note(n), 0.5 if i < 5 else 1.4, "square", 0.01, 0.3, 0.18))
                                    for i, n in enumerate([60, 64, 67, 72, 67, 72])]),
}

# ---------- sound effects ----------
SFX = {
    "cursor":     lambda: tone(880, 0.05, "square", 0.002, 0.04, 0.25),
    "confirm":    lambda: mix(0.16, [(0, tone(880, 0.07, "square", 0.002, 0.05, 0.25)), (0.06, tone(1320, 0.09, "square", 0.002, 0.07, 0.25))]),
    "cancel":     lambda: mix(0.16, [(0, tone(660, 0.07, "square", 0.002, 0.05, 0.25)), (0.06, tone(440, 0.09, "square", 0.002, 0.07, 0.25))]),
    "text_next":  lambda: tone(1200, 0.04, "sine", 0.002, 0.03, 0.3),
    "door":       lambda: mix(0.35, [(0, tone(0, 0.3, "noise", 0.01, 0.25, 0.25)), (0.0, sweep(220, 110, 0.3, 0.3))]),
    "journal":    lambda: mix(1.2, [(i * 0.12, tone(f, 0.9, "sine", 0.01, 0.8, 0.3)) for i, f in enumerate([660, 880, 1320])]),
    "item":       lambda: mix(0.4, [(0, tone(988, 0.12, "tri", 0.005, 0.1, 0.4)), (0.1, tone(1319, 0.25, "tri", 0.005, 0.2, 0.4))]),
    "save":       lambda: mix(0.6, [(i * 0.1, tone(f, 0.3, "sine", 0.01, 0.25, 0.3)) for i, f in enumerate([523, 659, 784])]),
    "heal":       lambda: mix(0.9, [(i * 0.08, tone(f, 0.5, "sine", 0.01, 0.4, 0.25)) for i, f in enumerate([784, 988, 1175, 1568])]),
    "encounter":  lambda: sweep(200, 1200, 0.45, 0.35, "square"),
    "attack":     lambda: tone(0, 0.15, "noise", 0.005, 0.12, 0.3),
    "hit":        lambda: mix(0.2, [(0, tone(0, 0.12, "noise", 0.001, 0.1, 0.5)), (0, sweep(160, 60, 0.15, 0.5))]),
    "enemy_down": lambda: sweep(600, 80, 0.5, 0.35, "square"),
    "party_down": lambda: sweep(300, 60, 0.7, 0.35),
    "skill":      lambda: sweep(400, 1600, 0.35, 0.3),
    "defend":     lambda: mix(0.3, [(0, tone(330, 0.25, "tri", 0.005, 0.2, 0.4)), (0, tone(495, 0.25, "tri", 0.005, 0.2, 0.3))]),
    "murmur":     lambda: mix(1.0, [(0, tone(110, 0.9, "tri", 0.1, 0.5, 0.35)), (0, tone(116.5, 0.9, "tri", 0.1, 0.5, 0.3))]),
    "level_up":   lambda: mix(0.9, [(i * 0.09, tone(f, 0.35, "square", 0.005, 0.25, 0.2)) for i, f in enumerate([523, 659, 784, 1047, 1319])]),
    "pillar":     lambda: mix(2.5, [(0, tone(0, 2.4, "noise", 0.6, 1.2, 0.12)), (0, tone(98, 2.4, "sine", 0.6, 1.2, 0.35)), (0.2, tone(147, 2.2, "sine", 0.6, 1.2, 0.25))]),
    "whisper":    lambda: mix(1.2, [(0, tone(0, 1.1, "noise", 0.3, 0.7, 0.18)), (0, sweep(140, 90, 1.1, 0.25))]),
    "dart":       lambda: mix(0.35, [(0, sweep(1400, 500, 0.3, 0.2, "square")), (0, tone(0, 0.3, "noise", 0.01, 0.25, 0.12))]),
    "impact":     lambda: mix(0.9, [(0, tone(0, 0.25, "noise", 0.002, 0.2, 0.45)), (0, sweep(110, 40, 0.8, 0.6))]),
    "vision":     lambda: mix(3.0, [(i * 0.25, tone(f, 2.5, "sine", 0.5, 1.5, 0.15)) for i, f in enumerate([523, 659, 784, 1047, 1319])]),
}


def write_ogg(sig, path):
    sig = np.clip(sig, -1, 1)
    pcm = (sig * 32767).astype(np.int16)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        tmp = f.name
    with wave.open(tmp, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(pcm.tobytes())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp, "-c:a", "libvorbis", "-q:a", "4", path], check=True)
    os.remove(tmp)


if __name__ == "__main__":
    manifest = json.load(open(os.path.join(ROOT, "data/audio.json")))
    for kind, table in (("music", MUSIC), ("sfx", SFX)):
        for id_, entry in manifest[kind].items():
            if id_.startswith("_"):
                continue
            if id_ not in table:
                print(f"(no placeholder recipe for {kind} '{id_}', skipped)")
                continue
            path = os.path.join(ROOT, entry["file"] + ".ogg")
            # Never overwrite a file that is already there (it may be your real music).
            # Run with --force to rebuild every placeholder.
            if os.path.exists(path) and "--force" not in sys.argv:
                continue
            os.makedirs(os.path.dirname(path), exist_ok=True)
            write_ogg(table[id_](), path)
            print("wrote", os.path.relpath(path, ROOT))
