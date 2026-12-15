import sys
from pypdf import PdfReader, PdfWriter
base=PdfReader(sys.argv[1]); ov=PdfReader('overlay.pdf').pages[0]
w=PdfWriter(); pg=base.pages[0]; pg.merge_page(ov); w.add_page(pg)
for p in base.pages[1:]: w.add_page(p)
w.write(sys.argv[2])
