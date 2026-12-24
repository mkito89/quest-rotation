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
const generic=(type,difficulty,minutes,title,description,quality='genre')=>({type,difficulty,minutes,title,description,quality});
const genrePools={
 shooter:[generic('skill','normal',20,'Treffer-Serie','Erziele in einer geeigneten Partie zehn Eliminierungen.'),generic('win','normal',25,'Mission oder Match gewinnen','Gewinne eine reguläre Partie oder beende eine erreichbare Kampfmission erfolgreich.'),generic('experiment','normal',20,'Waffenwechsel','Erziele fünf Eliminierungen mit einer selten genutzten verfügbaren Waffenart.')],
 rpg:[generic('progress','easy',20,'Quest-Abschluss','Schließe zwei erreichbare Quests ab.'),generic('win','normal',25,'Boss besiegen','Besiege einen für deinen Fortschritt erreichbaren Boss.'),generic('skill','hard',25,'Flawless Encounter','Besiege einen erreichbaren stärkeren Gegner ohne Charaktertod.')],
 racing:[generic('win','normal',20,'Podium','Erreiche Top 3 in einem Rennen.'),generic('skill','normal',20,'Zeitvergleich','Fahre zwei Zeitrunden und verbessere deine erste Zeit.'),generic('win','hard',20,'Sieg ohne Neustart','Gewinne ein Rennen ohne Neustart.')],
 strategy:[generic('win','normal',30,'Sieg','Gewinne eine erreichbare Partie.'),generic('experiment','normal',25,'Andere Strategie','Gewinne eine Partie mit einer anderen verfügbaren Startstrategie als zuletzt.')],
 survival:[generic('progress','easy',20,'Sammelziel','Sammle 20 Einheiten einer verfügbaren Grundressource.'),generic('discovery','easy',20,'Erkundungsziel','Entdecke zwei noch nicht besuchte Kartenorte.'),generic('progress','normal',25,'Crafting-Ziel','Stelle drei unterschiedliche verfügbare Gegenstände her.')],
 sports:[generic('win','normal',20,'Match Winner','Gewinne ein vollständiges Match.'),generic('win','hard',20,'Revanche','Gewinne ein Match gegen einen Gegner, gegen den du zuletzt verloren hast.'),generic('skill','easy',20,'Training','Schließe drei verfügbare Trainingsübungen erfolgreich ab.')],
 card:[generic('win','normal',20,'Partie gewinnen','Gewinne eine vollständige Partie.'),generic('experiment','normal',20,'Deckwechsel','Gewinne eine Partie mit einem anderen verfügbaren Deck.')],
 simulation:[generic('progress','easy',20,'Projekt abschließen','Schließe ein verfügbares Szenario, einen Auftrag oder eine Mission vollständig ab.'),generic('skill','normal',20,'Persönliche Bestleistung','Wiederhole einen abgeschlossenen Auftrag und verbessere mindestens einen messbaren Ergebniswert.')],
 platform:[generic('win','normal',20,'Level Clear','Schließe ein bisher nicht abgeschlossenes verfügbares Level ab.'),generic('skill','hard',20,'Fehlerfreie Runde','Schließe ein bekanntes Level ohne Neustart ab.')],
};
// Generic ideas deliberately make no assumptions about a game's mechanics.
const localChallenges=[
 generic("progress","easy",10,"Kleine Spielrunde","Spiele etwa zehn Minuten und beende, wenn es passt, deine aktuelle Spielrunde oder einen natürlichen Abschnitt.",'fallback'),
 generic("experiment","easy",15,"Mal anders spielen","Probiere fünf Minuten lang eine verfügbare Spielweise, Einstellung oder Herangehensweise aus, die du sonst selten nutzt.",'fallback'),
 generic("discovery","easy",10,"Neugier-Runde","Sieh dir einen Bereich, Modus oder eine Funktion an, die du bisher selten genutzt hast, sofern verfügbar.",'fallback'),
 generic("progress","easy",15,"Ein kleines Ziel","Wähle ein erreichbares Ziel im aktuellen Spielabschnitt und mache einen konkreten Schritt darauf zu.",'fallback'),
 generic("skill","normal",15,"Übung macht Spaß","Wiederhole eine vertraute Aktion dreimal und achte darauf, ob sie dir beim letzten Versuch leichter fällt.",'fallback'),
 generic("experiment","easy",10,"Zurück zum Lieblingsmoment","Widme dich zehn Minuten lang einem Teil des Spiels, der dir besonders viel Spaß macht.",'fallback'),
 generic("discovery","easy",10,"Details entdecken","Spiele eine kurze Runde oder einen Abschnitt und achte auf ein Detail, das du bisher kaum wahrgenommen hast.",'fallback'),
 generic("progress","easy",15,"Dein Tempo","Spiele einen selbst gewählten Abschnitt oder etwa 15 Minuten in deinem eigenen Tempo, ohne zusätzliche Vorgaben.",'fallback')
];
function ideas(name,genre,appid){const p=find(name,appid);return (p?p.quests:localChallenges).map(q=>({...q}))}
function enrich(g){return ideas(g.name,g.genre,g.steamAppId)}
const gameplayCatalog=profiles.map(p=>({names:p.names,quests:p.quests}));
return {profiles,find,ideas,enrich,genrePools,normalize,gameplayCatalog,definitions:[],localChallenges,validSnapshot,install,get revision(){return revision}};
});
