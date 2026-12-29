# Please check these

**How the words were chosen**
- Each mode has 300 words. I compared all of them with the official Goethe-Zertifikat B1 word list (2016), which
  also contains easier words. Every article and plural that it gives matches.
- **A2:** the A2 list was not available, so I chose these from general knowledge of A2 vocabulary.
- **Not found as entries in the B1 list**, so article and plural rest on my own knowledge:
  - A2: wehtun, Schreibtisch, Großeltern, Mütze, Handschuh, Gürtel, Jahreszeit, Spiel, Fahrt, Größe, freundlich,
    anprobieren, verlieren, geöffnet, sich ärgern
  - B1: Lineal, Verschmutzung, Überschwemmung, Nachrichten, Mikrofon, Kopfhörer, Passwort, Überraschung,
    Charakter, Bescheinigung, Briefkasten, Umschlag, Missverständnis, durchfallen, begabt, verschwenden,
    wegwerfen, herunterladen, eifersüchtig, schüchtern, and the sich-verbs (anmelden, trennen, streiten,
    entschuldigen, fürchten, entscheiden, gewöhnen)
  - Some of these are in the list under another form (such as "entscheiden" without "sich").

The example sentences, stories, translations and pronunciations are my own. No native speaker has checked them.
The word list itself is copyrighted, so it isn't stored in this repository.

## B1 words with a catch
| Word | In the app | Why |
|---|---|---|
| Decke | blanket (also: ceiling) | Both meanings are common. |
| Schloss | castle, palace (also: lock) | Both meanings are common. |
| Mauer | wall (brick or stone) | An inside wall of a room is "die Wand". |
| Kanne | pot (for tea or coffee), jug | A cooking pot is "der Topf". |
| Brille, Schere | glasses / scissors (one pair) | German uses the singular for one pair. |
| kündigen | to give notice, to cancel | Can also mean "to dismiss someone" (jemandem kündigen). |
| Werkzeug | tool, tools | The singular often means a whole set of tools. |
| Schokolade | no plural | "Schokoladen" exists for kinds of chocolate. |
| Magen | Mägen | "Magen" is also used as the plural. |
| Bauer | farmer | "Landwirt" is the more formal word. |

| Gericht | court, dish (food) | Two quite different meanings. |
| Rechner | calculator, computer | The exact word for a calculator is "Taschenrechner". |
| Gras, Freude, Erlaubnis | no plural | Plurals exist (Gräser, Freuden, Erlaubnisse) but are rare. |
| Nebel | Nebel | Rarely used in the plural. |
| Kopfhörer | headphones | German uses the singular for one pair. |
| während | during, while | Followed by a noun it means "during". Before a whole clause it means "while". |
| wegen, trotz, statt | followed by "des / der" (genitive) | In everyday speech people often use "dem / der" (dative). |

## A2 plurals I'm less sure of
| Word | In the app | Why |
|---|---|---|
| Balkon | Balkone | "Balkons" is also used. |
| Käse | Käse | Rare. People usually say "Käsesorten" (kinds of cheese). |
| Kaffee | Kaffees | Only for kinds or cups of coffee. "Zwei Kaffee, bitte" is normal when ordering. |
| Urlaub | Urlaube | Correct but rare. |
| Geld | none | "Gelder" exists, meaning "funds". Not needed at A2. |
| Schnee, Regen, Himmel, Müll, Unterricht, Sport, Musik | none | Not normally used in the plural. |
| Butter, Milch, Fleisch, Fieber | none | Not normally used in the plural. |

## A2 translations with a catch
| Word | In the app | Why |
|---|---|---|
| als | when (once, in the past) | Also means "as" and "than". |
| Hose | trousers (one pair) | German uses the singular for one pair. |
| Verwandte, Jugendliche | der … (a man) | For a woman: die Verwandte, die Jugendliche. After "ein": ein Verwandter. |
| Note | mark, grade | Also a musical note. |
| Seite | page, side | Both meanings are common. |
| See | der See: lake | "die See" means sea. |
| Mütze, Hut | cap / hat with a brim | English "hat" covers both. |
| Koch | cook, chef | "Chef" in German means "boss", so these two are easy to mix up. |
| Schrank | cupboard, wardrobe | "Kleiderschrank" is the exact word for wardrobe. |
| Stift | pen | Can also mean pencil (Bleistift). |
| Rezept | prescription (also: recipe) | Both meanings are common. The topic here is Arzt. |
| Hähnchen | chicken (as food) | The living animal is "das Huhn". |
| Stelle | job, position | Also means "place, spot". |
| Uhr | clock, watch | Also used for the time: "acht Uhr". |
| Urlaub | holiday, time off | A public holiday is "Feiertag"; school holidays are "Ferien". |

## Word order in Sentence Builder
German often allows more than one order. `data/word-order.json` lists the other orders I accept.
If a sentence you believe is right gets marked wrong, please add it there. These I accept but
find less natural, so tell me if you'd rather not:
- Heute scheint die Sonne endlich.
- Gehen wir ins Kino heute Abend?
- Du musst ein bisschen jeden Tag üben.
- Ich gehe in den Park mit dem Hund.
- Der Chef hat schlechte Laune heute.
- Ich esse ein Ei jeden Sonntag.
- Schneide eine Zwiebel zuerst klein.
- Nehmen Sie eine Tablette morgens.
- Das Schiff fährt nach Schweden heute.
- Im Urlaub liegen wir am Strand gern.
- Ich habe eine Bewerbung gestern geschrieben.
- Wer spült das Geschirr heute?
- Er trinkt immer seinen Tee mit Honig.
- Wir wollen einen Kuchen am Sonntag backen.
- Wir schlafen gern im Urlaub in einem Zelt.
- Wir stehen im Stau seit einer Stunde.

## Other things to know
- **Jobs and people:** the app teaches the form for a man (der Arzt, der Kollege). The form for a woman
  (die Ärztin, die Kollegin) isn't marked wrong in Type It. You're asked for the other one.
- **Pronunciation** is a rough English guide. Weakest: `ue` for ü, `er` for ö (Löffel, "LER-fel") and `hy` for
  the soft ch. "Balkon" is also said "bal-KOHN", and "Kaffee" also "kah-FAY".
- **Synonyms:** `data/synonyms.json` holds other right answers (Lift for Aufzug). It is surely incomplete.
- **Similar pictures:** `data/picture-conflicts.json` is my judgement. If two pictures confuse you, add their ids there.
- **Emoji** look different on each phone. Lift 🛗 and window 🪟 need a phone updated since about 2021.
