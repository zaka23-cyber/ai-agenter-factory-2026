# AI-agenter: softwarefabrik 2026

Individuelt eksamensprojekt: en softwarefabrik, hvor GitHub Issues bliver præciseret af AI, udført af en kodeagent og afleveret som pull requests til min gennemgang.

**Status: n8n kører, GitHub-forbindelsestesten og en rigtig AI-forhåndsvisning er bestået. GitHub-skriveadgang afventer brugerens token. Basic A, Basic B og Advanced er endnu ikke gennemført.**

## Start her

- [n8n på denne Mac](http://localhost:5678)
- [Repository](https://github.com/zaka23-cyber/ai-agenter-factory-2026)
- [Opgaver](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues)
- [Trinvis opsætning](docs/01-opsaetning.md)
- [Første AI-workflow og GitHub-forbindelse](docs/02-ai-praecisering.md)
- [Plan for eksamen](START-HER.md)
- [Faktiske resultater og logbog](docs/03-logbog.md)

## Det første workflow

`workflows/00-forbindelsestest.json` læser repository og labels fra GitHubs offentlige API og kontrollerer projektets opsætning. Det startes manuelt, ændrer intet på GitHub og kræver ingen token. Det er en forbindelsestest, ikke den færdige fabrik.

Testen er importeret i n8n og kørt med n8n's Server CLI den 7. december 2026. [Det faktiske kontrolresultat](docs/evidence/00-forbindelsestest.json) viser `setup_verified: true` og ti verificerede labels.

`workflows/01-ai-praecisering.json` er bygget med et AI-trin og en særskilt skrivegren. GitHub-credentialen **Factory - GitHub eksamensrepo** har endnu intet token. Workflowet er derfor i forhåndsvisning med tidsplanen deaktiveret. Se [guiden til AI-præcisering](docs/02-ai-praecisering.md).

[Første planlagte opgave: AI-præcisering i n8n](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/1) ligger i `Ideas`.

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
