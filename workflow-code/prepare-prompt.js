const task = $('Vælg én opgave').first().json;
return [{ json: {
  ...task,
  task_context: JSON.stringify({
    project_context: {
      facts: [
        'Ét repository: zaka23-cyber/ai-agenter-factory-2026. Tilstande er labels på issues, ikke kolonner eller et GitHub Project-board.',
        'AI-præcisering bruger Claude Sonnet 4.6 via en eksisterende Anthropic-credential. GitHub-skriveadgang konfigureres separat.',
        'Specifikationsskabelonens sektioner er formål, ændring, afgrænsning, afhængigheder, acceptkriterier, åbne spørgsmål og testforslag.',
        'AI-svaret er JSON internt; workflowet validerer det og formaterer det som en læsbar Markdown-kommentar på GitHub.',
        'AI-kommentarer markeres med et fast præfiks og en inputnøgle. De udløser ikke selv ny præcisering. Nye brugerkommentarer kan udløse den.',
        'Kun brugeren godkender nye specifikationer. Ingen automatisk Approved eller merge. Højst én opgave behandles pr. workflowkørsel.',
      ],
      note: 'Dette er projektets faste valg, ikke dokumentation for at alle funktioner er færdige eller afprøvet. Stil ikke spørgsmål om disse allerede besluttede valg.',
    },
    issue_number: task.issue.number,
    task: task.input,
  }),
} }];
