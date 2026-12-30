#!/usr/bin/env python3
"""Create tiny, self-contained SVG covers and sample PDFs for demo mode only."""
from pathlib import Path
import html

ROOT = Path(__file__).resolve().parents[1]
COVERS = ROOT / "public" / "covers"
PDFS = ROOT / "public" / "demo"
COVERS.mkdir(parents=True, exist_ok=True)
PDFS.mkdir(parents=True, exist_ok=True)

items = [
    ("secret-wars-0", "SECRET WARS", "0", "#182c3b", "#d5a85e", "#e56b4f"),
    ("secret-wars-1", "SECRET WARS", "1", "#362238", "#e0b46a", "#7db6b0"),
    ("secret-wars-2", "SECRET WARS", "2", "#172d2b", "#e7bd70", "#d46555"),
    ("secret-wars-3", "SECRET WARS", "3", "#302238", "#d9aa62", "#6f9fc0"),
    ("secret-wars-4", "SECRET WARS", "4", "#3b2524", "#e4b66b", "#8fb5a4"),
    ("secret-wars-5", "SECRET WARS", "5", "#1d2938", "#e6b96d", "#cf6c58"),
    ("secret-wars-6", "SECRET WARS", "6", "#302a20", "#e8bd70", "#8ea9c7"),
    ("secret-wars-7", "SECRET WARS", "7", "#2b2037", "#dcae65", "#d77862"),
    ("secret-wars-8", "SECRET WARS", "8", "#17302f", "#e5bb6d", "#85a9c4"),
    ("secret-wars-9", "SECRET WARS", "9", "#382329", "#e7b66a", "#a8b978"),
    ("secret-wars-10", "SECRET WARS", "10", "#202b3a", "#e4b76b", "#d16c5c"),
    ("batman-1", "BATMAN", "1", "#1b2028", "#d7b26c", "#7893a8"),
    ("batman-2", "BATMAN", "2", "#242329", "#e0b96f", "#a58a62"),
    ("batman-3", "BATMAN", "3", "#171d25", "#d4ad68", "#718a9d"),
    ("spider-man-1", "SPIDER-MAN", "1", "#3a2025", "#e1b66c", "#c95c55"),
    ("spider-man-2", "SPIDER-MAN", "2", "#252129", "#e4ba6d", "#b84e52"),
    ("books-of-doom", "BOOKS OF DOOM", "", "#202c2c", "#e0b76d", "#7da49a"),
    ("superman-1", "SUPERMAN", "1", "#24334a", "#e5bc70", "#c85d55"),
    ("other-comic", "OTHER COMIC", "", "#2d2830", "#dfb56c", "#9b8bab"),
]

