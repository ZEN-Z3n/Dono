import unittest
from unittest.mock import patch
import server
import json
import base64

# Synthetic one-pixel PNG used only to test forwarding and the request boundaries.
PNG="iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4//8/AwAI/AL+p6aBdQAAAABJRU5ErkJggg=="


def allow(task):
    return {"A": True,"B": True,"for": task}


def answer(result):
    return {"status":"completed","output":[{"type":"message","content":[
        {"type":"output_text","text":json.dumps(result)}]}]}


class Live(unittest.TestCase):
    def setUp(self):
        key=patch.object(server,"KEY","test")
        api=patch.object(server,"post_openai")
        key.start()
        self.api=api.start()
        self.addCleanup(key.stop)
        self.addCleanup(api.stop)

    def test_independent_permission(self):
        for op in ("reply","extract"):
            for consent in (None,{"A":True,"B":False,"for":op},allow("coach"),allow("analyze")):
                with self.assertRaises(server.Problem) as c:
                    server.dispatch(op,dict(png=PNG,incoming="test",context="",consent=consent))
                self.assertEqual(c.exception.code,403)
        self.api.assert_not_called()

    def test_local_reader_has_no_openai_call(self):
        with patch.object(server,"KEY",""),patch.object(server.windows_ocr,"recognize",return_value={"lines":[]}) as read:
            self.assertEqual(server.dispatch("local-read",dict(localOnly=True,png=PNG)),{"lines":[]})
            read.assert_called_once_with(base64.b64decode(PNG))
        self.api.assert_not_called()

    def test_invalid_png(self):
        for shot in ("", "abc", base64.b64encode(b"not a png file").decode()):
            with self.assertRaises(server.Problem):
                server.dispatch("extract",dict(png=shot,consent=allow("extract")))
        self.api.assert_not_called()

    def test_screenshot_payload(self):
        messages=[{"side":"left","text":"Hello"},{"side":"right","text":"Hi"}]
        self.api.return_value=answer({"messages":messages})
        out=server.dispatch("extract",dict(png=PNG,consent=allow("extract"),context="UNRELATED"))
        self.assertEqual(out["messages"],messages)
        req=json.loads(self.api.call_args.args[1])
        self.assertEqual(req["input"][0]["content"][1]["image_url"],"data:image/png;base64,"+PNG)
        self.assertNotIn("UNRELATED",str(req))
        self.assertFalse(req["store"])

    def test_reject_unexpected_speaker(self):
        self.api.return_value=answer({"messages":[{"side":"bad","text":"hi"}]})
        with self.assertRaises(server.Problem):
            server.dispatch("extract",dict(png=PNG,consent=allow("extract")))

    def test_live_text_only_five_languages(self):
        self.api.return_value=answer(dict(urgent=False,clarify="Clarify",gentle="Listen",boundary="Wait"))
        for lang,description in server.LANGUAGES.items():
            out=server.dispatch("reply",dict(language=lang,context="Meeting",incoming="You changed",
                png=PNG,account="UNRELATED",consent=allow("reply")))
            self.assertEqual(out["gentle"],"Listen")
            req=json.loads(self.api.call_args.args[1])
            self.assertIn(description,req["instructions"])
            self.assertEqual(json.loads(req["input"]),{"incoming":"You changed","context":"Meeting"})
            self.assertNotIn(PNG,str(req))

    def test_invalid_language_or_empty_input(self):
        for lang,incoming in [("custom","Hi"),("en",""),("hi","x"*2501)]:
            with self.assertRaises(server.Problem):
                server.dispatch("reply",dict(language=lang,context="",incoming=incoming,consent=allow("reply")))
        self.api.assert_not_called()

    def test_coach_uses_selected_language(self):
        self.api.return_value=answer({"reply":"পরামর্শ"})
        server.dispatch("coach",dict(language="bn",speaker="A",lines=[{"speaker":"A","text":"hello"},
             {"speaker":"B","text":"hello"}],entry="help",consent=allow("coach")))
        self.assertIn("Bengali in Bengali script",json.loads(self.api.call_args.args[1])["instructions"])
