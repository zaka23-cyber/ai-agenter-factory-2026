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
