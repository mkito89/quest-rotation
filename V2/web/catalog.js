(function(root,factory){const lib=factory();if(typeof module==='object')module.exports=lib;else root.QRCatalog=lib})(globalThis,()=>{
'use strict';
const normalize=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
// Original mini challenges. No claim that these are live trends or official in-game quests.
// Each entry specifies an observable outcome, a scope and a difficulty. No mandatory grind.
const q=(type,difficulty,minutes,title,description)=>({type,difficulty,minutes,title,description,quality:'game'});
const W=(m,t,d)=>q('win','normal',m,t,d), H=(m,t,d)=>q('win','hard',m,t,d);
const P=(m,t,d)=>q('progress','easy',m,t,d), S=(m,t,d)=>q('skill','normal',m,t,d), X=(m,t,d)=>q('experiment','normal',m,t,d), D=(m,t,d)=>q('discovery','easy',m,t,d);
const legacyProfiles=[
 {names:['Path of Exile 2','PoE2','PoE 2'],ids:['2694490'],quests:[
 P(20,'Self-Found Upgrade','Finde oder crafte ein Ausrüstungsteil mit einem für deinen Build nützlichen Wert. Kein Handel nötig; ein brauchbares Item reicht.'),
 W(30,'Map-Clear','Schließe eine für deinen Build erreichbare Waystone-Map ab. In der Kampagne: besiege stattdessen einen Gebiets-Boss.'),
 H(30,'Boss ohne Tod','Besiege einen erreichbaren Boss, ohne während des Kampfes zu sterben. Maximal zwei Versuche. Kein Hardcore-Charakter nötig.'),
 S(20,'Drei Rare Packs','Besiege drei seltene Gegnergruppen in einem passenden Gebiet ohne zu sterben.'),
 X(20,'Support-Gem Lab','Tausche bei einem aktiven Skill einen kompatiblen Support-Gem. Besiege damit zehn Gegner und einen seltenen Gegner.'),
 P(20,'Crafting-Werkstatt','Nutze ein verfügbares Crafting-Orb auf einem günstigen Item, das du tatsächlich verbessern kannst. Kein wertvolles Pflicht-Crafting.'),
 W(30,'Boss-Rückspiel','Besiege einen bereits bekannten Kampagnen- oder Map-Boss mit deiner aktuellen Ausrüstung.'),
 S(20,'Flask-Control','Besiege einen erreichbaren seltenen Gegner, ohne eine Heilflasche einzusetzen. Kein riskanter Content nötig.')]},
 {names:['ARC Raiders','ARC','ArcRaiders'],ids:['1808500'],quests:[
 W(25,'Zero to Hero','Starte mit einem Free Loadout. Extrahiere erfolgreich mit mindestens einem gefundenen Ausrüstungs-Upgrade.'),
 P(25,'Materialjäger','Bringe aus einem Raid drei verwertbare Materialien für deinen aktuellen Ausbau oder dein Crafting zurück.'),
 S(25,'ARC-Jagd','Schalte drei ARC-Maschinen in einem Raid aus und erreiche anschließend einen Extraktionspunkt.'),
 H(30,'Ghost Extraction','Extrahiere aus einem Raid mit mindestens fünf gefundenen Gegenständen, ohne einen anderen Raider anzugreifen.'),
 D(25,'Loot-Scout','Plündere drei unterschiedliche Gebäude oder Loot-Spots und extrahiere mit mindestens einem Fund aus jedem.'),
 W(25,'Rookie Run','Extrahiere mit günstigem Loadout und einem während der Runde gefundenen Heil- oder Ausrüstungsgegenstand.'),
 X(25,'Recycling-Run','Extrahiere mit mindestens drei Gegenständen, die du im Anschluss für Materialien verwerten kannst.'),
 H(30,'ARC-Trophäe','Besiege eine für dich erreichbare größere ARC-Maschine und extrahiere mindestens ein Teil von ihr.')]},
 {names:['Counter-Strike 2','CS2','Counter Strike 2'],ids:['730'],quests:[
 W(35,'Match Winner','Gewinne ein reguläres Competitive- oder Premier-Match. Maximal ein Match pro Versuch.'),
 S(20,'Utility Specialist','Erziele in einem Match mindestens zwei Flash-Assists oder verursache bei Gegnern insgesamt 100 Schaden mit Granaten.'),
 P(15,'Aim Check','Erziele im Deathmatch mindestens 10 Headshot-Kills in einer Runde.'),
 H(35,'Positive K/D','Beende ein Competitive-Match mit mindestens genauso vielen Kills wie Toden und mindestens 10 Kills.'),
 S(25,'Clutch Moment','Gewinne eine 1v1- oder 1v2-Runde in einem passenden Match. Maximal ein Match.'),
 X(20,'Pistol Practice','Erziele im Deathmatch 10 Kills mit einer Pistole. Keine Teamstrategie im Ranked sabotieren.'),
 W(35,'Round Impact','Gewinne mindestens eine Runde, in der du zwei oder mehr Gegner ausgeschaltet hast.'),
 P(15,'Recoil Control','Erziele im Deathmatch fünf Headshot-Kills mit der AK-47 oder M4.')]},
 {names:['Teamfight Tactics','TFT'],quests:[
 W(40,'Top 4 Finish','Beende eine reguläre TFT-Partie auf Platz 4 oder besser.'),
 H(40,'Lobby Champion','Gewinne eine Partie TFT auf Platz 1. Ein Versuch, kein Pflicht-Grind.'),
 S(35,'Economy Master','Erreiche in einer Partie 50 Gold und beende das Spiel mindestens auf Platz 6.'),
 X(35,'Trait Explorer','Aktiviere einen Trait, den du in deinen letzten drei Partien selten gespielt hast. Beende die Partie auf Platz 6 oder besser.'),
 S(35,'Three-Star Carry','Bringe mindestens eine Einheit auf drei Sterne und beende eine Partie.'),
 W(35,'Comeback Board','Erreiche Platz 4 oder besser, nachdem du während der Partie unter 35 Spieler-HP gefallen bist.'),
 P(35,'Item Completion','Beende eine Partie mit mindestens drei vollständig ausgerüsteten Einheiten (je drei Items), sofern der Modus dies erlaubt.'),
 H(40,'Top 2 Challenge','Erreiche Platz 2 oder besser mit einer anderen Haupt-Carry-Einheit als in deiner letzten Partie.')]},
 {names:['EA SPORTS FC 27','FC 27','EA FC 27','EA SPORTS FC 26','FC 26','EA FC 26','FC 25','EA SPORTS FC 25'],quests:[
 W(20,'Clean Sheet','Gewinne ein vollständiges Match zu null, gegen KI auf deinem üblichen Schwierigkeitsgrad oder online.'),
 W(20,'Hat-Trick Hero','Erziele in einem Match drei Tore mit demselben Spieler.'),
 S(20,'Assist Machine','Erziele in einem Match zwei Tore nach einer Vorlage desselben Spielers.'),
 X(20,'Underdog Win','Gewinne mit einer Mannschaft, deren Sternebewertung niedriger ist als die des Gegners (lokal/KI).'),
 S(20,'Long Shot','Erziele in einem regulären Match ein Tor von außerhalb des Strafraums.'),
 H(20,'Comeback King','Gewinne ein Match, nachdem du mindestens ein Tor zurückgelegen hast.'),
 P(15,'Passing Game','Beende ein vollständiges Match mit mindestens 80 % Passgenauigkeit.'),
 W(20,'Different Formation','Gewinne ein Match mit einer anderen Formation als in deinem letzten Spiel.')]},
 {names:['Elden Ring','EldenRing'],ids:['1245620'],quests:[
 W(25,'Boss Slayer','Besiege einen noch lebenden optionalen Boss, der zu deinem Fortschritt passt.'),
 S(20,'Perfect Dodge','Besiege einen erreichbaren stärkeren normalen Gegner, ohne einen Treffer einzustecken.'),
 X(25,'Weapon Master','Besiege fünf normale Gegner und einen stärkeren Gegner mit einer anderen verfügbaren Waffenklasse.'),
 D(25,'Cave Explorer','Entdecke eine bisher unbesuchte Höhle oder Katakombe und erreiche dort eine Gnade oder den Bossraum.'),
 P(20,'Smithing Run','Sammle einen passenden Schmiedestein und verbessere eine von dir benutzte Waffe, sofern noch möglich.'),
 H(30,'No-Flask Boss','Besiege einen erreichbaren Boss ohne Einsatz der Purpurtränenflasche. Keine Pflicht bei zu hohem Schwierigkeitsgrad.'),
 S(20,'Guard Counter','Besiege drei normale Gegner mit Konterangriffen nach erfolgreichem Blocken, wenn dein Setup es erlaubt.'),
 D(20,'Golden Discovery','Entdecke einen neuen Ort der Gnade oder einen bisher unbesuchten Aussichtspunkt und mache einen Screenshot.')]},
 {names:['World of Warcraft','WoW','World of Warcraft Classic','WoW Classic','WoW Forever'],quests:[
 W(30,'Dungeon Clear','Schließe einen für dein Level erreichbaren Dungeon ab.'),
 P(25,'Quest Chain','Schließe drei zusammenhängende oder benachbarte Quests einer Zone ab.'),
 D(20,'Zone Explorer','Entdecke drei noch nicht aufgedeckte Teilgebiete einer erreichbaren Zone.'),
 S(25,'Rare Hunt','Besiege einen für deinen Charakter erreichbaren seltenen Gegner.'),
 X(20,'Profession Session','Stelle fünf Gegenstände mit einem erlernten Beruf her oder sammle zehn passende Berufsressourcen.'),
 P(20,'Solo Elite','Besiege einen herausfordernden, aber passenden normalen oder Elite-Gegner allein.'),
 W(30,'Battleground Victory','Gewinne ein verfügbares Schlachtfeld; alternativ Dungeon-Clear für PvE-Spieler.'),
 P(20,'Collection Run','Erhalte ein neues Reittier, Haustier, Transmog-Teil oder einen noch fehlenden Sammlungsgegenstand.')]},
 {names:['Aion 2','Aion2'],quests:[
 P(20,'Gear Upgrade','Verbessere ein getragenes Ausrüstungsteil tatsächlich und prüfe deinen Gearscore danach.'),
 W(30,'Dungeon Clear','Schließe eine für deine Stufe und Ausrüstung verfügbare PvE-Instanz ab.'),
 S(20,'Elite Hunter','Besiege drei für deinen Charakter erreichbare Elite- oder stärkere Gegner.'),
 P(20,'Crafting Target','Sammle die Materialien für ein verfügbares Rezept und stelle mindestens einen Gegenstand her.'),
 D(20,'New Territory','Entdecke einen noch nicht besuchten erreichbaren Kartenbereich und einen dortigen Teleport- oder Orientierungspunkt.'),
 X(20,'Combo Practice','Setze eine alternative tatsächlich verfügbare Skill-Kombination gegen fünf Gegner erfolgreich ein.')]},
 {names:['Hearthstone','HS'],quests:[
 W(20,'Ranked Win','Gewinne ein reguläres Match im gewählten Constructed-Modus.'),
 S(20,'Board Clear','Räume in einem Zug mindestens drei gegnerische Diener ab und überlebe den folgenden gegnerischen Zug.'),
 X(20,'Off-Class Victory','Gewinne ein Match mit einer Klasse, die du in deinen letzten drei Spielen nicht verwendet hast.'),
 H(20,'Comeback Win','Gewinne ein Match, nachdem dein Held auf 10 oder weniger Leben gefallen ist.'),
 S(20,'Big Damage Turn','Verursache in einem Zug mindestens 10 Schaden am gegnerischen Helden.'),
 W(30,'Battlegrounds Top 4','Erreiche Platz 4 oder besser in einer Schlachtfeld-Partie.'),
 P(20,'Resource Check','Ziehe in einem Constructed-Match mindestens drei zusätzliche Karten durch Karteneffekte.'),
 X(20,'Deck Experiment','Ersetze eine einzelne Karte in einem bestehenden Deck und gewinne ein normales Match mit dem Deck.')]},
 {names:['Star Citizen','SC'],quests:[
 W(30,'Delivery Complete','Schließe eine verfügbare Liefermission vollständig ab und erhalte die Missionsbelohnung.'),
 D(25,'Landing Tour','Lande erfolgreich an zwei unterschiedlichen Stationen oder Außenposten.'),
 P(30,'Cargo Trader','Liefere mindestens eine kleine Frachtladung vollständig ab, sofern ein passendes Schiff verfügbar ist.'),
 S(30,'Bounty Hunter','Schließe einen für dein Schiff und deinen Ruf erreichbaren Kopfgeldauftrag ab.'),
 X(25,'Mining Sample','Sammle mit verfügbarer Ausrüstung mindestens eine verwertbare Erzladung und bringe sie zurück.'),
 W(30,'Bunker Mission','Schließe einen erreichbaren Bodenauftrag ab und kehre lebend zu deinem Schiff zurück.'),
 P(30,'Salvage Delivery','Verkaufe mindestens eine kleine Menge selbst geborgenen Materials, wenn du Zugriff auf Salvage hast.')]},
 {names:['League of Legends','LoL'],quests:[
 W(35,'Nexus Destroyer','Gewinne ein Match auf der Kluft der Beschwörer.'),
 S(35,'Vision Control','Erreiche in einem regulären Match mindestens 20 Vision Score.'),
 S(35,'Objective Impact','Beteilige dich an zwei neutralen Objectives deines Teams.'),
 H(35,'Carry Performance','Gewinne eine Partie und erreiche mindestens 50 % Kill Participation.'),
 P(20,'CS Practice','Erreiche im Übungstool 70 Vasallenlast-Hits bis Minute 10 ohne Gegner.'),
 X(35,'Champion Pool','Gewinne mit einem vertrauten Champion deiner Rolle, den du in den letzten drei Partien nicht gewählt hast.'),
 W(25,'ARAM Victory','Gewinne eine ARAM-Partie.')]},
 {names:['Diablo IV','Diablo 4','D4'],ids:['2344520'],quests:[
 W(25,'Dungeon Clear','Schließe einen für deine Stufe erreichbaren Dungeon ab.'),
 S(25,'Elite Hunter','Besiege fünf Elite-Gegner in einer Session.'),
 P(20,'Upgrade Found','Finde ein Item, das mindestens einen relevanten Build-Wert verbessert, oder werte ein getragenes Teil auf.'),
 X(25,'Aspect Trial','Rüste einen verfügbaren, zum Build passenden anderen Aspekt aus und besiege damit drei Elite-Gegner.'),
 W(25,'World Event','Schließe zwei erreichbare Welt-Events ab.'),
 H(30,'Flawless Dungeon','Schließe einen passenden Dungeon ohne Charaktertod ab.'),
 D(20,'Sanctuary Explorer','Entdecke einen noch fehlenden Wegpunkt oder einen neuen erreichbaren Kartenbereich.')]},
 {names:['Forza Horizon 5','FH5','Forza Horizon 6','FH6'],ids:['1551360'],quests:[
 W(20,'Podium Finish','Erreiche Platz 1 bis 3 in einem Rennen gegen KI auf deinem normalen Schwierigkeitsgrad.'),
 S(20,'Personal Best','Fahre zwei Zeitrunden auf derselben Strecke und verbessere die erste Zeit.'),
 X(20,'B-Class Winner','Gewinne ein passendes Rennen mit einem legalen B-Klasse-Fahrzeug.'),
 H(20,'No Rewind','Gewinne ein Rennen gegen KI ohne Zurückspulen.'),
 P(15,'Skill Streak','Erreiche eine Skill-Kette von mindestens 10.000 Punkten und sichere sie.'),
 D(20,'Road Trip','Entdecke fünf bisher unentdeckte Straßenabschnitte. Wenn die Karte vollständig ist, nutze Quest-Tausch.'),
 S(15,'Speed Trap','Erreiche an einer verfügbaren Blitzer-Challenge mindestens zwei Sterne.')]},
 {names:['Fortnite'],quests:[
 W(25,'Top 10','Erreiche in Battle Royale oder Zero Build die Top 10.'),
 H(30,'Victory Royale','Gewinne eine reguläre Battle-Royale-Partie.'),
 S(25,'Triple Elimination','Erziele in einer Partie mindestens drei Eliminierungen.'),
 D(20,'Drop Scout','Besuche drei benannte Orte in einer Partie und überlebe mindestens bis Top 25.'),
 X(25,'Different Loadout','Erziele in einer Partie eine Eliminierung mit zwei unterschiedlichen Waffenklassen.'),
 P(20,'Shield Ready','Erreiche volle Gesundheit und volle reguläre Schilde in einer Runde und überlebe bis zum nächsten Sturmkreis.')]},
 {names:['Rocket League'],ids:['252950'],quests:[
 W(15,'Match Winner','Gewinne ein reguläres Match.'),
 S(15,'Playmaker','Erziele zwei Assists in einem Match.'),
 S(15,'Goalkeeper','Erziele mindestens drei Saves in einem Match.'),
 H(15,'Hat-Trick','Erziele mindestens drei Tore in einem Match.'),
 W(15,'Clean Sheet','Gewinne ein Match, ohne dass dein Team ein Gegentor kassiert.'),
 X(15,'Aerial Goal','Erziele ein Tor, nachdem du für den Ballkontakt abgehoben bist.')]},
 {names:['Minecraft','Minecraft Java Edition','Minecraft Bedrock Edition'],quests:[
 P(25,'Diamond Expedition','Finde mindestens einen Diamanten im Survival-Modus und bringe ihn sicher nach Hause.'),
 X(25,'Redstone Workshop','Baue einen funktionierenden einfachen Redstone-Mechanismus, etwa eine automatische Tür.'),
 D(25,'Biome Discovery','Entdecke ein Biom, das du in deiner aktuellen Welt noch nicht besucht hast.'),
 S(20,'Food Supply','Ernte oder beschaffe 16 Lebensmittel und lagere sie ein.'),
 W(25,'Cave Return','Erkunde eine neue Höhle, sammle mindestens 16 Erze insgesamt und kehre lebend zurück.'),
 P(20,'Trading Day','Handle erfolgreich mit drei verschiedenen Dorfbewohnern.'),
 X(25,'Builder Mission','Baue eine Brücke, einen Aussichtsturm oder einen kleinen Stall mit mindestens 32 platzierten Blöcken.')]},
 {names:['Baldur’s Gate 3',"Baldur's Gate 3",'Baldurs Gate 3','BG3'],ids:['1086940'],quests:[
 W(25,'Tactical Encounter','Gewinne eine erreichbare Kampfbegegnung, ohne dass ein Gruppenmitglied kampfunfähig wird.'),
 S(25,'Environment Master','Löse in einem Kampf erfolgreich einen Umwelteffekt aus, etwa durch Feuer, Wasser oder einen Schubser.'),
 X(25,'Spell Combo','Kombiniere in einem Kampf zwei passende Effekte deiner Gruppenmitglieder und gewinne die Begegnung.'),
 D(20,'Hidden Discovery','Entdecke einen verborgenen Raum, eine geheime Passage oder einen bisher unentdeckten Schatz.'),
 P(20,'Persuasion Check','Löse eine erreichbare Dialogsituation mit einer erfolgreichen Überredungs- oder Täuschungsprobe.'),
 H(30,'Resource Efficient','Gewinne einen erreichbaren Kampf ohne Verbrauch einer Schriftrolle oder eines Heiltranks.')]},
 {names:['Battlefield 6','BF6','Battlefield 2042'],quests:[
 W(30,'Objective Win','Gewinne eine reguläre zielbasierte Multiplayer-Runde.'),
 S(25,'Squad Medic','Belebe in einem Match fünf verbündete Spieler wieder, sofern deine Klasse es erlaubt.'),
 P(25,'Capture Specialist','Beteilige dich in einer Runde an drei Zieleroberungen oder Verteidigungen.'),
 S(25,'Supply Specialist','Versorge in einer Runde mindestens fünf Teammitglieder mit Munition oder Heilung.'),
 X(25,'Vehicle Support','Hilf deinem Squad in einer Runde aktiv bei zwei Fahrzeug- oder Zielaktionen.'),
 H(30,'Objective MVP','Beende eine zielbasierte Runde unter den besten fünf deines Teams nach Score.')]},
 {names:['Cyberpunk 2077','Cyberpunk'],ids:['1091500'],quests:[
 W(25,'Gig Complete','Schließe einen verfügbaren Fixer-Auftrag ab.'),
 S(25,'Ghost Gig','Schließe einen erreichbaren Schleich-Auftrag ab, ohne einen Alarm auszulösen.'),
 X(20,'Quickhack Combo','Schalte fünf Gegner durch verfügbare Quickhacks oder eine Kombination aus Quickhack und Waffe aus.'),
 D(20,'Night City Scout','Entdecke drei noch unbekannte Schnellreisepunkte in einem Stadtbezirk.'),
 P(20,'NCPD Cleanup','Schließe zwei verfügbare NCPD-Scanner-Aktivitäten ab.'),
 X(25,'New Combat Style','Schließe eine erreichbare Aktivität mit einer bisher selten verwendeten Waffenklasse ab.')]},
 {names:['The Division 2','Division 2','Tom Clancy’s The Division 2',"Tom Clancy's The Division 2"],ids:['2221490'],quests:[
 W(30,'Control Point Clear','Erobere einen Kontrollpunkt auf deinem normalen Schwierigkeitsgrad.'),
 S(25,'Skill Damage','Schalte in einer Session zehn Gegner mithilfe deiner aktiven Skills aus.'),
 P(20,'Targeted Loot','Erhalte drei Gegenstände aus dem heute gewählten Ziel-Loot-Typ.'),
 W(30,'Mission Clear','Schließe eine erreichbare Haupt- oder Nebenmission vollständig ab.'),
 H(30,'No Down Run','Schließe eine passende Mission ab, ohne kampfunfähig zu werden.'),
 X(25,'Build Test','Tausche einen verfügbaren Skill und schließe damit eine Open-World-Aktivität ab.')]},
 {names:['PokeRogue','PokéRogue'],quests:[
 W(25,'Ten Waves','Schließe zehn aufeinanderfolgende Wellen in einem verfügbaren Run ab.'),
 P(20,'New Catch','Fange in einem Run ein Pokémon, das du in diesem Run noch nicht besitzt.'),
 S(25,'Type Advantage','Gewinne fünf Kämpfe, in denen eine deiner Attacken sehr effektiv trifft.'),
 X(25,'New Starter','Starte einen Run mit einem selten genutzten verfügbaren Starter und erreiche Welle 10.'),
 H(30,'No Faint Stretch','Überstehe fünf aufeinanderfolgende Kämpfe ohne ein kampfunfähiges Pokémon.'),
 W(30,'Boss Wave','Besiege den nächsten erreichbaren Boss eines laufenden Runs.')]},
 {names:['Pokémon','Pokemon','Pokémon Feuerrot','Pokemon Feuerrot','Pokémon Blattgrün','Pokemon Blattgruen','Pokemon Blattgrün','Pokémon Smaragd','Pokemon Smaragd'],quests:[
 P(20,'Three Catches','Fange drei Pokémon einer Art, die noch nicht in deinem aktuellen Team ist.'),
 S(20,'Type Training','Gewinne fünf Kämpfe mit mindestens einem sehr effektiven Angriff.'),
 X(20,'Team Rotation','Nimm ein sonst wenig genutztes verfügbares Pokémon ins Team und gewinne drei Kämpfe damit.'),
 D(20,'Route Scout','Entdecke eine bisher nicht besuchte erreichbare Route, Höhle oder Stadt.'),
 W(30,'Badge Challenge','Besiege den nächsten erreichbaren Arenaleiter; wenn keiner verfügbar ist, tausche die Quest.'),
 H(20,'No Faint Run','Gewinne fünf Kämpfe hintereinander, ohne dass ein Pokémon kampfunfähig wird.')]},
 {names:['Stardew Valley'],ids:['413150'],quests:[
 P(20,'Harvest Day','Ernte mindestens zehn Pflanzen und verkaufe mindestens fünf Erzeugnisse.'),
 S(20,'Fishing Master','Fange fünf Fische an einem Spieltag.'),
 W(25,'Mine Progress','Steige fünf neue oder wiederholte Etagen in den Minen ab und kehre zurück.'),
 D(20,'Community Center','Spende mindestens einen noch fehlenden Gegenstand für ein Bündel, sofern verfügbar.'),
 X(20,'Artisan Day','Verarbeite fünf verfügbare Rohstoffe in Maschinen oder koche ein Rezept.'),
 P(20,'Friendship Day','Schenke drei verschiedenen Dorfbewohnern ein Geschenk, das sie mögen.')]},
 {names:['Grand Theft Auto V','GTA V','GTA 5','Grand Theft Auto V Enhanced','GTA V Enhanced','Grand Theft Auto V Legacy','GTA Online'],ids:['271590','3240220'],quests:[
 W(25,'Mission Passed','Schließe eine verfügbare Story- oder Online-Mission erfolgreich ab.'),
 S(20,'Clean Driver','Fahre zu drei verschiedenen Orten und vermeide einen Fahrzeugtotalschaden.'),
 W(20,'Race Podium','Erreiche bei einem verfügbaren Rennen einen Podiumsplatz.'),
 D(20,'Los Santos Tour','Besuche drei unterschiedliche Stadtbezirke oder Sehenswürdigkeiten und mache je einen Screenshot.'),
 X(25,'New Wheels','Beende ein verfügbares Zeitrennen oder eine Mission mit einem ungewöhnlichen verfügbaren Fahrzeug.'),
 H(25,'Flawless Mission','Schließe eine passende Mission ab, ohne zu sterben oder neu zu starten.')]},
 {names:['Lost Ark'],ids:['1599340'],quests:[
 W(25,'Chaos Clear','Schließe einen für deinen Charakter erreichbaren Chaosdungeon ab.'),
 W(25,'Guardian Hunter','Besiege einen erreichbaren Guardian in einer verfügbaren Aktivität.'),
 P(20,'Una Progress','Schließe zwei verfügbare Una-Aufgaben ab.'),
 X(20,'Skill Lab','Teste im Trainingsbereich eine alternative Skill-Kombination und absolviere eine Kampfsequenz damit.'),
 D(20,'Mokoko Scout','Finde einen noch fehlenden erreichbaren Mokoko-Samen oder einen anderen Sammlungsgegenstand.'),
 P(20,'Honing Progress','Führe eine verfügbare, für dein Ziel sinnvolle Ausrüstungsverbesserung durch; kein Materialkauf erforderlich.')]},
 {names:['The Elder Scrolls V Skyrim','Skyrim','Skyrim Special Edition','The Elder Scrolls V: Skyrim Special Edition'],ids:['72850','489830'],quests:[
 W(25,'Dungeon Clear','Schließe einen erreichbaren Dungeon ab und verlasse ihn lebend.'),
 P(20,'Smithing Day','Stelle drei Gegenstände her oder verbessere ein getragenes Ausrüstungsteil.'),
 D(20,'New Landmark','Entdecke zwei bislang unbekannte Kartenorte.'),
 S(20,'Sneak Archer','Besiege drei Gegner mit erfolgreichen Schleichangriffen, sofern dein Build es ermöglicht.'),
 X(25,'Magic Trial','Besiege fünf passende Gegner mit einem selten genutzten verfügbaren Zauber oder einer anderen Waffe.'),
 P(20,'Alchemy Lab','Stelle drei verschiedene Tränke mit gesammelten Zutaten her.')]},
 {names:['Hades','Hades II','Hades 2'],ids:['1145360','1145350'],quests:[
 W(30,'Boss Clear','Besiege den nächsten erreichbaren Gebiets-Boss in einem Run.'),
 X(25,'Weapon Switch','Beginne einen Run mit einer anderen verfügbaren Waffe und schließe fünf Kampfkammern ab.'),
 S(20,'Flawless Room','Schließe eine Kampfkammer ab, ohne Schaden zu nehmen.'),
 P(20,'Resource Run','Sammle drei verfügbare Ressourcenbelohnungen in einem Run.'),
 H(35,'Two Bosses','Besiege zwei Gebiets-Bosse in einem Run.'),
 X(25,'New Boon','Wähle einen sonst selten genutzten verfügbaren Segen und schließe drei weitere Kampfkammern ab.')]},
 {names:['Helldivers 2','Helldivers II'],ids:['553850'],quests:[
 W(30,'Successful Extraction','Schließe eine Mission erfolgreich ab und extrahiere.'),
 S(25,'Squad Support','Verstärke zwei ausgeschaltete Teammitglieder während einer Mission.'),
 P(25,'Sample Collector','Bringe mindestens fünf gesammelte Proben bei einer Extraktion zurück.'),
 X(25,'Stratagem Trial','Setze ein selten verwendetes verfügbares Stratagem erfolgreich gegen drei Gegner ein.'),
 H(30,'Full Objective','Schließe das Hauptziel und mindestens ein Nebenziel einer Mission ab und extrahiere.'),
 W(25,'No Casualty','Extrahiere aus einer passenden Mission, ohne selbst auszufallen.')]},
 {names:['Warframe'],ids:['230410'],quests:[
 W(20,'Mission Complete','Schließe zwei erreichbare Sternenkarten-Missionen ab.'),
 S(20,'Ability Specialist','Besiege 20 Gegner mit Fähigkeiten deines Warframes.'),
 P(25,'Relic Crack','Öffne ein verfügbares Void-Relikt in einer Fissure-Mission.'),
 X(20,'Loadout Lab','Schließe eine Mission mit einer sonst selten verwendeten verfügbaren Waffe ab.'),
 D(25,'New Node','Schalte einen noch nicht abgeschlossenen Sternenkarten-Knoten frei.'),
 H(25,'Survival 15','Erreiche 15 Minuten in einer erreichbaren Survival-Mission und extrahiere.')]},
 {names:['Overwatch 2','Overwatch'],ids:['2357570'],quests:[
 W(20,'Team Victory','Gewinne eine reguläre Partie.'),
 S(20,'Support Impact','Erreiche in einem Match mindestens zehn Assists, falls du Support spielst.'),
 S(20,'Objective Play','Gewinne eine Runde mit mindestens einer Minute Beteiligung am Missionsziel.'),
 X(20,'Hero Pool','Gewinne mit einem verfügbaren, vertrauten Helden deiner Rolle, den du in den letzten drei Partien nicht gespielt hast.'),
 H(20,'Survivor','Gewinne ein Match mit höchstens drei Toden.'),
 P(20,'Team Fight','Erreiche in einem Match mindestens fünf Eliminierungen und fünf Assists, wenn deine Rolle dies ermöglicht.')]},
 {names:['Valorant'],quests:[
 W(40,'Match Winner','Gewinne ein reguläres Unrated- oder Competitive-Match.'),
 S(20,'Headshot Practice','Erziele in einem Deathmatch mindestens zehn Headshot-Kills.'),
 S(35,'Spike Objective','Pflanze oder entschärfe in einem Match mindestens zweimal den Spike.'),
 X(20,'Pistol Practice','Erziele im Deathmatch zehn Kills mit einer Pistole.'),
 H(40,'Clutch Round','Gewinne eine 1v1- oder 1v2-Situation in einer realen Runde.'),
 S(35,'Positive Score','Beende ein reguläres Match mit mindestens zehn Kills und nicht mehr Toden als Kills.')]},
 {names:['Deep Rock Galactic','DRG'],ids:['548430'],quests:[
 W(30,'Mission Complete','Erfülle das Hauptziel und erreiche die Drop Pod.'),
 P(25,'Mineral Run','Bringe mindestens 30 einer geforderten Missionsressource zum M.U.L.E. oder Abgabepunkt.'),
 S(25,'Team Rescue','Belebe zwei Teammitglieder in einer Mission wieder, falls erforderlich; ansonsten Quest tauschen.'),
 H(30,'Full Clear','Erfülle Haupt- und Nebenziel einer Mission und extrahiere.'),
 X(25,'Class Switch','Schließe eine Mission mit einer anderen verfügbaren Klasse als zuletzt ab.'),
 D(25,'Hidden Loot','Finde und sammle ein erreichbares seltenes Mineral, einen Bonusgegenstand oder ein verstecktes Ereignis in einer Höhle.')]},
 {names:['Terraria'],ids:['105600'],quests:[
 W(25,'Boss Down','Besiege einen für deinen Fortschritt erreichbaren Boss.'),
 P(20,'Ore Expedition','Sammle 30 passende Erze und verhütte sie, sofern möglich.'),
 X(25,'New Weapon Trial','Besiege 15 Gegner mit einer sonst selten genutzten Waffenart.'),
 D(25,'Cavern Explorer','Entdecke einen neuen unterirdischen Bereich und öffne eine bisher ungeöffnete Truhe.'),
 P(20,'NPC Housing','Baue einen neuen gültigen NPC-Wohnraum.'),
 H(25,'Event Survivor','Überstehe ein verfügbares Ingame-Ereignis ohne Tod.')]},
 {names:['Monster Hunter Wilds','Monster Hunter World','Monster Hunter Rise'],ids:['2246340','582010','1446780'],quests:[
 W(30,'Successful Hunt','Schließe eine passende Jagd auf ein großes Monster ab.'),
 S(30,'Part Breaker','Brich bei einer Jagd mindestens zwei Monsterteile.'),
 X(30,'Weapon Trial','Schließe eine erreichbare Jagd mit einer anderen verfügbaren Waffenart ab.'),
 P(20,'Material Hunt','Sammle drei benötigte Materialien für eine konkrete Waffen- oder Rüstungsverbesserung.'),
 H(30,'No Cart','Schließe eine erreichbare Jagd ab, ohne bewusstlos ins Lager gebracht zu werden.'),
 D(20,'Gathering Route','Sammle fünf verwertbare Ressourcen an unterschiedlichen Sammelpunkten.')]},
 {names:['Path of Exile','PoE','PoE1'],ids:['238960'],quests:[
 W(30,'Map Boss','Schließe eine erreichbare Map inklusive Boss ab; in der Kampagne einen Gebiets-Boss.'),
 P(20,'Self-Found Upgrade','Finde oder crafte ein brauchbares Upgrade ohne Handel.'),
 S(20,'Rare Pack Hunter','Besiege fünf Rare Packs in passenden Gebieten.'),
 X(20,'Gem Experiment','Tausche einen verfügbaren Support-Gem und besiege damit drei Rare-Gegner.'),
 H(30,'Deathless Map','Schließe eine passende Map ohne Tod ab.'),
 P(20,'Crafting Session','Verbessere ein günstiges Ausrüstungsteil mit einem verfügbaren Crafting-Orb.')]},
 {names:['Dead by Daylight','DBD'],ids:['381210'],quests:[
 W(20,'Survivor Escape','Entkomme als Überlebender in einem regulären Match.'),
 S(20,'Generator Specialist','Repariere insgesamt mindestens einen vollständigen Generator-Anteil in einem Match.'),
 P(20,'Team Rescue','Rette zwei Mitspieler sicher vom Haken.'),
 W(20,'Killer Victory','Erreiche als Killer mindestens zwei Opfer in einem regulären Match.'),
 X(20,'Perk Experiment','Spiele ein Match mit einem selten genutzten verfügbaren Perk und erreiche ein Rollen-Ziel (Flucht oder zwei Opfer).'),
 H(20,'Chase Survivor','Überlebe eine Verfolgung mindestens 30 Sekunden und entkomme anschließend der Verfolgung.')]},
 {names:['Overcooked! 2','Overcooked 2'],ids:['728880'],quests:[
 W(15,'Three Stars','Erreiche drei Sterne in einem verfügbaren Level.'),
 S(15,'No Burn','Schließe ein Level ab, ohne ein Gericht anbrennen zu lassen.'),
 X(15,'New Kitchen','Schließe ein bisher noch nicht gespieltes erreichbares Level erfolgreich ab.'),
 P(15,'Order Streak','Liefere fünf Bestellungen in Folge in der richtigen Reihenfolge aus.'),
 H(15,'Perfect Service','Schließe ein Level ohne abgelaufene Bestellung ab.')]},
 {names:['Slay the Spire'],ids:['646570'],quests:[
 W(30,'Act Boss','Besiege den nächsten Akt-Boss eines Runs.'),
 S(20,'Perfect Combat','Beende einen normalen Kampf, ohne Schaden zu nehmen.'),
 X(25,'New Character','Starte einen Run mit einem sonst selten gespielten verfügbaren Charakter und besiege drei Gegner.'),
 P(20,'Relic Hunter','Erhalte zwei neue Relikte in einem Run.'),
 H(30,'Elite Double','Besiege zwei Elite-Gegner im selben Run.'),
 X(25,'Card Synergy','Spiele in einem Kampf eine Synergie aus zwei Karten und gewinne den Kampf.')]},
 {names:['The Binding of Isaac Rebirth','The Binding of Isaac: Rebirth','Binding of Isaac'],ids:['250900'],quests:[
 W(25,'Floor Clear','Besiege drei Etagen-Bosse in einem Run.'),
 S(20,'Flawless Boss','Besiege einen Etagen-Boss, ohne während des Kampfes Schaden zu nehmen.'),
 X(25,'Character Switch','Starte mit einem selten genutzten freigeschalteten Charakter und besiege zwei Etagen-Bosse.'),
 P(20,'Item Collector','Sammle fünf unterschiedliche Items in einem Run.'),
 H(30,'Main Boss','Besiege einen für deinen Fortschritt erreichbaren Haupt-Boss in einem Run.')]},
 {names:['No Man’s Sky',"No Man's Sky",'No Mans Sky'],ids:['275850'],quests:[
 D(25,'Planet Explorer','Lande auf drei unterschiedlichen Planeten oder Monden.'),
 P(20,'Scanner Expert','Scanne fünf bisher unbekannte Flora- oder Fauna-Arten.'),
 X(25,'Base Builder','Baue eine funktionale kleine Basiserweiterung mit mindestens fünf Bauteilen.'),
 W(30,'Mission Complete','Schließe einen verfügbaren Missionsauftrag ab.'),
 S(20,'Space Battle','Gewinne einen für dein Schiff erreichbaren Weltraumkampf.'),
 D(20,'New System','Warpe in ein bisher unbesuchtes Sternensystem.')]},
 {names:['The Finals','THE FINALS'],ids:['2073850'],quests:[
 W(25,'Cashout Win','Gewinne ein reguläres Cashout-Match.'),
 S(25,'Cashout Specialist','Beteilige dich in einer Runde an zwei erfolgreichen Cashouts.'),
 P(20,'Squad Rescue','Belebe zwei Teammitglieder in einem Match wieder.'),
 X(25,'Build Switch','Schließe eine normale Partie mit einer anderen verfügbaren, vertrauten Klasse ab.'),
 H(25,'Objective Carry','Gewinne eine Partie und beteilige dich an mindestens zwei erfolgreichen Zielaktionen.'),
 S(20,'Assist Focus','Erreiche fünf Assists in einer Partie.')]},
 {names:['DRAGON BALL: Sparking! ZERO','Dragon Ball Sparking Zero','DB Sparking Zero'],ids:['1790600'],quests:[
 W(20,'Underdog Victory','Gewinne einen Kampf mit einem verfügbaren Charakter, den du selten spielst.'),
 S(15,'Vanishing Master','Führe in einem Kampf drei erfolgreiche Ausweich- oder Konteraktionen aus.'),
 P(20,'Episode Clear','Schließe eine verfügbare Episode oder einen erreichbaren Kampf im Episodenmodus ab.'),
 X(15,'Team Switch','Gewinne einen Teamkampf mit einer anderen verfügbaren Teamzusammenstellung.'),
 H(20,'Perfect Finish','Gewinne einen erreichbaren Kampf, ohne einen Charakter zu verlieren.'),
 S(15,'Ki Management','Gewinne einen Kampf und führe mindestens eine erfolgreiche Spezialattacke aus.')]},

];
// A reviewed catalog is data, never executable remote code. A full valid snapshot replaces the reviewed packs atomically.
const bundled=typeof module==='object'?require('./catalog24-data.js'):globalThis.QRCatalogData;
let revision=0;let profiles=[];
const validText=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
function validSnapshot(data){
 if(!data||data.schema!==1||!Number.isSafeInteger(data.revision)||data.revision<1||!Array.isArray(data.profiles)||!data.profiles.length||data.profiles.length>200)return false;
 const names=new Set(),ids=new Set();
 for(const p of data.profiles){
  if(!p||!Array.isArray(p.names)||!p.names.length||p.names.length>15||!Array.isArray(p.ids)||p.ids.length>10||!Array.isArray(p.quests)||p.quests.length<5||p.quests.length>60)return false;
  for(const name of p.names){if(!validText(name,160)||!normalize(name)||names.has(normalize(name)))return false;names.add(normalize(name))}
  for(const id of p.ids){if(typeof id!=='string'||!/^([1-9]\d{0,9})$/.test(id)||ids.has(id))return false;ids.add(id)}
  const titles=new Set();for(const q of p.quests){
   if(!q||q.quality!=='game'||q.revision!==data.revision||!validText(q.title,160)||!validText(q.description,1000)||!validText(q.anchor,100)||!validText(q.requirement,200)||titles.has(normalize(q.title))||!['win','skill','progress','discovery','experiment'].includes(q.type)||!['easy','normal','hard'].includes(q.difficulty)||!Number.isInteger(q.minutes)||q.minutes<1||q.minutes>60)return false;
   try{const u=new URL(q.source?.url);if(u.protocol!=='https:'||u.username||u.password||!validText(q.source.provider,60)||q.source.kind!=='mechanic')return false}catch{return false}titles.add(normalize(q.title));
  }
 }
 return true;
}
function install(data){
 if(!validSnapshot(data)||data.revision<=revision)return false;
 const incoming=data.profiles.map(p=>({names:p.names.slice(),ids:p.ids.slice(),quests:p.quests.map(q=>({...q,source:{...q.source}}))}));
 const taken=new Set(incoming.flatMap(p=>p.names.map(normalize))),takenIds=new Set(incoming.flatMap(p=>p.ids));
 profiles.splice(0,profiles.length,...incoming,...legacyProfiles.filter(p=>!p.names.some(x=>taken.has(normalize(x)))&&!(p.ids||[]).some(x=>takenIds.has(String(x)))));
 revision=data.revision;return true;
}
if(!install(bundled))throw Error('Invalid bundled challenge catalog');
function find(name,appid){if(appid){const exact=profiles.find(p=>(p.ids||[]).includes(String(appid)));if(exact)return exact}const key=normalize(name);return profiles.find(p=>p.names.some(n=>normalize(n)===key))||null}
// Genre-specific offline templates: concrete objectives and explicit prerequisites.
// No genre without evidence => no suggestion, instead of a universal filler task.
const generic=(type,difficulty,minutes,title,description,anchor,requirement)=>({type,difficulty,minutes,title,description,anchor,requirement,quality:'genre'});
const genreNames={
 shooter:'Shooter',extraction:'Extraction Shooter',battleRoyale:'Battle Royale',racing:'Racing / Sim Racing',arpg:'Action RPG',rpg:'RPG',mmo:'MMO',strategy:'Strategy / RTS',moba:'MOBA',autoBattler:'Auto Battler',survival:'Survival / Crafting',sports:'Sports',card:'Card / Deckbuilder',simulation:'Simulation / Management',platform:'Platformer',puzzle:'Puzzle',fighting:'Fighting',roguelike:'Roguelike / Roguelite',adventure:'Adventure'
};
const genrePools={
 shooter:[
  generic('skill','easy',15,'Präzisionsrunde','Erziele fünf Eliminierungen mit einer Pistole in einem Trainings- oder freien Modus.','Pistolen','Pistole und geeigneter Modus verfügbar'),
  generic('win','normal',25,'Matchpunkt','Gewinne ein vollständiges Team-Match.','Team-Match','Team-Match mit Sieger verfügbar'),
  generic('skill','hard',25,'Doppelschlag','Erziele in einer Runde zwei Eliminierungen, ohne dazwischen zu sterben.','Kampf','Rundenbasierter Modus mit Eliminierungen verfügbar'),
  generic('experiment','normal',20,'Waffenmeister','Erziele je fünf Eliminierungen mit zwei verschiedenen Waffenklassen in einem freien Modus.','Waffenklassen','Zwei Waffenklassen und freier Modus verfügbar')],
 extraction:[
  generic('progress','easy',20,'Sicher zurück','Extrahiere erfolgreich mit mindestens einem gefundenen Gegenstand.','Extraktion','Extraktionsmodus mit Beute verfügbar'),
  generic('discovery','normal',25,'Loot-Scout','Plündere drei unterschiedliche Gebäude oder Loot-Orte und extrahiere mit einem Fund aus jedem.','Loot-Orte','Drei erreichbare Loot-Orte und Extraktionspunkt'),
  generic('win','hard',30,'Low-Budget-Run','Extrahiere mit mindestens fünf gefundenen Gegenständen, nachdem du mit deiner günstigsten verfügbaren Ausrüstung gestartet bist.','Loadout','Ausrüstung wählbar; Extraktion mit Beute möglich'),
  generic('experiment','normal',25,'Stiller Rückzug','Extrahiere erfolgreich, ohne während des Raids einen anderen Spieler anzugreifen.','Extraktion','PvPvE-Extraktionsmodus verfügbar')],
 battleRoyale:[
  generic('progress','easy',20,'Überlebensrunde','Überlebe, bis nur noch die Hälfte der gestarteten Spieler oder Teams übrig ist.','Battle Royale','Anzeige verbleibender Spieler oder Teams'),
  generic('discovery','normal',20,'Neuer Landeplatz','Lande an einem Ort, den du in deiner letzten Partie nicht besucht hast, und überlebe bis zum ersten Zonenwechsel.','Landung','Freie Landeposition und Zonenmechanik'),
  generic('skill','normal',25,'Top Ten','Beende eine Partie unter den letzten zehn Spielern oder Teams.','Platzierung','Platzierung sichtbar; mehr als zehn Teilnehmer'),
  generic('win','hard',30,'Siegerkreis','Gewinne eine vollständige Battle-Royale-Partie.','Battle Royale','Regulärer Modus verfügbar')],
 racing:[
  generic('skill','easy',15,'Saubere Runde','Fahre zwei vollständige gültige Zeitrunden hintereinander ohne Neustart.','Zeitfahren','Zeitfahrmodus und gültige Runden verfügbar'),
  generic('skill','normal',20,'Negative Split','Fahre drei gültige Runden mit demselben Auto und Layout; jede schneller als die vorherige.','Rundenzeiten','Rundenzeiten und gleiches Auto/Layout'),
  generic('win','hard',25,'Podium ohne Reset','Beende ein Rennen unter den ersten drei, ohne neu zu starten.','Rennen','Rennen mit mindestens vier Teilnehmern'),
  generic('experiment','normal',20,'Kameratest','Fahre eine gültige Zeitrunde aus deiner üblichen Kameraperspektive und eine zweite aus der Cockpit-Perspektive.','Kameraperspektive','Cockpit-Ansicht und Rundenzeiten verfügbar')],
 arpg:[
  generic('progress','easy',20,'Rare-Jagd','Besiege drei seltene Gegner oder Elite-Gegner in einem erreichbaren Gebiet.','Elite-Gegner','Seltene oder Elite-Gegner verfügbar'),
  generic('skill','normal',25,'Boss ohne Tod','Besiege einen erreichbaren Boss ohne Charaktertod.','Bosskampf','Erreichbarer Boss vorhanden'),
  generic('experiment','normal',25,'Build-Labor','Setze eine alternative verfügbare Hauptfähigkeit ein und besiege damit zehn normale Gegner und einen Elite-Gegner.','Build','Alternative Hauptfähigkeit und Elite-Gegner verfügbar'),
  generic('discovery','easy',20,'Klassenwechsel','Starte einen neuen Charakter einer bisher ungespielten Klasse und erreiche Stufe 4.','Charakterklasse','Freier Charakterplatz; Klassen und Level verfügbar'),
  generic('skill','hard',30,'Elite-Serie','Besiege drei Elite-Gegner am Stück ohne Tod.','Elite-Gegner','Drei erreichbare Elite-Gegner')],
 rpg:[
  generic('progress','easy',20,'Nebenquest','Schließe eine offene Nebenquest ab.','Nebenquest','Mindestens eine erreichbare Nebenquest'),
  generic('discovery','normal',20,'Unbekannter Ort','Entdecke auf der Karte zwei bisher unbesuchte benannte Orte.','Weltkarte','Erkundbare Karte mit benannten Orten'),
  generic('experiment','normal',25,'Andere Klasse','Spiele einen neuen Charakter einer bisher nicht gespielten Klasse bis Stufe 4.','Charakterklasse','Klassenwahl, Level und freier Charakterslot'),
  generic('skill','hard',30,'Boss ohne Tod','Besiege einen für deinen Fortschritt geeigneten Boss ohne zu sterben.','Bosskampf','Boss und Charaktertod vorhanden')],
 mmo:[
  generic('progress','easy',20,'Questkette','Schließe drei offene Quests derselben Zone ab.','Quests','Drei erreichbare Quests einer Zone'),
  generic('win','normal',30,'Instanz-Abschluss','Schließe einen für dein Level erreichbaren Dungeon vollständig ab.','Dungeon','Erreichbarer Dungeon verfügbar'),
  generic('experiment','normal',25,'Neue Rolle','Schließe eine passende Instanz in einer Rolle ab, die du sonst nicht spielst.','Gruppenrollen','Alternative Rolle und passende Gruppe verfügbar'),
  generic('skill','hard',30,'Saubere Instanz','Schließe einen erreichbaren Dungeon ohne eigenen Charaktertod ab.','Dungeon','Erreichbarer Dungeon verfügbar'),
  generic('discovery','easy',20,'Neue Klasse','Spiele eine bisher ungespielte Klasse bis Stufe 4.','Klasse','Freier Charakterslot und Klassen verfügbar')],
 strategy:[
  generic('progress','easy',20,'Wirtschaftsstart','Erreiche in einer selbst gewählten KI-Partie 20 Arbeiter oder Wirtschaftseinheiten.','Wirtschaft','Arbeiter oder Wirtschaftseinheiten verfügbar'),
  generic('win','normal',30,'Strategischer Sieg','Gewinne eine reguläre Partie gegen die KI auf deinem üblichen Schwierigkeitsgrad.','Partie','KI-Gegner und Siegbedingung verfügbar'),
  generic('experiment','normal',30,'Fraktionswechsel','Gewinne eine KI-Partie mit einer anderen Fraktion als in deiner letzten Partie.','Fraktion','Mindestens zwei spielbare Fraktionen'),
  generic('win','hard',40,'Eine Stufe höher','Gewinne eine KI-Partie eine Schwierigkeitsstufe über deiner üblichen.','KI-Schwierigkeit','Höhere KI-Stufe verfügbar')],
 moba:[
  generic('skill','easy',20,'Teamhilfe','Erziele mindestens fünf Assists in einer regulären Partie.','Assists','Partie und Assist-Statistik verfügbar'),
  generic('win','normal',35,'Team-Sieg','Gewinne ein vollständiges reguläres Match.','Team-Match','Reguläres Match verfügbar'),
  generic('experiment','normal',35,'Neuer Held','Spiele eine ungewertete Partie mit einem verfügbaren Helden, den du in deinen letzten fünf Spielen nicht gewählt hast.','Heldenwahl','Ungewertetes Match und alternativer Held'),
  generic('skill','hard',35,'Positive Bilanz','Gewinne eine Partie mit mehr Eliminierungen plus Assists als Toden.','Match-Statistik','Eliminierungen, Assists und Tode sichtbar')],
 autoBattler:[
  generic('progress','easy',30,'Upgrade-Plan','Bringe in einer Partie mindestens eine Einheit auf die höchste reguläre Upgrade-Stufe.','Einheiten-Upgrades','Einheiten lassen sich kombinieren/upgraden'),
  generic('win','normal',35,'Obere Hälfte','Beende eine Partie in der oberen Hälfte der Teilnehmer.','Platzierung','Endplatzierung verfügbar'),
  generic('experiment','normal',35,'Neuer Carry','Beende eine Partie in der oberen Hälfte mit einer anderen Hauptschadenseinheit als zuletzt.','Teamaufbau','Alternative Einheiten und Platzierung'),
  generic('win','hard',40,'Lobby-Champion','Gewinne eine vollständige Partie auf Platz 1.','Platzierung','Partie mit Rangliste verfügbar')],
 survival:[
  generic('progress','easy',20,'Vorratslager','Sammle je zehn Einheiten von zwei verschiedenen Bau- oder Craftingmaterialien.','Ressourcen','Zwei sammelbare Materialien verfügbar'),
  generic('experiment','normal',20,'Werkzeugwechsel','Stelle ein Werkzeug her, das du in dieser Session noch nicht hergestellt hast, und benutze es fünfmal.','Crafting','Werkzeugrezept und benötigte Ressourcen vorhanden'),
  generic('discovery','normal',25,'Fernab vom Lager','Entdecke zwei neue benannte Kartenorte und kehre lebend zu deiner Basis zurück.','Erkundung','Basis und benannte Kartenorte verfügbar'),
  generic('skill','hard',25,'Überlebensnacht','Überlebe einen kompletten Nachtzyklus außerhalb deiner Basis ohne zu sterben.','Tag-Nacht-Zyklus','Gefährliche Nacht und Basis vorhanden')],
 sports:[
  generic('skill','easy',15,'Punktgewinn','Erziele mindestens einen eigenen Punkt in einem regulären Match.','Punktestand','Sportart mit eigenen Punkten'),
  generic('win','normal',20,'Match Winner','Gewinne ein vollständiges Match auf deiner üblichen Schwierigkeit oder online.','Match','Siegbedingung verfügbar'),
  generic('experiment','normal',20,'Aufstellungswechsel','Gewinne ein KI-Match mit einer anderen Startaufstellung oder einem anderen verfügbaren Athleten als zuletzt.','Aufstellung','KI-Match und auswählbare Aufstellung/Athleten'),
  generic('win','hard',25,'Comeback','Gewinne ein Match nach einem zwischenzeitlichen Rückstand.','Punktestand','Match mit Rückstand möglich')],
 card:[
  generic('progress','easy',15,'Neue Karten','Spiele drei verschiedene Karten aus deinem Deck in einer Partie.','Kartenspiel','Deck und reguläre Partie verfügbar'),
  generic('win','normal',20,'Deck-Sieg','Gewinne eine vollständige Partie mit deinem vorhandenen Deck.','Deck','Partie mit Siegbedingung'),
  generic('experiment','normal',20,'Deck-Labor','Tausche vor einer ungewerteten Partie drei Karten gegen verfügbare Karten aus deiner Sammlung und gewinne mit dem neuen Deck.','Deckbau','Deckeditor, Ersatzkarten und ungewertete Partie'),
  generic('win','hard',25,'Serie','Gewinne zwei aufeinanderfolgende Partien mit demselben Deck.','Deck','Zwei reguläre Partien möglich')],
 simulation:[
  generic('progress','easy',20,'Auftragsbuch','Schließe einen vollständig verfügbaren Auftrag mit allen Pflichtzielen ab.','Aufträge','Auftrag mit klaren Pflichtzielen'),
  generic('skill','normal',25,'Effizienztest','Wiederhole einen abgeschlossenen Auftrag und verbessere die benötigte Zeit bei gleichem Ergebnis.','Auftragszeit','Wiederholbarer Auftrag und Zeitmessung'),
  generic('experiment','normal',25,'Budgetplan','Schließe ein verfügbares Szenario ab, ohne mehr als die Hälfte des Startbudgets auszugeben.','Budget','Szenario mit Budget und Abschlussziel'),
  generic('skill','hard',30,'Fehlerfreier Auftrag','Schließe einen vollständigen Auftrag ohne Strafpunkte ab.','Auftrag','Aufträge mit Strafpunktesystem')],
 platform:[
  generic('progress','easy',15,'Level Clear','Schließe ein bisher nicht abgeschlossenes verfügbares Level ab.','Level','Neues Level verfügbar'),
  generic('skill','normal',20,'Sammellauf','Sammle in einem Level alle sichtbaren optionalen Sammelobjekte und erreiche das Ziel.','Sammelobjekte','Level mit Sammelobjekten und Ziel'),
  generic('experiment','normal',20,'Zeitlauf','Wiederhole ein bekanntes Level und verbessere deine erste Abschlusszeit.','Levelzeit','Wiederholbares Level; Zeitmessung möglich'),
  generic('skill','hard',20,'Ohne Neustart','Schließe ein bekanntes Level ohne Tod oder Neustart ab.','Level','Wiederholbares Level mit Fehlversuchen')],
 puzzle:[
  generic('progress','easy',15,'Rätsel-Duo','Löse zwei noch ungelöste Rätsel.','Rätsel','Zwei erreichbare Rätsel'),
  generic('skill','normal',20,'Ohne Hilfe','Löse ein neues Rätsel ohne Hinweise oder Lösungshilfe.','Rätsel','Neues lösbares Rätsel'),
  generic('experiment','normal',20,'Weniger Züge','Löse ein bereits bekanntes zugbasiertes Rätsel mit mindestens einem Zug weniger als beim ersten Versuch.','Zugzahl','Wiederholbares Rätsel und Zugzähler'),
  generic('skill','hard',25,'Drei am Stück','Löse drei neue Rätsel hintereinander ohne Hinweise.','Rätsel','Drei erreichbare Rätsel')],
 fighting:[
  generic('skill','easy',15,'Combo-Training','Führe eine Combo mit mindestens drei Treffern im Trainingsmodus fünfmal aus.','Combo','Trainingsmodus und Combo-Zähler'),
  generic('win','normal',20,'Dreikampf','Gewinne zwei vollständige Kämpfe gegen die KI.','Kampf','KI-Kämpfe verfügbar'),
  generic('experiment','normal',20,'Neuer Kämpfer','Gewinne einen KI-Kampf mit einem Kämpfer, den du in der letzten Session nicht gespielt hast.','Kämpferwahl','Alternativer Kämpfer verfügbar'),
  generic('skill','hard',25,'Perfect Round','Gewinne eine Kampfrunde, ohne Schaden einzustecken.','Runde','Rundenbasierter Kampfmodus')],
 roguelike:[
  generic('progress','easy',15,'Erster Meilenstein','Erreiche in einem neuen Run den zweiten Abschnitt oder das zweite Gebiet.','Run','Run mit aufeinanderfolgenden Abschnitten'),
  generic('skill','normal',25,'Boss-Barriere','Besiege den ersten Boss eines neuen Runs.','Boss','Run mit Bossgegner'),
  generic('experiment','normal',20,'Anderer Start','Starte mit einer anderen freigeschalteten Startwaffe oder Figur als zuletzt und erreiche den zweiten Abschnitt.','Startauswahl','Alternative Startwaffe/Figur und mehrere Abschnitte'),
  generic('win','hard',35,'Run gewonnen','Schließe einen vollständigen erreichbaren Run erfolgreich ab.','Run','Run mit Abschlussbedingung')],
 adventure:[
  generic('discovery','easy',20,'Kartenentdecker','Entdecke zwei bisher unbesuchte benannte Orte auf der Spielkarte.','Karte','Erkundbare Karte mit benannten Orten'),
  generic('progress','normal',25,'Nebenpfad','Schließe eine noch offene optionale Quest vollständig ab.','Nebenquest','Erreichbare Nebenquest vorhanden'),
  generic('experiment','normal',20,'Rätsel ohne Hilfe','Löse ein noch offenes Rätsel ohne Hinweise oder externe Lösung.','Rätsel','Erreichbares Rätsel vorhanden'),
  generic('skill','hard',30,'Kapitel ohne Tod','Schließe einen erreichbaren Abschnitt oder ein Kapitel ohne Tod oder Neustart ab.','Kapitel','Abschnitt mit Abschluss und Fehlversuchen')]
};
// The specific football series should never receive career/kick-off suggestions.
// Older editions are not asserted to have live servers; availability is explicit.
const footballPools=[
 generic('skill','easy',20,'Der Joker','Erziele in einem Ultimate-Team-Match ein Tor mit einem eingewechselten Spieler.','Ultimate Team','Ultimate Team online verfügbar; Ersatzspieler vorhanden'),
 generic('win','normal',20,'UT-Matchsieg','Gewinne ein vollständiges Ultimate-Team-Match.','Ultimate Team','Ultimate Team und spielbarer Matchmodus verfügbar'),
 generic('experiment','normal',20,'Bronze trifft','Erziele in einem Ultimate-Team-Match ein Tor mit einem Bronze-Feldspieler.','Ultimate Team','Ultimate Team verfügbar; Bronze-Feldspieler im Verein'),
 generic('win','hard',20,'Bronze-Torwart','Gewinne ein Ultimate-Team-Match mit einem Bronze-Torwart, der bis zum Abpfiff im Tor bleibt.','Ultimate Team','Ultimate Team verfügbar; Bronze-Torwart im Verein'),
 generic('experiment','normal',20,'Gleiche Nation','Gewinne ein Ultimate-Team-Match mit mindestens sieben Spielern derselben Nation in der Startelf.','Ultimate Team','Ultimate Team verfügbar; sieben passende Spieler im Verein'),
 generic("experiment","easy",15,"Lieblingsverein","Integriere einen Spieler deines Lieblingsvereins in deine aktuelle Ultimate-Team-Startelf und spiele mit ihm eine vollständige Partie.","Ultimate Team","Ultimate Team verfügbar; passender Spieler im Verein oder bezahlbar mit vorhandenen Münzen"),
 generic("experiment","easy",15,"Heimatelf","Setze einen Spieler aus deiner Heimatnation in die Startelf und spiele eine Partie mit ihm.","Ultimate Team","Ultimate Team verfügbar; passender Spieler"),
 generic("skill","normal",20,"Verteidiger trifft","Erziele in einer Partie ein Tor mit einem Karten-Innenverteidiger.","Ultimate Team","Ultimate Team verfügbar; Innenverteidiger"),
 generic("skill","normal",20,"Kopfball-Finale","Erziele ein Kopfballtor.","Ultimate Team","Ultimate Team verfügbar; Ultimate Team verfügbar"),
 generic("skill","normal",20,"Eckball-Tor","Erziele im selben Angriff nach einer Ecke ein Tor.","Ultimate Team","Ultimate Team verfügbar; Ecke"),
 generic("experiment","normal",20,"Lieblingsliga","Spiele eine Partie mit mindestens sechs Startern aus einer Liga deiner Wahl.","Ultimate Team","Ultimate Team verfügbar; sechs passende Spieler"),
 generic("experiment","normal",20,"Vereinsblock","Gewinne ein Ultimate-Team-Match mit mindestens vier Spielern desselben realen Vereins in der Startelf.","Ultimate Team","Ultimate Team verfügbar; vier passende Spieler"),
 generic("experiment","easy",10,"Chemie-Feinschliff","Verbessere die Gesamtchemie der aktuellen Elf ohne Spielerkauf.","Ultimate Team","Ultimate Team verfügbar; Chemie nicht maximal"),
 generic("experiment","easy",15,"Doppelspitze","Spiele eine Partie mit einer Formation mit zwei Mittelstürmern.","Ultimate Team","Ultimate Team verfügbar; passende Formation"),
 generic("win","hard",20,"Rückstand gedreht","Gewinne ein Ultimate-Team-Match, nachdem du mindestens ein Tor zurückgelegen hast.","Ultimate Team","Ultimate Team verfügbar; spielbarer Modus; spielbarer Modus; Rückstand muss entstehen"),
 generic("experiment","normal",20,"Silberstreifen","Starte ein Ultimate-Team-Match mit mindestens drei Silber-Spielern und gewinne es, ohne diese drei auszuwechseln.","Ultimate Team","Ultimate Team verfügbar; Squad Battles verfügbar; Drei einsetzbare Silber-Spieler im Verein"),
 generic("win","hard",20,"Weiße Weste","Gewinne ein Ultimate-Team-Match ohne Gegentor.","Ultimate Team","Ultimate Team verfügbar; Ultimate Team und spielbarer Modus"),
 generic("skill","normal",20,"Drei Torschützen","Erziele in einem Ultimate-Team-Match Tore mit drei verschiedenen Spielern.","Ultimate Team","Ultimate Team verfügbar; Ultimate Team und Squad Battles verfügbar"),
 generic("skill","easy",20,"Vorlagen-Duo","Spiele in einem Ultimate-Team-Match zwei Torvorlagen mit demselben Spieler.","Ultimate Team","Ultimate Team verfügbar; Ultimate Team und Squad Battles verfügbar"),
 generic("experiment","normal",20,"Ohne Verkauf","Ersetze zwei Starter durch vorhandene Club-Items ohne Münzen auszugeben und gewinne eine Partie mit dieser Elf.","Ultimate Team","Ultimate Team verfügbar; zwei Ersatzspieler")
];
const footballTitle=name=>/^(?:(?:ea sports |ea )?fc|(?:ea sports )?fifa) (?:\d{2}|20\d{2})$/.test(normalize(name));
const genreKey=value=>Object.hasOwn(genrePools,value)?value:'';
function detectGenre(p){
 if(!p)return '';
 const tags=Array.isArray(p.genres)?p.genres.join(' '):String(p.genres||'');
 const description=String(p.description||'');
 // Specific subgenres take precedence over broad store labels; avoid inferring
 // a genre from unrelated marketing words such as "survival" or "strategy".
 const specific=[
 ['extraction',/\bextraction[ -]shooter\b/i],['battleRoyale',/\bbattle royale\b/i],
 ['mmo',/\b(?:mmorpg|mmo|massively multiplayer online(?: role.playing)?)\b/i],
 ['autoBattler',/\bauto[ -]?battler\b/i],['moba',/\b(?:moba|multiplayer online battle arena)\b/i],
 ['arpg',/\b(?:action[ -]rpg|arpg|action role.playing)\b/i],
 ['roguelike',/\b(?:rogue[ -]?like|rogue[ -]?lite)\b/i],
 ['survival',/\b(?:survival game|survival crafting|survival sandbox|open.world survival)\b/i]
 ];
 const general=[
 ['racing',/\b(?:racing|rally|motorsport|driving game)\b/i],['sports',/\b(?:sports?|football game|soccer game)\b/i],
 ['shooter',/\b(?:shooter|shooting game|first.person shooter|third.person shooter)\b/i],
 ['card',/\b(?:card(?: game| & board game)?|deck[ -]?build(?:er|ing)?|collectible card)\b/i],
 ['fighting',/\b(?:fighting game|fighting)\b/i],['rpg',/\b(?:role.playing|rpg|soulslike)\b/i],
 ['strategy',/\b(?:strategy|tactical strategy|real.time strategy|turn.based strategy|tactical)\b/i],
 ['simulation',/\b(?:simulator|simulation|management game|city.building)\b/i],
 ['platform',/\b(?:platformer|platform game|platform|metroidvania)\b/i],
 ['puzzle',/\b(?:puzzle game|puzzle)\b/i],['adventure',/\b(?:adventure game|adventure)\b/i],
 ['survival',/\bsurvival\b/i]
 ];
 const categoryText=String(p.categories||''), strong=tags+' '+description;
 const match=specific.find(([,re])=>re.test(strong));if(match)return match[0];
 const exact=general.find(([,re])=>re.test(tags));if(exact)return exact[0];
 // Description fallback: only infer from explicit genre phrases, not isolated
 // words like "strategy"/"action"/"management".
 const phrases=[['racing',/\b(?:racing game|racing simulator|driving simulator)\b/i],['sports',/\b(?:sports game|football game|soccer game)\b/i],['shooter',/\b(?:shooter|shooting game)\b/i],['card',/\b(?:card game|deckbuilder|deck.building game)\b/i],['fighting',/\bfighting game\b/i],['rpg',/\b(?:role.playing game|rpg)\b/i],['strategy',/\b(?:strategy game|real.time strategy|turn.based strategy)\b/i],['simulation',/\b(?:simulation game|simulator|management game)\b/i],['platform',/\b(?:platformer|platform game)\b/i],['puzzle',/\bpuzzle game\b/i],['adventure',/\badventure game\b/i]];
 return phrases.find(([,re])=>re.test(description+' '+categoryText))?.[0]||'';
}
// Research can refine broad metadata, but never silently override a player's
// explicit category choice or change between unrelated genres.
function refineGenre(current,detected,manual=false){
 const old=genreKey(current),next=genreKey(detected);
 if(manual||!next)return old;
 const refinements={shooter:['extraction','battleRoyale'],rpg:['arpg','mmo'],strategy:['moba','autoBattler'],adventure:['platform','roguelike'],survival:['extraction']};
 return !old||refinements[old]?.includes(next)?next:old;
}
const localChallenges=[];
function ideas(name,genre,appid){
 // Exact reviewed packs first, including FC 27. Unreviewed football editions
 // get their own conditional Ultimate Team pool rather than broad sports tasks.
 const p=find(name,appid);if(p)return p.quests.map(q=>({...q}));
 const pool=footballTitle(name)?footballPools:genrePools[genreKey(genre)]||[];
 return pool.map(q=>({...q}));
}
function enrich(g){return ideas(g.name,g.genre,g.steamAppId)}
const gameplayCatalog=profiles.map(p=>({names:p.names,quests:p.quests}));
return {profiles,find,ideas,enrich,genrePools,genreNames,genreKey,detectGenre,refineGenre,normalize,gameplayCatalog,definitions:[],localChallenges,validSnapshot,install,get revision(){return revision}};
});
