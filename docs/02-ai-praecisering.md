# Første AI-workflow: præcisering af GitHub-issues

> Guiden beskriver også tidligere etaper. Aktuel status og den nuværende opsætning står i [README](../README.md), [isolation](08-isolation-og-kontrol.md) og [evalueringen](11-evaluering.md).

## Hvad workflowet gør

[Factory 01 - AI præcisering](http://localhost:5678/workflow/Factory2026Refine01) læser mine GitHub-issues og foreslår en specifikation med formål, ændring, afgrænsning, afhængigheder, acceptkriterier, spørgsmål og testforslag.

Kilderne er [workflowet](../workflows/01-ai-praecisering.json), [prompten](../prompts/refinement.md) og de gennemgåelige JavaScript-filer i `workflow-code/`. JSON-filen bygges med `python3 scripts/build_refinement.py`.

Der er to tilstande:

- **Forhåndsvisning:** AI'en arbejder på en rigtig GitHub-opgave, men forslaget vises kun i n8n. Ingen kommentarer eller labels ændres.
- **Skrivning:** Workflowet sætter `Refining`, kører AI-trinnet, validerer svaret, skriver en kommentar og sætter `Ready for approval`. Brugeren godkender selv. Denne gren er afprøvet med den særskilte GitHub-credential.

Den aktuelle opsætning bruger skrivning og er publiceret i n8n med polling hvert andet minut. Uændret input springes over uden et AI-kald. JSON-filen i repositoryet er stadig markeret upubliceret til sikker import; publicering er et separat trin efter gennemgang. Generatorens standard uden flag er forhåndsvisning.

## GitHub-forbindelsen

Credentialen i n8n hedder **Factory - GitHub eksamensrepo**, type GitHub API, ID `FactoryGithub2026`. Brugeren har selv oprettet og indsat nøglen. n8n viste **Connection tested successfully**, og den reelle skriveprøve bestod. HTTP-adgang for credentialen er begrænset til `api.github.com`.

Ved opsætning på en ny installation oprettes en separat fine-grained personal access token på GitHub:

1. Åbn [formularen med navn, ejer, udløb og Issues-rettighed udfyldt](https://github.com/settings/personal-access-tokens/new?name=n8n%20AI%20factory%202026&description=Issues%20til%20det%20individuelle%20eksamensprojekt&target_name=zaka23-cyber&expires_in=30&issues=write).
2. Vælg **Only select repositories**, og vælg kun **ai-agenter-factory-2026**.
3. Kontroller **Issues: Read and write**. GitHub tilføjer metadata-læseadgang automatisk. Andre skriveadgange er ikke nødvendige til dette workflow.
4. Opret tokenet og kopier det direkte til **Access Token** i n8n-credentialen.
5. Gem credentialen og kontroller forbindelsestesten.

Den almindelige GitHub CLI-adgang er ikke kopieret ind i n8n. En senere runner og oprettelse af pull requests kræver deres egne vurderede rettigheder.

Forhåndsvisningen læser det offentlige API uden token. Den genererede skriveversion bruger den særskilte credential til både læse- og skrivekald, så den planlagte polling ikke bruger GitHubs lave anonyme rategrænse.

## Model, prompt og skabelon

Vi genbruger den eksisterende **Anthropic account**-credential med **Claude Sonnet 4.6**. Det bevarer en tidligere anvendt model og adgang frem for at oprette en ny AI-konto. Temperatur er 0, extended thinking er slået fra, og maksimalt output er 2.200 tokens pr. modelkald. API-kald bruger den eksisterende Anthropic-konto; den samlede faktiske pris er ikke kontrolleret mod en faktura.

`prompts/refinement.md` er et udkast, som den studerende skal gennemgå, tilpasse og kunne begrunde. Valgene er:

- Fast struktur giver kodeagenten ensartede oplysninger.
- Konkrete acceptkriterier gør menneskelig gennemgang og tests mulige.
- Åbne spørgsmål gør usikkerhed synlig frem for at opfinde beslutninger.
- Projektkontekst fastholder blandt andet labels frem for et separat Project-board.
- Modeloutput er data. En kodekontrol validerer felter og formaterer en læsbar kommentar; modellen vælger hverken URL, status eller rettigheder.
- Tests i et forslag kaldes udtrykkeligt planlagte, ikke beståede.

Den interne JSON-struktur svarer til afsnittene i `templates/specifikation.md`. Kommentaren på GitHub formateres som Markdown, så den kan gennemgås uden at læse rå JSON.

## Kontrolpunkter

- Kun åbne issues fra `zaka23-cyber`; pull requests og modstridende statuslabels springes over.
- Højst én opgave behandles pr. kørsel. Kun brugerens egne kommentarer går med som opgaveinput.
- AI-kommentarer genkendes på et fast præfiks og en inputnøgle. Det samme input giver ikke gentagne kommentarer. En ny brugerkommentar kan udløse en ny præcisering.
- Hvis kommentaren blev skrevet, men statusskiftet fejlede, kan næste kørsel reparere status uden et nyt AI-kald.
- Frisk issue-status kontrolleres før overtagelse og før afslutning. `Approved` og senere byggetilstande må ikke overskrives.
- Ugyldigt AI-svar stopper forløbet. En opgave, som står i `Refining` uden et færdigt forslag, bliver ikke automatisk sendt til AI igen og igen. Brugeren gennemgår fejlen og flytter den tilbage til `Ideas` for at prøve igen.
- Workflowet godkender aldrig en specifikation, starter ikke kodeagenten og merger ingen ændringer.

## Faktisk afprøvning

`node scripts/verify_refinement.mjs` afprøver 14 adfærdskontroller med lokale fixtures, herunder uvedkommende issues, gentagen polling, brugerkommentarer, ugyldigt AI-output og ændret status. De udfører ingen API-kald og beviser ikke alene, at GitHub-skrivegrenen virker.

En rigtig AI-forhåndsvisning på [issue 1](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/1) er kørt via n8n's Server CLI. [Første output](evidence/01-ai-preview-v1.json) indeholdt fejlagtigt et forslag om statuskolonner og unødvendige spørgsmål om projektvalg. Det førte til en mere præcis projektkontekst i version 2. Aktuelle resultater findes i [logbogen](03-logbog.md).

[Version 2's faktiske output](evidence/01-ai-preview.json) er også afprøvet med succes. Den bruger nu labels og læsbar Markdown korrekt. Den stiller fortsat nogle overflødige spørgsmål, så brugeren skal gennemgå indholdet.

Derefter blev hele skriveforløbet afprøvet på issue 1:

| Prøve | Observeret resultat |
| --- | --- |
| Første skrivning | Ét AI-kald, én kommentar og `Ready for approval` |
| Gentagen kørsel uden ændringer | Ingen AI-kald eller ekstra kommentar |
| Ny testkommentar fra ejerens konto | Ét nyt AI-kald, opdateret forslag og tilbage til `Ready for approval` |
| Automatisk kørsel fra tidsplanen | Kørsel 74 lykkedes; stoppede ved opgavevalg med nul output og uden AI-kald |

Testkommentaren blev skrevet af Codex på brugerens vegne, efter brugeren bad om workflowtesten. Den er markeret som testinput på GitHub. Issue 1 har to AI-forslag og denne ene testkommentar, og det er ikke godkendt eller lukket. Se [GitHub-resultatet](evidence/05-github-resultaat.json), [de manuelle kørsler](evidence/02-github-skriveproeve.json) og [tidsplanens kørsel](evidence/06-automatisk-koersel.json).

`Approved` blev ikke sat for at simulere en menneskelig godkendelse. Beskyttelsen af den status er dækket af lokale tests; en rigtig godkendelse afventer brugerens gennemgang. Basic A er endnu ikke et færdigt gennemløb til kodeagent og pull request.

## Genskab opsætningen

Den udførte rækkefølge var:

1. Byg skriveversionen med `python3 scripts/build_refinement.py --write-to-github` og gennemgå ændringen før import. Importér kun workflowet, ikke den tomme credential-plads igen.
2. Kør manuelt på en idé, og kontroller kommentar, `Refining` og `Ready for approval`.
3. Kør igen uden ændringer; der skal ikke komme et nyt AI-kald eller en ekstra kommentar.
4. Skriv en præcisering som bruger, og kontroller en ny AI-kommentar.
5. Efter bestået skriveprøve: byg med `--write-to-github --enable-schedule`, gennemgå og importér workflowet, og publicér det i n8n for polling hvert andet minut. Det er den aktuelle opsætning.

## Prototypegrænser

Workflowet læser højst de første 100 åbne issues og gennemgår højst 20 relevante kandidater pr. kørsel. Issues med over 100 kommentarer springes over. En opgave med over 10.000 tegn i beskrivelsen, over ti brugerkommentarer, en brugerkommentar over 2.000 tegn eller samlet kontekst over 20.000 tegn afvises frem for at blive tavst afkortet.

Tidsgrænsen er 110 sekunder pr. workflowkørsel; den kommer før næste polling efter 120 sekunder. Undgå samtidig manuel og planlagt kørsel. Friske statuskontroller mindsker konflikter, men GitHub-opdateringerne er ikke en samlet atomisk transaktion eller en distribueret kølås. Det er en kendt begrænsning, der skal evalueres ved næste etape.

AI-forslaget stiller fortsat spørgsmål om inputnøglen og skabelonen, selv om implementeringen har valgt løsningerne. Det formulerer også et acceptkriterium om en kommentar inden for to minutter. Det er ikke en garanteret svartid: polling kan tage op til et interval, og modelarbejdet lægger tid til. Dette viser, hvorfor gyldigt JSON og en vellykket workflowkørsel stadig kræver menneskelig vurdering af indholdet.

## Kilder

- [n8n Basic LLM Chain](https://docs.n8n.io/integrations/builtin/cluster-nodes/root-nodes/n8n-nodes-langchain.chainllm/)
- [GitHub: fine-grained personal access tokens](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
- Installerede nodeparametre blev desuden kontrolleret i n8n 2.41.5 før generering og import.
