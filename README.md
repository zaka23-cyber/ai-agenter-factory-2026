# AI-agenter: softwarefabrik 2026

Individuelt eksamensprojekt: en softwarefabrik, hvor GitHub Issues bliver præciseret af AI, udført af en kodeagent og afleveret som pull requests til min gennemgang.

**Status: n8n kører, GitHub-repositoryet er oprettet, og forbindelsestesten er bestået. Basic A, Basic B og Advanced er endnu ikke gennemført.**

## Start her

- [n8n på denne Mac](http://localhost:5678)
- [Repository](https://github.com/zaka23-cyber/ai-agenter-factory-2026)
- [Opgaver](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues)
- [Trinvis opsætning](docs/01-opsaetning.md)
- [Plan for eksamen](START-HER.md)
- [Faktiske resultater og logbog](docs/03-logbog.md)

## Det første workflow

`workflows/00-forbindelsestest.json` læser repository og labels fra GitHubs offentlige API og kontrollerer projektets opsætning. Det startes manuelt, ændrer intet på GitHub og kræver ingen token. Det er en forbindelsestest, ikke den færdige fabrik.

Testen er importeret i n8n og kørt med n8n's Server CLI den 7. december 2026. [Det faktiske kontrolresultat](docs/evidence/00-forbindelsestest.json) viser `setup_verified: true` og ti verificerede labels.

Workflows, der senere ændrer issues og opretter pull requests, skal have en separat GitHub-credential i n8n. Den er endnu ikke konfigureret til dette projekt.

[Første planlagte opgave: AI-præcisering i n8n](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/1) ligger i `Ideas`.

## Struktur

| Mappe | Indhold |
| --- | --- |
| `workflows/` | n8n-workflows som JSON |
| `runner/` | Den kommende runner til Basic B |
| `app/` | Den kommende testcase; case er endnu ikke valgt |
| `prompts/` | Den kommende AI-prompt til præcisering |
| `templates/` | Udkast til specifikationsskabelon |
| `config/` | Projektindstillinger og labels uden credentials |
| `scripts/` | Start og kontrol af opsætningen |
| `docs/` | Opsætning, logbog og evaluering |

Kun jeg godkender nye opgavespecifikationer og gennemgår ændringer før merge. Kodeagenten må ikke sætte `Approved` eller merge sine egne ændringer. Det planlagte Basic B-flow genkøer en opgave efter mit svar på et agentspørgsmål, som opgavebeskrivelsen angiver.

## Kilde

[Eksamen: Final project, version 2](https://vogelsang.github.io/AI-Agenter-E2026-public/projects/factory-project.html)
