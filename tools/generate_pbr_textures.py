"""
Summer Tide — Procedural Seamless PBR Texture Generator (100% local, zero external licenses).
Generates tileable 512x512 albedo, OpenGL normal, and roughness maps into assets/textures/pbr/.
Uses multi-octave periodic value noise, Voronoi/cracks, mortar joints, wood grain, and kawara ribs.
"""

import math
import os
import random
from PIL import Image

OUT_DIR = os.path.join("assets", "textures", "pbr")
SIZE = 512


def clamp01(x):
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)


def smoothstep(edge0, edge1, x):
    t = clamp01((x - edge0) / (edge1 - edge0)) if edge1 != edge0 else 0.0
    return t * t * (3.0 - 2.0 * t)


def make_grid(period, rng):
    return [[rng.random() for _ in range(period)] for _ in range(period)]


def sample_periodic(grid, u, v):
    p = len(grid)
    x = (u % 1.0) * p
    y = (v % 1.0) * p
    x0 = int(x) % p
    y0 = int(y) % p
    x1 = (x0 + 1) % p
    y1 = (y0 + 1) % p
    fx = x - int(x)
    fy = y - int(y)
    sx = fx * fx * (3.0 - 2.0 * fx)
    sy = fy * fy * (3.0 - 2.0 * fy)
    a = grid[y0][x0]
    b = grid[y0][x1]
    c = grid[y1][x0]
    d = grid[y1][x1]
    return (a * (1.0 - sx) + b * sx) * (1.0 - sy) + (c * (1.0 - sx) + d * sx) * sy


def make_fbm_field(size, base_period, octaves, seed, lacunarity=2, gain=0.5):
    rng = random.Random(seed)
    grids = []
    amps = []
    amp = 1.0
    period = base_period
    total = 0.0
    for _ in range(octaves):
        grids.append(make_grid(period, rng))
        amps.append(amp)
        total += amp
        period *= lacunarity
        amp *= gain
    field = [0.0] * (size * size)
    inv = 1.0 / size
    for y in range(size):
        v = y * inv
        row = y * size
        for x in range(size):
            u = x * inv
            val = 0.0
            for g, a in zip(grids, amps):
                val += sample_periodic(g, u, v) * a
            field[row + x] = val / total
    return field


def height_to_normal(height, size, strength=2.6):
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        ym = ((y - 1) % size) * size
        yp = ((y + 1) % size) * size
        row = y * size
        for x in range(size):
            xm = (x - 1) % size
            xp = (x + 1) % size
            dx = (height[row + xp] - height[row + xm]) * strength
            dy = (height[yp + x] - height[ym + x]) * strength
            nx = -dx
            ny = -dy
            nz = 1.0
            ln = math.sqrt(nx * nx + ny * ny + nz * nz)
            px[x, y] = (
                int(clamp01((nx / ln) * 0.5 + 0.5) * 255),
                int(clamp01((ny / ln) * 0.5 + 0.5) * 255),
                int(clamp01((nz / ln) * 0.5 + 0.5) * 255),
            )
    return img


def save_set(name, albedo_rgb, height, rough, normal_strength=2.8):
    os.makedirs(OUT_DIR, exist_ok=True)
    a_img = Image.new("RGB", (SIZE, SIZE))
    r_img = Image.new("L", (SIZE, SIZE))
    a_px = a_img.load()
    r_px = r_img.load()
    for y in range(SIZE):
        row = y * SIZE
        for x in range(SIZE):
            c = albedo_rgb[row + x]
            a_px[x, y] = (
                int(clamp01(c[0]) * 255),
                int(clamp01(c[1]) * 255),
                int(clamp01(c[2]) * 255),
            )
            r_px[x, y] = int(clamp01(rough[row + x]) * 255)
    a_img.save(os.path.join(OUT_DIR, f"{name}_albedo.png"))
    r_img.save(os.path.join(OUT_DIR, f"{name}_rough.png"))
    height_to_normal(height, SIZE, normal_strength).save(
        os.path.join(OUT_DIR, f"{name}_normal.png")
    )
    print(f"Generated PBR set: {name}")


