#!/usr/bin/env python3
"""Render a square full-view PNG preview of an SVG using macOS Quick Look (no extra deps)."""
import re, subprocess, sys, tempfile, shutil
from pathlib import Path

src = Path(sys.argv[1]); out_png = Path(sys.argv[2]); size = int(sys.argv[3]) if len(sys.argv) > 3 else 1200
txt = src.read_text()
m = re.search(r'viewBox="0 0 (\d+) (\d+)"', txt)
w, h = int(m.group(1)), int(m.group(2))
side = max(w, h)
txt = re.sub(r'viewBox="0 0 \d+ \d+" width="\d+" height="\d+"',
             f'viewBox="{-(side-w)/2:g} {-(side-h)/2:g} {side} {side}" width="{side}" height="{side}"', txt, count=1)
tmp = Path(tempfile.mkdtemp()); f = tmp / 'preview.svg'; f.write_text(txt)
subprocess.run(['qlmanage', '-t', '-s', str(size), '-o', str(tmp), str(f)], capture_output=True)
shutil.copy(tmp / 'preview.svg.png', out_png)
