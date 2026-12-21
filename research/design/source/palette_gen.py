#!/usr/bin/env python3
"""
Palette generator for Dogwood Grove's design tokens.

Every colour in design-tokens.css is produced here, so no value is hand-picked
and no value can drift: the build script re-runs this generator and fails if
the CSS file's hex values disagree with it.

Method: OKLCH (Björn Ottosson) with the chroma clamped into the sRGB gamut at
every step. Hue is fixed per family and never changes between themes; only
lightness and chroma move.

    OKLCH -> OKLab -> linear sRGB -> gamma sRGB

Reference check (Ottosson's published values): #ff0000 -> L 0.6280, C 0.2577,
H 29.23°. Verified below by round-tripping.

Run:  python3 palette_gen.py            # print the CSS declarations
      python3 palette_gen.py --check    # exit 1 if the CSS file disagrees
"""
import math
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

# ─────────────────────────────────────────────────────────────────────────────
# OKLab / OKLCH → sRGB
# ─────────────────────────────────────────────────────────────────────────────


def _cbrt(x):
    return math.copysign(abs(x) ** (1.0 / 3.0), x)


def oklch_to_linear_srgb(L, C, H):
    h = math.radians(H)
    a = C * math.cos(h)
    b = C * math.sin(h)

    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b

    l, m, s = l_ ** 3, m_ ** 3, s_ ** 3

    r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    bb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    return r, g, bb


def linear_srgb_to_srgb(c):
    if c <= 0.0031308:
        return 12.92 * c
    return 1.055 * (c ** (1 / 2.4)) - 0.055


def in_gamut(rgb):
    return all(-1e-4 <= v <= 1.0001 for v in rgb)


def oklch_to_hex(L, C, H):
    """Convert OKLCH to a hex string, clamping chroma into the sRGB gamut."""
    lo, hi = 0.0, C
    for _ in range(40):
        mid = (lo + hi) / 2
        if in_gamut(oklch_to_linear_srgb(L, mid, H)):
            lo = mid
        else:
            hi = mid
    rgb = oklch_to_linear_srgb(L, lo, H)
    out = []
    for v in rgb:
        v = linear_srgb_to_srgb(min(1.0, max(0.0, v)))
        out.append(max(0, min(255, int(round(v * 255)))))
    return "#%02x%02x%02x" % tuple(out)


def hex_to_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def rgb_to_hex(rgb):
    return "#%02x%02x%02x" % tuple(int(round(v)) for v in rgb)


