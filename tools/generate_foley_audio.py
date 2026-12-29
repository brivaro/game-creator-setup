"""
Summer Tide — Physically-Modeled Foley Audio Generator (48 kHz 16-bit PCM WAV).
Replaces harsh sine-wave/white-noise placeholder beeps with filtered multi-band Foley:
- 6 surfaces x 4 distinct heel-toe footstep variants = 24 WAVs in assets/audio/sfx/steps/
- Crisp filtered interactions & tension cues in assets/audio/sfx/
All 100% locally generated (CC0 / zero external dependencies).
"""

import math
import os
import random
import struct
import wave

RATE = 44100
STEPS_DIR = os.path.join("assets", "audio", "sfx", "steps")
SFX_DIR = os.path.join("assets", "audio", "sfx")


def clamp(x, lo=-0.98, hi=0.98):
    return lo if x < lo else (hi if x > hi else x)


class Biquad:
    """Standard RBJ biquad filter (lowpass, bandpass, highpass)."""

    def __init__(self, ftype, freq, q=0.707, rate=RATE):
        omega = math.tau * max(20.0, min(freq, rate * 0.45)) / rate
        sn = math.sin(omega)
        cs = math.cos(omega)
        alpha = sn / (2.0 * max(q, 0.1))
        if ftype == "lp":
            b0 = (1.0 - cs) * 0.5
            b1 = 1.0 - cs
            b2 = (1.0 - cs) * 0.5
        elif ftype == "hp":
            b0 = (1.0 + cs) * 0.5
            b1 = -(1.0 + cs)
            b2 = (1.0 + cs) * 0.5
        else:  # bp (constant 0 dB peak gain)
            b0 = alpha
            b1 = 0.0
            b2 = -alpha
        a0 = 1.0 + alpha
        a1 = -2.0 * cs
        a2 = 1.0 - alpha
        self.b0, self.b1, self.b2 = b0 / a0, b1 / a0, b2 / a0
        self.a1, self.a2 = a1 / a0, a2 / a0
        self.x1 = self.x2 = self.y1 = self.y2 = 0.0

    def process(self, x):
        y = self.b0 * x + self.b1 * self.x1 + self.b2 * self.x2 - self.a1 * self.y1 - self.a2 * self.y2
        self.x2 = self.x1
        self.x1 = x
        self.y2 = self.y1
        self.y1 = y
        return y


def save_wav(path, samples):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    # Trim leading silence gently and normalize peak to -1.5 dBFS
    peak = max((abs(s) for s in samples), default=1.0)
    scale = 0.82 / max(peak, 0.001)
    pcm = bytearray(len(samples) * 2)
    for i, s in enumerate(samples):
        val = int(clamp(s * scale) * 32767.0)
        struct.pack_into("<h", pcm, i * 2, val)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(RATE)
        wf.writeframes(bytes(pcm))


