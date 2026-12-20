#!/usr/bin/env python3
"""Rewrite the semantic values in design-tokens.css from palette_gen.py's output.

Idempotent: run it after changing the generator, then run palette_gen.py
--check to prove the CSS file and the generator agree.
"""
import pathlib
import re
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
GEN = ROOT / "source" / "palette_gen.py"
CSS = ROOT / "design-tokens.css"

out = subprocess.run(["python3", str(GEN)], capture_output=True, text=True).stdout
css = CSS.read_text(encoding="utf-8")


def pairs(seg):
    return dict(re.findall(r"--c-([a-z0-9-]+):\s*(#[0-9a-f]{6});", seg))


light_seg = out[out.index("/* semantic — light */"):out.index("/* semantic — dark */")]
dark_seg = out[out.index("/* semantic — dark */"):out.index("/* seasons */")]
lp, dp = pairs(light_seg), pairs(dark_seg)


def replace_theme(css, selector_re, mapping):
    m = re.search(selector_re, css)
    i = m.end()
    depth = 1
    while i < len(css) and depth:
        if css[i] == "{":
            depth += 1
        elif css[i] == "}":
            depth -= 1
        i += 1
    body = css[m.end():i - 1]

    def sub(mm):
        name = mm.group(1)
        return "--c-%s: %s;" % (name, mapping.get(name, mm.group(2)))

    newbody = re.sub(r"--c-([a-z0-9-]+):\s*(#[0-9a-f]{6});", sub, body)
    return css[:m.end()] + newbody + css[i - 1:]


css = replace_theme(css, r':root,\s*\[data-theme="light"\]\s*\{', lp)
css = replace_theme(css, r'\[data-theme="dark"\]\s*\{', dp)
CSS.write_text(css, encoding="utf-8")
print("rewrote %d light and %d dark semantic values" % (len(lp), len(dp)))
