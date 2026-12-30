#!/usr/bin/env python3
"""Build the program homepage (index.html) from src/home.template.html."""
import base64, os
HERE = os.path.dirname(os.path.abspath(__file__))
TPL = open(os.path.join(HERE, "src", "home.template.html"), encoding="utf-8").read()
sky = base64.b64encode(open(os.path.join(HERE, "assets", "sky3d.jpg"), "rb").read()).decode("ascii")
out = TPL.replace("__SKY__", "data:image/jpeg;base64," + sky)
open(os.path.join(HERE, "index.html"), "w", encoding="utf-8").write(out)
print("index.html %d KB" % (len(out)//1024))
