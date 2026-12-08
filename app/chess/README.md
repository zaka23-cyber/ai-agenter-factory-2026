# Skak

Start serveren fra repositoryets rod:

```sh
python3 -m http.server 8080 --directory app/chess
```

Åbn [skakbrættet](http://localhost:8080/). Brættet viser startopstillingen. Vælg et felt med et klik eller tryk. Brug Tab til at gå til brættet, piletasterne til at flytte fokus og Enter eller mellemrum til at vælge.

Kør testene fra skakmappen:

```sh
cd app/chess
node --test
```
