"""Optional shared WSGI application. This app has no model key or chat endpoints."""
import json
from pathlib import Path
import sqlite3
from http import HTTPStatus
import time
import threading
import ranking

PAGE=Path(__file__).with_name("Dono.html")
quota={}
lock=threading.Lock()


def limit(addr,action):
    # Modest in-memory per-process limit. Put an edge rate limiter in front of production.
    window=int(time.monotonic()//60)
    with lock:
        if quota.get("minute")!=window:
            quota.clear()
            quota["minute"]=window
        k=(addr,"pair" if action in ("join","create","renew") else "other")
        quota[k]=quota.get(k,0)+1
        if quota[k]>(12 if k[1]=="pair" else 150):
            raise ranking.BoardError("Thoda ruk kar dobara try karo.",429)


def application(env,start_response):
    def finish(code,obj):
        html=type(obj) is bytes
        payload=obj if html else json.dumps(obj).encode()
        headers=[("Content-Type","text/html; charset=utf-8" if html else "application/json; charset=utf-8"),
                 ("Content-Length",str(len(payload))),("Cache-Control","no-store"),
                 ("Referrer-Policy","no-referrer"),("X-Content-Type-Options","nosniff"),
                 ("Content-Security-Policy","default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; media-src blob:; img-src data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")]
        start_response(f"{code} {HTTPStatus(code).phrase}",headers)
        return [payload]
    path,method=env.get("PATH_INFO"),env.get("REQUEST_METHOD")
    if method=="GET" and path=="/":
        return finish(200,PAGE.read_bytes().replace(b'data-dono="offline"', b'data-dono="shared"', 1))
    if method=="GET" and path=="/status":
        return finish(200,{"board":"shared","configured":False,"localOCR":False})
    if method!="POST" or path!="/board":
        return finish(404,{})
    origin=env.get("HTTP_ORIGIN","")
    if (not env.get("HTTP_HOST") or origin!="https://"+env["HTTP_HOST"] or
        env.get("CONTENT_TYPE")!="application/json" or env.get("HTTP_X_DONO")!="1"):
        return finish(403,{"error":"Is board ka apna HTTPS address use karo."})
    try:
        size=int(env.get("CONTENT_LENGTH","0"))
        if not 0<size<=1024:
            return finish(400,{"error":"Invalid body."})
        data=json.loads(env["wsgi.input"].read(size))
        action=ranking.require_fields(data)
        limit(env.get("REMOTE_ADDR"),action)
        return finish(200,ranking.handle(data))
    except ranking.BoardError as exc:
        return finish(exc.status,{"error":str(exc)})
    except (ValueError,TypeError,RecursionError):
        return finish(400,{"error":"Invalid board request."})
    except sqlite3.Error:
        return finish(503,{"error":"Board temporarily unavailable."})
