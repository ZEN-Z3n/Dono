"""Anonymous weekly check-ins. No chat, score, contact or display-name fields."""
import datetime as dt
import hashlib
import os
from pathlib import Path
import re
import secrets
import sqlite3
import time

DB = Path(os.environ.get("DONO_RANK_DB",str(Path(__file__).resolve().parent/"dono-rank.sqlite3")))
INVITE_TTL = 900
DAY = 86400
KEY_PATTERN = re.compile(r"[A-Za-z0-9_-]{43}")
INVITE_PATTERN = re.compile(r"[0-9a-fA-F]{16}")


class BoardError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def digest(value):
    return hashlib.sha256(value.encode("ascii")).hexdigest()


def week_start(now):
    day = dt.datetime.fromtimestamp(now,dt.timezone.utc).date()
    return (day-dt.timedelta(days=day.weekday())).isoformat()


def prepare(db):
    db.execute("PRAGMA foreign_keys=ON")
    db.executescript("""
      CREATE TABLE IF NOT EXISTS teams(
       id INTEGER PRIMARY KEY,
       alias TEXT NOT NULL UNIQUE,
       first_key TEXT NOT NULL UNIQUE,
       second_key TEXT UNIQUE,
       invitation TEXT UNIQUE,
       expires INTEGER NOT NULL,
       seen INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS checkins(
       team INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
       day TEXT NOT NULL,
       a INTEGER NOT NULL DEFAULT 0,
       b INTEGER NOT NULL DEFAULT 0,
       PRIMARY KEY(team,day)
      );
      CREATE INDEX IF NOT EXISTS days ON checkins(day);
    """)


def alias():
    return secrets.choice(("Mint","Sky","Coral","Lilac","Lime","Peach","Amber","Jade"))+" "+secrets.token_hex(5).upper()


def authorize(db,key):
    if type(key) is not str or not KEY_PATTERN.fullmatch(key):
        raise BoardError("Private pass dobara check karo.",403)
    mark=digest(key)
    team=db.execute("SELECT * FROM teams WHERE first_key=? OR second_key=?",(mark,mark)).fetchone()
    if not team:
        raise BoardError("Pair expire ya remove ho gaya, ya pass match nahi hua.",403)
    return team,("a" if team["first_key"]==mark else "b")


def require_fields(data):
    fields={"list":set(),"create":set(),"join":{"invite"},"state":{"key"},
            "renew":{"key"},"confirm":{"key","day"},"cancel":{"key","day"},"leave":{"key"}}
    if type(data) is not dict or type(data.get("action")) is not str:
        raise BoardError("Invalid request.")
    action=data["action"]
    if action not in fields or set(data)!=(fields[action]|{"action"}):
        raise BoardError("Unexpected request fields.")
    return action


def ranked(db,start,today,own):
    # Ranking uses the public aggregate only. Ties share a rank.
    results=db.execute("""
      WITH totals AS (
        SELECT t.id, t.alias, count(*) AS points
        FROM teams t JOIN checkins c ON t.id=c.team
        WHERE c.day BETWEEN ? AND ? AND c.a=1 AND c.b=1
        GROUP BY t.id
      ), ranked AS (
        SELECT *,rank() OVER (ORDER BY points DESC) AS place,
               row_number() OVER (ORDER BY points DESC,alias) AS pos,
               count(*) OVER () AS total FROM totals
      ) SELECT * FROM ranked WHERE pos<=50 OR id=? ORDER BY pos
    """,(start,today,own)).fetchall()
    return {"total":results[0]["total"] if results else 0,
            "entries":[{"alias":r["alias"],"points":r["points"],"rank":r["place"],"mine":r["id"]==own}
                       for r in results]}


def handle(data,db_path=None,now=None):
    action=require_fields(data)
    now=int(time.time() if now is None else now)
    today=dt.datetime.fromtimestamp(now,dt.timezone.utc).date().isoformat()
    start=week_start(now)
    db=sqlite3.connect(DB if db_path is None else db_path,timeout=8)
    db.row_factory=sqlite3.Row
    try:
        prepare(db)
        db.execute("BEGIN IMMEDIATE")
        db.execute("DELETE FROM checkins WHERE day<?",(start,))
        db.execute("DELETE FROM teams WHERE seen<? OR (second_key IS NULL AND seen<?)",(now-30*DAY,now-DAY))
        result={"day":today,"start":start}
        if action=="list":
            result.update(ranked(db,start,today,-1))
            db.commit()
            return result
        if action=="create":
            key,invite=secrets.token_urlsafe(32),secrets.token_hex(8)
            db.execute("""INSERT INTO teams(alias,first_key,invitation,expires,seen)
                          VALUES(?,?,?,?,?)""",(alias(),digest(key),digest(invite),now+INVITE_TTL,now))
            result.update(key=key,invite=invite)
        elif action=="join":
            invite=data["invite"]
            if type(invite) is not str or not INVITE_PATTERN.fullmatch(invite):
                raise BoardError("16-character invitation check karo.")
            key=secrets.token_urlsafe(32)
            row=db.execute("""UPDATE teams SET second_key=?,invitation=NULL,expires=0,seen=?
                            WHERE invitation=? AND second_key IS NULL AND expires>?""",
                       (digest(key),now,digest(invite.lower()),now))
            if row.rowcount!=1:
                raise BoardError("Invite invalid, used ya expired hai. Naya invite maango.",409)
            result.update(key=key)
        else:
            key=data["key"]
        team,side=authorize(db,key)
        tid=team["id"]
        if action=="leave":
            db.execute("DELETE FROM teams WHERE id=?",(tid,))
            db.commit()
            return {"removed":True}
        if action=="renew":
            if team["second_key"] is not None:
                raise BoardError("Partner already joined.",409)
            invite=secrets.token_hex(8)
            db.execute("UPDATE teams SET invitation=?,expires=? WHERE id=?",(digest(invite),now+INVITE_TTL,tid))
            result.update(invite=invite)
        if action in ("confirm","cancel"):
            if not team["second_key"]:
                raise BoardError("Pehle partner ko join karna hoga.",409)
            if data["day"]!=today:
                raise BoardError("UTC date badal gayi. Refresh karke check karo.",409)
            db.execute("INSERT OR IGNORE INTO checkins(team,day) VALUES(?,?)",(tid,today))
            col="a" if side=="a" else "b"
            db.execute(f"UPDATE checkins SET {col}=? WHERE team=? AND day=?",
                       (int(action=="confirm"),tid,today))
        db.execute("UPDATE teams SET seen=? WHERE id=?",(now,tid))
        marks=db.execute("SELECT * FROM checkins WHERE team=? AND day=?",(tid,today)).fetchone()
        today_both=bool(marks and marks["a"] and marks["b"])
        result["pair"]={"alias":team["alias"],"joined":team["second_key"] is not None,
                        "you":side.upper(),"confirmed":bool(marks and marks[side]),
                        "partner":bool(marks and marks["b" if side=="a" else "a"]),
                        "counted":today_both}
        result.update(ranked(db,start,today,tid))
        db.commit()
        return result
    finally:
        db.close()