def srgb_to_linear(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_to_oklch(h):
    r, g, b = (srgb_to_linear(v) for v in hex_to_rgb(h))
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l_, m_, s_ = _cbrt(l), _cbrt(m), _cbrt(s)
    L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_
    a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_
    bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
    C = math.hypot(a, bb)
    H = math.degrees(math.atan2(bb, a)) % 360.0
    return L, C, H


# ─────────────────────────────────────────────────────────────────────────────
# The families
#
# Hue is fixed per family and never changes between themes. The 11 steps run
# from a near-paper tint to a near-black ink, with chroma peaking in the
# middle so the ramp reads as one colour family.
# ─────────────────────────────────────────────────────────────────────────────

# step -> (L, C) for a family at a given hue.
RAMP = {
    50:  (0.955, 0.022),
    100: (0.905, 0.045),
    200: (0.840, 0.075),
    300: (0.760, 0.095),
    400: (0.670, 0.110),
    500: (0.570, 0.120),
    600: (0.475, 0.110),
    700: (0.390, 0.092),
    800: (0.310, 0.070),
    900: (0.235, 0.050),
    950: (0.175, 0.034),
}

FAMILIES = {
    # The yard's materials. Each family is one material of the golden-hour
    # farmyard, at a hue that never moves between themes, bands or seasons.
    "grass": 128.0,    # the lawn and every leaf
    "soil": 55.0,      # tilled and watered soil
    "wood": 68.0,      # posts, planks, the porch, the dog house
    "sand": 88.0,      # the path, the paper of the sheets
    "clay": 40.0,      # terracotta roofs; its deep steps are the "try again" tone
    "teal": 195.0,     # painted roofs and trim; the UI accent
    "lantern": 82.0,   # lamplight and lit windows. Light only, never text.
    "dusk": 270.0,     # the night sky; quiet, locked and dormant states
}

# Per-family chroma scale applied to the shared ramp. The lantern family runs
# hot (it is light, not material); sand and soil run muted so the path and the
# beds read calm beside the grass.
CHROMA = {
    "grass": 1.0, "soil": 0.75, "wood": 0.9, "sand": 0.6,
    "clay": 1.0, "teal": 0.9, "lantern": 1.35, "dusk": 0.8,
}

# The five FIELD families are the ground of the yard; teal is the UI accent;
# lantern is light; dusk is the night and the quiet states.
FIELD_FAMILIES = ["grass", "soil", "wood", "sand", "clay"]
STATUS_FAMILIES = ["clay", "dusk"]


def family_steps(fam):
    hue = FAMILIES[fam]
    k = CHROMA[fam]
    return [(s, oklch_to_hex(L, C * k, hue)) for s, (L, C) in RAMP.items()]


# ─────────────────────────────────────────────────────────────────────────────
# The semantic set — 27 tokens, exactly.
#
# These are the only colour tokens a component may reference. Each resolves
# to a primitive per theme.
# ─────────────────────────────────────────────────────────────────────────────

# name -> (light primitive or literal, dark primitive or literal, role)
#
# Every pair this token is used on is chosen so the measured contrast passes in
# BOTH themes. The light theme needs a darker step than the dark theme does
# (a light surface needs a darker accent) — that is Material 3's parity
# mechanism, and it is why the two columns differ.
SEMANTIC = [
    # Surfaces — paper and sand by day, the night sky after golden hour.
    ("surface-page", ("sand", 100), ("dusk", 950),
     "The page around the yard: sand by day, the night sky after dark."),
    ("surface-raised", ("sand", 50), ("dusk", 900),
     "Sheets and cards: the paper the chrome is printed on."),
    ("surface-sunken", ("sand", 200), ("dusk", 800),
     "Inset wells: the mark row's track, the carousel's card well."),
    # Borders — drawn in wood, like the planks.
    ("border-subtle", ("sand", 300), ("dusk", 700),
     "Hairline dividers on paper."),
    ("border-default", ("wood", 600), ("wood", 400),
     "Control borders at rest."),
    ("border-strong", ("wood", 700), ("wood", 300),
     "Focused and high-emphasis borders."),
    # Text — ink on paper.
    ("text-primary", ("wood", 950), ("sand", 50),
     "Body text and primary labels."),
    ("text-secondary", ("wood", 800), ("sand", 200),
     "Supporting text: the season word, hints."),
    ("text-tertiary", ("wood", 700), ("sand", 300),
     "De-emphasised metadata: the mark row's day letters."),
    ("text-inverse", ("sand", 50), ("dusk", 950),
     "Text on the teal accent fill."),
    # The accent. Deep teal, the colour of the painted trim.
    ("brand", ("teal", 600), ("teal", 400),
     "THE UI ACCENT. Primary buttons, the focus ring, a present mark."),
    ("brand-hover", ("teal", 700), ("teal", 300),
     "The accent fill, pressed."),
    ("brand-subtle", ("teal", 100), ("teal", 950),
     "The accent's tinted wash: the pending marker, a selected row."),
    ("brand-text", ("teal", 700), ("teal", 300),
     "Accent-coloured text on paper."),
    ("brand-border", ("teal", 500), ("teal", 500),
     "Accent-tinted border: the focus ring's outer stroke."),
    # The field — the yard's own materials, one token per family.
    ("field-grass", ("grass", 600), ("grass", 400), "Grass: the lawn."),
    ("field-soil", ("soil", 600), ("soil", 400), "Soil: the tilled bed."),
    ("field-wood", ("wood", 600), ("wood", 400), "Wood: posts and planks."),
    ("field-sand", ("sand", 600), ("sand", 400), "Sand: the path."),
    ("field-clay", ("clay", 600), ("clay", 400), "Clay: the roofs."),
    # The mark row — the rolling-window indicator's marks.
    ("mark-present", ("teal", 600), ("teal", 400),
     "A day in the window that was completed."),
    ("mark-absent", ("wood", 600), ("wood", 400),
     "A day in the window with no mark. Neutral, never a warning."),
    # The in-flower treatment.
    ("in-flower", ("grass", 600), ("grass", 400),
     "The wildflower ring's leaf colour on a plant in flower this season."),
    ("dormant", ("dusk", 600), ("dusk", 400),
     "A plant in bloom outside its family's season."),
    # Status.
    ("alert", ("clay", 700), ("clay", 300),
     "The 'try again' tone. Weathered terracotta, never red."),
    ("alert-subtle", ("clay", 100), ("clay", 950),
     "The alert's tinted wash."),
    ("quiet", ("dusk", 700), ("dusk", 300),
     "Locked and out-of-season text."),
]

# The season tokens. Each season re-steps the five field families, and one
# step may borrow a neighbouring ramp: the autumn lawn is drawn from sand
# (golden grass) and the winter lawn from the palest grass step (frost).
# The accent and the plants are unchanged in all four.
SEASONS = {
    "spring": {"grass": ("grass", 400), "soil": ("soil", 500),
               "wood": ("wood", 500), "sand": ("sand", 300), "clay": ("clay", 500)},
    "summer": {"grass": ("grass", 500), "soil": ("soil", 500),
               "wood": ("wood", 500), "sand": ("sand", 300), "clay": ("clay", 500)},
    "autumn": {"grass": ("sand", 500), "soil": ("soil", 600),
               "wood": ("wood", 600), "sand": ("sand", 400), "clay": ("clay", 400)},
    "winter": {"grass": ("grass", 200), "soil": ("soil", 700),
               "wood": ("wood", 700), "sand": ("sand", 200), "clay": ("clay", 700)},
}

# The four lighting bands (§3.10). Each band is one multiply tint over the
# whole scene at a fixed opacity. The day band is the art as drawn.
BANDS = {
    "morning": (("clay", 50), 0.30),
    "day": (("sand", 50), 0.0),
    "golden": (("lantern", 200), 0.42),
    "night": (("dusk", 600), 0.78),
}
# The scene's light and its signs. Glow is screen-blended over the tint;
# signs and planks sit above the tint at night (lit by their lanterns).
SCENE = {
    "glow": ("lantern", 300),
    "sign-ink": ("wood", 950),
    "sign-plank": ("wood", 200),
}


def season_token(season, family):
    """The season-variant token name, e.g. --color-season-spring-grass."""
    return "--color-season-%s-%s" % (season, family)


def all_hex():
    """Every hex value the token file should contain, keyed by token name."""
    out = {}
    for fam in FAMILIES:
        for step, hexv in family_steps(fam):
            out["--color-%s-%d" % (fam, step)] = hexv
    return out


def semantic_values():
    """Resolve every semantic token to a hex, per theme."""
    light, dark = {}, {}

    def resolve(spec):
        if isinstance(spec, tuple) and len(spec) == 2 and isinstance(spec[1], int):
            fam, step = spec
            return dict(family_steps(fam))[step]
        return spec

    for name, lv, dv, _role in SEMANTIC:
        light[name] = resolve(lv)
        dark[name] = resolve(dv)
    return light, dark


def season_values():
    out = {}
    for season, spec in SEASONS.items():
        for fam, (src, step) in spec.items():
            out["--color-season-%s-%s" % (season, fam)] = dict(family_steps(src))[step]
    return out


def band_values():
    """--color-band-<band> hexes and their --band-<band>-opacity numbers."""
    out = {}
    for band, ((fam, step), op) in BANDS.items():
        out["--color-band-%s" % band] = (dict(family_steps(fam))[step], op)
    return out


def scene_values():
    return {"--color-%s" % k: dict(family_steps(f))[s] for k, (f, s) in SCENE.items()}


# ─────────────────────────────────────────────────────────────────────────────
# Verification: the reference value from Ottosson's article.
# ─────────────────────────────────────────────────────────────────────────────
_L, _C, _H = hex_to_oklch("#ff0000")
assert abs(_L - 0.6280) < 0.001, _L
assert abs(_C - 0.2577) < 0.001, _C
assert abs(_H - 29.23) < 0.05, _H


# ─────────────────────────────────────────────────────────────────────────────
# Emit / check
# ─────────────────────────────────────────────────────────────────────────────
def emit():
    lines = []
    for fam in FAMILIES:
        lines.append("  /* %s */" % fam.upper())
        for step, hexv in family_steps(fam):
            lines.append("  --color-%s-%d: %s;" % (fam, step, hexv))
    return "\n".join(lines)


def check():
    css = (ROOT / "design-tokens.css").read_text(encoding="utf-8")
    problems = []
    expected = all_hex()
    for name, hexv in expected.items():
        m = re.search(re.escape(name) + r":\s*(#[0-9a-fA-F]{6})\s*;", css)
        if not m:
            problems.append("%s is missing from design-tokens.css" % name)
        elif m.group(1).lower() != hexv:
            problems.append(
                "%s is %s in the CSS file, the generator says %s"
                % (name, m.group(1), hexv)
            )
    light, dark = semantic_values()
    for name, lv, dv, _role in SEMANTIC:
        plain = "--c-" + name
        for theme, value in (("light", light[name]), ("dark", dark[name])):
            block = None
            if theme == "light":
                m = re.search(r':root,\s*\[data-theme="light"\]\s*\{', css)
            else:
                m = re.search(r'\[data-theme="dark"\]\s*\{', css)
            if not m:
                problems.append("the %s theme block is missing" % theme)
                continue
            i = m.end()
            depth = 1
            while i < len(css) and depth:
                if css[i] == "{":
                    depth += 1
                elif css[i] == "}":
                    depth -= 1
                i += 1
            block = css[m.end():i - 1]
            mm = re.search(re.escape(plain) + r":\s*(#[0-9a-fA-F]{6})\s*;", block)
            if not mm:
                problems.append("%s is not declared in the %s theme" % (plain, theme))
            elif mm.group(1).lower() != value:
                problems.append(
                    "%s is %s in the %s theme, the generator says %s"
                    % (plain, mm.group(1), theme, value)
                )
    for name, hexv in season_values().items():
        m = re.search(re.escape(name) + r":\s*(#[0-9a-fA-F]{6})\s*;", css)
        if not m:
            problems.append("%s is missing from design-tokens.css" % name)
        elif m.group(1).lower() != hexv:
            problems.append(
                "%s is %s in the CSS file, the generator says %s"
                % (name, m.group(1), hexv)
            )
    for name, (hexv, op) in band_values().items():
        m = re.search(re.escape(name) + r":\s*(#[0-9a-fA-F]{6})\s*;", css)
        if not m or m.group(1).lower() != hexv:
            problems.append("%s should be %s" % (name, hexv))
        oname = "--band-%s-opacity" % name[len("--color-band-"):]
        m = re.search(re.escape(oname) + r":\s*([0-9.]+)\s*;", css)
        if not m or abs(float(m.group(1)) - op) > 1e-9:
            problems.append("%s should be %s" % (oname, op))
    for name, hexv in scene_values().items():
        m = re.search(re.escape(name) + r":\s*(#[0-9a-fA-F]{6})\s*;", css)
        if not m or m.group(1).lower() != hexv:
            problems.append("%s should be %s" % (name, hexv))
    return problems


if __name__ == "__main__":
    if "--check" in sys.argv:
        probs = check()
        if probs:
            for p in probs:
                print("MISMATCH: " + p)
            raise SystemExit(1)
        print("palette_gen: design-tokens.css agrees with the generator.")
    else:
        print(emit())
        light, dark = semantic_values()
        print("\n/* semantic — light */")
        for name, lv, dv, role in SEMANTIC:
            print("  --c-%s: %s;  /* %s */" % (name, light[name], role))
        print("\n/* semantic — dark */")
        for name, lv, dv, role in SEMANTIC:
            print("  --c-%s: %s;" % (name, dark[name]))
        print("\n/* seasons */")
        for name, hexv in sorted(season_values().items()):
            print("  %s: %s;" % (name, hexv))
        print("\n/* bands */")
        for name, (hexv, op) in band_values().items():
            print("  %s: %s;" % (name, hexv))
            print("  --band-%s-opacity: %s;" % (name[len("--color-band-"):], op))
        print("\n/* scene */")
        for name, hexv in scene_values().items():
            print("  %s: %s;" % (name, hexv))
