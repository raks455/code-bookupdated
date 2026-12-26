"""Makes the page index that lets the reader open a large PDF on another site quickly.

A viewer finds page 500 of these books by loading the 499 before it, one request at a time.
The index is a PDF update: a balanced page tree holding every page's entry. The reader treats
it as the end of the original file, so it only has to load the pages that are read.

    pip install pikepdf
    python tools/page_index.py book.pdf client/public/library/index/book.pdf.bin
"""

import io
import re
import sys
import zlib
from pathlib import Path

import pikepdf

INHERITED = ("/Resources", "/MediaBox", "/CropBox", "/Rotate")
FAN_OUT = 32


def build(source: Path) -> bytes:
    data = source.read_bytes()
    previous = int(re.findall(rb"startxref\s+(\d+)", data)[-1])
    pdf = pikepdf.open(source)
    number = int(pdf.trailer.Size)
    objects: dict[int, bytes] = {}

    def text(value) -> bytes:
        return value.unparse() if isinstance(value, pikepdf.Object) else pikepdf.Array([value]).unparse().strip(b"[] ")

    def dictionary(items) -> bytes:
        return b"<<" + b" ".join(key.encode() + b" " + value for key, value in items) + b">>"

    pages = []
    for page in pdf.pages:
        entry = {key: text(value) for key, value in page.obj.items() if key != "/Parent"}
        for key in INHERITED:
            node = page.obj
            while key not in entry and node is not None:
                if key in node:
                    entry[key] = text(node[key])
                node = node.get("/Parent")
        pages.append((page.obj.objgen[0], entry, 1))

    level = pages
    while True:
        parents = []
        for start in range(0, len(level), FAN_OUT):
            group = level[start : start + FAN_OUT]
            for child, entry, _ in group:
                objects[child] = dictionary({**entry, "/Parent": b"%d 0 R" % number}.items())
            count = sum(c for _, _, c in group)
            kids = b"[" + b" ".join(b"%d 0 R" % child for child, _, _ in group) + b"]"
            parents.append((number, {"/Type": b"/Pages", "/Count": b"%d" % count, "/Kids": kids}, count))
            number += 1
        level = parents
        if len(level) == 1:
            break
    top, entry, _ = level[0]
    objects[top] = dictionary(entry.items())

    root = pdf.Root.objgen[0]
    objects[root] = dictionary((k, b"%d 0 R" % top if k == "/Pages" else text(v)) for k, v in pdf.Root.items())

    out = bytearray(b"\n")
    where: dict[int, tuple[int, int, int]] = {}

    def stream(at: int, head: bytes, body: bytes):
        packed = zlib.compress(body, 9)
        where[at] = (1, len(data) + len(out), 0)
        out.extend(b"%d 0 obj\n<<%s /Filter /FlateDecode /Length %d>>\nstream\n" % (at, head, len(packed)) + packed + b"\nendstream\nendobj\n")

    todo = sorted(objects.items())
    for start in range(0, len(todo), 100):
        group = todo[start : start + 100]
        table, body = [], b""
        for index, (at, value) in enumerate(group):
            table.append(b"%d %d" % (at, len(body)))
            body += value + b"\n"
            where[at] = (2, number, index)
        first = b" ".join(table) + b"\n"
        stream(number, b"/Type /ObjStm /N %d /First %d" % (len(group), len(first)), first + body)
        number += 1

    begin = len(data) + len(out)
    where[number] = (1, begin, 0)
    rows = b"".join(bytes([kind]) + a.to_bytes(5, "big") + b.to_bytes(2, "big") for _, (kind, a, b) in sorted(where.items()))
    index = b" ".join(b"%d 1" % at for at in sorted(where))
    stream(number, b"/Type /XRef /Size %d /W [1 5 2] /Index [%s] /Root %d 0 R /Prev %d" % (number + 1, index, root, previous), rows)
    out.extend(b"startxref\n%d\n%%%%EOF\n" % begin)

    # The result must read back as the same book.
    check = pikepdf.open(io.BytesIO(data + bytes(out)))
    assert [p.obj.objgen[0] for p in check.pages] == [p[0] for p in pages]
    return bytes(out)


if __name__ == "__main__":
    index = build(Path(sys.argv[1]))
    Path(sys.argv[2]).write_bytes(index)
    print(sys.argv[2], len(index))
