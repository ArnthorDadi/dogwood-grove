#!/usr/bin/env python3
"""Print the WCAG contrast ratio for every pair the design document claims.

This is the working tool behind §3.6 of design-source.md. The build script
recomputes the same numbers and fails if the prose disagrees.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CSS = ROOT / "design-tokens.css"

tok = CSS.read_text(encoding="utf-8")


def _srgb_to_lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def luminance(hex_color):
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return (0.2126 * _srgb_to_lin(r) + 0.7152 * _srgb_to_lin(g)
            + 0.0722 * _srgb_to_lin(b))


def contrast(a, b):
    la, lb = luminance(a), luminance(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def _block(selector):
    m = re.search(re.escape(selector) + r"\s*\{", tok)
    if not m:
        return ""
    i = m.end()
    depth = 1
    while i < len(tok) and depth:
        if tok[i] == "{":
            depth += 1
        elif tok[i] == "}":
            depth -= 1
        i += 1
    return tok[m.end():i - 1]


def css_value(token, dark=False):
    name = token[len("--color-"):]
    plain = "--c-" + name
    blk = _block('[data-theme="dark"]') if dark else _block('[data-theme="light"]')
    if not blk:
        blk = _block(":root")
    m = re.search(re.escape(plain) + r":\s*(#[0-9a-fA-F]{6})\s*;", blk)
    if m:
        return m.group(1)
    m = re.search(re.escape(token) + r":\s*(#[0-9a-fA-F]{6})\s*;", tok)
    return m.group(1) if m else None


PAIRS = [
    ("--color-text-primary", "--color-surface-page", 4.5),
    ("--color-text-primary", "--color-surface-raised", 4.5),
    ("--color-text-primary", "--color-surface-sunken", 4.5),
    ("--color-text-secondary", "--color-surface-page", 4.5),
    ("--color-text-secondary", "--color-surface-raised", 4.5),
    ("--color-text-tertiary", "--color-surface-raised", 4.5),
    ("--color-text-inverse", "--color-brand", 4.5),
    ("--color-brand-text", "--color-surface-raised", 4.5),
    ("--color-brand-text", "--color-surface-page", 4.5),
    ("--color-brand", "--color-surface-raised", 3.0),
    ("--color-brand", "--color-surface-page", 3.0),
    ("--color-brand-border", "--color-surface-page", 3.0),
    ("--color-border-default", "--color-surface-sunken", 3.0),
    ("--color-border-strong", "--color-surface-raised", 3.0),
    ("--color-mark-present", "--color-surface-raised", 3.0),
    ("--color-mark-present", "--color-surface-page", 3.0),
    ("--color-mark-absent", "--color-surface-raised", 3.0),
    ("--color-mark-absent", "--color-surface-page", 3.0),
    ("--color-in-flower", "--color-surface-sunken", 3.0),
    ("--color-alert", "--color-surface-page", 4.5),
    ("--color-alert", "--color-surface-raised", 4.5),
    ("--color-quiet", "--color-surface-page", 4.5),
    ("--color-quiet", "--color-surface-raised", 4.5),
    ("--color-dormant", "--color-surface-sunken", 3.0),
    ("--color-field-sand", "--color-surface-page", 3.0),
    ("--color-field-grass", "--color-surface-sunken", 3.0),
    ("--color-field-wood", "--color-surface-page", 3.0),
    ("--color-field-clay", "--color-surface-sunken", 3.0),    ("--color-field-soil", "--color-surface-page", 3.0),
]

if __name__ == "__main__":
    fails = 0
    for fg, bg, need in PAIRS:
        cells = []
        for dark in (False, True):
            f = css_value(fg, dark)
            b = css_value(bg, dark)
            if not f or not b:
                print("UNRESOLVED %s / %s" % (fg, bg))
                fails += 1
                break
            r = contrast(f, b)
            ok = r >= need
            if not ok:
                fails += 1
            cells.append("%s %.2f:1%s" % (
                "dark " if dark else "light", r,
                "" if ok else "  <-- FAIL (need %.1f)" % need))
        else:
            print("%-28s on %-26s %s | %s" % (fg, bg, cells[0], cells[1]))
    print("\n%d failures" % fails)
    sys.exit(1 if fails else 0)
