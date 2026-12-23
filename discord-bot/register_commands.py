"""Register seven guild-specific slash commands without changing unrelated commands."""
import getpass
import os
from quest_bot import Discord, APIError

APP = "1585348796064211096"
GUILD = "1585332415637885041"

def command(name, english, german, options=None):
    data = {"name": name, "description": english, "description_localizations": {"de": german}, "type": 1}
    if options:
        data["options"] = options
    return data

COMMANDS = [
    command("download", "Open the latest Windows beta downloads", "Aktuelle Windows-Beta herunterladen"),
    command("challenge", "Get a small optional gaming challenge", "Erhalte eine kleine freiwillige Gaming-Challenge", [
        {"name":"game","description":"Optional game name","description_localizations":{"de":"Optionaler Spielname"},"type":3,"required":False,"max_length":80},
        {"name":"genre","description":"Choose a genre","description_localizations":{"de":"Wähle ein Genre"},"type":3,"required":False,
         "choices":[{"name":n,"value":v} for n,v in [("Any / Beliebig","any"),("Shooter","shooter"),("RPG","rpg"),("Strategy / Strategie","strategy"),("Racing / Rennspiel","racing")]]}
    ]),
    command("steam", "Show the five most played Steam games", "Zeige die fünf meistgespielten Steam-Spiele"),
    command("roadmap", "See planned Quest Rotation features", "Geplante Quest Rotation Funktionen"),
    command("bug", "Get the bug report form or channel", "Fehler melden: Formular oder Kanal"),
    command("feedback", "Get the feature request form or channel", "Vorschlag einreichen: Formular oder Kanal"),
    command("help", "List Quest Rotation bot commands", "Liste der Quest Rotation Bot-Befehle")
]

def register(api):
    me=api.call("GET","/users/@me")
    if not me.get("bot") or me["id"]!=APP:
        raise RuntimeError("This token does not belong to the Quest Rotation bot.")
    guild=api.call("GET",f"/guilds/{GUILD}")
    route=f"/applications/{APP}/guilds/{GUILD}/commands"
    existing=api.call("GET",route)
    print("Target:", guild["name"], GUILD)
    print("Register/update only:", ", ".join("/"+c["name"] for c in COMMANDS))
    if input(f"Enter {GUILD} to confirm: ").strip()!=GUILD:
        print("Cancelled.");return
    for cmd in COMMANDS:
        # Discord POST is an upsert by type and name; all other commands survive.
        api.call("POST",route,cmd)
        print("Registered /"+cmd["name"])
    print("Ready. Set the Worker Interactions Endpoint URL before using the commands.")

if __name__=="__main__":
    try:
        api=Discord(os.environ.get("DISCORD_BOT_TOKEN") or getpass.getpass("Bot token (hidden): ").strip())
        register(api)
    except (RuntimeError, ValueError, APIError) as exc:
        print("Error:",exc)
        raise SystemExit(1)
