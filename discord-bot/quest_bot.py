#!/usr/bin/env python3
"""Quest Rotation Discord setup and release watcher. Python standard library only."""
import argparse
import getpass
import hashlib
import json
import os
import re
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, build_opener, HTTPRedirectHandler

API = "https://discord.com/api/v10"
RELEASES = "https://api.github.com/repos/mkito89/quest-rotation/releases?per_page=30"
SITE = "https://mkito89.github.io/quest-rotation/"
REPO = "https://github.com/mkito89/quest-rotation"
VIEW, SEND, HISTORY = 1 << 10, 1 << 11, 1 << 16
MANAGE_CHANNELS, MANAGE_GUILD, MANAGE_ROLES = 1 << 4, 1 << 5, 1 << 28
CONNECT, SPEAK = 1 << 20, 1 << 21
THREADS = (1 << 35) | (1 << 36) | (1 << 38)
BOT_PERMS = VIEW | SEND | HISTORY | MANAGE_CHANNELS | MANAGE_GUILD | MANAGE_ROLES | CONNECT | SPEAK | THREADS
ACCESS = VIEW | SEND | HISTORY
TEAM = "QR Team"
ROLES = [(TEAM, 0xB5ED83), ("QR Beta Tester", 0x5865F2), ("QR Member", 0x95A59E)]
# Names stay ASCII for stable Discord identifiers; emoji is in the category names.
LAYOUT = [
    ("01 · INFORMATION", "info", [
        ("welcome", 0, "Start here / Willkommen bei Quest Rotation."),
        ("rules", 0, "Community rules / Serverregeln."),
        ("announcements", 0, "Official updates / Offizielle Ankündigungen."),
        ("downloads", 0, "Official Windows downloads / Downloads."),
        ("roadmap", 0, "Planned improvements / Geplante Funktionen.")]),
    ("02 · COMMUNITY", "public", [
        ("general", 0, "English chat about games and Quest Rotation."),
        ("deutsch", 0, "Deutschsprachiger Gaming-Chat."),
        ("gaming", 0, "Talk about your favourite games."),
        ("daily-challenges", 0, "Share your daily rotations and goals (no pressure)."),
        ("screenshots", 0, "Share your gaming screenshots; remove personal details.")]),
    ("03 · SUPPORT & DEVELOPMENT", "public", [
        ("bug-reports", 0, "Version, Windows version, steps, expected vs actual. No private data."),
        ("suggestions", 0, "Feedback and feature ideas / Vorschläge."),
        ("beta-testing", 0, "Discuss the current public Windows beta."),
        ("patch-notes", 0, "Discuss changes and release notes.")]),
    ("04 · VOICE", "public", [("Gaming Lounge", 2, ""), ("Gaming Squad", 2, "")]),
    ("05 · TEAM", "private", [
        ("team-chat", 0, "Private staff discussion."),
        ("moderation-logs", 0, "Private moderator notes."),
        ("automod-alerts", 0, "Private Discord AutoMod alerts.")]),
]
MESSAGES = {
    "welcome": f"**Welcome to Quest Rotation! / Willkommen!**\nMore variety, less grind. Share your favourite games and small daily challenges.\n\nWebsite: {SITE}\nGitHub: {REPO}\nDE: Im Kanal #deutsch könnt ihr euch auf Deutsch austauschen.\nPlease read #rules before posting.",
    "rules": "**Community rules / Serverregeln**\n1. Be respectful. No harassment, discrimination or threats. / Respektvoll bleiben.\n2. No spam, scams, phishing, malware or unsolicited advertising. / Kein Spam oder Betrug.\n3. No personal data, passwords or tokens. / Keine privaten Daten oder Zugangsdaten.\n4. Use the relevant channels and obey Discord's rules. / Passende Kanäle nutzen.\n5. Report problems to the team. Moderators review violations individually. / Verstöße dem Team melden.\nhttps://discord.com/guidelines",
    "downloads": f"**Official downloads / Offizielle Downloads**\n{REPO}/releases\nFree portable Windows beta. Download the ZIP from GitHub and extract it. The app is unsigned; do not disable Windows security.\nKostenlose portable Windows-Beta. ZIP vollständig entpacken; keine Schutzfunktionen deaktivieren.",
    "roadmap": f"**Development roadmap / Entwicklungsplanung**\nCurrent priorities: better game detection, stable community research, language options and possible future Steam integration. No fixed release dates.\nAktuell geplant: bessere Spieleerkennung, Recherche, Sprachauswahl und mögliche spätere Steam-Integration.\nFeedback: {REPO}/issues",
}

