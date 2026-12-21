import datetime as dt
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from concurrent.futures import ThreadPoolExecutor

import ranking
import world


class LeaderboardTests(unittest.TestCase):
    def setUp(self):
        folder=tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.db=Path(folder.name)/"board.sqlite3"
        self.now=int(dt.datetime(2026,12,21,12,tzinfo=dt.timezone.utc).timestamp())

    def run_action(self,action,**data):
        return ranking.handle({"action":action,**data},self.db,self.now)

    def pair(self):
        a=self.run_action("create")
        b=self.run_action("join",invite=a["invite"])
        self.assertNotEqual(a["key"],b["key"])
        self.assertEqual(a["pair"]["alias"],b["pair"]["alias"])
        return a["key"],b["key"]

    def checkin(self,key,action="confirm"):
        return self.run_action(action,key=key,day=dt.datetime.fromtimestamp(self.now,dt.timezone.utc).date().isoformat())

    def test_no_auto_listing_or_single_sided_points(self):
        a,b=self.pair()
        for _ in range(3):
            self.assertFalse(self.checkin(a)["pair"]["counted"])
        self.assertEqual(self.run_action("list")["entries"],[])
        result=self.checkin(b)
        self.assertTrue(result["pair"]["counted"])
        self.assertEqual(self.checkin(b)["entries"][0]["points"],1)
        self.assertEqual(self.checkin(a,"cancel")["entries"],[])
        self.assertEqual(self.run_action("list")["total"],0)

    def test_wait_for_partner(self):
        a=self.run_action("create")
        with self.assertRaises(ranking.BoardError):
            self.checkin(a["key"])

    def test_invite_expires_renews_and_is_single_use(self):
        a=self.run_action("create")
        self.now+=901
        with self.assertRaises(ranking.BoardError):
            self.run_action("join",invite=a["invite"])
        fresh=self.run_action("renew",key=a["key"])
        self.run_action("join",invite=fresh["invite"])
        with self.assertRaises(ranking.BoardError):
            self.run_action("join",invite=fresh["invite"])
        with self.assertRaises(ranking.BoardError):
            self.run_action("renew",key=a["key"])

    def test_two_cannot_claim_an_invite(self):
        code=self.run_action("create")["invite"]
        def attempt(_):
            try:
                return bool(self.run_action("join",invite=code)["key"])
            except ranking.BoardError:
                return False
        with ThreadPoolExecutor(2) as threads:
            self.assertEqual(sum(threads.map(attempt,range(2))),1)

    def test_daily_cap_competition_ranking_and_weekly_reset(self):
        teams=[self.pair() for _ in range(3)]
        for team in teams:
            for key in team:
                self.checkin(key)
        monday=self.run_action("list")
        self.assertEqual([r["rank"] for r in monday["entries"]],[1,1,1])
        self.now+=86400
        for t in teams[:2]:
            for k in t:
                self.checkin(k)
        ranks=self.run_action("list")["entries"]
        self.assertEqual([r["rank"] for r in ranks],[1,1,3])
        self.assertEqual([r["points"] for r in ranks],[2,2,1])
        self.now+=6*86400
        self.assertEqual(self.run_action("list")["total"],0)
        self.assertTrue(self.run_action("state",key=teams[0][0])["pair"]["joined"])

    def test_no_old_consent(self):
        a,b=self.pair()
        self.checkin(a)
        self.now+=86400
        self.assertFalse(self.checkin(b)["pair"]["counted"])
        with self.assertRaises(ranking.BoardError):
            self.run_action("confirm",key=a,day="2026-12-21")

    def test_private_and_aggregate_data_separated(self):
        a,b=self.pair()
        self.checkin(a)
        self.checkin(b)
        board=self.run_action("list")
        self.assertEqual(set(board["entries"][0]),{"alias","rank","points","mine"})
        for private in [a,b,"invite","partner","confirmed","key"]:
            self.assertNotIn(private,json.dumps(board))
        for field in ("name","chat","points","speaker","alias","image","score"):
            with self.assertRaises(ranking.BoardError):
                self.run_action("state",key=a,**{field:"fake"})
        for raw in (a,b):
            self.assertNotIn(raw.encode(),self.db.read_bytes())

    def test_either_member_can_remove_without_affecting_other_pair(self):
        for side in range(2):
            pair=self.pair()
            other=self.pair()
            for key in (*pair,*other):self.checkin(key)
            self.run_action("leave",key=pair[side])
            self.assertEqual(self.run_action("list")["total"],1)
            for key in pair:
                with self.assertRaises(ranking.BoardError):
                    self.run_action("state",key=key)
            self.run_action("leave",key=other[0])

    def test_inactive_pair_expires(self):
        a,b=self.pair()
        self.now+=31*86400
        with self.assertRaises(ranking.BoardError):
            self.run_action("state",key=a)
        self.assertEqual(self.run_action("list")["total"],0)

    def test_shared_server_in_memory(self):
        def request(action="list",url="/board",origin="https://test.invalid",method="POST",**kwargs):
            data=json.dumps(dict(action=action,**kwargs)).encode()
            env={"REQUEST_METHOD":method,"PATH_INFO":url,"wsgi.input":io.BytesIO(data),
                "HTTP_HOST":"test.invalid","HTTP_ORIGIN":origin,"HTTP_X_DONO":"1",
                "CONTENT_TYPE":"application/json","CONTENT_LENGTH":str(len(data))}
            code=[]
            out=b"".join(world.application(env,lambda status,headers:code.append(status[:3])))
            return int(code[0]),json.loads(out) if url!="/" else out
        with patch.object(ranking,"DB",self.db):
            self.assertIn(b"Leaderboard",request(url="/",method="GET")[1])
            self.assertIn(b'data-dono="shared"',request(url="/",method="GET")[1])
            self.assertEqual(request(url="/status",method="GET")[1]["board"],"shared")
            self.assertEqual(request(origin="https://other.invalid")[0],403)
            self.assertEqual(request(url="/analyze")[0],404)
            self.assertEqual(request(url="/local-read")[0],404)
            a=request("create")[1]
            b=request("join",invite=a["invite"])[1]
            for side in [a,b]:
                self.assertEqual(request("confirm",key=side["key"],day=side["day"])[0],200)
            self.assertEqual(request()[1]["entries"][0]["points"],1)
