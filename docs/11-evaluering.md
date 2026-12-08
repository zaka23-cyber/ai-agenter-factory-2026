# Evaluering af de fem skakopgaver

Alle fem er rigtige agentjobs, startet automatisk af n8n efter brugerens samlede godkendelse af de konkrete specifikationer. Hver opgave blev frigivet efter den foregående var testet og merged. Alle fem er nu Done. De første fire brugte Basic B på værten; kun den sidste brugte hele Advanced-kæden.

| Issue | PR | Jobtid | Skaktests ved gennemgang | Kørsel |
| --- | --- | --- | --- | --- |
| [10 – Bræt og betjening](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/10) | [15](https://github.com/zaka23-cyber/ai-agenter-factory-2026/pull/15) | 98.7 sek. | 4 | host |
| [11 – Almindelige regler](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/11) | [17](https://github.com/zaka23-cyber/ai-agenter-factory-2026/pull/17) | 107.5 sek. | 12 | host |
| [12 – Særtræk](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/12) | [18](https://github.com/zaka23-cyber/ai-agenter-factory-2026/pull/18) | 113.3 sek. | 28 | host |
| [13 – Farver](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/13) | [19](https://github.com/zaka23-cyber/ai-agenter-factory-2026/pull/19) | 61.0 sek. | 31 | host |
| [14 – Gem/hent](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/14) | [22](https://github.com/zaka23-cyber/ai-agenter-factory-2026/pull/22) | 95.0 sek. | 36 | isolated |

Jobtid er start til agent- og runnerstop. Kø, polling, gennemgang og merge er ikke med. Gennemsnit: 95,1 sekunder; median: 98,7 sekunder. Fem done på første kørsel, nul spørgsmål og nul Stuck i denne serie. Det er en lille serie af konkrete opgaver og ikke et mål for generel succesrate. Testantal er voksende suiter, ikke fem adskilte antal tests.

## Faktiske browserprøver

- Opgave 10: 64 felter, 32 brikker, tastaturvalg og 375 px uden vandret scroll.
- Opgave 11: Ulovligt træk bevarede brættet; e2-e4 og e7-e5 skiftede tur, og Nyt spil nulstillede. Uafhængig træktælling gav 20 og 400.
- Opgave 12: Rokade, forvandling til springer og en passant gennemført i browseren.
- Opgave 13: Alle tre temaer virkede uden ændring af brikker eller tur; blå blev gendannet efter reload.
- Opgave 14: Manglende spil gav besked. Gem, Nyt spil, Hent og reload/hent genskabte stilling og tur; tema forblev separat, og en passant virkede efter hentning.

For opgave 14 bestod runnerens separate testcontainer 36 skaktests, 26 Python-tests og workflowkontrakten. De eksisterende tests blev ikke ændret, og resultatet blev derfor ikke Flagged. Gemte data valideres før brug; lagerfejl og ugyldig JSON er prøvet i lokale tests.

## Hvad krævede indgreb?

- Et tidligt AI-forslag indførte et Project-board, selv om projektet bruger labels. Projektkonteksten blev gjort tydeligere. Skakforslaget havde stadig overflødige spørgsmål.
- Gennemgangen af runneren fandt en forkert timeout-besked. Korte API-timeouts og 30-minutters jobfrist blev skilt ad og regressionstestet.
- Et Docker-subnet overlappede et eksisterende netværk og blev afvist. Efter kontrol af eksisterende subnets blev en ledig adresse valgt. Andre projekter blev ikke ændret.
- Agentens manglende browserprøver blev suppleret af operatørens rigtige UI-prøver.
- Startscriptets nye kontrol af isoleret mode og gateway var blevet efterladt uden for Advanced-PR’en. Den blev samlet i den afsluttende operatørændring og kontrolleret mod den kørende tjeneste.

## Hvem gjorde hvad?

Brugeren valgte skak og godkendte de fem konkrete specifikationer. Codex registrerede godkendelsen, gennemgik kode og tests, udførte browserprøver og merged på ejerens vegne efter anmodningen om at udføre arbejdet. PR-kommentarerne beskriver dette som delegeret teknisk gennemgang. Det er ikke registreret som brugerens personlige læsning af alle ændringer. Fabrikken har ingen automatisk mergefunktion.

## Hvad er kun prøvet med fixtures?

Spørgsmål, ejerens svar, genkø, samtidighed, genstart og timeout har lokale kontraktprøver. En rigtig lokal proces blev stoppet med en forkortet testfrist. En bevidst fejl i en separat testkopi blev afvist af testcontaineren. Ingen af disse kontroller tæller som en ekstra rigtig skakopgave, og der var ikke en rigtig timeout eller spørgsmålskæde i de fem jobs.

## Spor

- [PR-metadata og merge-commits](evidence/18-skak-prs.json)
- [Afgrænset jobevidens og beregnede tal](evidence/19-skak-koersler.json)
- [Slutlabels og n8n-browserobservation](evidence/20-slutstatus-og-n8n.json)
- [Netværk, modelprøve og negativ testfixture](evidence/17-isolation-kontroller.json)
- [Rapportudkast](rapport.md) og [demoguide](10-demo-og-mundtlig.md)

Bootstrap, manuel opsætning, modelsmoke og fixtures holdes uden for de fem jobs. Tidligere fabriksopgaver 3 og 7 har også rigtige kørsler, men er ikke nødvendige for at nå fem skakopgaver.