def gen_asphalt(wet=False):
    f_macro = make_fbm_field(SIZE, 4, 4, 101 if not wet else 102)
    f_fine = make_fbm_field(SIZE, 32, 3, 203 if not wet else 204)
    f_crack = make_fbm_field(SIZE, 6, 4, 305)
    alb, h, r = [], [], []
    for i in range(SIZE * SIZE):
        m = f_macro[i]
        fn = f_fine[i]
        crack = 1.0 - smoothstep(0.0, 0.032, abs(f_crack[i] - 0.50))
        base = 0.25 + m * 0.14 + (fn - 0.5) * 0.12 - crack * 0.14
        if wet:
            puddle = smoothstep(0.50, 0.66, m)
            dark = 1.0 - puddle * 0.42
            alb.append((base * 0.88 * dark, base * 0.92 * dark, base * 1.02 * dark))
            h.append(clamp01(0.5 + (fn - 0.5) * 0.30 * (1.0 - puddle * 0.85) - crack * 0.42))
            r.append(clamp01((0.76 + (fn - 0.5) * 0.14) * (1.0 - puddle) + 0.11 * puddle))
        else:
            alb.append((base * 0.96, base * 0.98, base * 1.04))
            h.append(clamp01(0.5 + (fn - 0.5) * 0.36 + (m - 0.5) * 0.18 - crack * 0.40))
            r.append(clamp01(0.78 + (m - 0.5) * 0.18 + (fn - 0.5) * 0.12))
    save_set("wet_asphalt" if wet else "asphalt", alb, h, r, 3.2 if not wet else 2.2)


def gen_cobble():
    f_var = make_fbm_field(SIZE, 8, 4, 410)
    f_moss = make_fbm_field(SIZE, 6, 3, 411)
    f_micro = make_fbm_field(SIZE, 32, 2, 412)
    alb, h, r = [], [], []
    rows = 8
    cols = 4
    inv = 1.0 / SIZE
    for y in range(SIZE):
        v = y * inv
        row_idx = int(v * rows)
        rv = (v * rows) % 1.0
        offset = 0.5 if (row_idx % 2 == 1) else 0.0
        for x in range(SIZE):
            idx = y * SIZE + x
            u = x * inv
            cu = ((u * cols) + offset) % 1.0
            col_idx = int((u * cols) + offset) % cols
            # Organic stone wobble
            wob = (f_var[idx] - 0.5) * 0.08
            ex = min(cu, 1.0 - cu) + wob * 0.4
            ey = min(rv, 1.0 - rv) + wob * 0.5
            edge = min(ex, ey * 1.45)
            stone_mask = smoothstep(0.032, 0.095, edge)
            tile_seed = ((row_idx * 73 + col_idx * 31) % 19) / 19.0
            shade = 0.34 + tile_seed * 0.14 + (f_micro[idx] - 0.5) * 0.10 + (f_var[idx] - 0.5) * 0.08
            # Warm grey flagstone with subtle mossy crevices
            moss = clamp01((1.0 - stone_mask) * smoothstep(0.36, 0.72, f_moss[idx]))
            stone_c = (shade * 1.03, shade * 1.00, shade * 0.94)
            grout_c = (0.14 + f_micro[idx] * 0.08, 0.15 + f_micro[idx] * 0.08, 0.13 + f_micro[idx] * 0.06)
            moss_c = (0.16, 0.27, 0.12)
            cr = grout_c[0] * (1.0 - stone_mask) + stone_c[0] * stone_mask
            cg = grout_c[1] * (1.0 - stone_mask) + stone_c[1] * stone_mask
            cb = grout_c[2] * (1.0 - stone_mask) + stone_c[2] * stone_mask
            cr = cr * (1.0 - moss * 0.78) + moss_c[0] * moss * 0.78
            cg = cg * (1.0 - moss * 0.78) + moss_c[1] * moss * 0.78
            cb = cb * (1.0 - moss * 0.78) + moss_c[2] * moss * 0.78
            alb.append((cr, cg, cb))
            h.append(clamp01(0.18 + stone_mask * (0.62 + (f_micro[idx] - 0.5) * 0.16)))
            r.append(clamp01(0.88 - stone_mask * 0.22 + (f_var[idx] - 0.5) * 0.14 + moss * 0.18))
    save_set("cobble", alb, h, r, 5.2)