class APIError(RuntimeError):
    def __init__(self, status, message):
        super().__init__(f"HTTP {status}: {message}")
        self.status = status

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

OPENER = build_opener(NoRedirect())

def request_json(url, method="GET", body=None, headers=None):
    if not url.startswith((API + "/", "https://api.github.com/")):
        raise ValueError("Unexpected API origin")
    headers = {"User-Agent": "QuestRotationDiscord/1.0", "Accept": "application/json", **(headers or {})}
    data = None
    if body is not None:
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json"
    for attempt in range(5):
        try:
            with OPENER.open(Request(url, data=data, headers=headers, method=method), timeout=30) as reply:
                raw = reply.read()
                return json.loads(raw) if raw else None
        except HTTPError as exc:
            raw = exc.read()
            try:
                payload = json.loads(raw)
            except ValueError:
                payload = {}
            if exc.code == 429 and attempt < 4:
                delay = float(payload.get("retry_after", exc.headers.get("Retry-After", 1)))
                if not 0 <= delay <= 120:
                    raise APIError(429, "Rate limit; try again later.") from None
                time.sleep(delay + 0.3)
                continue
            # Never include request headers, tokens or server messages in exceptions.
            raise APIError(exc.code, str(payload.get("message", exc.reason))[:250]) from None
        except URLError:
            raise RuntimeError("Network error. No automatic retry of writes; rerun setup safely.") from None

class Discord:
    def __init__(self, token):
        if not token or any(x.isspace() for x in token):
            raise ValueError("Invalid bot token format.")
        self.__token = token
    def call(self, method, path, body=None):
        headers = {"Authorization": "Bot " + self.__token}
        if method != "GET":
            headers["X-Audit-Log-Reason"] = "Quest Rotation community setup"
        return request_json(API + path, method, body, headers)

def ow(id_, type_, allow=0, deny=0):
    return {"id": str(id_), "type": type_, "allow": str(allow), "deny": str(deny)}

def perms(mode, guild, bot, team, voice=False):
    # Explicit overwrites also protect channels should the parent category later change.
    if mode == "private":
        return [ow(guild, 0, deny=VIEW), ow(team, 0, ACCESS), ow(bot, 1, ACCESS)]
    if mode == "info":
        return [ow(guild, 0, VIEW | HISTORY, SEND | THREADS),
                ow(team, 0, ACCESS), ow(bot, 1, ACCESS)]
    allow = VIEW | HISTORY | (CONNECT | SPEAK if voice else SEND)
    return [ow(guild, 0, allow), ow(bot, 1, ACCESS)]

def exact_overwrites(channel, desired):
    def normal(seq):
        return sorted((str(x["id"]), int(x["type"]), int(x["allow"]), int(x["deny"])) for x in seq)
    return normal(channel.get("permission_overwrites", [])) == normal(desired)

def single(items, predicate, label):
    found = [x for x in items if predicate(x)]
    if len(found) > 1:
        raise RuntimeError(f"Ambiguous existing {label}. Rename duplicates manually; no changes made to them.")
    return found[0] if found else None

def post_once(api, channel, bot, marker, content):
    # Only examine our own messages. Never ping anyone, even if a release contains an @mention.
    messages = api.call("GET", f"/channels/{channel}/messages?limit=100")
    if any(m.get("author", {}).get("id") == bot and marker in m.get("content", "") for m in messages):
        print(f"Already posted: {marker}")
        return False
    nonce = hashlib.sha256(f"{channel}:{marker}".encode()).hexdigest()[:24]
    api.call("POST", f"/channels/{channel}/messages",
             {"content": f"{content}\n\n-# {marker}", "allowed_mentions": {"parse": []},
              "nonce": nonce, "enforce_nonce": True})
    print(f"Posted: {marker}")
    return True

def automod_rules(alert_id):
    block = {"type": 1, "metadata": {"custom_message": "Please follow the server rules. / Bitte beachte die Serverregeln."}}
    actions = [block, {"type": 2, "metadata": {"channel_id": alert_id}}]
    return [
        {"name": "QR · Spam", "event_type": 1, "trigger_type": 3, "actions": actions, "enabled": True},
        {"name": "QR · Mention spam", "event_type": 1, "trigger_type": 5,
         "trigger_metadata": {"mention_total_limit": 5, "mention_raid_protection_enabled": True},
         "actions": actions, "enabled": True},
    ]

