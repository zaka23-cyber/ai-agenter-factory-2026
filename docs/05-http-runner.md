# Fra manuel start til HTTP-runner

> Guiden beskriver også tidligere etaper. Aktuel status og den nuværende opsætning står i [README](../README.md), [isolation](08-isolation-og-kontrol.md) og [evalueringen](11-evaluering.md).

Basic B bygger videre på Basic A. Codex startes nu af en lokal Python-tjeneste, som n8n kalder over HTTP. Tjenesten bruger den adgang, der allerede er afprøvet med Codex CLI og GitHub CLI. Den kræver ingen ny modelkonto.

```mermaid
sequenceDiagram
    participant G as GitHub
    participant N as n8n
    participant R as Lokal runner
    participant C as Codex CLI
    N->>G: Find ejerens Approved-opgave
    N->>R: Reserver issue N
    R-->>N: 202 og job-id
    N->>G: Genlæs godkendelse, sæt Building
    N->>R: Start job-id
    R-->>N: 202 med det samme
    R->>C: Opgave og ejerens kommentarer på issue-N
    C-->>R: done, question eller stuck
    R->>G: Commit og push ved done
    N->>R: Hent afsluttede resultater
    alt done
        N->>R: Opret eller find PR
        R->>G: PR med agentens beskrivelse og testoplysninger
        N->>G: Your QA
    else question
        N->>G: Spørgsmål og Waiting for you
        G-->>N: Ejerens nye svar
        N->>G: Approved til genkø af samme opgave
    else stuck
        N->>G: Stopbesked og Stuck
    end
    N->>R: Kvitter resultat
```

Runneren har en låst reservation og fastholder køen, indtil n8n har behandlet resultatet. Derfor starter gentagne HTTP-kald ikke flere kodeagenter. En start, der kun bliver reserveret, får to minutters frist; hele agentjobbet har 30 minutter. Timeout stopper også agentens underprocesser. Genstart under et job giver Stuck, så et afbrudt job ikke automatisk startes dobbelt.

n8n har fortsat kun Issues-rettigheder i sit GitHub-token. PR-oprettelsen går gennem en afgrænset HTTP-handling hos runneren, som bruger det allerede eksisterende gh-login. Vi udvider derfor ikke tokenets rettigheder. Agenten får ingen nøgle gennem prompten eller miljøvariabler fra denne opsætning.

Se [driftsvejledningen](../runner/README.md) for start, HTTP-kontrakt, private logs, genstart og prototypegrænser. JSON-filerne er [HTTP-start](../workflows/02-http-start.json) og [resultatindsamling](../workflows/04-runner-results.json). Basic A-startfilen bevares som manuel variant med samme id; kun én af de to startvarianter må være importeret.

## Hvad der er afprøvet

16 Python-prøver bruger en simuleret agent og GitHub. De afprøver HTTP-adgang, input/ejerfilter, samtidige reservationer, hurtig start, gentagen start, spørgsmål, ugyldigt resultat, fejl, timeout, reservationens frist, kvittering og genstart. En rigtig lokal underproces med et barn blev stoppet med en forkortet timeout. Der blev ikke ventet 30 minutter for at foregive en fuld langtidstest.

12 JavaScript-kontroller afprøver resultatlabels, bevaring af brugerens beslutning, ingen dobbeltkommentar, ejerens svar, fabrikkens egne kommentarer, nyt spørgsmål og kommentargrænsen. Begge workflowgrafer og deres HTTP-destinationer kontrolleres også. De 31 eksisterende kontroller bestod sammen med de nye. Det er samlet 59 lokale kontroller; simuleringerne er ikke rigtige eksamensopgaver.

Docker-n8n kunne nå den lokale tjeneste via host.docker.internal og hente resultater med den separate HTTP-credential. GitHub-credentialen blev bevaret. Raw n8n-output opbevares lokalt, fordi det kan indeholde private kørselsoplysninger.

Efter prøveopgaven blev driftstilstanden samlet i hovedcheckouts .local/runner. Alle worktrees bruger dermed samme nøgle og lås. Tjenesten blev genstartet med den samme nøgle, og forbindelsen fra Docker blev kontrolleret igen.

## Første rigtige HTTP-opgave

Brugeren svarede “Ja, kør prøveopgave 7”. Godkendelsen af den afgrænsede dokumentationsopgave blev [registreret på issuet](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/7#issuecomment-7496394039).

Factory 02's planlagte kørsel 392 kl. 22:18:02 dansk tid satte Building og startede runneren. n8n-kørslen afsluttede på 3,991 sekunder; den ventede ikke på Codex. Codex med gpt-6.2-sol arbejdede i baggrunden fra 22:18:06 til 22:18:45, cirka 40 sekunder. Kun docs/06-http-fejlfinding.md blev tilføjet, og agenten rapporterede 12 beståede lokale workflowkontroller. Operatøren læste filen og kontrollerede diffens omfang.

Factory 04's planlagte kørsel 397 kl. 22:19:29 dansk tid oprettede [PR 9](https://github.com/zaka23-cyber/ai-agenter-factory-2026/pull/9), satte issue 7 til Your QA og kvitterede jobbet. Den tog 7,611 sekunder. Resultatet er ikke merged; brugerens kodegennemgang mangler stadig.

Se [lokale kontroller](evidence/13-http-runner-kontroller.json), [agentens faktiske resultat](evidence/14-http-agent-issue-7.json) og [observation af start og aflevering](evidence/15-http-n8n-forloeb.json). Spørgsmål, fejl og timeout er afprøvet med fixtures, ikke foregivet som yderligere rigtige opgaver.

## Gennemgang før main

Brugeren har endnu ikke godkendt merge af PR 5. Runnerens kode ligger derfor på en separat branch og afleveres i PR 8 med PR 5's branch som base. Den første HTTP-prøve bruger ligeledes issue-6 som midlertidig base. Ingen af disse grene bliver automatisk merged. Efter brugerens gennemgang og merge kan runneren startes med main som standardbase.

Gennemgå først PR 5. Når den er merged, målrettes PR 8 til main før dens gennemgang og merge. Derefter målrettes PR 9 til main. Denne rækkefølge gør, at prøveopgavens PR også kan følges til Done af den eksisterende PR-sporing, som kun behandler PR'er til main.

Advanced mangler stadig den lukkede agentcontainer og runnerens uafhængige kørsel af tests. Basic B's PR beskriver agentens egne testoplysninger som netop agentens oplysninger. Kravet om mindst fem opgaver og en selvvalgt app-case er heller ikke opfyldt af denne opsætning.

Kravene er læst på [eksamenssiden, Basic B og arkitektur](https://vogelsang.github.io/AI-Agenter-E2026-public/projects/factory-project.html#basic-b-automated-factory).
