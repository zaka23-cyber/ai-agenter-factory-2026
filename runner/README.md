# HTTP-runner til Basic B

En lokal Python-tjeneste starter Codex i baggrunden. Den bruger Python-standardbiblioteket, det eksisterende GitHub CLI-login og det eksisterende Codex-login. Der installeres ingen nye pakker.

Start fra repositoryets rod:

```sh
python3 scripts/start_runner.py
```

Tjenesten lytter på `127.0.0.1:8765`. Den fortsætter i baggrunden, når startscriptet afslutter, men starter ikke automatisk efter genstart af Mac'en. Docker-n8n bruger `http://host.docker.internal:8765`. `/health` viser, om tjenesten svarer; den starter ikke et job.

## HTTP-kontrakt

Alle andre endpoints kræver `Authorization: Bearer <lokal nøgle>`. Nøglen oprettes i `.local/runner/http-token` med private filrettigheder og gemmes separat i n8n's Header Auth-credential `FactoryRunnerHTTP2026`. Den må ikke ligge i workflow-JSON eller Git. GitHub-credentialen i n8n ændres ikke.

| Kald | Virkning |
| --- | --- |
| `POST /jobs` med `issue_number` | Reserverer én ejeropgave i Approved; svarer 202 |
| `POST /jobs/ID/start` | Kontrollerer Building og starter agenten; svarer straks 202 |
| `GET /results` | Afsluttede jobs, som n8n endnu ikke har kvitteret |
| `POST /jobs/ID/pull-request` | Finder eller opretter PR for et done-job på n8n's anmodning |
| `POST /jobs/ID/ack` | Kvitterer efter n8n's behandling og frigiver køen |

Reservationen sker før n8n sætter Building. Dermed kan to samtidige startkald ikke starte to agenter. Hvis n8n ikke gør starten færdig inden to minutter, bliver resultatet stuck. Et færdigt job holder køen, indtil n8n har behandlet det. Gentaget startkald starter ikke agenten igen.

## n8n

Byg de gennemgåelige JSON-filer med `python3 scripts/build_http_workflows.py`:

- `02-http-start.json` erstatter Basic A-startworkflowet med samme workflow-id. Importér kun én variant. Det reserverer runneren, genlæser godkendelsen, sætter Building og starter jobbet.
- `04-runner-results.json` indsamler resultater og ser efter ejerens svar på agentspørgsmål. Begge tidsplaner er ét minut.

Ved done anmoder n8n runneren om en PR og sætter Your QA. Dette bruger runnerens eksisterende `gh`-login, fordi n8n's token kun har Issues-adgang. n8n bevarer kontrollen over tidspunktet, kommentarer og labels; det kræver ingen udvidelse af GitHub-tokenet.

Ved question skriver n8n spørgsmålet og sætter Waiting for you. Kun en ny kommentar fra ejeren efter det seneste agentspørgsmål genkøer den allerede godkendte opgave til Approved. Fabrikkens egne kommentarer tæller ikke som svar. Ved stuck beskriver n8n stoppet; brugeren bestemmer om opgaven skal genkøes.

Resultatkommentarer har en jobmarkør, så gentagne pollingkørsler ikke skriver samme kommentar. Der genlæses før statusændring, og andre labels bevares. En ændring mellem sidste læsning og GitHub-skrivning kan stadig race; undgå samtidige manuelle og planlagte kørsler.

## Agent, timeout og filer

Runneren bygger i `~/.codex/worktrees/factory-runner-issue-N/ai-agenter-factory-2026` på issue-N. Spørgsmålsrunder genbruger branchen og bevarer ufærdige filer. Agenten får issue, specifikationsforslag og ejerens kommentarer.

Codex bruger workspace-write, kommando-netværk slået fra, begrænset shellmiljø og uden global Codex-konfiguration. Runneren har adgang til GitHub, committer og pusher, men merger aldrig. Et job har 30 minutter inklusive checkout og aflevering. Ved timeout stoppes Codex-procesgruppen og dens børn. Genstart under et job giver stuck frem for automatisk dobbeltkørsel.

Private prompts, rå log, slutresultat og jobtilstand ligger i hovedcheckouts `.local/runner/ID/`. Startloggen ligger i `.local/runner/server.log`. Startscriptet finder hovedcheckout gennem Git, så alle worktrees genbruger samme HTTP-nøgle, kø og serverlås, også efter en genstart. Ved stop af tjenesten sendes TERM til den PID, som `/health` viser. Se først, om der er et job; et afbrudt job kræver gennemgang før genkø.

Dette er Basic B, ikke Advanced-containeren: agenten har endnu ikke fuld læseisolering, og testoplysninger i PR'en er agentens egne. Runneren kontrollerer resultatformat, at done har en ændring, og almindelige credentialmønstre i den staged diff. Den kører endnu ikke uafhængigt hele testsuiten.

GitHub-workflows læser første side med højst 100 issues/kommentarer. Ved 100 kommentarer stopper svar-genkøen til manuel gennemgang. En prøve på en endnu ikke merged fabriksbranch kan startes med `--base-ref issue-6`; dens PR målretter samme branch. Brug main efter brugerens gennemgang og merge af fabrikkens PR'er.

## Lokale kontroller

```sh
python3 -m unittest discover -s runner -p 'test_*.py' -v
node scripts/verify_http_workflows.mjs
```

Python-prøverne bruger en simuleret agent og GitHub. De omfatter HTTP-adgang, samtidighed, spørgsmål, fejl, genstart og processtop ved timeout. De tæller ikke som rigtige eksamensopgaver. Faktiske kørsler dokumenteres særskilt i `docs/evidence/`.
