# AI-agenter: softwarefabrik 2026

Individuelt eksamensprojekt: en softwarefabrik, hvor GitHub Issues bliver præciseret af AI, udført af en kodeagent og afleveret som pull requests til min gennemgang.

**Status: Basic A er afprøvet fra idé og brugerens godkendelse til kodeagent og en pull request i `Your QA`. Opgave 3 afventer brugerens kodegennemgang og merge. Basic B og Advanced mangler.**

## Start her

- [n8n på denne Mac](http://localhost:5678)
- [Repository](https://github.com/zaka23-cyber/ai-agenter-factory-2026)
- [Opgaver](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues)
- [Trinvis opsætning](docs/01-opsaetning.md)
- [Første AI-workflow og GitHub-forbindelse](docs/02-ai-praecisering.md)
- [Manuel kodeagent i Basic A](docs/04-kodeagent.md)
- [PR-sporing](docs/04-pr-sporing.md)
- [Plan for eksamen](START-HER.md)
- [Faktiske resultater og logbog](docs/03-logbog.md)

## Det første workflow

`workflows/00-forbindelsestest.json` læser repository og labels fra GitHubs offentlige API og kontrollerer projektets opsætning. Det startes manuelt, ændrer intet på GitHub og kræver ingen token. Det er en forbindelsestest, ikke den færdige fabrik.

Testen er importeret i n8n og kørt med n8n's Server CLI den 7. december 2026. [Det faktiske kontrolresultat](docs/evidence/00-forbindelsestest.json) viser `setup_verified: true` og ti verificerede labels.

`workflows/01-ai-praecisering.json` bruger AI til at foreslå en specifikation og skriver den som en kommentar på GitHub. Brugeren har indsat en særskilt GitHub-nøgle direkte i n8n. Skriveadgang, gentagen kørsel, genpræcisering og den automatiske tidsplan er afprøvet. Se [guiden til AI-præcisering](docs/02-ai-praecisering.md).

[Den første egentlige kodeopgave](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/3) blev godkendt af brugeren, sat til `Building` af n8n og bygget af Codex. [PR 5](https://github.com/zaka23-cyber/ai-agenter-factory-2026/pull/5) står til brugerens gennemgang. Det er én opgave under gennemløb; afleveringens krav om mindst fem opgaver er endnu ikke opfyldt.

## De tre workflows i Basic A

| Del | Hvad den gør |
| --- | --- |
| Factory 01 | Præciserer idéer og sætter `Ready for approval` |
| Factory 02 | Vælger én `Approved`-opgave og sætter `Building` |
| Manuel Codex-start | Bygger på opgavens egen branch og kører lokale tests |
| Factory 03 | Sætter `Your QA` ved åben PR og `Done` ved merge eller lukket issue |

Kun brugeren godkender nye specifikationer og gennemgår kode før merge. Automatisk agentstart gennem en HTTP-runner hører til Basic B.

## Struktur

| Mappe | Indhold |
| --- | --- |
| `workflows/` | n8n-workflows som JSON |
| `runner/` | Den kommende runner til Basic B |
| `app/` | Den kommende testcase; case er endnu ikke valgt |
| `prompts/` | AI-prompten til præcisering |
| `templates/` | Udkast til specifikationsskabelon |
| `config/` | Projektindstillinger og labels uden credentials |
| `scripts/` | Start og kontrol af opsætningen |
| `workflow-code/` | Gennemgåelige kodekontroller indlejret i AI-workflowet |
| `docs/` | Opsætning, logbog og evaluering |

Kun jeg godkender nye opgavespecifikationer og gennemgår ændringer før merge. Kodeagenten må ikke sætte `Approved` eller merge sine egne ændringer. Det planlagte Basic B-flow genkøer en opgave efter mit svar på et agentspørgsmål, som opgavebeskrivelsen angiver.

## Kilde

[Eksamen: Final project, version 2](https://vogelsang.github.io/AI-Agenter-E2026-public/projects/factory-project.html)