def ensure_setup(api, guild, bot):
    path = "/guilds/" + guild
    roles = api.call("GET", path + "/roles")
    channels = api.call("GET", path + "/channels")
    rules = api.call("GET", path + "/auto-moderation/rules")
    member = api.call("GET", path + "/members/" + bot)
    role_ids = set(member.get("roles", [])) | {guild}
    effective = 0
    for r in roles:
        if r["id"] in role_ids:
            effective |= int(r["permissions"])
    if not (effective & (1 << 3)) and effective & BOT_PERMS != BOT_PERMS:
        raise RuntimeError("Missing setup permissions. Review the bot role in Discord; no changes made.")
    # Fail before any writes if an ambiguous or unexpected existing role is found.
    for name, _ in ROLES:
        role = single(roles, lambda r: r["name"] == name, name)
        if role and (role.get("managed") or int(role.get("permissions", "0")) != 0):
            raise RuntimeError(f"Role {name} has existing privileges or is managed; review manually.")
    team_id = None
    for name, color in ROLES:
        role = single(roles, lambda r: r["name"] == name, name)
        if role:
            print("Kept role:", name)
        else:
            role = api.call("POST", path + "/roles",
                {"name": name, "permissions": "0", "colors": {"primary_color": color},
                 "hoist": name == TEAM, "mentionable": False})
            roles.append(role)
            print("Created role:", name)
        if name == TEAM:
            team_id = role["id"]
    ids = {}
    for category, mode, children in LAYOUT:
        cat = single(channels, lambda c: c["type"] == 4 and c["name"] == category, category)
        category_access = perms(mode, guild, bot, team_id)
        if not cat:
            cat = api.call("POST", path + "/channels",
                {"name": category, "type": 4, "permission_overwrites": category_access})
            channels.append(cat)
            print("Created category:", category)
        elif not exact_overwrites(cat, category_access):
            print("SKIP existing category with different permissions:", category)
            continue
        else:
            print("Kept category:", category)
        for name, kind, topic in children:
            desired = perms(mode, guild, bot, team_id, voice=kind == 2)
            channel = single(channels, lambda c: c.get("parent_id") == cat["id"] and c["name"] == name, name)
            if channel:
                if channel["type"] != kind or not exact_overwrites(channel, desired):
                    print("SKIP existing channel with different type/permissions:", name)
                    continue
                print("Kept channel:", name)
            else:
                body = {"name": name, "type": kind, "parent_id": cat["id"], "permission_overwrites": desired}
                if kind == 0:
                    body["topic"] = topic
                channel = api.call("POST", path + "/channels", body)
                channels.append(channel)
                print("Created channel:", name)
            ids[name] = channel["id"]
            if name in MESSAGES:
                post_once(api, channel["id"], bot, "QR:init:" + name + ":v1", MESSAGES[name])
                if name in ("welcome", "rules"):
                    post_once(api, channel["id"], bot, "QR:privacy:v1", "**Datenschutz / Privacy policy (DE/EN)**\n"+"https://quest-rotation.pages.dev/privacy.html"+"\nKeine persönlichen Daten in öffentlichen Kanälen. / Please do not share personal data in public channels.")
    # Never send alerts to a channel unless all explicit overwrites were validated.
    if "automod-alerts" not in ids:
        print("SKIP AutoMod: no verified private alert channel.")
    else:
        for rule in automod_rules(ids["automod-alerts"]):
            if any(r["trigger_type"] == rule["trigger_type"] or r["name"] == rule["name"] for r in rules):
                print("Kept existing AutoMod rule of this type; inspect manually:", rule["name"])
                continue
            api.call("POST", path + "/auto-moderation/rules", rule)
            print("Enabled AutoMod:", rule["name"])
    return ids

def pick_release(releases):
    valid = [r for r in releases if not r.get("draft") and re.fullmatch(r"v\d+\.\d+\.\d+(?:-beta\.\d+)?", r.get("tag_name", ""))
             and any(a.get("name", "").startswith("QuestRotation-Windows-") and a["name"].endswith(".zip") for a in r.get("assets", []))]
    return max(valid, key=lambda r: r.get("published_at") or "", default=None)

