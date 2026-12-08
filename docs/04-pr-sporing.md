# Factory 03 – PR-sporing

> Guiden beskriver også tidligere etaper. Aktuel status og den nuværende opsætning står i [README](../README.md), [isolation](08-isolation-og-kontrol.md) og [evalueringen](11-evaluering.md).

Gennemgå og importér `workflows/03-pr-status.json` upubliceret. Kontrollér, at issue-trinene bruger den eksisterende GitHub-credential `FactoryGithub2026`. Listen over offentlige pull requests læses uden credential.

Kør workflowet manuelt med et issue, hvor du forventer en labelændring. Den manuelle kørsel kan skrive til GitHub. Kontrollér resultatet, før du publicerer workflowet til polling hvert andet minut. Undgå manuelle kørsler, mens tidsplanen er aktiv.

Workflowet læser højst de første 100 poster fra hver liste pr. kørsel. GitHubs issue-liste kan også indeholde pull requests, som tæller med i grænsen og sorteres fra. Issues og pull requests uden for den første side bliver først behandlet, hvis de kommer med på siden.

En åben PR ændrer kun entydig `Building` til `Your QA`. En godkendt sammenkobling med en merged PR eller et lukket issue giver `Done`. Workflowet genlæser issuets labels før skrivning. En ændring mellem genlæsning og skrivning kan stadig blive overskrevet.

Byg JSON igen med `python3 scripts/build_pr_status.py`. Kør de lokale tests med `node --test scripts/verify_pr_status.mjs`. De bruger simulerede GitHub-svar.

## Faktisk prøve den 7. december 2026

Codex byggede workflowet på den godkendte opgave 3. Operatøren gennemgik diffen, bevarede n8n's standardlogning og satte en frist på 90 sekunder. Alle 10 lokale tests og 14 eksisterende refinement-kontroller blev kørt igen med succes.

Efter import fandt en rigtig n8n-kørsel den åbne PR 5 og satte issue 3 fra `Building` til `Your QA`. Samme kørsel fandt den bruger-godkendte merge af PR 2 og satte issue 1 til `Done`. En gentagen kørsel gav ingen nye labelopdateringer. Se [live-prøven](evidence/10-pr-sporing-live.json), [gentagelsen](evidence/11-pr-sporing-gentagelse.json) og [agentens faktiske slutresultat](evidence/09-kodeagent-issue-3.json).

Opgave 3 afventer stadig brugerens kodegennemgang og merge. Det er ikke en automatisk godkendelse af agentens arbejde.
