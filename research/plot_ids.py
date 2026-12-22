"""Plot ids reach the partner (FRD R-19), so none may name a habit (FRD §10 Q11).

Both the FRD and the design build call check(), so an id that is not one of
plot.01 to plot.12 fails whichever document is rebuilt first.
"""
import pathlib
import re

REPO = pathlib.Path(__file__).resolve().parent.parent
NOT_AN_ID = re.compile(r"(?<![\w.-])plot\.(?!(?:0[1-9]|1[0-2])(?!\w))\w+")


def check():
    """Fail the build if any living document names a plot by anything else."""
    documents = [*REPO.glob("*.md"), *REPO.glob("docs/*.md"),
                 *REPO.glob("research/*/source/*.md")]
    bad = sorted({"%s in %s" % (hit, path.name) for path in documents
                  for hit in NOT_AN_ID.findall(path.read_text(encoding="utf-8"))})
    if bad:
        raise SystemExit(
            "BUILD FAILED — plot ids must be neutral numbers, plot.01 to "
            "plot.12 (FRD §10 Q11, NFR-011); found " + ", ".join(bad))
