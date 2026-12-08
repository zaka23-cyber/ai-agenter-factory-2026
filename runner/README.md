# HTTP-runner med isoleret agent

En lokal Python-tjeneste starter Codex i baggrunden. Den bruger Python-standardbiblioteket og det eksisterende GitHub CLI-login. Agenten kører i Docker og bruger det eksisterende Codex-model-login gennem en afgrænset gateway. Login er ikke tilgængeligt i agentcontaineren.

Start fra repositoryets rod:

```sh
python3 scripts/prepare_isolation.py
python3 scripts/start_runner.py
```

Forberedelsen bygger det officielle Codex CLI-image og den lokale modelgateway. Den behøves første gang og efter ændringer af containerfilerne. Tjenesten lytter på `127.0.0.1:8765`. Den fortsætter i baggrunden, men skal startes igen efter genstart af Mac'en. Startscriptet starter også en stoppet modelgateway. Docker-n8n bruger `http://host.docker.internal:8765`. `/health` viser tilstand, aktiv base og `mode: isolated`; den starter ikke et job.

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

Runneren opretter `~/.codex/worktrees/factory-runner-issue-N/ai-agenter-factory-2026` på issue-N og laver en separat projektkopi til agentcontaineren. Kun diffen føres tilbage. Spørgsmålsrunder genbruger branchen og bevarer ufærdige filer. Agenten får issue, specifikationsforslag og ejerens kommentarer.

Codex kører uden global konfiguration i en container med read-only systemfiler, uden root/capabilities og uden adgang til GitHub eller værtsmaskinens private filer. CLI's indre sandbox er slået fra her, fordi Docker udgør den ydre grænse. Agentnetværket kan kun nå modelgatewayen. Runneren har GitHub-adgang og committer/pusher; den merger ikke. Et job har 30 minutter inklusive checkout, agent og tests. Timeout fjerner agent-/testcontaineren. Genstart under et job giver stuck frem for automatisk dobbeltkørsel.

Private prompts, rå log, slutresultat og jobtilstand ligger i hovedcheckouts `.local/runner/ID/`. Startloggen ligger i `.local/runner/server.log`. Startscriptet finder hovedcheckout gennem Git, så alle worktrees genbruger samme HTTP-nøgle, kø og serverlås, også efter en genstart. Ved stop af tjenesten sendes TERM til den PID, som `/health` viser. Se først, om der er et job; et afbrudt job kræver gennemgang før genkø.

Runneren kræver en kodeændring og kører selv konfigurerede tests i en ny container uden netværk eller credentials. Fejl giver Stuck; PR'en viser runnerens faktiske resultater. Eksisterende tests eller .github-ændringer giver Flagged. Se [isolation og kontroller](../docs/08-isolation-og-kontrol.md). Det er fortsat nødvendigt at gennemgå kode og tests før merge.

GitHub-workflows læser første side med højst 100 issues/kommentarer. Ved 100 kommentarer stopper svar-genkøen til manuel gennemgang. En prøve på en endnu ikke merged fabriksbranch kan startes med `--base-ref issue-6`; dens PR målretter samme branch. Brug main efter brugerens gennemgang og merge af fabrikkens PR'er.

## Lokale kontroller

```sh
python3 -m unittest discover -s runner -p 'test_*.py' -v
node scripts/verify_http_workflows.mjs
```

Python-prøverne bruger en simuleret agent og GitHub. De omfatter HTTP-adgang, samtidighed, spørgsmål, fejl, genstart og processtop ved timeout. De tæller ikke som rigtige eksamensopgaver. Faktiske kørsler dokumenteres særskilt i `docs/evidence/`.
