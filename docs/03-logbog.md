# Logbog: faktiske resultater

## 7. december 2026: fundament

Brugeren oplyste, at arbejdet med fabriksopgaven ikke var startet, og bad om at få n8n kørende og GitHub-projektet sat op.

- Kontrolleret: Docker svarer, og n8n-containeren fandtes med den eksisterende datavolumen `n8n_data`.
- Containeren blev startet. Readiness-endpointet på localhost:5678 svarede HTTP 200.
- Installeret n8n-version er 2.41.5. Eksisterende workflows blev listet, så deres ID'er kunne undgås ved import af det nye workflow.
- GitHub CLI var logget ind som `zaka23-cyber`. Et nyt offentligt repository blev oprettet: `zaka23-cyber/ai-agenter-factory-2026`.
- Der blev skrevet projektstruktur, opgaveskabelon, pull request-skabelon, et udkast til specifikationsskabelon, konfiguration og et manuelt forbindelsesworkflow uden credentials.

- Ni statuslabels og den ekstra label `Flagged` blev oprettet. `config/labels.json` beskriver dem.
- Projektfilerne blev committed og pushet til `main`. Den første commit er grundopsætning, ikke en opgave kørt gennem fabrikken.
- [Issue 1](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/1) blev oprettet som brugerens første planlagte opgave med label `Ideas`. Den er ikke godkendt eller kørt.
- Workflowet `Factory 00 - GitHub forbindelsestest`, ID `Factory2026Test00`, blev importeret som et nyt, upubliceret workflow.
- `python3 scripts/start_n8n.py` blev afprøvet med den kørende container og bekræftede readiness.
- `python3 scripts/check_setup.py` bestod: n8n er klar, den korrekte GitHub-bruger er aktiv, repositoryet er offentligt med issues og `main`, og alle ti projektlabels findes.
- Forbindelsesworkflowet blev faktisk kørt med n8n's Server CLI. Det verificerede repositoryet og alle ti projektlabels og gav `setup_verified: true`. Se [det gemte resultat](evidence/00-forbindelsestest.json).
- Browseren blev åbnet på workflowets URL og viste den eksisterende n8n-login-side. Browserens brugerlogin og en manuel kørsel i editoren er endnu ikke verificeret.

Kommando til den udførte workflowtest:

```sh
docker exec -e N8N_RUNNERS_BROKER_PORT=5681 n8n n8n execute --id=Factory2026Test00 --rawOutput
```

CLI-kørslen bruger en separat task runner-port, så den kan køre samtidig med n8n-serveren. Ingen token er indsat i workflowet, og ingen GitHub-data ændres af testen.

Der er endnu ingen gennemførte fabriksopgaver, ingen AI-præcisering og ingen runner. GitHub-skriveadgang fra n8n er endnu ikke konfigureret eller afprøvet. Der er ikke valgt en model eller testcase.

## 7. december 2026: første AI-workflow

Brugeren loggede ind i n8n og bad om GitHub-forbindelsen og det første AI-workflow.

- n8n-login blev bekræftet i browseren. Credential-oversigten viste en eksisterende `Anthropic account`; ingen GitHub-credential fandtes til projektet.
- Arbejdet blev lagt på branch `issue-1`, så kodeændringen kan gennemgås før merge. Det er manuel opbygning af fabrikken, ikke en opgave udført af en færdig fabrik.
- Der blev oprettet en tom GitHub-credential-plads med server og brugernavn. Tokenfeltet er tomt. GitHub CLI-tokenet er ikke overført til n8n.
- `Factory 01 - AI præcisering`, ID `Factory2026Refine01`, blev bygget og importeret som et nyt, upubliceret workflow.
- Workflowet bruger en Basic LLM Chain og Claude Sonnet 4.6 via den eksisterende Anthropic-credential. GitHub-skrivning er slået fra, og tidsplan-triggeren er deaktiveret i den leverede version.
- 14 lokale adfærdskontroller bestod med `node scripts/verify_refinement.mjs`. De afprøver filtrering, gentagelser, kommentarer, ugyldigt AI-output og respekt for brugerens statusvalg. De er ikke live-tests af GitHub-skrivning.
- Generering af forhåndsvisning, skriveversion og skriveversion med polling blev kontrolleret. Polling uden skrivning afvises, alle importer forbliver upublicerede, og skriveversionens læsekald bruger den særskilte GitHub-credential. Den lokale og importerede version blev efter kontrollen sat til forhåndsvisning uden tidsplan igen.

### Rigtige AI-prøver

Begge prøver brugte den rigtige tekst fra issue 1 og et rigtigt modelkald i n8n; ingen simuleret model.

