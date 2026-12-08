# Den anvendte arkitektur

```mermaid
flowchart TB
    U[Bruger: idé og godkendelse] --> G[GitHub: issues, labels og PR]
    G <--> N[n8n: fire polling-workflows]
    N <--> L[Claude Sonnet 4.6: specifikationsforslag]
    N <-->|HTTP med særskilt nøgle| R[Runner på Mac: kø, Git og 30 min frist]
    R -->|projektkopi| A[Codex i agentcontainer]
    A <-->|kun responses| M[Afgrænset modelgateway]
    M <--> O[OpenAI: gpt-6.2-sol]
    A -->|diff og JSON| R
    R --> T[Ny testcontainer: intet netværk eller login]
    T -->|faktisk testresultat| R
    R -->|branch og PR på n8ns anmodning| G
    G --> Q[Gennemgang, afprøvning og manuel merge]
    Q --> G
```

Det interne Docker-netværk indeholder agent og modelgateway. Kun gatewayen har model-login og adgang ud. Agenten har ingen GitHub-token, Docker-socket eller hjemmemappe. Testcontaineren bruger `--network none`. Runneren på Mac'en er betroet og har GitHub CLI-login; den kan pushe og oprette PR, men har ingen automatisk mergefunktion.

n8n bruger en særskilt GitHub-credential med Issues read/write og Metadata read. PR-oprettelsen sker gennem runneren, så dette token ikke skal have større rettigheder. Den lokale HTTP-nøgle er en tredje, særskilt credential. Ingen af dem ligger i workflow-JSON.

## Tilstande

```mermaid
stateDiagram-v2
    [*] --> Ideas
    Ideas --> Refining
    Refining --> Ready_for_approval
    Ready_for_approval --> Refining: ejerkommentar
    Ready_for_approval --> Approved: brugerens godkendelse
    Approved --> Building: plads i køen
    Building --> Waiting_for_you: question
    Waiting_for_you --> Approved: ejerens svar
    Building --> Stuck: fejl eller frist
    Stuck --> Approved: bruger vælger genkørsel
    Building --> Your_QA: PR oprettet
    Your_QA --> Done: merged PR
    Your_QA --> Approved: send tilbage
```

Et lukket issue giver også Done. Flagged er en ekstra advarsel, ikke en ny køtilstand. Én reservation, et kørende job eller et ikke-kvitteret resultat spærrer nye byggejobs.

## Workflowfiler

| ID | JSON | Interval |
| --- | --- | --- |
| Factory2026Refine01 | 01-ai-praecisering.json | 2 minutter |
| Factory2026Start02 | 02-http-start.json | 1 minut |
| Factory2026PR03 | 03-pr-status.json | 2 minutter |
| Factory2026Results04 | 04-runner-results.json | 1 minut |

Basic A-varianten `02-start-task.json` har samme ID som HTTP-starten. Importér kun én. Generatorer og kode i `workflow-code/` er med, så JSON-filerne kan gennemgås. En SVG-udgave af hoveddiagrammet genereres sammen med rapporten i `output/pdf/arkitektur.svg`.
