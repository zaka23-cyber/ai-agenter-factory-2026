# Opsætning på denne Mac

> Guiden beskriver også tidligere etaper. Aktuel status og den nuværende opsætning står i [README](../README.md), [isolation](08-isolation-og-kontrol.md) og [evalueringen](11-evaluering.md).

## n8n

Vi genbruger den eksisterende Docker-container `n8n`, version 2.41.5. Den gemmer sine data i volumen `n8n_data` og er tilgængelig på [http://localhost:5678](http://localhost:5678). Porten er bundet til denne Mac på 127.0.0.1.

Start den eksisterende installation fra projektmappen:

```sh
python3 scripts/start_n8n.py
```

Scriptet starter kun den eksisterende container. Det installerer ikke en ny version og nulstiller ikke data eller login. Log ind med din eksisterende n8n-bruger, hvis login vises.

## GitHub

- Konto: `zaka23-cyber`.
- Repository: [ai-agenter-factory-2026](https://github.com/zaka23-cyber/ai-agenter-factory-2026).
- Synlighed: offentligt, som eksamen kræver.
- Standardbranch: `main`.
- Issues bruges som opgaveoversigt med ni statuslabels samt den ekstra advarselslabel `Flagged`.
- [Opret en idé](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/new/choose) med skabelonen. Nye idéer får `Ideas`.

Vi bruger labels frem for et separat GitHub Project-board, som opgavebeskrivelsen anbefaler. Der er endnu ingen automatiske godkendelser, kørsler eller merges.

## Kontroller opsætningen

```sh
python3 scripts/check_setup.py
```

Kontrollen læser n8n-status og GitHub-oplysninger. Den ændrer intet og viser ingen tokens. Den kræver, at GitHub CLI allerede er logget ind med projektets bruger.

## Første n8n-workflow

[Factory 00 - GitHub forbindelsestest](http://localhost:5678/workflow/Factory2026Test00) bruger kun det offentlige GitHub API og kan derfor køre uden en GitHub-credential.

1. Åbn workflowet og vælg `Execute workflow`.
2. De fire forbundne trin skal gennemføres.
3. Sidste trin viser `setup_verified: true`, repositoryets navn og de ti projektlabels.

Testen bekræfter læseadgang til repositoryet og opsætningen af labels. Den tester ikke AI-trinnet, skriveadgang, runneren eller en agentkørsel.

JSON-kilden ligger i `workflows/00-forbindelsestest.json`. Hvis du på en ny installation importerer den via n8n's menu, kan workflowet få et andet ID; brug i så fald linket fra din egen n8n-oversigt. Import til den eksisterende installation må ikke overskrive andre workflows.

## Første AI-workflow er nu klar

GitHub-credentialen er oprettet og testet. AI-trinnet bruger den eksisterende Anthropic-forbindelse med Claude Sonnet 4.6. Workflowet kan skrive en specifikation som kommentar, sætte `Ready for approval` og præcisere igen efter nyt input. Se [AI-workflowet og dets tests](02-ai-praecisering.md).

Startworkflowet og PR-sporing er nu også bygget. Opgave 3 har været gennem brugerens godkendelse, `Building`, en rigtig Codex-kørsel og en PR i `Your QA`. Se [kodeagenten](04-kodeagent.md) og [PR-sporingen](04-pr-sporing.md). Brugerens kodegennemgang og merge er næste kontrolpunkt.

## Dokumentation

- [n8n Server CLI](https://docs.n8n.io/hosting/cli-commands/)
- [GitHub-credentials i n8n](https://docs.n8n.io/integrations/builtin/credentials/github/)
- [Opgavens tilstande og workflows](https://vogelsang.github.io/AI-Agenter-E2026-public/projects/factory-project.html)
