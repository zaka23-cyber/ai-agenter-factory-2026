# Factory 03 – PR-sporing

Gennemgå og importér `workflows/03-pr-status.json` upubliceret. Kontrollér, at issue-trinene bruger den eksisterende GitHub-credential `FactoryGithub2026`. Listen over offentlige pull requests læses uden credential.

Kør workflowet manuelt med et issue, hvor du forventer en labelændring. Den manuelle kørsel kan skrive til GitHub. Kontrollér resultatet, før du publicerer workflowet til polling hvert andet minut. Undgå manuelle kørsler, mens tidsplanen er aktiv.

Workflowet læser højst de første 100 poster fra hver liste pr. kørsel. GitHubs issue-liste kan også indeholde pull requests, som tæller med i grænsen og sorteres fra. Issues og pull requests uden for den første side bliver først behandlet, hvis de kommer med på siden.

En åben PR ændrer kun entydig `Building` til `Your QA`. En godkendt sammenkobling med en merged PR eller et lukket issue giver `Done`. Workflowet genlæser issuets labels før skrivning. En ændring mellem genlæsning og skrivning kan stadig blive overskrevet.

Byg JSON igen med `python3 scripts/build_pr_status.py`. Kør de lokale tests med `node --test scripts/verify_pr_status.mjs`. De bruger simulerede GitHub-svar.