def gen_gravel():
    rng = random.Random(501)
    f_base = make_fbm_field(SIZE, 8, 3, 502)
    f_micro = make_fbm_field(SIZE, 32, 2, 503)
    # Scatter periodic Voronoi pebble centers
    n_pts = 48
    pts = [(rng.random(), rng.random(), 0.78 + rng.random() * 0.36) for _ in range(n_pts)]
    # Bucket grid? 48 pts with coarse fast cell? Use 32x32? Better: pure math 16x16 jittered grid!
    g_n = 16
    cells = [[(rng.random(), rng.random(), 0.72 + rng.random() * 0.42) for _ in range(g_n)] for _ in range(g_n)]
    alb, h, r = [], [], []
    inv = 1.0 / SIZE
    for y in range(SIZE):
        v = y * inv
        cy = int(v * g_n)
        for x in range(SIZE):
            idx = y * SIZE + x
            u = x * inv
            cx = int(u * g_n)
            d1 = 9.0
            d2 = 9.0
            tone = 0.5
            for oy in (-1, 0, 1):
                ny = (cy + oy) % g_n
                for ox in (-1, 0, 1):
                    nx = (cx + ox) % g_n
                    px, py, pt = cells[ny][nx]
                    wx = (cx + ox + px) / g_n
                    wy = (cy + oy + py) / g_n
                    dx = u - wx
                    dy = v - wy
                    d = dx * dx + dy * dy
                    if d < d1:
                        d2 = d1
                        d1 = d
                        tone = pt
                    elif d < d2:
                        d2 = d
            dd = math.sqrt(d2) - math.sqrt(d1)
            peb = smoothstep(0.0, 0.022, dd)
            base = 0.25 + f_base[idx] * 0.14
            sh = base * 0.65 + (0.34 * tone + (f_micro[idx] - 0.5) * 0.10) * peb
            alb.append((sh * 1.06, sh * 1.00, sh * 0.91))
            h.append(clamp01(0.15 + peb * (0.68 + (f_micro[idx] - 0.5) * 0.18)))
            r.append(clamp01(0.92 - peb * 0.10 + (f_micro[idx] - 0.5) * 0.08))
    save_set("gravel", alb, h, r, 5.8)


def gen_wood(name, base_rgb, dark_var=0.22, planks=8, seed=601):
    f_grain = make_fbm_field(SIZE, 8, 4, seed)
    f_fine = make_fbm_field(SIZE, 32, 3, seed + 1)
    alb, h, r = [], [], []
    inv = 1.0 / SIZE
    for y in range(SIZE):
        v = y * inv
        for x in range(SIZE):
            idx = y * SIZE + x
            u = x * inv
            pu = (u * planks) % 1.0
            pidx = int(u * planks)
            seam = smoothstep(0.0, 0.036, min(pu, 1.0 - pu))
            warp = math.sin((v * 2.0 + pidx * 0.37) * math.tau + f_grain[idx] * 4.5) * 0.5 + 0.5
            grain = math.sin((pu * 9.0 + f_grain[idx] * 2.2) * math.tau) * 0.5 + 0.5
            p_tint = 0.86 + ((pidx * 37) % 11) / 11.0 * 0.24
            shade = p_tint * (1.0 - dark_var * 0.5 + (grain * 0.65 + warp * 0.35) * dark_var)
            shade *= (0.52 + 0.48 * seam)
            fn = (f_fine[idx] - 0.5) * 0.07
            alb.append((base_rgb[0] * shade + fn, base_rgb[1] * shade + fn * 0.8, base_rgb[2] * shade + fn * 0.6))
            h.append(clamp01(0.24 + seam * (0.52 + grain * 0.16 + (f_fine[idx] - 0.5) * 0.10)))
            r.append(clamp01(0.68 + (1.0 - grain) * 0.16 + (1.0 - seam) * 0.18))
    save_set(name, alb, h, r, 3.6)


