import sys, io, pikepdf
from PIL import Image
src, dst, maxpx = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv)>3 else 1800
pdf = pikepdf.open(src)
for obj in pdf.objects:
    if not isinstance(obj, pikepdf.Stream) or obj.get('/Subtype') != '/Image': continue
    if obj.get('/Filter') != '/DCTDecode' or '/SMask' in obj and False: continue
    w, h = int(obj.Width), int(obj.Height)
    if max(w, h) < 600: continue
    try:
        im = Image.open(io.BytesIO(obj.read_raw_bytes()))
        if im.mode not in ('RGB','L'): print('mode',im.mode); continue
        s = min(1, maxpx / max(w, h)); nw, nh = round(w*s), round(h*s)
        im = im.resize((nw, nh), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, 'JPEG', quality=70, optimize=True)
        obj.write(b.getvalue(), filter=pikepdf.Name.DCTDecode)
        obj.Width, obj.Height = nw, nh
        if '/DecodeParms' in obj: del obj['/DecodeParms']
    except Exception as e:
        print('skip', e)
pdf.save(dst, compress_streams=True, object_stream_mode=pikepdf.ObjectStreamMode.generate)
