"""Bundle the offline app and GitHub Pages demo from the same UI sources."""
from argparse import ArgumentParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STYLES = ("style", "live", "board", "release")
SCRIPTS = ("language", "app", "practice", "live", "capture", "board", "availability")


def read(filename):
    return (ROOT / "ui" / filename).read_text(encoding="utf-8").rstrip()


def bundle():
    page = read("shell.html")
    blocks = {
        "/*STYLE*/": "\n".join(read(f"{name}.css") for name in STYLES),
        "/*CORE*/": read("core.js"),
        "/*UI*/": "\n".join(read(f"{name}.js") for name in SCRIPTS),
    }
    for marker, content in blocks.items():
        if page.count(marker) != 1:
            raise ValueError(f"Expected exactly one {marker}")
        page = page.replace(marker, content)
    return page + "\n"


def artifacts():
    offline = bundle()
    if offline.count('data-dono="offline"') != 1:
        raise ValueError("Missing runtime marker")
    pages = offline.replace('data-dono="offline"', 'data-dono="pages"', 1)
    return {"Dono.html": offline, "docs/index.html": pages, "assets/dono.svg": banner()}


def banner():
    """Reuse the app's speech bubbles and wordmark in the GitHub README."""
    source = read("shell.html")
    mascot = source.split('class="mascots"', 1)[1].split(">", 1)[1].split("</svg>", 1)[0]
    mark = source.split('<div class="brand"><svg', 1)[1].split(">", 1)[1].split("</svg>", 1)[0]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="270" viewBox="0 0 1120 270" role="img" aria-labelledby="t">
  <title id="t">Dono · Ek chat, do nazariye.</title>
  <rect width="1120" height="270" rx="26" fill="#f2efff"/>
  <g transform="translate(58 43) scale(1.12)">{mark}</g>
  <text x="118" y="80" fill="#27243c" font-family="Segoe UI, Arial, sans-serif" font-size="42" font-weight="700" letter-spacing="-1.8">Dono</text>
  <text x="54" y="169" fill="#27243c" font-family="Georgia,serif" font-size="69" letter-spacing="-2.3">Ek chat, <tspan fill="#6046cc" font-style="italic">do nazariye.</tspan></text>
  <text x="58" y="220" fill="#514964" font-family="Segoe UI, Arial, sans-serif" font-size="23">See both sides. Practise a reply. Choose your words.</text>
  <g transform="translate(694 52) scale(1.15)">{mascot}</g>
</svg>
"""


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail when the published files are stale")
    args = parser.parse_args()
    for relative, content in artifacts().items():
        path = ROOT / relative
        if args.check:
            if not path.exists() or path.read_text(encoding="utf-8") != content:
                raise SystemExit(f"Stale {relative}. Run python build.py and commit the updated files.")
            print(f"Verified {relative}")
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content.encode("utf-8"))
            print(f"Built {relative}")


if __name__ == "__main__":
    main()
