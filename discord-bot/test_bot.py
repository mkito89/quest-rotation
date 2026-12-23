import unittest
import copy
from quest_bot import *

GUILD = "123456789012345678"
BOT = "987654321098765432"
BOTROLE = "888888888888888888"

class FakeAPI:
    def __init__(self):
        self.counter = 0
        self.roles = [{"id": GUILD, "name": "@everyone", "permissions":"0"},
                      {"id": BOTROLE,"name":"bot","permissions":str(BOT_PERMS)}]
        self.channels = [{"id": "legacy", "type":0,"name":"general", "parent_id":None}]
        self.rules = []
        self.messages = {}
        self.posts = []
    def call(self, method, path, body=None):
        if method == "POST":
            self.posts.append((path, copy.deepcopy(body)))
        if path.endswith("/members/" + BOT):
            return {"roles":[BOTROLE]}
        if path.endswith("/roles"):
            rows = self.roles
        elif path.endswith("/auto-moderation/rules"):
            rows = self.rules
        elif path.endswith("/channels"):
            rows = self.channels
        elif "/messages" in path:
            rows = self.messages.setdefault(path.split("/")[2], [])
        else:
            raise AssertionError(path)
        if method == "GET":
            return copy.deepcopy(rows)
        self.counter += 1
        obj = {"id": str(self.counter), **copy.deepcopy(body)}
        if "/messages" in path:
            obj["author"] = {"id": BOT}
        rows.append(obj)
        return copy.deepcopy(obj)

class BotTests(unittest.TestCase):
    def test_setup_idempotent(self):
        a = FakeAPI()
        ids = ensure_setup(a, GUILD, BOT)
        self.assertEqual(len(ids), 19)
        self.assertEqual(len(a.rules), 2)
        self.assertEqual(len(a.messages), 4)
        self.assertEqual(a.channels[0]["id"], "legacy")
        before = len(a.posts)
        self.assertEqual(ensure_setup(a,GUILD,BOT), ids)
        self.assertEqual(len(a.posts), before)
        self.assertEqual(find_announcements(a,GUILD,BOT),ids["announcements"])
        self.assertTrue(all(x["allowed_mentions"] == {"parse": []} for p,x in a.posts if "/messages" in p))
        alert = next(c for c in a.channels if c["id"] == ids["automod-alerts"])
        self.assertTrue(int(next(x for x in alert["permission_overwrites"] if x["id"] == GUILD)["deny"]) & VIEW)
        self.assertEqual(a.rules[0]["actions"][1]["metadata"]["channel_id"], ids["automod-alerts"])
        self.assertEqual(a.rules[1]["trigger_metadata"]["mention_total_limit"],5)
    def test_unsafe_category_skipped(self):
        a = FakeAPI()
        a.channels.append({"id":"unsafe","name":"05 · TEAM","type":4,"permission_overwrites":[]})
        ids = ensure_setup(a,GUILD,BOT)
        self.assertNotIn("automod-alerts",ids)
        self.assertEqual(a.rules,[])
    def test_declared_permissions_cover_overwrites(self):
        for mode in ("info","public","private"):
            for item in perms(mode,GUILD,BOT,"2",voice=True):
                self.assertEqual((int(item["allow"]) | int(item["deny"])) & ~BOT_PERMS,0)
        self.assertFalse(BOT_PERMS & 8)
    def test_release(self):
        def release(tag,date,asset=True,draft=False):
            return {"tag_name":tag,"published_at":date,"assets":[{"name":"QuestRotation-Windows-x.zip"}] if asset else [],"draft":draft}
        rows = [release("v1.0.0-beta.1","2026-01-01"),release("v1.0.0-beta.2","2026-02-01"),
                release("draft","2026-03-01"),release("v1.0.0-beta.3","2026-03-01",False)]
        self.assertEqual(pick_release(rows)["tag_name"],"v1.0.0-beta.2")
    def test_preexisting_rules_kept(self):
        a = FakeAPI()
        a.rules.append({"name":"Existing spam","trigger_type":3,"enabled":False})
        ensure_setup(a,GUILD,BOT)
        self.assertEqual(len(a.rules),2)
        self.assertFalse(a.rules[0]["enabled"])
    def test_missing_permissions_no_writes(self):
        a = FakeAPI()
        a.roles[1]["permissions"]="0"
        with self.assertRaises(RuntimeError):
            ensure_setup(a,GUILD,BOT)
        self.assertEqual(a.posts,[])

if __name__ == "__main__":
    unittest.main()
