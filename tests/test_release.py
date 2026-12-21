"""Package checks without external services, accounts or an API key."""
from html.parser import HTMLParser
import re
import unittest
from xml.etree import ElementTree
import build


class Structure(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids=[]
        self.targets=[]
        self.inputs=[]
        self.remote=[]
        self.mode=""
        self.inline_scripts=0
        self.stack=[]

    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if "id" in a:
            self.ids.append(a["id"])
        if tag=="html":
            self.mode=a.get("data-dono")
        if "data-view" in a:
            self.targets.append(a["data-view"])
        if tag=="label" and "for" in a:
            self.inputs.append(a["for"])
        if tag=="script":
            self.inline_scripts+=1
        if tag in {"link","script","img","iframe","object","audio","video","source"}:
            url=a.get("src") or a.get("href") or ""
            if url and not url.startswith("data:"):
                self.remote.append(url)
        if tag not in {"meta","link","br","input","img","hr","source","wbr","track","area","base","col","embed","param"}:
            self.stack.append(tag)

    def handle_endtag(self,tag):
        if not self.stack or self.stack[-1]!=tag:
            raise AssertionError(f"Unmatched </{tag}> at {self.getpos()}")
        self.stack.pop()


class Release(unittest.TestCase):
    def test_static_pages(self):
        for name,mode in (("Dono.html","offline"),("docs/index.html","pages")):
            page=(build.ROOT/name).read_text(encoding="utf8")
            s=Structure()
            s.feed(page)
            self.assertEqual(s.stack,[])
            self.assertEqual(s.mode,mode)
            self.assertEqual(s.remote,[])
            self.assertEqual(s.inline_scripts,2)
            self.assertEqual(len(s.ids),len(set(s.ids)))
            self.assertTrue(set(s.targets+s.inputs).issubset(s.ids))
            self.assertEqual(len(s.targets),5)
            for missing in ["/*STYLE*/","/*UI*/","/*CORE*/","\ufffd"]:
                self.assertNotIn(missing,page)

    def test_build_matches_files(self):
        for relative,content in build.artifacts().items():
            self.assertEqual((build.ROOT/relative).read_text(encoding="utf8"),content)

    def test_readme_links_and_vector_header(self):
        for file in ("README.md","SECURITY.md","GUIDE.md","PUBLISH.md"):
            for url in re.findall(r"\]\(([^)]+)\)",(build.ROOT/file).read_text(encoding="utf8")):
                if url.startswith(("https://","#")):
                    continue
                self.assertTrue((build.ROOT/url.split("#")[0]).exists(),url)
        ElementTree.parse(build.ROOT/"assets/dono.svg")

    def test_windows_default_start_does_not_request_a_key(self):
        main=(build.ROOT/"Start-Dono.cmd").read_text(encoding="utf8")
        ai=(build.ROOT/"Start-Dono-AI.cmd").read_text(encoding="utf8")
        self.assertIn('if /i "%~1"=="--ask-key"',main)
        self.assertIn('Start-Dono.cmd" --ask-key',ai)
        self.assertNotIn("server.py --ask-key",main)
        self.assertIn("Dono.html",main)

    def test_published_tree_is_static(self):
        names={f.relative_to(build.ROOT/"docs").as_posix() for f in (build.ROOT/"docs").rglob("*") if f.is_file()}
        self.assertEqual(names,{"index.html",".nojekyll"})
        for file in ("Dono.html","docs/index.html"):
            text=(build.ROOT/file).read_text(encoding="utf8")
            self.assertNotIn("OPENAI_API_KEY",text)
            self.assertNotIn("api.openai.com",text)


if __name__=="__main__":
    unittest.main()
