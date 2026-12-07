# Fejlfinding for HTTP-runneren i Basic B

## Start runneren

Kør `python3 scripts/start_runner.py` fra repositoryets rod. Tjenesten fortsætter i baggrunden og skal startes igen efter en genstart af Mac'en. Åbn `http://127.0.0.1:8765/health` på Mac'en for at se, om den svarer, og om den melder `busy`.

n8n kører i Docker og bruger `http://host.docker.internal:8765` for at nå tjenesten på Mac'en. Inde i containeren peger `localhost` på selve n8n-containeren.

## Når runneren er optaget

Runneren har plads til ét job ad gangen. Den er optaget, fra jobbet reserveres, til n8n har kvitteret for resultatet. Ved HTTP 409 stopper [Factory 02](../workflows/02-http-start.json) det aktuelle startforsøg før skiftet til `Building`. Lad tidsplanen prøve igen. Hvis runneren fortsat er optaget efter kørslen, så tjek i n8n, om [Factory 04](../workflows/04-runner-results.json) har behandlet og kvitteret for resultatet.

## Private logs

Startscriptet skriver tjenestens log til `.local/runner/server.log` under hovedcheckoutets rod. Det finder hovedcheckout gennem Git, så alle worktrees bruger samme nøgle, kø og logplacering. Runneren gemmer rå agentlog og slutresultat i en undermappe under denne `.local/runner/`, navngivet efter jobbets id. Tjenesten opretter disse stier under kørsel. Hold logindholdet privat.

## Resultater

- `done` betyder, at kodeagenten er færdig. n8n beder runneren om en pull request og sætter opgaven til `Your QA`. Merge kræver brugerens gennemgang.
- `question` betyder, at kodeagenten mangler et svar. n8n stiller spørgsmålet og sætter opgaven til `Waiting for you`. Et nyt svar fra ejeren på issuet kan sætte den allerede godkendte opgave tilbage til `Approved`.
- `stuck` betyder, at opgaven er stoppet, for eksempel ved fejl eller timeout. n8n beskriver stoppet og sætter opgaven til `Stuck`. Ejeren afgør, om opgaven skal i kø igen.
