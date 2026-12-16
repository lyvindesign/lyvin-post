"""Add a new Lyvin Post issue: python3 tools/add_issue.py <file.pdf> <id> "<season>" "<headline>"
Renders pages to WebP, makes a lighter PDF for download, adds the issue to issues.json."""
import sys, os, json, glob, subprocess
from PIL import Image
pdf, iid, season, headline = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
folder = f"issues/{iid:02d}"; out = os.path.join(root, folder); os.makedirs(out, exist_ok=True)
subprocess.run(["pdftoppm", "-jpeg", "-jpegopt", "quality=90", "-scale-to-x", "1000", "-scale-to-y", "-1", pdf, os.path.join(out, "p")], check=True)
pages = 0
for f in sorted(glob.glob(os.path.join(out, "p-*.jpg"))):
    n = int(f.rsplit("-", 1)[1][:-4]); pages = max(pages, n)
    Image.open(f).convert("RGB").save(os.path.join(out, f"{n:02d}.webp"), "WEBP", quality=80, method=4); os.remove(f)
# sharp 2000px pages for desktop / retina
subprocess.run(["pdftoppm", "-png", "-scale-to-x", "2000", "-scale-to-y", "-1", pdf, os.path.join(out, "h")], check=True)
for f in sorted(glob.glob(os.path.join(out, "h-*.png"))):
    n = int(f.rsplit("-", 1)[1][:-4])
    Image.open(f).convert("RGB").save(os.path.join(out, f"{n:02d}@2x.webp"), "WEBP", quality=82, method=5); os.remove(f)
pdfname = f"Lyvin_Post_{iid}.pdf"
subprocess.run([sys.executable, os.path.join(root, "tools", "shrink_pdf.py"), pdf, os.path.join(out, pdfname), "1400"], check=True)
jp = os.path.join(root, "issues.json"); data = json.load(open(jp, encoding="utf-8"))
data = [x for x in data if x["id"] != iid] + [{"id": iid, "title": f"Issue N°{iid}", "season": season, "headline": headline, "folder": folder, "pages": pages, "hd": True, "pdf": f"{folder}/{pdfname}"}]
data.sort(key=lambda x: -x["id"])
open(jp, "w", encoding="utf-8").write("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in data) + "\n]\n")
print(f"Issue {iid}: {pages} pages -> {folder}")
