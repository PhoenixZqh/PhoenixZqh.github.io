# -*- coding: utf-8 -*-
"""posts-src/ 里的 markdown 文章 → posts.js（自包含重建脚本）

用法：
    python3 tools/build_posts.py
然后浏览器强制刷新（Ctrl+Shift+R）验证。
"""
import json, re, os, time, markdown

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(HERE, "posts-src")
OUT = os.path.join(HERE, "posts.js")

posts = []
for dirpath, _, files in os.walk(SRC):
    for fn in sorted(files):
        if not fn.endswith(".md"):
            continue
        fp = os.path.join(dirpath, fn)
        raw = open(fp, encoding="utf-8").read()
        m = re.match(r"^---\s*\n(.*?)\n---\s*\n?(.*)$", raw, re.S)
        if not m:
            print("跳过（无 front-matter）:", os.path.relpath(fp, SRC))
            continue
        fm, body = m.group(1), m.group(2)

        def grab(k):
            mm = re.search(r"^%s:[ \t]*([^\n]*)$" % k, fm, re.M)
            v = mm.group(1).strip().strip('"') if mm else ""
            return "" if v.startswith("date:") else v

        title = grab("title") or fn[:-3]
        rel = os.path.relpath(fp, SRC)
        cat = rel.split(os.sep)[0]
        # 源博客写错的单篇：按文件名修正标题
        if rel == "具身智能/2025-06-24-具身智能调研.md" and title == "transformer详解":
            title = "具身智能调研"
        tm = re.search(r"^tags:[ \t]*\n(.*?)(?=^\w+:|\Z)", fm, re.M | re.S)
        tags = []
        if tm:
            for line in tm.group(1).split("\n"):
                m2 = re.match(r"\s*-\s*(.+)$", line)
                if m2:
                    t = m2.group(1).strip().strip('"')
                    if t:
                        tags.append(t)
        posts.append({"title": title, "date": grab("date") or "2025-01-01",
                      "category": cat, "subtitle": grab("subtitle"), "tags": tags, "md": body})
posts.sort(key=lambda x: x["date"], reverse=True)


def fix_links(body):
    """清洗 markdown 里的链接/图片路径 → 站内 assets/ 路径"""
    def fix_url(u):
        u = u.strip()
        if re.match(r"^(https?:|data:|mailto:|#)", u):
            return u
        u = re.sub(r"\{\{[^}]*\}\}", "", u)      # 去 jinja 变量
        u = u.strip("*")                          # 剥首尾 ** 残留（保留文件名中的 *）
        u = re.sub(r"^(\.\./)+", "", u)           # 相对路径 → 仓库根
        u = u.lstrip("/")
        if u.startswith(("img/", "pic/")):
            u = "assets/" + u
        return u
    return re.sub(r"\]\(([^)]+)\)", lambda m: "](" + fix_url(m.group(1)) + ")", body)


md = markdown.Markdown(extensions=["tables", "fenced_code"])
data = []
for i, p in enumerate(posts):
    md.reset()
    html_body = md.convert(fix_links(p["md"]))
    if "{{" in html_body:
        print("警告：仍有模板变量:", p["title"])
    txt = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html_body)).strip()
    data.append({"id": "p%02d" % i, "title": p["title"], "date": p["date"],
                 "category": p["category"], "subtitle": p["subtitle"], "tags": p["tags"],
                 "excerpt": txt[:64] + ("…" if len(txt) > 64 else ""), "html": html_body})
data.sort(key=lambda x: x["date"], reverse=True)
for i, d in enumerate(data):
    d["id"] = "p%02d" % i

with open(OUT, "w", encoding="utf-8") as f:
    f.write("window.POSTS = ")
    json.dump(data, f, ensure_ascii=False)
    f.write(";")

v = str(int(time.time()))
idx = os.path.join(HERE, "index.html")
html = open(idx, encoding="utf-8").read()
html2 = re.sub(r'<script src="posts\.js[^"]*"></script>',
               '<script src="posts.js?v=' + v + '"></script>', html)
if html2 == html:
    print("警告：index.html 里没找到 posts.js 引用")
open(idx, "w", encoding="utf-8").write(html2)
print("完成：%d 篇 → posts.js，缓存版本 v=%s" % (len(data), v))