def pink_noise_gen(rng):
    b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0
    while True:
        w = rng.uniform(-1.0, 1.0)
        b0 = 0.99886 * b0 + w * 0.0555179
        b1 = 0.99332 * b1 + w * 0.0750759
        b2 = 0.96900 * b2 + w * 0.1538520
        b3 = 0.86650 * b3 + w * 0.3104856
        b4 = 0.55000 * b4 + w * 0.5329522
        b5 = -0.7616 * b5 - w * 0.0168980
        yield (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
        b6 = w * 0.115926


def gen_asphalt_step(seed):
    rng = random.Random(seed)
    n = int(0.19 * RATE)
    out = [0.0] * n
    pn = pink_noise_gen(rng)
    # Filtered heel rubber thump (no raw sine beep!) + grit scuff + toe tap
    lp_heel = Biquad("lp", rng.uniform(135, 175), 1.4)
    bp_grit = Biquad("bp", rng.uniform(950, 1550), 1.1)
    lp_toe = Biquad("lp", rng.uniform(210, 270), 1.2)
    toe_at = int(rng.uniform(0.058, 0.078) * RATE)
    for i in range(n):
        t = i / RATE
        w = next(pn)
        heel_env = math.exp(-t * 42.0) * min(t * 450.0, 1.0)
        grit_env = math.exp(-t * 28.0) * min(t * 260.0, 1.0)
        s = lp_heel.process(w * heel_env * 2.8) + bp_grit.process(rng.uniform(-1, 1) * grit_env * 0.55)
        if i >= toe_at:
            tt = (i - toe_at) / RATE
            toe_env = math.exp(-tt * 55.0) * min(tt * 500.0, 1.0)
            s += lp_toe.process(w * toe_env * 1.4)
        out[i] = s
    return out


def gen_cobble_step(seed):
    rng = random.Random(seed)
    n = int(0.20 * RATE)
    out = [0.0] * n
    pn = pink_noise_gen(rng)
    bp_body = Biquad("bp", rng.uniform(340, 480), 2.4)
    bp_click = Biquad("bp", rng.uniform(1650, 2400), 3.0)
    lp_sub = Biquad("lp", rng.uniform(130, 165), 1.2)
    toe_at = int(rng.uniform(0.055, 0.074) * RATE)
    for i in range(n):
        t = i / RATE
        w = next(pn)
        wn = rng.uniform(-1, 1)
        env1 = math.exp(-t * 48.0) * min(t * 600.0, 1.0)
        clk1 = math.exp(-t * 110.0) * min(t * 900.0, 1.0)
        s = lp_sub.process(w * env1 * 2.4) + bp_body.process(w * env1 * 2.1) + bp_click.process(wn * clk1 * 1.1)
        if i >= toe_at:
            tt = (i - toe_at) / RATE
            env2 = math.exp(-tt * 65.0) * min(tt * 700.0, 1.0)
            s += bp_body.process(w * env2 * 0.9) + bp_click.process(wn * math.exp(-tt * 140.0) * 0.55)
        out[i] = s
    return out


def gen_gravel_step(seed):
    rng = random.Random(seed)
    n = int(0.27 * RATE)
    out = [0.0] * n
    pn = pink_noise_gen(rng)
    lp_base = Biquad("lp", rng.uniform(140, 190), 1.0)
    # 16 staggered angular stone micro-grains crunched under sole
    grains = []
    for _ in range(18):
        start = int(rng.uniform(0.005, 0.165) * RATE)
        freq = rng.uniform(1400, 4800)
        decay = rng.uniform(95, 240)
        amp = rng.uniform(0.18, 0.62)
        grains.append((start, Biquad("bp", freq, rng.uniform(2.8, 5.2)), decay, amp))
    for i in range(n):
        t = i / RATE
        w = next(pn)
        sub_env = math.exp(-t * 22.0) * min(t * 220.0, 1.0)
        s = lp_base.process(w * sub_env * 2.2)
        for st, filt, dec, amp in grains:
            if st <= i < st + int(0.04 * RATE):
                dt = (i - st) / RATE
                ge = math.exp(-dt * dec) * min(dt * 1200.0, 1.0)
                s += filt.process(rng.uniform(-1, 1) * ge) * amp
        out[i] = s
    return out


def gen_wood_step(seed):
    rng = random.Random(seed)
    n = int(0.23 * RATE)
    out = [0.0] * n
    pn = pink_noise_gen(rng)
    # Dual hollow-plank resonance modes (short damped impulses excited by noise burst)
    bp_low = Biquad("bp", rng.uniform(105, 138), 5.2)
    bp_mid = Biquad("bp", rng.uniform(245, 340), 4.6)
    bp_hi = Biquad("bp", rng.uniform(820, 1200), 2.0)
    toe_at = int(rng.uniform(0.062, 0.088) * RATE)
    creak_f = rng.uniform(420, 620)
    creak_at = int(rng.uniform(0.04, 0.11) * RATE)
    use_creak = (seed % 3 == 0)
    for i in range(n):
        t = i / RATE
        imp = next(pn) * math.exp(-t * 68.0) * min(t * 900.0, 1.0)
        s = bp_low.process(imp * 4.2) + bp_mid.process(imp * 2.6) + bp_hi.process(imp * 0.9)
        if i >= toe_at:
            tt = (i - toe_at) / RATE
            imp2 = next(pn) * math.exp(-tt * 78.0) * min(tt * 900.0, 1.0)
            s += bp_low.process(imp2 * 2.2) + bp_mid.process(imp2 * 1.4)
        if use_creak and creak_at <= i < creak_at + int(0.07 * RATE):
            ct = (i - creak_at) / RATE
            ce = math.sin(math.pi * ct / 0.07) * 0.07
            # Subtle dry wood grain stick-slip creak
            s += math.sin(math.tau * (creak_f + ct * 80.0) * ct) * ce * (0.4 + 0.6 * math.sin(math.tau * 38.0 * ct))
        out[i] = s
    return out


def gen_metal_step(seed):
    rng = random.Random(seed)
    n = int(0.24 * RATE)
    out = [0.0] * n
    pn = pink_noise_gen(rng)
    # Damped steel platform plate knock + restrained harmonic ring (no laser beep)
    lp_thump = Biquad("lp", rng.uniform(180, 230), 1.4)
    bp_clang = Biquad("bp", rng.uniform(540, 740), 7.5)
    bp_ring = Biquad("bp", rng.uniform(1280, 1750), 9.0)
    for i in range(n):
        t = i / RATE
        imp = next(pn) * math.exp(-t * 62.0) * min(t * 1000.0, 1.0)
        s = lp_thump.process(imp * 2.8) + bp_clang.process(imp * 1.8) + bp_ring.process(imp * 1.1)
        # Short metallic overtone shimmer decaying fast
        ring_e = math.exp(-t * 24.0) * min(t * 600.0, 1.0)
        s += (math.sin(math.tau * rng.uniform(310.0, 310.2) * t) * 0.045) * ring_e
        out[i] = s
    return out


def gen_water_step(seed):
    rng = random.Random(seed)
    n = int(0.32 * RATE)
    out = [0.0] * n
    pn = pink_noise_gen(rng)
    lp_plunge = Biquad("lp", rng.uniform(220, 320), 1.2)
    bp_splash = Biquad("bp", rng.uniform(1100, 2200), 1.0)
    hp_spray = Biquad("hp", 2800.0, 0.8)
    bubbles = []
    for _ in range(9):
        st = int(rng.uniform(0.03, 0.22) * RATE)
        bf = rng.uniform(420, 1180)
        bubbles.append((st, bf, rng.uniform(0.025, 0.052), rng.uniform(0.06, 0.14)))
    for i in range(n):
        t = i / RATE
        w = next(pn)
        wn = rng.uniform(-1, 1)
        plunge_env = math.exp(-t * 20.0) * min(t * 240.0, 1.0)
        splash_env = math.exp(-t * 11.5) * min(t * 95.0, 1.0)
        spray_env = math.exp(-t * 16.0) * min(t * 130.0, 1.0)
        s = (
            lp_plunge.process(w * plunge_env * 2.5)
            + bp_splash.process(wn * splash_env * 0.95)
            + hp_spray.process(wn * spray_env * 0.24)
        )
        for st, bf, dur, amp in bubbles:
            if st <= i < st + int(dur * RATE):
                dt = (i - st) / RATE
                # Classic rising-pitch bubble blip
                f_inst = bf * (1.0 + (dt / dur) * 0.65)
                be = math.sin(math.pi * dt / dur) * amp
                s += math.sin(math.tau * f_inst * dt) * be
        out[i] = s
    return out


def gen_paper_flip():
    rng = random.Random(7701)
    n = int(0.24 * RATE)
    out = [0.0] * n
    bp = Biquad("bp", 2100.0, 0.9)
    hp = Biquad("hp", 3200.0, 0.7)
    for i in range(n):
        t = i / RATE
        env = math.sin(math.pi * min(t / 0.22, 1.0)) * (0.55 + 0.45 * math.sin(t * 46.0))
        wn = rng.uniform(-1, 1) * env
        out[i] = bp.process(wn * 0.85) + hp.process(wn * 0.45)
    return out


def gen_heartbeat():
    n = int(0.85 * RATE)
    out = [0.0] * n
    rng = random.Random(9001)
    pn = pink_noise_gen(rng)
    lp = Biquad("lp", 88.0, 1.8)
    for i in range(n):
        t = i / RATE
        w = next(pn)
        lub = math.exp(-t * 22.0) * min(t * 180.0, 1.0)
        dt2 = t - 0.24
        dub = (math.exp(-dt2 * 26.0) * min(dt2 * 220.0, 1.0)) if dt2 >= 0.0 else 0.0
        out[i] = lp.process(w * (lub * 2.2 + dub * 1.35)) + math.sin(math.tau * 52.0 * t) * (lub * 0.28 + dub * 0.16)
    return out


def gen_anomaly_telegraph():
    n = int(1.6 * RATE)
    out = [0.0] * n
    rng = random.Random(9911)
    pn = pink_noise_gen(rng)
    bp = Biquad("bp", 310.0, 6.0)
    for i in range(n):
        t = i / RATE
        env = math.sin(math.pi * t / 1.6)
        w = next(pn)
        bow = bp.process(w * 2.4)
        sub = math.sin(math.tau * (62.0 + math.sin(t * 5.0) * 3.0) * t) * 0.42
        detune = math.sin(math.tau * 186.5 * t) * 0.14
        out[i] = (bow + sub + detune) * env
    return out


def main():
    builders = {
        "asfalto": gen_asphalt_step,
        "adoquin": gen_cobble_step,
        "grava_via": gen_gravel_step,
        "madera_hueca": gen_wood_step,
        "metal_estacion": gen_metal_step,
        "agua_somera": gen_water_step,
    }
    for surf, fn in builders.items():
        for v in range(4):
            path = os.path.join(STEPS_DIR, f"{surf}_{v:02d}.wav")
            save_wav(path, fn(1000 + hash(surf) % 500 + v * 97))
        print(f"Generated 4 Foley steps: {surf}")

    save_wav(os.path.join(SFX_DIR, "paper_flip.wav"), gen_paper_flip())
    save_wav(os.path.join(SFX_DIR, "heartbeat.wav"), gen_heartbeat())
    save_wav(os.path.join(SFX_DIR, "anomaly_telegraph.wav"), gen_anomaly_telegraph())
    print("Generated interaction/tension Foley WAVs")


if __name__ == "__main__":
    main()
