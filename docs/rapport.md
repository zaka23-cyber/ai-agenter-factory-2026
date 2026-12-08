# Softwarefabrik med skak som testcase

Rapportudkast · AI-agenter E2026 · 8. december 2026

## 1. Arkitektur og valg

Projektet er en lokal softwarefabrik omkring et offentligt GitHub-repository. En idé bliver præciseret af AI, godkendt af brugeren og bygget af Codex. Resultatet er en pull request, der kan gennemgås før merge. Skakspillet er en testcase for processen. Fabrikken er dermed hovedproduktet.

<!-- arkitektur -->

GitHub samler opgave, kommentarer, statuslabels og kode. n8n står for de fire synlige trin: præcisering, start, resultat og PR-sporing. En Python-runner tager sig af det lange byggejob. Den svarer hurtigt på HTTP og arbejder videre i baggrunden. Det undgår, at n8n venter på ét langt kald. Polling passer til en bærbar computer, som GitHub ikke kan kalde direkte.

Præciseringen bruger Claude Sonnet 4.6 via en eksisterende Anthropic-forbindelse. Kodeagenten er Codex CLI 0.174.0-alpha.17 med gpt-6.2-sol og eksisterende ChatGPT-login. Det udnytter den adgang, der allerede var til rådighed. Ingen sammenlignende modeltest er gennemført, så valget dokumenterer egnethed til disse opgaver, ikke at modellerne er bedst.

Claude omsatte opgaverne til brugbare kriterier, men stillede også overflødige spørgsmål. Codex byggede alle fem skakdele. Arbejdet krævede stadig kodegennemgang og browserprøver. Codex-forbruget ligger under den eksisterende adgang og dens grænser; Anthropic-trinnet bruger API-adgang. En forbedret præciseringsprøve brugte 2.439 tokens. Faktura og pris pr. færdig opgave er ikke målt. Gentagelsesbeskyttelse og små opgaver begrænser unødigt forbrug.

<!-- side -->

## 2. Skabelon, prompt og rigtigt output

Specifikationen har syv faste felter. De samme felter indgår i prompt, JSON-validering og GitHub-kommentaren. Den læsbare skabelon ligger i templates/specifikation.md, og hele systemprompten ligger i prompts/refinement.md.

| Felt | Hvorfor det er med |
| --- | --- |
| Formål og ændring | Skelner mellem nytte og det konkrete arbejde. |
| Afgrænsning | Holder opgaven lille og angiver berørte filer. |
| Afhængigheder | Sørger for den rigtige rækkefølge. |
| Acceptkriterier | Gør resultatet muligt at kontrollere. |
| Åbne spørgsmål | Giver plads til at stoppe ved uklarhed. |
| Testforslag | Beskriver planlagt kontrol, ikke beståede tests. |

Prompten beder om kort dansk, højst fire spørgsmål og et JSON-objekt med præcis de syv felter. Modellen må rådgive, men må ikke godkende, skrive kode eller påstå, at testen er kørt. Projektets faste valg sendes separat fra issueindhold. Kommentarer fra andre brugere sorteres fra, og opgavedata må ikke ændre systemregler eller bede om credentials.

Begrænsningerne har et praktisk formål: et kort forslag er lettere at gennemgå, og et fast format er lettere at kontrollere end fri tekst. Validatoren kræver blandt andet acceptkriterier og testforslag. Den kan dog ikke afgøre, om forslaget er fagligt rigtigt.

