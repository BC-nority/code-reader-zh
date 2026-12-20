"""Create a reproducible single-page release and a source archive from a fixed list."""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
from subprocess import run
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
FILES = (
    ".gitattributes", ".gitignore", ".github/workflows/check.yml",
    "README.md", "LICENSE", "CHANGELOG.md", "CONTRIBUTING.md", "package.json",
    "docs/reader.png", "docs/mobile.png", "index.html",
    "src/page.html", "src/style.css", "src/demo.js", "src/language.js",
    "src/library.js", "src/reader.js", "src/sources.js",
    "scripts/build.cjs", "scripts/release.py",
    "tests/core.test.cjs", "tests/browser.cjs",
)


def read_public(name):
    path = ROOT / name
    if path.resolve() != path or not path.is_file():
        raise ValueError(f"Missing or linked release input: {name}")
    data = path.read_bytes()
    if name.endswith(".png"):
        if not data.startswith(b"\x89PNG\r\n\x1a\n"):
            raise ValueError(f"Invalid preview: {name}")
        return data
    text = data.decode("utf-8").replace("\r\n", "\n")
    checks = (
        r"(?i)\b[a-z]:[\\/]users[\\/]", r"/(?:Users|home)/[^/]+/",
        r"(?i)\b(?:sk-[A-Za-z0-9_-]{24,}|github_pat_\w{20,}|gh[pousr]_\w{20,})",
        r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----",
    )
    if any(re.search(pattern, text) for pattern in checks):
        raise ValueError(f"Local path or possible secret in {name}")
    return text.encode("utf-8")


def main():
    run(["node", "scripts/build.cjs", "--check"], cwd=ROOT, check=True)
    version = json.loads(read_public("package.json"))["version"]
    if not re.fullmatch(r"\d+\.\d+\.\d+(?:-[\w.-]+)?", version):
        raise ValueError("Invalid version")
    label = "code-reader-zh-v" + version
    files = {name: read_public(name) for name in FILES}
    page = files["index.html"]
    if files["LICENSE"].strip() not in page:
        raise ValueError("Missing license in standalone page")
    archive = BytesIO()
    with ZipFile(archive, "w") as output:
        for name, data in files.items():
            entry = ZipInfo(f"{label}/{name}", date_time=(2000, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            output.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(archive) as result:
        assert len(result.namelist()) == len(FILES)
        assert all(result.read(f"{label}/{n}") == data for n, data in files.items())
    output_dir = ROOT / "dist" / ("v" + version)
    if output_dir.resolve() != output_dir:
        raise ValueError("Output directory must not be a link")
    output_dir.mkdir(parents=True, exist_ok=True)
    artifacts = {label + ".html": page, label + "-source.zip": archive.getvalue()}
    artifacts["SHA256SUMS.txt"] = "".join(
        f"{sha256(blob).hexdigest()}  {name}\n" for name, blob in artifacts.items()
    ).encode("ascii")
    for name, data in artifacts.items():
        target = output_dir / name
        if target.is_symlink():
            raise ValueError(f"Output must not be a link: {name}")
        target.write_bytes(data)
        print(f"{name} ({len(data):,} bytes)")


if __name__ == "__main__":
    main()
