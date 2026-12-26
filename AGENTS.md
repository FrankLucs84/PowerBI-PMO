# PowerBI-PMO

- Mantenere il collegamento relativo tra report PBIR e modello TMDL.
- Aggiornare scripts/build.cjs insieme alle definizioni generate. Preservare modifiche manuali prima di rigenerare.
- Conservare dati sintetici deterministici nella tabella M e mantenere il CSV allineato.
- Eseguire `node scripts/check.cjs` e verificare le misure in Desktop dopo modifiche al modello.
- Identificare l'istanza PowerBI-PMO con ListLocalInstances prima di un refresh. Le porte cambiano tra sessioni.
- Non includere cache, impostazioni personali o credenziali nel repository.