Det faktiske AI-forslag til issue 10 angav et 8 gange 8-bræt, 32 brikker, koordinater, valg med mus/tastatur og Node-tests. Det afgrænsede arbejdet til app/chess og app/README og holdt trækregler udenfor. Forslaget spurgte også om symboler og tastaturvalg. Det var overflødigt i forhold til den konkrete godkendte opgave og blev ikke en automatisk udvidelse af omfanget. [Se hele outputtet](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/10#issuecomment-7523757020).

Et tidligere forsøg på issue 1 foreslog et GitHub Project-board. Projektet bruger labels. Efter det forsøg blev den faste projektkontekst gjort tydeligere i promptens input. Gentagen kørsel med samme input gav derefter ikke et nyt AI-kald, mens en ny ejerkommentar kunne give et opdateret forslag. Det er dokumenteret i evidens 01–06.

Brugeren godkendte de konkrete skakopgaver 10–14 samlet i chatten. Godkendelsen blev registreret på GitHub, og hver opgave blev først frigivet, efter den foregående var testet og merged. AI-forslagene var rådgivning; godkendelsen kom fra brugeren.

<!-- side -->

## 3. Implementering og rettigheder

Factory 01 præciserer hvert andet minut. Factory 02 reserverer en Approved-opgave, genlæser dens godkendelse, sætter Building og starter runneren. Factory 04 henter resultater hvert minut. Factory 03 følger issue-N-pull requests hvert andet minut og sætter Your QA eller Done. JSON-filer, generatorer og kontroller er gemt i repositoryet. Import til n8n sker efter gennemgang.

Runneren tillader ét job ad gangen og kun issues skrevet af den konfigurerede ejer. En reservation og et endnu ikke behandlet resultat optager også køen. Jobs, logs og lås gemmes lokalt uden for Git. Resultatkommentarer har en markør, så polling ikke skriver dem igen. Agentens resultat skal være done, question eller stuck i et valideret format.

Ved question skriver n8n spørgsmålet og sætter Waiting for you. Et nyt svar fra ejeren genkøer den allerede godkendte opgave. Ved fejl eller en samlet jobfrist på 30 minutter bliver resultatet Stuck. n8n anmoder runneren om at pushe og oprette PR ved done. Ingen del af fabrikken merger automatisk.

| Del | Adgang og begrænsning |
| --- | --- |
| n8n | Særskilt GitHub-token til Issues read/write og Metadata read. Lokal HTTP-nøgle gemmes separat. |
| Runner på Mac | Betroet del med GitHub CLI-login. Må committe, pushe og oprette PR på n8ns anmodning. |
| Agentcontainer | Projektkopi, uden root, GitHub-token, privat hjemmemappe eller Docker-socket. Internt netværk. |
| Modelgateway | Kun et fast responses-endpoint og gpt-6.2-sol. Model-login findes kun her. |
| Testcontainer | Ny container uden netværk eller credentials. Faste kommandoer fra runnerens konfiguration. |

Advanced kræver en kodeændring og runnerens egne beståede tests, før jobbet afleveres. PR'en viser disse faktiske resultater. Ændringer af eksisterende tests eller .github giver Flagged og en advarsel. Nye tests alene giver ikke Flagged. Kode og testændringer skal stadig læses: grønne tests er ikke et bevis for, at alle fejl er fundet.

En rigtig containerprøve kunne nå modellen, men ikke offentligt internet eller værtsrunneren. Et generelt proxykald blev afvist. GitHub-token, model-loginfil og Docker-socket var fraværende i agenten. En bevidst fejlet test blev afvist af den separate testcontainer. Disse prøver er tydeligt mærket som tekniske prøver, ikke ekstra fabriksopgaver.

<!-- side -->

## 4. Evaluering af fem rigtige opgaver

Alle fem skakopgaver blev startet af n8ns tidsplan og udført af Codex på hver sin issue-N-branch. Tabellen viser start til jobstop. Køtid, polling, gennemgang og merge er ikke med. Alle fem endte som merged PR og Done. De første fire brugte Basic B på værten; kun den sidste brugte hele Advanced-kæden.

| Issue / PR | Funktion | Jobtid | Skaktests ved gennemgang |
| --- | --- | --- | --- |
| 10 / 15 | Bræt og betjening | 98,7 sek. | 4 |
| 11 / 17 | Almindelige regler | 107,5 sek. | 12 |
| 12 / 18 | Særtræk | 113,3 sek. | 28 |
| 13 / 19 | Farver | 61,0 sek. | 31 |
| 14 / 22 | Gem/hent | 95,0 sek. | 36 |

De fem job havde done på første kørsel, nul spørgsmål og nul Stuck. Gennemsnittet var 95,1 sekunder. Det er en lille serie af korte, præcise og afhængige opgaver. Den siger ikke noget sikkert om store eller uklare opgaver. Testantallet vokser, fordi tidligere tests køres igen; det er ikke 111 uafhængige tests.

Kontrollen omfattede mere end agentens beskrivelse. Bræt og tastatur blev prøvet i browseren, også ved 375 pixels uden vandret scroll. Almindelige træk og et ulovligt bondetræk blev prøvet. En separat træktælling gav 20 lovlige starttræk og 400 forløb efter to halvtræk. Rokade, forvandling og en passant blev gennemført via brugerfladen.

Farvevalget bevarede brikker og tur og overlevede reload. Gem/hent genskabte et spil efter en genindlæsning. En passant virkede stadig, og temaet forblev separat. Fejl i JSON og lageradgang blev dækket af lokale tests. For opgave 14 kørte runneren selv 36 skaktests, 26 Python-tests og workflowkontrakten i en ny container uden netværk. Alle bestod. Eksisterende tests blev ikke ændret, og der kom derfor intet Flagged.

Der var reelle indgreb under opbygningen. En kort API-timeout blev først beskrevet som en overskridelse af 30 minutter; beskeden blev rettet og regressionstestet. En Docker-subnet kolliderede med et eksisterende netværk, og en ledig adresse blev valgt. Agenten havde ikke browserprøvet skakresultatet, så operatøren udførte denne kontrol. Startscriptet fik desuden kontrol af, at den rigtige runneropsætning bruges.

[Issues og PR-links findes i README](https://github.com/zaka23-cyber/ai-agenter-factory-2026). Tider og afgrænsede resultater ligger i docs/evidence/18–20. Spørgsmål, genkø, samtidighed, genstart og timeout er prøvet med fixtures. De må ikke forveksles med rigtige stop i de fem skakjob.

<!-- side -->

## 5. Begrænsninger, refleksion og videre arbejde

Fabrikken demonstrerer Basic A, automatisk Basic B og Advanced-fundamentet. Skakspillet omfatter de første fem funktioner fra eksempellisten. Ur, computermodstander, statistik og rating er ikke bygget. Valgfrie fabriksudvidelser som Neo4j-hukommelse og et særskilt AI-review-workflow er heller ikke implementeret.

Opsætningen er lokal og afhænger af Docker, en kørende Mac og gyldigt model-login. Modelgatewayen er knyttet til det nuværende Codex-login og et bestemt endpoint; ændringer hos udbyderen kan kræve tilpasning. Den fornyer ikke selv login. n8n læser højst 100 issues/kommentarer ad gangen. Der er fortsat et lille kapløb mellem sidste læsning og opdatering på GitHub. Dette er en prototype til ét repository, ikke en tjeneste til mange brugere.

De bedste resultater kom fra små opgaver med konkrete kriterier. En generel besked om at bygge et skakspil ville have været sværere at kontrollere. Opdelingen gjorde det muligt at teste brættet før reglerne og reglerne før lagringen. Samtidig viser de overflødige AI-spørgsmål, at struktur og lav temperatur ikke er nok til at sikre godt indhold.

Det næste relevante forsøg er en faktisk uklar opgave, hvor agenten må stille et spørgsmål, og en opgave der sendes tilbage efter afvist gennemgang. Det vil give bedre evaluering af de grene, der nu primært er dækket af fixtures. Et andet forbedringspunkt er bredere test af skakmotoren mod kendte positioner og registrering af faktisk modelomkostning. Flere funktioner bør vente på denne kontrol.

## AI-hjælp og den studerendes rolle

Codex har hjulpet med opsætning, kode, dokumentation og teknisk gennemgang på brugerens anmodning. Skakopgaverne er konkret godkendt af brugeren. PR-gennemgang og browserkontrol er derimod udført af Codex på brugerens vegne og markeret sådan i PR-kommentarerne. Rapporten påstår ikke, at den studerende personligt har gennemgået hver kodeændring. Der har ikke været automatisk merge i fabrikken eller automatisk WISEflow-aflevering.

Et enkelt forslag til mundtlig refleksion, som skal tilpasses: Det vigtigste er forskellen på at få AI til at skrive kode og at styre processen omkring den. En opgave skal være lille og konkret, og færdig er ikke nok. Den studerende skal kunne forklare vejen fra godkendelse til testet PR og selv tage stilling til resultatet. Denne formulering er øvemateriale, ikke en registreret personlig oplevelse.

## Kilder og spor

- [Eksamensopgaven, version 2, 25. november 2026](https://vogelsang.github.io/AI-Agenter-E2026-public/projects/factory-project.html), læst 8. december.
- [Projektets offentlige repository](https://github.com/zaka23-cyber/ai-agenter-factory-2026): workflows, runner, prompt, tests, logbog og evidens.
- [Codex-autentifikation](https://learn.chatgpt.com/docs/auth?surface=cli): eksisterende CLI-login og lokal filcache. Gatewayens afgrænsning er projektets egen løsning.
