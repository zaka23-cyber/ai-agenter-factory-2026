# AI-trinnets prompt

[refinement.md](refinement.md) er den anvendte systemprompt til Factory 01. Den omsætter idé og ejerkommentarer til skabelonens syv felter. Projektkonteksten tilføjes i `workflow-code/prepare-prompt.js`. Den er afprøvet med rigtige modelkald; første resultat og forbedringer dokumenteres i logbogen.

Prompten adskiller systemregler fra issueindhold, begrænser spørgsmål til fire og kræver observerbare acceptkriterier. JSON gør validering mulig. Grænsen på cirka 400 ord og seks kriterier holder forslagene til at læse. Validering kan afvise forkert struktur, men kan ikke afgøre, om indholdet er klogt.

I [det faktiske output til issue 10](https://github.com/zaka23-cyber/ai-agenter-factory-2026/issues/10#issuecomment-7523757020) bad modellen stadig om valg af briksymboler og tastaturbetjening. Det viser, hvorfor et pænt formateret forslag kræver gennemgang. Brugerens godkendelse dækkede de konkrete issuebeskrivelser; ekstra AI-forslag udvidede ikke omfanget.

Efter promptændringer bygges JSON med `python3 scripts/build_refinement.py --write-to-github --enable-schedule`, kontrolleres og importeres manuelt. Den studerende skal læse og kunne begrunde prompten og skabelonen.
