import base64
import io
import json
import unittest
from types import SimpleNamespace
from unittest.mock import patch

import server


def consent(task):
    return {"A":True,"B":True,"for":task}


def fake(answer):
    return {"status":"completed","output":[{"type":"message","content":[
        {"type":"output_text","text":json.dumps(answer)}]}]}


def example(n):
    return {k:(n if k=="line" else "Neutral reply") for k in server.PERSON["properties"]}


def report():
    return dict(A=example(1),B=example(2),agreement="A topic in common",difference="Timing",
                nextStep="Ask first",urgent=False)


class Backend(unittest.TestCase):
    def setUp(self):
        self.rows=[dict(speaker="A",text="Aaj reply nahi aaya",name="SecretAlias"),dict(speaker="B",text="In a meeting")]
        key=patch.object(server,"KEY","test-value")
        service=patch.object(server,"post_openai")
        key.start()
        self.api=service.start()
        self.addCleanup(key.stop)
        self.addCleanup(service.stop)

    def test_consent_each_operation(self):
        for task in ("analyze","coach","transcribe"):
            for v in (None,{},{"A":True,"B":False,"for":task},{"A":True,"B":1,"for":task},
                      {"A":"true","B":True,"for":task},consent("other")):
                with self.assertRaises(server.Problem) as ctx:
                    server.dispatch(task,{"consent":v})
                self.assertEqual(ctx.exception.code,403)
        self.api.assert_not_called()

    def test_no_key(self):
        with patch.object(server,"KEY",""):
            with self.assertRaises(server.Problem) as ctx:
                server.dispatch("analyze",dict(lines=self.rows,consent=consent("analyze")))
            self.assertEqual(ctx.exception.code,503)
        self.api.assert_not_called()

    def test_valid_and_minimal(self):
        self.api.return_value=fake(report())
        out=server.dispatch("analyze",dict(lines=self.rows,consent=consent("analyze"),secret="HiddenInfo"))
        self.assertEqual(out["B"]["line"],2)
        path,payload,mime=self.api.call_args.args
        self.assertEqual(path,"responses")
        self.assertNotIn(b"SecretAlias",payload)
        self.assertNotIn(b"HiddenInfo",payload)
        self.assertFalse(json.loads(payload)["store"])
        self.assertTrue(json.loads(payload)["text"]["format"]["strict"])

    def test_reject_mismatched_evidence(self):
        for n in [0,2,56,True]:
            r=report()
            r["A"]["line"]=n
            self.api.return_value=fake(r)
            with self.assertRaises(server.Problem):
                server.dispatch("analyze",dict(lines=self.rows,consent=consent("analyze")))

    def test_reject_refusal(self):
        self.api.return_value={"status":"completed","output":[{"type":"message","content":[{"type":"refusal"}]}]}
        with self.assertRaises(server.Problem):
            server.dispatch("analyze",dict(lines=self.rows,consent=consent("analyze")))

    def test_speaker_bounds(self):
        for rows in [[],[self.rows[0]]*2,self.rows+[dict(speaker="C",text="Hi")],self.rows*101]:
            with self.assertRaises(server.Problem):
                server.dispatch("analyze",dict(lines=rows,consent=consent("analyze")))
        self.api.assert_not_called()

    def test_coach(self):
        self.api.return_value=fake({"reply":"Practice feedback"})
        payload=dict(lines=self.rows,consent=consent("coach"),speaker="B",entry="What now?",
                     history=[dict(role="me",text="Sorry")])
        self.assertEqual(server.dispatch("coach",payload)["reply"],"Practice feedback")
        actual=json.loads(json.loads(self.api.call_args.args[1])["input"])
        self.assertEqual(actual["speaker"],"B")
        self.assertEqual(actual["practice_history"],payload["history"])
        for field,invalid in [("entry",""),("history",payload["history"]*7),("speaker","C")]:
            with self.assertRaises(server.Problem):
                server.dispatch("coach",{**payload,field:invalid})

    def test_voice_minimal_request(self):
        self.api.return_value={"text":"Test transcript"}
        payload=dict(consent=consent("transcribe"),ext="ogg",audio=base64.b64encode(b"OggSvoice").decode(),
                     lines=self.rows,title="PrivateName")
        self.assertEqual(server.dispatch("transcribe",payload)["text"],"Test transcript")
        path,form,mime=self.api.call_args.args
        self.assertEqual(path,"audio/transcriptions")
        self.assertIn(b"OggSvoice",form)
        self.assertIn("multipart/form-data",mime)
        self.assertNotIn(b"PrivateName",form)
        self.assertNotIn(b"meeting",form)
        with self.assertRaises(server.Problem):
            server.dispatch("transcribe",{**payload,"ext":"txt"})

    def test_requests_in_memory(self):
        def call(method,path,data=None,origin="http://127.0.0.1:9011"):
            msg=json.dumps(data).encode() if data else b""
            raw=(f"{method} {path} HTTP/1.1\r\nHost: 127.0.0.1:9011\r\nOrigin: {origin}\r\n"
                 f"Content-Type: application/json\r\nX-Dono: 1\r\nContent-Length: {len(msg)}\r\n\r\n").encode()+msg
            response=bytearray()
            channel=SimpleNamespace(makefile=lambda *a:io.BytesIO(raw),sendall=response.extend,settimeout=lambda n:None)
            server.App(channel,("127.0.0.1",123),SimpleNamespace(server_port=9011))
            return bytes(response)
        self.assertIn(b"Ek chat,",call("GET","/"))
        self.assertIn(b'data-dono="local"',call("GET","/"))
        self.assertIn(b'"board": "local"',call("GET","/status"))
        self.assertIn(b"no-store",call("GET","/status"))
        self.assertIn(b"403 Forbidden",call("POST","/analyze",{"lines":self.rows}))
        valid=dict(lines=self.rows,consent=consent("analyze"))
        self.assertIn(b"403 Forbidden",call("POST","/analyze",valid,"https://example.org"))
        self.api.assert_not_called()
        self.api.return_value=fake(report())
        self.assertIn(b"200 OK",call("POST","/analyze",valid))


if __name__=="__main__":
    unittest.main()