def gen_stucco():
    f_macro = make_fbm_field(SIZE, 4, 4, 701)
    f_fine = make_fbm_field(SIZE, 32, 3, 702)
    alb, h, r = [], [], []
    inv = 1.0 / SIZE
    for y in range(SIZE):
        v = y * inv
        damp = smoothstep(0.72, 1.0, v) * 0.14
        for x in range(SIZE):
            idx = y * SIZE + x
            s = 0.78 + (f_macro[idx] - 0.5) * 0.14 + (f_fine[idx] - 0.5) * 0.08 - damp
            alb.append((s * 1.02, s * 0.99, s * 0.92 - damp * 0.08))
            h.append(clamp01(0.5 + (f_macro[idx] - 0.5) * 0.22 + (f_fine[idx] - 0.5) * 0.28))
            r.append(clamp01(0.86 + (f_fine[idx] - 0.5) * 0.10))
    save_set("stucco", alb, h, r, 2.0)


def gen_metal():
    f_brush = make_fbm_field(SIZE, 8, 3, 801)
    f_wear = make_fbm_field(SIZE, 4, 4, 802)
    alb, h, r = [], [], []
    inv = 1.0 / SIZE
    for y in range(SIZE):
        v = y * inv
        for x in range(SIZE):
            idx = y * SIZE + x
            u = x * inv
            streak = math.sin((u * 128.0 + f_brush[idx] * 2.0) * math.tau) * 0.025
            base = 0.56 + (f_wear[idx] - 0.5) * 0.16 + streak
            # Subtle warm rust patina hints
            rust = smoothstep(0.68, 0.88, f_wear[idx]) * 0.26
            # Subtle panel line
            panel = min(smoothstep(0.0, 0.015, min(u, 1.0 - u)), smoothstep(0.0, 0.015, min(v, 1.0 - v)))
            cr = (base * (1.0 - rust) + 0.36 * rust) * (0.72 + 0.28 * panel)
            cg = (base * 1.02 * (1.0 - rust) + 0.22 * rust) * (0.72 + 0.28 * panel)
            cb = (base * 1.06 * (1.0 - rust) + 0.14 * rust) * (0.72 + 0.28 * panel)
            alb.append((cr, cg, cb))
            h.append(clamp01(0.45 + panel * 0.30 + streak * 1.6))
            r.append(clamp01(0.36 + (f_wear[idx] - 0.5) * 0.24 + rust * 0.42))
    save_set("metal", alb, h, r, 2.4)


def gen_white_concrete():
    f_m = make_fbm_field(SIZE, 4, 4, 901)
    f_f = make_fbm_field(SIZE, 32, 3, 902)
    alb, h, r = [], [], []
    inv = 1.0 / SIZE
    for y in range(SIZE):
        v = y * inv
        for x in range(SIZE):
            idx = y * SIZE + x
            u = x * inv
            joint = min(smoothstep(0.0, 0.018, (u * 2.0) % 1.0), smoothstep(0.0, 0.018, 1.0 - ((u * 2.0) % 1.0)))
            s = (0.81 + (f_m[idx] - 0.5) * 0.15 + (f_f[idx] - 0.5) * 0.08) * (0.82 + 0.18 * joint)
            alb.append((s * 0.99, s * 1.00, s * 1.02))
            h.append(clamp01(0.45 + joint * 0.22 + (f_f[idx] - 0.5) * 0.20))
            r.append(clamp01(0.70 + (f_m[idx] - 0.5) * 0.20))
    save_set("white_concrete", alb, h, r, 2.4)