for slug, title, issue, bg, gold, accent in items:
    words = title.split(" ")
    if len(words) > 1 and len(title) > 12:
        title_lines = [" ".join(words[:-1]), words[-1]]
    else:
        title_lines = [title]
    title_svg = "".join(
        f'<text x="58" y="{650 + i * 58}" fill="#f5f0e8" font-family="Arial, sans-serif" font-size="43" font-weight="900" letter-spacing="2">{html.escape(line)}</text>'
        for i, line in enumerate(title_lines)
    )
    issue_svg = f'<text x="58" y="820" fill="{gold}" font-family="Arial, sans-serif" font-size="25" font-weight="700" letter-spacing="5">ISSUE {issue}</text>' if issue else '<text x="58" y="820" fill="#c89b5c" font-family="Arial, sans-serif" font-size="23" font-weight="700" letter-spacing="5">A STANDALONE STORY</text>'
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">
<rect width="600" height="900" fill="{bg}"/>
<path d="M0 0H600V420L0 710Z" fill="{accent}" opacity=".28"/>
<path d="M600 90L260 520L600 700Z" fill="{gold}" opacity=".18"/>
<circle cx="430" cy="245" r="145" fill="none" stroke="{gold}" stroke-width="2" opacity=".65"/>
<circle cx="430" cy="245" r="105" fill="none" stroke="{accent}" stroke-width="16" opacity=".5"/>
<path d="M70 120H270M70 145H210" stroke="{gold}" stroke-width="3" opacity=".7"/>
<text x="58" y="82" fill="{gold}" font-family="Arial, sans-serif" font-size="18" font-weight="700" letter-spacing="5">PANEL ORIGINALS</text>
<path d="M58 575H542" stroke="{gold}" stroke-width="2" opacity=".65"/>
{title_svg}
{issue_svg}
<text x="58" y="865" fill="#a5a5a5" font-family="Arial, sans-serif" font-size="15" letter-spacing="3">A DIGITAL COMIC COLLECTION</text>
</svg>'''
    (COVERS / f"{slug}.svg").write_text(svg)

(COVERS / "placeholder.svg").write_text('''<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900"><rect width="600" height="900" fill="#1c1c1c"/><rect x="36" y="36" width="528" height="828" fill="none" stroke="#c89b5c" stroke-width="2" opacity=".45"/><circle cx="300" cy="380" r="92" fill="none" stroke="#c89b5c" stroke-width="3" opacity=".55"/><path d="M245 380h110M300 325v110" stroke="#c89b5c" stroke-width="3" opacity=".55"/><text x="300" y="540" text-anchor="middle" fill="#f5f0e8" font-family="Georgia,serif" font-size="34">A story waiting</text><text x="300" y="580" text-anchor="middle" fill="#a5a5a5" font-family="Arial,sans-serif" font-size="16" letter-spacing="4">TO BE DISCOVERED</text></svg>''')

# Minimal valid PDF writer (Helvetica text, no external dependencies).
def make_pdf(path: Path, title: str, subtitle: str):
    pages = []
    for page_no in range(1, 7):
        stream = (
            "BT\n"
            "/F1 12 Tf\n"
            "72 740 Td\n"
            f"(PANEL / DIGITAL COMIC LIBRARY) Tj\n"
            "0 -36 Td\n"
            "/F1 30 Tf\n"
            f"({title.replace('(', '[').replace(')', ']')}) Tj\n"
            "0 -28 Td\n"
            "/F1 15 Tf\n"
            f"({subtitle.replace('(', '[').replace(')', ']')}) Tj\n"
            "0 -90 Td\n"
            "/F1 12 Tf\n"
            f"(Demo reading copy - page {page_no} of 6) Tj\n"
            "0 -30 Td\n"
            "(Connect Google Drive to read your private collection.) Tj\n"
            "ET\n"
            "0.78 0.61 0.36 rg\n"
            "72 100 450 2 re f\n"
        ).encode("latin-1", "replace")
        pages.append(stream)
    objects = []
    # 1 catalog, 2 pages, 3 font, then page/stream pairs
    objects.append(b"<< /Type /Catalog /Pages 2 0 R >>")
    kids = " ".join(f"{4 + i * 2} 0 R" for i in range(len(pages)))
    objects.append(f"<< /Type /Pages /Kids [{kids}] /Count {len(pages)} >>".encode())
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    for i, stream in enumerate(pages):
        page_num = 4 + i * 2
        stream_num = page_num + 1
        objects.append(f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents {stream_num} 0 R >>".encode())
        objects.append(b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n" + stream + b"\nendstream")
    out = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for idx, obj in enumerate(objects, start=1):
        offsets.append(len(out))
        out += f"{idx} 0 obj\n".encode() + obj + b"\nendobj\n"
    xref = len(out)
    out += f"xref\n0 {len(objects)+1}\n".encode()
    out += b"0000000000 65535 f \n"
    for offset in offsets[1:]:
        out += f"{offset:010d} 00000 n \n".encode()
    out += f"trailer\n<< /Size {len(objects)+1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
    path.write_bytes(out)

for slug, title, issue, *_ in items:
    subtitle = f"Issue {issue}" if issue else "Standalone edition"
    make_pdf(PDFS / f"{slug}.pdf", title, subtitle)
make_pdf(PDFS / "demo-comic.pdf", "YOUR NEXT STORY", "Google Drive reading copy")
print(f"Generated {len(items)} SVG covers and PDF reading copies in demo mode.")
