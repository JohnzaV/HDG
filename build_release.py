"""Build the standalone HTML, local preview and GitHub Pages source archive."""
import base64
from pathlib import Path
import re
from shutil import copy2
import zipfile

ROOT = Path(__file__).resolve().parent
VERSION = "1.6"
source = (ROOT / "index.html").read_text()
css = (ROOT / "styles.css").read_text()
engine = (ROOT / "engine.js").read_text()
sector = (ROOT / "sector.js").read_text()
stats = (ROOT / "stats.js").read_text()
analytics = (ROOT / "analytics.js").read_text()
app = (ROOT / "app.js").read_text()
scripts = [engine, sector, stats, analytics, app]
assert all("</script" not in script.lower() for script in scripts)
standalone = source.replace(
    f'<link rel="stylesheet" href="./styles.css?v={VERSION}">',
    "<style>\n" + css + "\n</style>",
)
standalone = re.sub(r'  <script defer src="\./(?:engine|sector|stats|analytics|app)\.js\?v=' + re.escape(VERSION) + r'"></script>\n', "", standalone)
standalone = standalone.replace(
    "./favicon.svg",
    "data:image/svg+xml;base64," + base64.b64encode((ROOT / "favicon.svg").read_bytes()).decode(),
).replace('class="brand" href="./"', 'class="brand" href=""')
standalone = standalone.replace(
    "</body>",
    "\n".join("<script>\n" + script + "\n</script>" for script in scripts) + "\n</body>",
)
assert '<script defer src=' not in standalone
assert 'href="./styles.css' not in standalone
(ROOT / "Heading_Lab.html").write_text(standalone)
(ROOT / "dist").mkdir(exist_ok=True)
for name in ["index.html", "Heading_Lab.html", "styles.css", "engine.js", "sector.js", "stats.js", "analytics.js", "app.js", "favicon.svg"]:
    copy2(ROOT / name, ROOT / "dist" / name)

files = ["index.html", "Heading_Lab.html", "styles.css", "engine.js", "sector.js", "stats.js", "analytics.js", "app.js", "favicon.svg",
         "README.md", ".nojekyll", ".gitignore", "build_release.py", "tests/engine.test.cjs", "tests/stats.test.cjs", "tests/sector.test.cjs"]
archive_path = ROOT.parent / f"Heading_Lab_GitHub_Pages_v{VERSION.replace('.', '_')}.zip"
with zipfile.ZipFile(archive_path, "w", zipfile.ZIP_DEFLATED) as archive:
    for name in files:
        archive.write(ROOT / name, f"heading-lab-v{VERSION}/{name}")
with zipfile.ZipFile(archive_path) as archive:
    assert archive.testzip() is None
print(archive_path)
