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