1. [Første prøve](evidence/01-ai-preview-v1.json): gyldigt output, men AI'en foreslog fejlagtigt et GitHub Project-board/statuskolonner og stillede spørgsmål om allerede besluttede forhold. Det førte til særskilt projektkontekst i promptens input.
2. [Forbedret prøve](evidence/01-ai-preview.json): lykkedes med ét AI-trin. GitHub-labels, JSON-validering og Markdown-kommentar indgår nu korrekt. Den rapporterede brug var 1.382 inputtokens og 1.057 outputtokens, i alt 2.439. Kørslen varede cirka 21 sekunder. Den faktiske fakturapris er ikke kontrolleret.

Den anden prøve stillede stadig spørgsmål om polling og inputgenkendelse, hvor implementeringen allerede har valgt en løsning. Strukturel validering sikrer derfor ikke fuld faglig præcision. Forslaget skal gennemgås af brugeren; det er ikke automatisk godkendt.

Efter prøverne blev GitHub-issuet kontrolleret: stadig åbent med `Ideas` og nul kommentarer. Det bekræfter, at forhåndsvisningerne ikke ændrede opgaven.

### Afventer brugerens nøgle

GitHub-skrivegrenen er bygget, men endnu ikke kørt mod GitHub. Brugeren skal oprette et token begrænset til eksamensrepoet med Issues-læse/skriveadgang og indsætte det direkte i n8n. Derefter skal kommentar, labels, gentagen polling og brugerens genpræcisering afprøves, før tidsplanen aktiveres og workflowet publiceres.

Basic A er endnu ikke fuldført. Der er stadig ingen runner og ingen gennemførte byggeopgaver.

## 7. december 2026: GitHub-skrivning og polling afprøvet

Brugeren oprettede nøglen med adgang til eksamensrepoets issues, indsatte den selv i n8n og bad om at fortsætte testen. Browseren viste derefter **Connection tested successfully**. Credentialens HTTP-domæne er begrænset til `api.github.com`.

Vi afprøvede skriveversionen manuelt, mens tidsplanen var slået fra:

