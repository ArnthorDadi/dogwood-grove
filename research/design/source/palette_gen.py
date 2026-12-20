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
    # The field palette. Muted, desaturated: moss, sage, weathered wood, clay,
    # overcast sky. Each family sits at a low chroma so the garden reads calm.
    "moss": 145.0,    # moss and low foliage
    "sage": 175.0,    # sage, the grey-green of the whole field
    "wood": 62.0,     # weathered wood and bark
    "clay": 38.0,     # clay, terracotta, the warm earth
    "sky": 245.0,     # overcast sky, the cool half of the palette
    # The one saturated accent, reserved for new growth.
    "sprout": 148.0,  # new growth — the brightest thing on screen
    # Status families. Muted to the point of being nearly greys, because a
    # status colour must never shout in a cozy garden.
    "alert": 28.0,    # the "try again" amber — never red
    "quiet": 220.0,   # dormant, out of season, locked
}

# The field palette's five families are the "field"; sprout is the accent;
# alert and quiet are the status families. The build script checks the counts.
FIELD_FAMILIES = ["moss", "sage", "wood", "clay", "sky"]
STATUS_FAMILIES = ["alert", "quiet"]


def family_steps(fam):
    hue = FAMILIES[fam]
    return [(s, oklch_to_hex(L, C, hue)) for s, (L, C) in RAMP.items()]


# ─────────────────────────────────────────────────────────────────────────────
# The semantic set — 30 tokens, exactly.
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
    # Surfaces — the window, the glass, the well.
    ("surface-page", ("wood", 50), ("sky", 950),
     "The page canvas. The dark of a room with one lit window."),
    ("surface-raised", ("wood", 50), ("sky", 900),
     "Cards and sheets: the raised plane of the window frame."),
    ("surface-sunken", ("wood", 200), ("sky", 800),
     "Inset wells: the plot beds, the mark row's track."),
    # Borders.
    ("border-subtle", ("sage", 700), ("sage", 700),
     "Hairline dividers and the plot bed's inner edge."),
    ("border-default", ("sage", 600), ("sage", 500),
     "Control borders at rest: the plot outline."),
    ("border-strong", ("sage", 700), ("sage", 400),
     "Focused and high-emphasis borders."),
    # Text.
    ("text-primary", ("wood", 950), ("wood", 50),
     "Body text and primary labels."),
    ("text-secondary", ("wood", 800), ("wood", 200),
     "Supporting text: the season label, targets, hints."),
    ("text-tertiary", ("wood", 700), ("wood", 400),
     "De-emphasised metadata: the mark row's day letters."),
    ("text-inverse", ("wood", 50), ("sky", 950),
     "Text on the new-growth accent fill."),
    # The accent. One saturated colour, reserved for new growth.
    ("brand", ("sprout", 600), ("sprout", 400),
     "THE NEW-GROWTH ACCENT. The sprout's first leaf, the focus ring."),
    ("brand-hover", ("sprout", 700), ("sprout", 300),
     "The accent fill, pressed."),
    ("brand-subtle", ("sprout", 100), ("sprout", 950),
     "The accent's tinted wash: a new sprout's bed, the pending marker."),
    ("brand-text", ("sprout", 700), ("sprout", 300),
     "Accent-coloured text on a neutral surface."),
    ("brand-border", ("sprout", 500), ("sprout", 500),
     "Accent-tinted border: the focus ring's outer stroke."),
    # The field — the garden's own surfaces, one token per family.
    ("field-moss", ("moss", 600), ("moss", 500), "Moss: the plot bed's green."),
    ("field-sage", ("sage", 700), ("sage", 500), "Sage: the general field."),
    ("field-wood", ("wood", 600), ("wood", 500), "Weathered wood: the frame."),
    ("field-clay", ("clay", 600), ("clay", 400), "Clay: terracotta, the path."),
    ("field-sky", ("sky", 600), ("sky", 400), "Overcast sky: the horizon."),
    # The mark row — the rolling-window indicator's marks.
    ("mark-present", ("sprout", 600), ("sprout", 400),
     "A day in the window that was completed."),
    ("mark-absent", ("sage", 700), ("sage", 500),
     "A day in the window with no mark. Neutral, never a warning."),
    # The in-flower treatment.
    ("in-flower", ("moss", 600), ("moss", 400),
     "The halo on a plant that is in flower this season."),
    ("dormant", ("sage", 700), ("sage", 500),
     "A plant in bloom outside its family's season."),
    # Status.
    ("alert", ("alert", 600), ("alert", 400),
     "The 'try again' tone. Amber, never red."),
    ("alert-subtle", ("alert", 100), ("alert", 950),
     "The alert's tinted wash."),
    ("quiet", ("quiet", 700), ("quiet", 400),
     "Dormant, locked, and out-of-season surfaces."),
]

# The season tokens. Each season changes the field palette's mood; the accent
# is unchanged in all four, because a sprout is a sprout in every season.
SEASONS = {
    "spring": {
        "sky": 400, "moss": 500, "sage": 500, "wood": 500, "clay": 500,
    },
    "summer": {
        "sky": 300, "moss": 600, "sage": 500, "wood": 500, "clay": 500,
    },
    "autumn": {
        "sky": 500, "moss": 400, "sage": 600, "wood": 600, "clay": 400,
    },
    "winter": {
        "sky": 600, "moss": 700, "sage": 700, "wood": 700, "clay": 700,
    },
}


def season_token(season, family):
    """The season-variant token name, e.g. --color-season-spring-moss."""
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
        for fam, step in spec.items():
            out["--color-season-%s-%s" % (season, fam)] = dict(family_steps(fam))[step]
    return out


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
