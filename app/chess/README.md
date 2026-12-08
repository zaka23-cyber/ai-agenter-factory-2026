# Skak

Start serveren fra repositoryets rod:

```sh
python3 -m http.server 8080 --directory app/chess
```

Åbn [skakbrættet](http://localhost:8080/). To spillere skiftes ved samme skærm, og hvid starter. Vælg en af dine brikker og derefter et markeret destinationsfelt. Brug Tab til at gå til brættet, piletasterne til at flytte fokus og Enter eller mellemrum til at vælge.

Brættet viser skak, skakmat og pat. Ved rokade vælger du kongen og derefter det markerede felt to felter til siden. Ved en passant vælger du det markerede felt bag den bonde, der lige har rykket to felter. Når din bonde når sidste række, vælger du en dronning, et tårn, en løber eller en springer, før turen går videre. **Nyt spil** nulstiller brættet og trækhistorikken.

Kør testene fra skakmappen:

```sh
cd app/chess
node --test
```

### Manuel browserkontrol af brætfarver

1. Vælg bonden på e2. Brug Tab til **Brætfarve**, og vælg hver farve med piletasterne. Kontrollér, at den valgte farve vises i feltet, at brikkerne står samme sted, og at e2 stadig er valgt med e3 og e4 markeret. Status skal fortsat vise **Hvid i træk**.
2. Spil f2–f3, e7–e5, g2–g4 og d8–h4. Skift mellem alle tre farver, og kontrollér, at kongen på e1 fremhæves tydeligt, og at status stadig viser skakmat.
3. Genindlæs siden efter hvert farvevalg, og kontrollér, at farven gendannes. Fjern derefter nøglen `chess.boardTheme` i browserens udviklerværktøjer, og genindlæs for at kontrollere standardfarven.

## Gem og hent

**Gem spil** gemmer ét spil i browserens lokale lager. **Hent gemt spil** erstatter den aktuelle stilling med det gemte spil. Gemning afventer valg af brik ved en forvandling. Bræt, tur, rokaderettigheder og en passant gemmes; mat/pat beregnes igen ved hentning. Farvevalget er separat. Data følger kun denne browser og dette websted. Hvis browseren afviser lageret eller data er ugyldige, vises en dansk besked, og det åbne spil bevares.

Der er ingen computermodstander, ur eller rating. Dette er en lokal prototype af de fem godkendte skakopgaver.
