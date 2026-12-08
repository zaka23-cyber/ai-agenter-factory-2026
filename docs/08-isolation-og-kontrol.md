# Isolation og runnerens egen kontrol

Advanced-delen ændrer to ting: agenten arbejder i en separat container, og runneren kører selv tests, før den afleverer et resultat som done.

## Hvem har adgang til hvad?

Agentcontaineren ser en kopi af projektets offentlige filer. Den får ikke brugerens hjemmemappe, hovedrepositoryets .git-mappe, GitHub-token eller Docker-socket. En symlink, der kunne pege uden for kopien, afvises. Agenten kører uden rootrettigheder og ekstra Linux-capabilities på et internt Docker-netværk.

En særskilt modelgateway kan nå OpenAI. Den accepterer kun det faste responses-endpoint og gpt-6.2-sol. Den er ikke en generel proxy. Gatewayen bruger det eksisterende Codex-model-login fra en read-only filmontering. Agenten får ikke denne fil eller dens tokens. GitHub-login bliver hos runneren på Mac'en.

OpenAI beskriver filcachen og brug af eksisterende login på headless maskiner i sin [autentifikationsvejledning](https://learn.chatgpt.com/docs/auth?surface=cli). Her ligger model-login kun i den betroede gateway. Ingen loginfiler kopieres til Git eller til agentens arbejdsområde.

## Et byggejob

1. Runneren opretter en projektkopi med en selvstændig Git-baseline.
2. Agentcontaineren ændrer kopien og afleverer sit JSON-resultat og en diff.
3. Runneren anvender diffen på opgavens issue-N-worktree.
4. En ny testcontainer uden netværk og credentials kører de faste kommandoer fra runnerens betroede konfiguration.
5. Ingen kodeændring eller fejlede tests giver Stuck. Ved succes committer og pusher runneren selv.

PR'en viser runnerens faktiske testresultater. Hvis eksisterende tests eller .github/ er ændret, tilføjes en advarsel og Flagged. Det betyder, at ændringen skal undersøges; det er ikke automatisk et tegn på fejl. Nye tests alene giver ikke Flagged.

## Start

Første gang, eller efter ændring af containerfilerne:

```sh
python3 scripts/prepare_isolation.py
python3 scripts/start_runner.py
```

Bygningen henter Node, Python, Git og den officielle Codex CLI 0.174.0-alpha.17. Buildcontext indeholder kun de tre containerfiler. Der kopieres ingen credentials ind i imaget. Hovedcheckouts .local/runner indeholder private jobkopier og logs og er udelukket fra Git.

Agentnetværket bruger 10.253.26.0/24. Det første forsøg med 172.30.26.0/24 overlappede et eksisterende Docker-netværk og blev afvist. Den nye adresse blev valgt efter kontrol af de eksisterende subnets. Andre projekters netværk blev ikke ændret.

Efter genstart af Mac'en skal Docker og n8n være startet. Startscriptet genstarter den eksisterende modelgateway, hvis den er stoppet. Manglende gateway giver en tydelig startfejl. Et udløbet model-login giver Stuck; login skal da fornyes på værtsmaskinen, og gatewayen genstartes. Gatewayen fornyer ikke selv ChatGPT-login.

## Faktiske prøver

Den 8. december blev en rigtig modelprøve kørt i agentcontaineren og svarede ISOLATION_READY i det aftalte JSON-format. Den brugte ingen værktøjer og ændrede ingen filer. Den er en forbindelsesprøve, ikke en ekstra eksamensopgave.

En containerprøve kunne nå modelgatewayen, men ikke en offentlig internetadresse eller Mac'ens HTTP-runner. GitHub CLI, GitHub-token, Docker-socket og modelfilen med login var fraværende. Et generelt CONNECT-proxykald blev afvist med 403.

Runnerens uafhængige testcontainer gennemførte på en projektkopi fire skaktests, 26 Python-tests og workflowkontrakterne. En separat kopi fik tilføjet en bevidst fejlet test. Den blev afvist med exitkode 1. Det er en negativ fixture, ikke en foregivet fejl fra en rigtig brugeropgave.

## Grænser

Dette er en lokal prototype. Docker og runneren er betroede dele. Kode og testændringer skal stadig gennemgås. En container er ikke et bevis for fravær af alle mulige angreb, og grønne tests er ikke et bevis for komplette skakregler. Netværksprøven og testresultaterne dokumenterer den konkrete opsætning, der faktisk blev afprøvet.
