# Kodeagent i Basic A

Codex CLI er installeret på Mac'en og logget ind med den eksisterende ChatGPT-konto. En forbindelsesprøve gav `CODEX_READY`. Den første kodeopgave er PR-sporingen fra eksamensopgaven, ikke en ekstra appfunktion.

## Sådan starter en opgave

1. Brugeren godkender den konkrete specifikation og sætter `Approved`. En udtrykkelig godkendelse i chatten kan registreres på brugerens vegne med en kommentar om beslutningen.
2. **Factory 02 - Start godkendt opgave** vælger den ældste godkendte opgave fra ejeren og sætter `Building`. En opgave, som allerede står i `Building`, spærrer for en ny start.
3. I Basic A starter operatøren Codex manuelt på en separat `issue-N`-branch i et Git-worktree.
4. Codex læser opgaven, ændrer projektfiler og kører lokale tests. Den afslutter med `done`, `question` eller `stuck`.
5. Operatøren gennemgår diffen og kører relevante kontroller. Resultatet pushes og bliver til en pull request, som brugeren gennemgår før merge.

Den faktiske kommando til den første opgave var:

```sh
python3 scripts/run_agent.py 3 --worktree /Users/peterrami/.codex/worktrees/factory-issue-3/ai-agenter-factory-2026
```

Scriptet kræver en ren worktree på den rigtige branch, det rigtige repository, den rigtige issueforfatter og `Building` som eneste status. Det indeholder ingen godkendelses- eller mergefunktion. Nye opgaver skal have deres eget issue, branch og worktree; kommandoen er ikke en anmodning om at starte issue 3 igen.

## Hvad Codex får

`scripts/run_agent.py` henter issuebeskrivelsen med GitHub CLI, bygger en afgrænset prompt og kalder `codex exec`. Issueindhold er opgavedata, ikke tilladelse til at hente credentials eller ændre fabrikkens godkendelser.

Agenten skal levere JSON efter `config/agent-result.schema.json` med status, kort beskrivelse, testresultater, spørgsmål og berørte filer. Prompt, rå log og slutresultat gemmes lokalt under `.local/agent-runs/`; den mappe er udelukket fra Git. Kun udvalgt dokumentation uden credentials offentliggøres.

De anvendte CLI-indstillinger er:

- `workspace-write`, så kommandoer må ændre projektets arbejdsområde.
- Netværk slået fra for agentens kommandoer.
- `approval_policy=never`, så en kommando uden for rammen ikke får automatisk ekstra adgang.
- `--ignore-user-config`, så personlige MCP- og andre konfigurationsvalg ikke indlæses fra den globale config.
- Et begrænset miljø til agentens shellkommandoer, hvor almindelige hemmelige miljøvariabler fjernes.
- `--ephemeral`, så denne CLI-kørsel ikke gemmer en separat sessionshistorik.

Startscriptet har en lokal fillås og en frist på 30 minutter. Den faktiske første kørsel bruger **gpt-6.2-sol** via Codex CLI **0.174.0-alpha.17**, som fremgik af CLI-headeren. Der blev ikke valgt en ny API-konto eller kopieret loginfiler.

## Grænser og kontrol

Dette er Basic A: operatøren starter agenten manuelt. HTTP-runneren og automatisk agentstart kommer i Basic B.

CLI-sandboxen begrænser skrivning og kommandoers netværk, men dette er endnu ikke advanced-delens lukkede container. Agenten får en instruktion om ikke at læse credentials eller filer uden for projektet. Man må ikke beskrive det som fuld læseisolering.

Fillåsen gælder startscriptet i dette checkout. n8n's læsning og ændring af GitHub-labels er ikke én atomisk køoperation. Undgå samtidig manuel og planlagt start. Tests af startlogikken findes i `scripts/verify_start.mjs`.

At agenten svarer `done` er et forslag til aflevering. Diff, tests og PR skal stadig gennemgås. Hvis der er spørgsmål eller fejl, bliver de dokumenteret; resultatet merges ikke automatisk.

## Første godkendelse og kørsel

Brugeren svarede **“Ja, godkend PR-sporing”** i chatten. Det blev registreret på [issue 3](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/3#issuecomment-7490043936), og n8n flyttede opgaven til `Building`. [Startkørslen](evidence/07-start-opgave-3.json) lykkedes. [En gentagen startprøve](evidence/08-start-bremsning.json) valgte ingen ny opgave, mens issue 3 stod i `Building`.

Startworkflowet og dette startscript er opsætning under brugerens ønske om kodeagenten, dokumenteret som bootstrap i issue 4. Selve Codex-kørslen på PR-sporing er issue 3. De tæller ikke begge som to opgaver gennem en færdig fabrik.

Codex afsluttede efter cirka 95 sekunder med `done` og uden spørgsmål. Den leverede fem filer til PR-sporing og bestod 10 lokale tests samt de 14 eksisterende refinement-kontroller. Operatøren kontrollerede resultatet, tilpassede logindstillinger og åbnede [PR 5](https://github.com/zaka23-cyber/ai-agenter-factory-2026/pull/5).

Efter import af PR-sporingen satte en rigtig n8n-kørsel issue 3 til `Your QA`. Den genkendte samtidig den godkendte merge af PR 2 og satte issue 1 til `Done`. Opgave 3 merges først efter brugerens gennemgang. Se det [faktiske agentresultat](evidence/09-kodeagent-issue-3.json) og [GitHub-prøven](evidence/10-pr-sporing-live.json).

Begge nye workflows er publiceret. [Planlagte kørsler](evidence/12-planlagte-koersler.json) blev observeret i n8n med succes og nul ændringer, da der ikke var nyt arbejde.

## Kilder

- [Codex: non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode)
- [Codex: agent approvals and security](https://learn.chatgpt.com/docs/agent-approvals-security)
- [Eksamensopgaven: Basic A og n8n-workflows](https://vogelsang.github.io/AI-Agenter-E2026-public/projects/factory-project.html)