def find_announcements(api, guild, bot):
    channels = api.call("GET", f"/guilds/{guild}/channels")
    roles = api.call("GET", f"/guilds/{guild}/roles")
    team = single(roles, lambda r: r["name"] == TEAM, TEAM)
    cat = single(channels, lambda c: c["type"] == 4 and c["name"] == LAYOUT[0][0], "information category")
    channel = single(channels, lambda c: cat and c.get("parent_id") == cat["id"] and c["name"] == "announcements" and c["type"] == 0, "announcements")
    if not team or not cat or not channel:
        raise RuntimeError("Run setup first; the expected announcements channel does not exist.")
    expected = perms("info", guild, bot, team["id"])
    if not exact_overwrites(cat, expected) or not exact_overwrites(channel, expected):
        raise RuntimeError("Announcement permissions changed. Verify manually; no message sent.")
    return channel["id"]

def announce(api, guild, bot):
    cid = find_announcements(api, guild, bot)
    release = pick_release(request_json(RELEASES))
    if release is None:
        print("No published Windows ZIP release.")
        return
    tag = release["tag_name"]
    post_once(api, cid, bot, "QR:release:" + tag,
              f"**Quest Rotation {tag} is available! / ist verfügbar!**\n"
              f"Download & changelog / Download & Änderungen: {REPO}/releases/tag/{tag}\n"
              f"Website: {SITE}\nShare feedback in #beta-testing.")

def valid_id(value):
    return bool(re.fullmatch(r"[0-9]{17,20}", value))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["invite", "plan", "setup", "announce", "watch"])
    parser.add_argument("--guild", help="Target Discord server ID (never a token)")
    args = parser.parse_args()
    if args.command == "invite":
        app = input("Application ID: ").strip()
        if not valid_id(app):
            raise ValueError("Invalid application ID.")
        print("https://discord.com/oauth2/authorize?" + urlencode({"client_id": app, "scope": "bot", "permissions": BOT_PERMS}))
        return
    print("Quest Rotation community bot — no user-account token, no credential storage.")
    guild = args.guild or input("Quest Rotation server ID: ").strip()
    if not valid_id(guild):
        raise ValueError("Invalid server ID.")
    api = Discord(os.environ.get("DISCORD_BOT_TOKEN") or getpass.getpass("Bot token (hidden): ").strip())
    me = api.call("GET", "/users/@me")
    if not me.get("bot"):
        raise RuntimeError("Only official bot accounts are supported.")
    target = api.call("GET", "/guilds/" + guild)
    print(f"Bot: {me['username']} | Server: {target['name']} ({guild})")
    if args.command in ("plan", "setup"):
        if "COMMUNITY" not in target.get("features", []):
            raise RuntimeError("Enable Community in Discord server settings first.")
        print("\nSetup plan (existing resources are never deleted or edited):")
        for cat, mode, children in LAYOUT:
            print(f"  {cat} [{mode}] — " + ", ".join(n for n, _, _ in children))
        print("Roles:", ", ".join(n for n, _ in ROLES), "(no server-wide privileges or automatic member assignment)")
        print("AutoMod: spam and mass mentions; alerts in the private channel; no automatic bans.")
        if args.command == "plan":
            # Make preflight read-only; user can see current layout and role collisions.
            roles = api.call("GET", f"/guilds/{guild}/roles")
            channels = api.call("GET", f"/guilds/{guild}/channels")
            rules = api.call("GET", f"/guilds/{guild}/auto-moderation/rules")
            print(f"Existing: {len(roles)} roles, {len(channels)} channels/categories, {len(rules)} AutoMod rules.")
            return
        if input(f"Type the server ID {guild} to confirm setup: ").strip() != guild:
            print("Cancelled. No changes.")
            return
        ensure_setup(api, guild, me["id"])
        print("Setup pass finished. Review all SKIP / Kept messages; assign QR Team only to trusted staff.")
    else:
        if input(f"Type the server ID {guild} to confirm release announcements: ").strip() != guild:
            print("Cancelled. No changes.")
            return
        while True:
            try:
                announce(api, guild, me["id"])
            except (APIError, RuntimeError) as exc:
                if args.command == "announce":
                    raise
                print(f"Announcement check failed: {exc}")
            if args.command == "announce":
                break
            print("Next check in 15 minutes. Ctrl+C to stop.")
            time.sleep(900)

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nStopped.")
    except (RuntimeError, ValueError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        sys.exit(1)