def gen_sand_rock():
    f_m = make_fbm_field(SIZE, 4, 4, 1001)
    f_f = make_fbm_field(SIZE, 32, 3, 1002)
    alb, h, r = [], [], []
    inv = 1.0 / SIZE
    for y in range(SIZE):
        v = y * inv
        for x in range(SIZE):
            idx = y * SIZE + x
            ripple = math.sin((v * 14.0 + f_m[idx] * 2.6) * math.tau) * 0.5 + 0.5
            base = 0.54 + (f_m[idx] - 0.5) * 0.20 + (ripple - 0.5) * 0.09 + (f_f[idx] - 0.5) * 0.08
            alb.append((base * 1.08, base * 0.98, base * 0.78))
            h.append(clamp01(0.35 + ripple * 0.36 + (f_f[idx] - 0.5) * 0.24))
            r.append(clamp01(0.88 + (f_m[idx] - 0.5) * 0.10))
    save_set("sand_rock", alb, h, r, 2.8)


def gen_grass_hill():
    f_m = make_fbm_field(SIZE, 4, 4, 1101)
    f_f = make_fbm_field(SIZE, 32, 3, 1102)
    alb, h, r = [], [], []
    for i in range(SIZE * SIZE):
        m = f_m[i]
        fn = f_f[i]
        dry = smoothstep(0.56, 0.84, m)
        gr_r = 0.16 + fn * 0.12
        gr_g = 0.34 + fn * 0.18
        gr_b = 0.11 + fn * 0.07
        soil_r = 0.28 + fn * 0.08
        soil_g = 0.26 + fn * 0.07
        soil_b = 0.14 + fn * 0.05
        alb.append((
            gr_r * (1.0 - dry * 0.55) + soil_r * dry * 0.55,
            gr_g * (1.0 - dry * 0.55) + soil_g * dry * 0.55,
            gr_b * (1.0 - dry * 0.55) + soil_b * dry * 0.55,
        ))
        h.append(clamp01(0.38 + (fn - 0.5) * 0.45 + (m - 0.5) * 0.22))
        r.append(clamp01(0.88 + (fn - 0.5) * 0.10))
    save_set("grass_hill", alb, h, r, 3.0)


def gen_kawara_tile():
    f_v = make_fbm_field(SIZE, 8, 3, 1201)
    alb, h, r = [], [], []
    inv = 1.0 / SIZE
    cols = 10
    rows = 8
    for y in range(SIZE):
        v = y * inv
        rv = (v * rows) % 1.0
        for x in range(SIZE):
            idx = y * SIZE + x
            u = x * inv
            cu = (u * cols) % 1.0
            wave = math.sin(cu * math.tau) * 0.5 + 0.5
            lap = smoothstep(0.0, 0.12, rv)
            shade = (0.14 + wave * 0.12 + (f_v[idx] - 0.5) * 0.06) * (0.68 + 0.32 * lap)
            alb.append((shade * 0.94, shade * 1.00, shade * 1.12))
            h.append(clamp01(0.16 + wave * 0.52 * (0.72 + 0.28 * lap) + lap * 0.22))
            r.append(clamp01(0.46 + (1.0 - wave) * 0.22 + (f_v[idx] - 0.5) * 0.12))
    save_set("kawara_tile", alb, h, r, 4.8)


def main():
    gen_asphalt(wet=False)
    gen_asphalt(wet=True)
    gen_cobble()
    gen_gravel()
    gen_wood("wood", (0.52, 0.36, 0.22), dark_var=0.28, planks=8, seed=601)
    gen_wood("dark_wood", (0.24, 0.17, 0.13), dark_var=0.30, planks=10, seed=621)
    gen_stucco()
    gen_metal()
    gen_white_concrete()
    gen_sand_rock()
    gen_grass_hill()
    gen_kawara_tile()


if __name__ == "__main__":
    main()
