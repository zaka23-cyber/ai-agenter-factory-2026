# Demo og enkel forklaring til eksamen

## Start på den nuværende Mac

Start Docker Desktop. Fra repositoryets rod:

```sh
python3 scripts/start_n8n.py
python3 scripts/start_runner.py
python3 -m http.server 8080 --bind 127.0.0.1 --directory app/chess
```

Den sidste kommando bliver kørende i terminalen. Hvis en previewserver allerede bruger 8080, kan den eksisterende side bruges. Åbn n8n på http://localhost:5678 og skak på http://localhost:8080. Runnerens http://localhost:8765/health skal vise `mode: isolated`, `base_ref: main` og `busy: false`, når der ikke er arbejde.

Første gang på en ny installation skal modellen, GitHub-login og n8n-credentials sættes op lokalt; de følger bevidst ikke med Git. Kør `python3 scripts/prepare_isolation.py` for at bygge container og gateway. Se runnerens README og opsætningsguiden. Importér de fire JSON-filer fra arkitekturguiden, gennemgå dem og publicér. Bevar andre n8n-projekter og deres credentials.

## En demo på cirka fem minutter

1. Vis arkitekturen. Peg på GitHub som fælles oversigt, n8n som processtyring og runneren som den del, der starter kodeagenten.
2. Åbn issue 14 og dets PR. Vis godkendelseskommentar, branch issue-14, n8ns labels og runnerens faktiske testresultater. Forklar forskellen på agentens egen påstand og runnerens kontrol.
3. Vis de fire workflows og promptens syv felter. Vis et rigtigt AI-forslag på issue 10 og de overflødige spørgsmål, som krævede gennemgang.
4. Vis skakspillet: et almindeligt træk, et ulovligt træk, tema samt gem/hent. Vis en testfil og den tilhørende kode kort.
5. Vis en af de dokumenterede begrænsninger. Spørgsmål og timeout er testet med fixtures; de fem skakopgaver var ikke fem rigtige timeout- eller spørgsmålsforløb.

Til en ny livekørsel skal du selv skrive og godkende en lille, konkret ændring. De fem afsluttede opgaver skal ikke genkøes blot for at demonstrere aktivitet. Der må fortsat kun være én byggeopgave ad gangen.

## Korte svar, som du kan øve

**Hvad har du bygget?** En lille softwarefabrik. En opgave ligger på GitHub, n8n styrer trinene, og Codex skriver koden. Resultatet kommer som en pull request.

**Hvorfor n8n?** Det gør processen synlig. Jeg kan se, hvornår en opgave bliver præciseret, startet og afleveret.

**Hvorfor en runner?** En kodeopgave tager længere tid end et almindeligt HTTP-kald. Runneren svarer hurtigt og arbejder videre i baggrunden. n8n henter resultatet senere.

**Hvorfor ikke bare stole på done?** Agenten kan overse fejl. Derfor starter runneren selv testene og viser deres rigtige resultat i PR'en. Jeg skal stadig forstå ændringen og gennemgå den.

**Hvordan holdes agenten adskilt?** Den arbejder på en projektkopi i Docker og kan kun nå modelgatewayen. Den får ikke GitHub-nøglen. Runneren afleverer koden til GitHub.

**Hvad sker der ved et spørgsmål?** Opgaven får Waiting for you. Et nyt svar fra ejeren genkøer den allerede godkendte opgave. En ny specifikation kræver stadig godkendelse.

**Hvad mangler i prototypen?** Der er blandt andet ingen skakmodstander, ur eller rating. Modellen kan foreslå noget overflødigt, og grønne tests dækker ikke alle fejl. Modelgatewayen er også knyttet til det lokale Codex-login.

## Forslag til din egen refleksion

Dette er en formulering at øve og tilpasse, ikke dokumentation for en personlig oplevelse:

> Det vigtigste for mig er at forstå forskellen på at få AI til at skrive kode og at styre processen omkring den. Jeg kan se, at en opgave skal være lille og konkret, og at et svar som færdig ikke er nok. Til eksamen vil jeg især kunne forklare, hvordan en godkendt opgave bliver til en testet pull request, og hvor jeg skal tage stilling undervejs.

## Før aflevering

- Læs rapport, prompt, skabelon og mindst én fuld opgave/PR. Ret formuleringer til noget, du forstår og selv kan forklare.
- Gennemfør demoen selv. Codex har udført den tekniske gennemgang på dine vegne; rapporten siger ikke, at du personligt har læst hver ændring.
- Kontroller den præcise frist i WISEflow eller undervisningens meddelelser. Opgavesiden angiver kun midten af december.
- Aflever rapport og det offentlige repositorylink i WISEflow. Afleveringen er ikke foretaget automatisk; ZIP er ikke afleveringsformen.

## Byg rapporten igen

Redigér `docs/rapport.md`. Markørerne `<!-- side -->` styrer de fem sider. Brug et lokalt Python-miljø med `requirements-report.txt`, og kør `python scripts/build_report.py` med det miljø. Scriptet afviser et andet sideantal end fem. PDF og SVG skrives til `output/pdf/`. Render PDF'en og se alle sider efter en ændring; sideantal og tekstudtræk alene kontrollerer ikke layoutet.
