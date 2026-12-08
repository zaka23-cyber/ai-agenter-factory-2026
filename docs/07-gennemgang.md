# Teknisk gennemgang den 8. december 2026

> Guiden beskriver også tidligere etaper. Aktuel status og den nuværende opsætning står i [README](../README.md), [isolation](08-isolation-og-kontrol.md) og [evalueringen](11-evaluering.md).

Brugeren bad Codex om at fortsætte arbejdet på sine vegne. Den tekniske gennemgang her er udført af Codex. Den er ikke dokumentation for, at brugeren personligt har læst hver ændring. Det er vigtigt at skelne mellem de to forhold i eksamensrapporten.

## PR 5: manuel start og PR-sporing

Kode, workflowgrafer og de tidligere kørselsresultater er gennemgået. De lokale kontroller for statusændringer, ejerfilter, modstridende labels, gentagen kørsel og bevaring af brugerens valg bestod igen. Skrivning er begrænset til det konfigurerede repository. PR-sporingen merger ikke kode.

## PR 8: HTTP-runner

En fejl blev fundet i timeout-beskeden: et enkelt API-kald med 30 sekunders frist kunne blive beskrevet som en overskridelse af hele jobbets grænse på 30 minutter. Jobfristen har nu sin egen fejltype. Korte kommandofejl bliver fortsat Stuck, men får ikke den misvisende besked.

Desuden kontrollerer runneren nu, at en eksisterende worktree tilhører samme Git-repository. Branchens navn alene er ikke tilstrækkeligt.

Tre regressionstests blev tilføjet: kort kommandotimeout, udløbet jobfrist før en ny kommando og en worktree fra et andet repository med samme branchnavn. Den sidste test bruger rigtige lokale Git-repositories og en rigtig worktree.

Efter rettelserne bestod 19 Python-tests, 12 resultat-/svarkontroller og de 31 eksisterende kontroller: 62 i alt. Prøverne bruger fixtures, bortset fra de dokumenterede lokale proces- og Git-kontroller. De er ikke 62 rigtige fabriksopgaver.

## PR 9: vejledning

Vejledningen og dens filhenvisninger er læst. Ændringen omfatter kun den godkendte Markdown-fil. Den skelner mellem agentens færdigmelding og brugerens beslutning om merge.

## Begrænsninger

Denne gennemgang erstatter ikke Advanced-delens lukkede agentcontainer eller runnerens egen uafhængige kørsel af tests. Det er heller ikke en vurdering af, at alle afleveringskrav er opfyldt. Brugeren skal fortsat kunne forklare og demonstrere sin løsning.