- **Første skriveprøve:** n8n satte `Refining`, kørte AI-trinnet, skrev [det første forslag](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/1#issuecomment-7489408849) og satte `Ready for approval`. Ét AI-kald, cirka 27 sekunder. Se [kørselsresultatet](evidence/02-github-skriveproeve.json).
- **Samme input igen:** kørslen stoppede ved opgavevalg uden et AI-kald. Antallet af kommentarer var stadig én, og labelen var uændret. Se [gentagelsesprøven](evidence/03-gentagen-koersel.json).
- **Nyt input:** Codex skrev en tydeligt markeret [testkommentar på brugerens vegne](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/1#issuecomment-7489431584). Den præciserede blandt andet polling og ønsket om almindeligt dansk. Næste kørsel gav ét nyt AI-kald og [et opdateret forslag](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/1#issuecomment-7489449617). Issuet gik tilbage til `Ready for approval`. Se [genpræciseringen](evidence/04-genpraecisering.json).

Efter de beståede prøver blev tidsplanen aktiveret i workflowet, og det blev publiceret. I n8n blev en rigtig automatisk kørsel, **ID 74 kl. 17:56:54 dansk tid**, observeret med status **Succeeded** på 1,311 sekunder. Loggen viste triggeren **Hvert andet minut** og fem efterfølgende læse-/udvælgelsestrin. Sidste trin havde nul output; AI-trinnet blev ikke kørt. Se [observationen af tidsplanen](evidence/06-automatisk-koersel.json).

GitHub blev kontrolleret igen efter den automatiske kørsel: tre kommentarer i alt, heraf to AI-forslag og den ene testkommentar. Opgaven er fortsat åben i `Ready for approval`. Ingen specifikation er automatisk godkendt, ingen kodeagent er startet, og ingen pull request er merged.

### Hvad testen ikke beviser

Prøverne viser, at forbindelsen og den første del af Basic A fungerer på én rigtig opgave. De er ikke fem gennemførte byggeopgaver. Respekt for `Approved` er afprøvet i de lokale kontroller; vi satte ikke labelen på den rigtige opgave for at foregive brugerens godkendelse.

Det opdaterede AI-forslag har stadig overflødige spørgsmål om allerede valgte løsninger og et for stramt forslag til svartid. Vi skal derfor gennemgå indholdet sammen med brugeren. Selve workflowets status er ikke en vurdering af, at alle AI'ens formuleringer er korrekte.

Næste del af Basic A er at starte kodeagenten på en godkendt opgave og lade n8n følge pull requesten til brugerens gennemgang. Runneren hører til Basic B og er endnu ikke bygget.

## 7. december 2026: første kodeopgave kørt

Brugeren bad om kodeagenten og godkendte merge af PR 2 efter gennemgang. PR'en blev merged med kontrol af det forventede head-commit. Brugeren godkendte derefter udtrykkeligt PR-sporing som første kodeopgave. Et tidligere forslag om et statusprogram blev fravalgt, så arbejdet holder sig til eksamenskravene.

- Codex CLI 0.174.0-alpha.17 var logget ind med ChatGPT. En read-only forbindelsesprøve gav `CODEX_READY`.
- Opgave 3 blev oprettet, præciseret af Factory 01 og sat til `Approved` på baggrund af brugerens konkrete godkendelse i chatten. [Kommentaren](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/3#issuecomment-7490043936) dokumenterer, at beslutningen kom fra brugeren.
- Factory 02 satte opgaven til `Building`. En gentagen startprøve valgte ingen ny opgave, mens der allerede var en `Building`-opgave. Syv lokale startkontroller bestod.
- Codex blev startet manuelt på branch `issue-3` i et separat worktree. Den anvendte standardmodel var gpt-6.2-sol; der blev ikke valgt en ny API-konto. Kørslens kommandoer havde workspace-write og netværk slået fra.
- Efter cirka 95 sekunder leverede agenten PR-sporingsworkflow, generator, statuslogik, 10 lokale tests og en kort vejledning. Slutstatus var `done`, uden spørgsmål. Der blev ikke kørt API-tests af agenten.
- Operatøren gennemgik diffen, bevarede n8n-kørselsloggen og satte en 90-sekunders workflowfrist. De 10 nye og 14 eksisterende kontroller bestod igen. Agentens rå log blev holdt i `.local/`; kun afgrænset dokumentation blev lagt i Git.
- Operatøren åbnede PR 5. En rigtig n8n-kørsel med den nye PR-sporing satte opgave 3 fra `Building` til `Your QA`. Samme kørsel satte opgave 1 til `Done`, fordi PR 2 var merged efter brugerens godkendelse.
- Gentagen PR-sporing gav ingen nye labelopdateringer. Startworkflowet og PR-sporingen er publiceret med polling hvert andet minut.

Tidsplanerne blev også kontrolleret i n8n's browservisning: startworkflowets kørsel 99 kl. 18:24:56 og PR-sporingens kørsel 97 kl. 18:24:40 dansk tid lykkedes. Begge begyndte med `Hvert andet minut` og sluttede uden ændringer, da der ikke var nyt arbejde. Se [observationerne](evidence/12-planlagte-koersler.json).

Der er nu et faktisk Basic A-forløb frem til kodegennemgang. Opgave 3 afventer brugerens gennemgang og merge af PR 5, før den bliver `Done`. Opgave 4 beskriver den manuelle opsætning af startscript og startworkflow; den tæller ikke som endnu en agentopgave. Kravet om mindst fem opgaver er stadig ikke opfyldt. Basic B's HTTP-runner er ikke bygget.

## 7. december 2026: HTTP-runner til Basic B

Brugeren bad om HTTP-runneren. Eksamenssidens krav til asynkron start, spørgsmål, genkø, PR og 30 minutters stop blev læst igen. PR 5 er fortsat åben; den blev ikke merged for at få et udgangspunkt. Runneren blev i stedet bygget på issue-6 med PR 5's branch som base og afleveret i PR 8.

- Python-standardbiblioteket bruges til en lokal HTTP-tjeneste. Reservation, start, resultat og kvittering gemmes privat. Én reservation eller et ubehandlet resultat spærrer køen.
- 16 Python-kontraktprøver og 12 JavaScript-kontroller bestod sammen med de 31 eksisterende kontroller. Spørgsmål, ejerens svar, fejl, genstart og timeout blev afprøvet med fixtures. Processtop blev afprøvet med en forkortet frist og et rigtigt lokalt procesbarn.
- Den første startprøve afslørede, at Path.open ikke accepterer opener. Startscriptet blev rettet til open før brug. Docker-n8n kunne derefter nå tjenesten på host.docker.internal.
- En separat Header Auth-credential blev importeret til n8n uden at vise eller offentliggøre HTTP-nøglen. GitHub-tokenet blev ikke læst, eksporteret eller ændret. n8n anmoder runneren om PR-oprettelse med det eksisterende gh-login.
- Factory 02 blev skiftet fra manuel start til HTTP-varianten med samme workflow-id. Factory 04 blev tilføjet. Første manuelle resultatprøve lykkedes uden jobs; begge nye tidsplaner blev derefter publiceret med ét minuts interval.
- Brugeren godkendte konkret prøveopgave 7: en kort vejledning i én ny Markdown-fil. Godkendelsen blev registreret på issuet, som blev sat til Approved.
- Planlagt startkørsel 392 kl. 22:18:02 dansk tid startede runneren og afsluttede efter 3,991 sekunder. Codex kørte reelt cirka 40 sekunder med gpt-6.2-sol, leverede kun den godkendte fil og rapporterede de 12 lokale workflowkontroller som bestået.
- Planlagt resultatkørsel 397 kl. 22:19:29 oprettede PR 9, satte issue 7 til Your QA og kvitterede jobbet. Kørslen lykkedes på 7,611 sekunder. Operatøren gennemgik den nye fil og kontrollerede, at diffen kun omfattede den.
- Ved den afsluttende gennemgang blev nøglen, køen og serverlåsen samlet i hovedcheckoutets private mappe, så en start fra et andet worktree ikke opretter en ny nøgle. Tjenesten blev genstartet med uændret nøgle. Docker-healthcheck og autentificeret resultatkald gav begge HTTP 200; køen var tom. Operatøren rettede den ene sætning om logplacering i prøveopgavens vejledning og pushede rettelsen til samme PR.

[Basic B-guiden](05-http-runner.md) samler arkitekturen og [evidens 13–15](evidence/15-http-n8n-forloeb.json). Der er nu en rigtig automatisk opgave frem til kodegennemgang. Prøveopgaven og runneren er ikke merged. Der er ikke fem færdige opgaver, og der er endnu ingen valgt og bygget app-case. Advanced mangler fortsat containerisolering og runnerens uafhængige testkørsel.

## 8. december 2026: delegeret teknisk gennemgang

Brugeren bad Codex om at fortsætte arbejdet på sine vegne. PR 5, 8 og 9 blev gennemgået teknisk af Codex. Gennemgangen registreres som Codex-arbejde, ikke som brugerens personlige kodegennemgang.

Runnerens timeout-besked blev rettet, så en kort API-timeout ikke påstås at være en overskridelse af 30 minutter. En eksisterende worktree kontrolleres også mod det rigtige repository. Tre nye regressionstests bestod sammen med de eksisterende: 19 Python-tests, 12 resultat-/svarkontroller og 31 tidligere kontroller. Se [gennemgangen](07-gennemgang.md).

## 8. december 2026: fem skakopgaver og Advanced

Brugeren valgte skakspillet og godkendte de fem konkrete specifikationer i issue 10–14 samlet. Opgaverne blev frigivet én ad gangen. Issuebeskrivelserne var godkendelsesgrundlaget; ekstra ønsker i et AI-forslag udvidede ikke omfanget.

PR 5, 8 og 9 blev merged efter delegeret teknisk gennemgang. De fem skakopgaver gav PR 15, 17, 18, 19 og 22. Alle er merged, og Factory 03 har registreret Done. Hver skakændring fik kodegennemgang, genkørsel af relevante lokale tests og en rigtig browserprøve. Se evalueringen for detaljer og præcise begrænsninger.

PR 20 indførte Advanced: en agentcontainer med kun projektkopi og modelgateway, samt en ny testcontainer uden netværk og credentials. Modelsmoke og netværksprøve bestod. En bevidst fejlet testfixture blev afvist. Disse er tekniske prøver, ikke ekstra agentopgaver.

Den ledige host-runner blev stoppet og erstattet af den isolerede opsætning med uændret lokal HTTP-nøgle og base main. Det opdaterede Factory 04 blev gennemgået, importeret og publiceret. Den rigtige opgave 14 blev startet af Factory 02, kørsel 1298 kl. 18:06:02 dansk tid, Succeeded på 3,727 sekunder. Agent og uafhængige tests stoppede efter 95,0 sekunder. Factory 04, kørsel 1305 kl. 18:08:29, Succeeded på 8,331 sekunder, afleverede PR 22 og kvitterede jobbet. Begge n8n-resultater blev læst i browseren.

Runneren kørte selv 36 skaktests, 26 Python-tests og workflowkontrakten for opgave 14. Alle bestod. Ingen eksisterende tests eller .github blev ændret, og derfor intet Flagged. Gem/hent blev derefter prøvet i browseren, også efter reload og med en passant. PR 22 blev merged efter delegeret gennemgang.

Rapportudkast, arkitektur, demo og afgrænset evidens blev samlet som manuel operatøropgave 21. Den tæller ikke som en ekstra fabriksopgave. Den efterladte startscriptkontrol fra Advanced blev taget med her. Brugerens ønske om enkelt mundtligt sprog blev fulgt med korte forklaringer og et tydeligt markeret forslag til refleksion. Personlige erfaringer er ikke opfundet.

Den studerendes egen gennemgang, forståelse og WISEflow-aflevering er ikke foregivet som gennemført. Der er ikke bygget skakur, computermodstander, statistik eller rating.
