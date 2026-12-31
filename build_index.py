#!/usr/bin/env python3
"""Build the program homepage (index.html) from src/home.template.html."""
import base64, os
HERE = os.path.dirname(os.path.abspath(__file__))
def find(*c):
    for x in c:
        q = os.path.join(HERE, *x)
        if os.path.exists(q):
            return q
    raise SystemExit("missing " + str(c))

TPL = open(find(("src", "home.template.html"), ("home.template.html",)), encoding="utf-8").read()
sky = base64.b64encode(open(find(("assets", "sky3d.jpg"), ("sky3d.jpg",)), "rb").read()).decode("ascii")
out = TPL.replace("__SKY__", "data:image/jpeg;base64," + sky)
open(os.path.join(HERE, "index.html"), "w", encoding="utf-8").write(out)
print("index.html %d KB" % (len(out)//1024))
