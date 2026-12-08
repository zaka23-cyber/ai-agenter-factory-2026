# AI-agenter: softwarefabrik med skak

En lokal softwarefabrik, hvor GitHub-opgaver bliver præciseret af AI, udført af Codex og afleveret som pull requests. n8n styrer processen, og en Python-runner starter agenten og kontrollerer dens resultat.

**Status 8. december 2026:** Basic A og Basic B er afprøvet. Advanced-fundamentet med isoleret agent og runnerens egne tests er implementeret og brugt på opgave 14. De fem skakopgaver 10–14 er alle kørt, gennemgået af Codex på ejerens vegne, merged og registreret som Done. Brugerens egen gennemgang, forståelse og WISEflow-aflevering står tilbage.

## Start her

- [Rapportudkast, højst fem sider](output/pdf/rapport.pdf) · [redigerbar tekst](docs/rapport.md)
- [Arkitektur og workflowoversigt](docs/09-arkitektur.md)
- [Demo og enkle forklaringer til eksamen](docs/10-demo-og-mundtlig.md)
- [Evaluering af de fem rigtige skakopgaver](docs/11-evaluering.md)
- [Specifikationsskabelon](templates/specifikation.md) · [AI-prompt](prompts/refinement.md)
- [Runner og HTTP-kontrakt](runner/README.md) · [isolation og egne tests](docs/08-isolation-og-kontrol.md)
- [Logbog med historikken](docs/03-logbog.md)

## Kør på den nuværende Mac

Start Docker Desktop og kør fra denne mappe:

```sh
python3 scripts/start_n8n.py
python3 scripts/start_runner.py
python3 -m http.server 8080 --bind 127.0.0.1 --directory app/chess
```

Åbn [n8n](http://localhost:5678) og [skakspillet](http://localhost:8080). Første gang kræver isolation også `python3 scripts/prepare_isolation.py`. Model-login, GitHub-login og tre n8n-credentials sættes op lokalt; de distribueres ikke i Git. Se [opsætning](docs/01-opsaetning.md), runnerens README og demoen.

## De fem opgaver

| Issue | Resultat | PR |
| --- | --- | --- |
| [10](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/10) | Bræt, 32 brikker og mus/tastatur | [15](https://github.com/zaka23-cyber/ai-agenter-factory-2026/pull/15) |
| [11](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/11) | Almindelige regler, skak, mat og pat | [17](https://github.com/zaka23-cyber/ai-agenter-factory-2026/pull/17) |
| [12](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/12) | Rokade, en passant og forvandling | [18](https://github.com/zaka23-cyber/ai-agenter-factory-2026/pull/18) |
| [13](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/13) | Tre brætfarver med lokal præference | [19](https://github.com/zaka23-cyber/ai-agenter-factory-2026/pull/19) |
| [14](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/14) | Gem/hent med validering | [22](https://github.com/zaka23-cyber/ai-agenter-factory-2026/pull/22) |

Brugeren godkendte de fem konkrete specifikationer samlet. De blev frigivet én ad gangen efter afhængighederne. De første fire brugte Basic B på værten; den sidste brugte den isolerede agent og en separat testcontainer. Tider, faktiske prøver og begrænsninger står i evalueringen. Opsætningsarbejde og simulerede tests tæller ikke som ekstra skakopgaver.

Skakspillet er for to spillere på samme skærm. Det har de første fem funktioner fra eksamenssidens eksempelliste. Ur, computermodstander, statistik og rating er ikke bygget.

## Processen

Factory 01 præciserer idéer med Claude Sonnet 4.6. Factory 02 reserverer én godkendt opgave og starter HTTP-runneren. Factory 04 indsamler done, question eller stuck, og Factory 03 følger PR'er til Your QA og Done. Polling bruges, fordi GitHub ikke kan kalde en lokal n8n-installation direkte.

Kun brugeren godkender nye specifikationer. Agenten får en projektkopi og modeladgang, men ingen GitHub-token eller Docker-socket. Runneren kører faste tests uden netværk, pusher og opretter PR på n8ns anmodning. Fabrikken merger aldrig automatisk. Codex har efter brugerens ønske stået for delegeret teknisk gennemgang; dette er markeret i PR-kommentarerne.

## Struktur og kontroller

`workflows/` indeholder de fire anvendte n8n-JSON-filer og den manuelle Basic A-variant. `workflow-code/` og `scripts/` indeholder deres kilder/generatorer. `runner/` er den lokale HTTP-tjeneste og isolationskode. `app/chess/` er testcasen. `docs/evidence/` indeholder afgrænsede resultater uden credentials eller rå private logs.

```sh
node --test app/chess/*.test.mjs
python3 -m unittest discover -s runner -p 'test_*.py'
node scripts/verify_refinement.mjs
node scripts/verify_start.mjs
node scripts/verify_pr_status.mjs
node scripts/verify_http_workflows.mjs
```

De lokale kontraktprøver bruger fixtures. Rigtige agentkørsler er dokumenteret særskilt. [START-HER.md](START-HER.md) er bevaret som den oprindelige plan fra 7. december, ikke som aktuel status.

## Aflevering og AI-hjælp

[Eksamensopgaven, version 2](https://vogelsang.github.io/AI-Agenter-E2026-public/projects/factory-project.html) kræver et individuelt projekt, offentligt repository, rapport på højst fem sider og demonstration ved den mundtlige prøve. Rapporten er skrevet med Codex som arbejdsgrundlag. Den studerende skal læse, tilpasse og kunne forklare materialet, før rapport og repositorylink afleveres i WISEflow. Ingen automatisk aflevering er foretaget.
