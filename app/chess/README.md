# Skak

Start serveren fra repositoryets rod:

```sh
python3 -m http.server 8080 --directory app/chess
```

Åbn [skakbrættet](http://localhost:8080/). To spillere skiftes ved samme skærm, og hvid starter. Vælg en af dine brikker og derefter et markeret destinationsfelt. Brug Tab til at gå til brættet, piletasterne til at flytte fokus og Enter eller mellemrum til at vælge.

Brættet viser skak, skakmat og pat. Vælg **Nyt spil** når som helst for at nulstille brættet. Rokade, en passant og forvandling kommer i næste delopgave. En bonde bliver stående som bonde på sidste række.

Kør testene fra skakmappen:

```sh
cd app/chess
node --test
```
