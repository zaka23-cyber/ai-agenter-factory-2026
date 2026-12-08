# Oprindelig startplan, 7. december 2026

**Historisk dokument.** Aktuel status står i [README](README.md) og [evalueringen](docs/11-evaluering.md). Skak blev valgt, de fem opgaver blev godkendt, og planen nedenfor er siden gennemført til det dokumenterede niveau. Quizzen blev ikke valgt.

Udarbejdet 7. december 2026 ud fra [opgavebeskrivelsen, version 2 fra 25. november](https://vogelsang.github.io/AI-Agenter-E2026-public/projects/factory-project.html).

Status: Grundopsætningen er påbegyndt efter brugerens ønske om at starte fra bunden. Selve softwarefabrikken er endnu ikke bygget eller afprøvet. Den præcise afleveringsfrist og valg af testcase skal afklares. Opgavesiden angiver midten af december uden en bestemt dato. Se [opsætning](docs/01-opsaetning.md) og [logbog](docs/03-logbog.md) for aktuelle resultater.

## Hvad du skal kunne vise

Du skal bygge et system, hvor en idé bliver til en præcis opgave, en kodeagent udfører den, og du gennemgår resultatet i en pull request. En pull request er et forslag til kodeændringer, som du kan læse og afprøve før godkendelse.

Det er en individuel opgave. Du skal kunne forklare dine egne valg og demonstrere et faktisk gennemløb. Vi kan bruge kodeagenten til at bygge fabrikken, som opgavebeskrivelsen foreslår. Prompt, specifikationsskabelon og deres begrundelser skal du forstå og gøre til dine egne.

## Anbefalet rækkefølge

1. Få Basic A til at virke med en rigtig opgave.
2. Udbyg til Basic B med en runner, der starter kodeagenten automatisk.
3. Gennemfør mindst fem rigtige opgaver, og gem spor fra deres issues og pull requests.
4. Byg advanced, hvis tidsrammen tillader det. Start med runnerens egen kontrol og agentens isolerede container, før valgfrie udvidelser.
5. Saml rapporten og øv demonstrationen med udgangspunkt i faktiske resultater.

Basic B er vores foreslåede første samlede mål, fordi afleveringslisten omfatter både workflows og runner. Advanced er en videre udbygning; den endelige prioritering afhænger af frist og fremdrift.

## Arkitektur

```mermaid
flowchart LR
    U[Du skriver en idé] --> G[GitHub Issue]
    G --> N[n8n præciserer opgaven med AI]
    N --> A[Du godkender opgaven]
    A --> R[Runner starter kodeagenten]
    R --> P[Pull request med ændringer og kørselsresultat]
    P --> Q[Du gennemgår og afprøver]
    Q --> M[Merge og Done]
    Q --> F[Feedback og ny kørsel]
    F --> A
```

- GitHub: opgaver, tilstande som labels, kommentarer og pull requests.
- n8n: finder nye opgaver på en tidsplan, kører AI-trinnet og styrer processen.
- Runner: et lille program, som n8n kalder; det starter kodeagenten og afleverer resultatet.
- Kodeagent: eksempelvis Codex CLI, som arbejder på en separat branch for opgaven.
- Du: godkender specifikationen og gennemgår ændringer, før de kommer i main.

Ét repository indeholder fabrikken, eksporterede n8n-workflows og testcase i hver sin mappe. n8n holder øje med dette ene repository.

## Etape 1: opsætning og Basic A

- Kontroller den eksisterende n8n-installation og vælg, hvilken model AI-trinnet skal bruge.
- Kontroller, at Codex CLI kan køre med din eksisterende adgang. Programmet er fundet, men login og en faktisk kørsel er endnu ikke afprøvet til dette projekt.
- Opret projektets GitHub-repository og labels: Ideas, Refining, Ready for approval, Approved, Building, Waiting for you, Stuck, Your QA og Done.
- Lav en specifikationsskabelon: formål, ændring, afgrænsning, afhængigheder, acceptkriterier og åbne spørgsmål.
- Lav AI-prompten, der udfylder skabelonen og stiller spørgsmål ved uklarheder.
- Byg de tre n8n-workflows: præcisér opgave; start/markér godkendt opgave; følg pull requests.
- Start kodeagenten manuelt med den godkendte opgave. Agenten arbejder på en branch med navn som issue-12.
- Afprøv og gennemgå den første pull request, og kontroller, at n8n registrerer afslutningen.

Færdig, når en virkelig opgave har været gennem idé, præcisering, din godkendelse, kodeændring, pull request og din gennemgang. Dokumentér også spørgsmålsrunden, hvis du kommenterer på AI'ens specifikation.

## Etape 2: Basic B

- Byg runneren, eksempelvis i Python, med HTTP-adgang fra n8n.
- Runneren svarer hurtigt på startkaldet og arbejder videre i baggrunden. n8n henter resultatet på en tidsplan.
- Kør kun én byggeopgave ad gangen og kun opgaver skrevet af dig.
- Start kodeagenten automatisk på opgavens branch med specifikation og relevant kommentarhistorik.
- Aftal et tydeligt resultatformat: done, question eller stuck.
- Ved question: læg spørgsmålet på issuet, og sæt Waiting for you. Dit svar udløser genkø i Approved som beskrevet i Basic B.
- Ved fejl eller mere end 30 minutter: stop kørslen og sæt Stuck.
- Lad fabrikken oprette pull requesten med beskrivelse og faktiske kørselsresultater.
- Tilføj det fjerde n8n-workflow, der indsamler resultater fra runneren.

Du godkender nye specifikationer. Agenten må ikke godkende sine egne opgaver eller merge sine egne ændringer. Workflowets genkø efter dit svar skal være adskilt fra godkendelse af en ny specifikation.

Færdig, når n8n kan starte og følge en opgave uden manuel agentstart, og spørgsmål, fejl og færdigt arbejde håndteres som forventet.

## Etape 3: advanced

Start med de to dele, opgaven angiver som fundament for advanced:

1. Runneren kontrollerer selv, at der er kodeændringer, og kører testene. Manglende ændringer eller fejlede tests giver Stuck. Det reelle testresultat kommer med i pull requesten. Ændringer af eksisterende tests eller .github/ giver Flagged og en advarsel.
2. Kodeagenten kører i en isoleret container på et lukket Docker-netværk med adgang til modellen. Kun runneren har GitHub-token og pusher koden.

Vælg derefter eventuelt metrics, AI-review, hukommelse i Neo4j, et autentificeret MCP-værktøj eller videre arbejde ud fra reviewkommentarer. Vi vælger først udvidelser, når tidsrammen og det fungerende fundament er kendt.

## Forslag til egen testcase

En lille studiequiz om AI-agenter giver en konkret brugeropgave: en studerende kan øve begreber og se resultatet. Det er et foreløbigt forslag. Skakspillet fra opgaven er også en mulighed.

Mulig opdeling af quizzen i issues:

| Opgave | Kontrollerbart resultat | Afhænger af |
| --- | --- | --- |
| 1. Vis et spørgsmål | En lokal side viser spørgsmål og svarmuligheder fra et lille datasæt | Ingen |
| 2. Vælg svar | Kun ét svar kan vælges, og det bliver kontrolleret | 1 |
| 3. Vis forklaring | Brugeren får relevant feedback efter sit svar | 2 |
| 4. Gå videre | Brugeren kan gå til næste spørgsmål uden at få point to gange | 2 |
| 5. Vis resultat | Afslutningen viser korrekte svar ud af antal spørgsmål | 4 |
| 6. Start forfra | En ny runde nulstiller tidligere svar og point | 5 |
| 7. Vælg kategori | Runden bruger spørgsmål fra den valgte kategori | 4 |
| 8. Gem bedste score | En score overlever genindlæsning på samme browser | 5 |
| 9. Vis fremdrift | Brugeren ser spørgsmålets nummer og rundens længde | 4 |
| 10. Bland spørgsmål | Rækkefølgen kan varieres uden dubletter i en runde | 4 |

Det endelige omfang tilpasses opgavens forventning om en testcase af omtrent skakspillets størrelse. De første fem opgaver er en begyndelse, ikke en påstand om at hele caseomfanget dermed er opfyldt. Gennemfør mindst fem opgaver med dokumenterede issues og pull requests. Supplér med afprøvninger af spørgsmål, fejl og din afvisning/feedback.

## Dokumentation undervejs

For hver kørt opgave gemmer vi:

- Link til issue og pull request samt opgavebeskrivelse og acceptkriterier.
- AI-trinnets reelle output og dine eventuelle præciseringer.
- Start, slut, varighed og resultat: færdig, spørgsmål eller fejl.
- Faktiske testresultater eller din manuelle afprøvning.
- Din vurdering: godkendt, afvist eller sendt tilbage med feedback og hvorfor.
- Relevante fejl, begrænsninger og hvad du måtte gøre selv.

Planlagte tests holdes adskilt fra udførte tests. En simuleret agentkørsel er udviklingshjælp og tæller ikke som en rigtig gennemført fabriksopgave.

## Aflevering og mundtlig prøve

Aflevering i WISEflow: rapport og link til et offentligt repository; ZIP accepteres ikke. Repositoryet skal indeholde den fungerende fabrik med workflows og runner, arkitekturdiagram, specifikationsskabelon, prompt og spor fra mindst fem gennemførte opgaver. Credentials bliver i lokal konfiguration, ikke i repositoryet.

Rapporten er højst fem sider. Brug opgavens foreslåede fordeling:

- 1 side: arkitektur, agent/model og refleksion over evner, omkostninger og begrænsninger.
- 1 side: specifikationsskabelon, AI-prompt, begrundelser og et reelt outputeksempel.
- 1 side: implementering og rettigheder/sikkerhedsvalg.
- 1,5 side: evaluering baseret på faktiske opgaver, stop og dine indgreb.
- 0,5 side: refleksion og videre arbejde.

Til den mundtlige prøve øver du at vise arkitekturen, n8n-workflows, AI-prompten, en opgaves gennemløb og dine kontrolpunkter. Du skal kunne forklare, hvad der sker, når agenten stiller et spørgsmål, fejler eller foreslår noget, du afviser.

## Første lokale kontrol den 7. december 2026

- Docker svarer.
- Python, GitHub CLI og Codex CLI findes på maskinen.
- Der findes en n8n-container, som er stoppet. n8n svarede ikke på localhost:5678 under kontrollen.
- Tidligere projektfiler dokumenterer en n8n-opsætning til BoligRAG. De eksisterende workflows og data skal bevares, når vi senere starter og bruger installationen.
- Der er ikke i denne gennemgang ændret containere, oprettet et GitHub-repository eller kørt en kodeagent.

Efter denne første kontrol bad brugeren om at starte fra bunden. n8n er siden startet, og GitHub-projektet er under opsætning; følg den aktuelle logbog. Næste funktionelle etape er det første Basic A-gennemløb.
