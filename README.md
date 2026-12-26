# PowerBI-PMO

[Executive Overview](docs/rendering.png) presenta 30 progetti IT fittizi. Aprire PowerBI-PMO.pbip in Power BI Desktop e scegliere Home → Aggiorna se la cache è vuota. Non sono necessarie credenziali.

Il report PBIR punta a ../PowerBI-PMO.SemanticModel. La partizione Import usa #table in definition/tables/Progetti.tmdl. data/Progetti.csv è una copia di controllo in UTF-8 con separatore virgola e decimali con punto. Il modello non legge il CSV.

## Sviluppo da VS Code

Nel terminale integrato eseguire `node scripts/check.cjs` per controllare i riferimenti, le proiezioni, il layout e i KPI. I controlli locali usano solo Node.js e non avviano Desktop.

`node scripts/build.cjs` rigenera le definizioni e il CSV sovrascrivendo i file generati. Prima salvare le modifiche manuali e chiudere il progetto interessato. Allineare il generatore alle modifiche e rieseguire i controlli. Riaprire e aggiornare Desktop dopo la rigenerazione.

## Collaudo del 26 dicembre 2026

Il caricamento TMDL offline ha rilevato una tabella e cinque misure. Desktop ha restituito valori vuoti al primo avvio. Dopo il refresh completo del modello del progetto, le 30 righe lette con DAX coincidevano con il CSV su tutti e dieci i campi.

```dax
EVALUATE
ROW(
    "Progetti", [Numero Progetti],
    "Budget", [Budget Totale],
    "Costo", [Costo Totale],
    "Residuo", [Budget Residuo]
)
```

Risultati attesi e osservati: 30 progetti, budget 5.200.000 €, costo 3.181.991 €, residuo 2.018.009 €. Avanzamento Medio è la media aritmetica semplice, pari al 57,9%. Usare lo scorrimento verticale per esplorare tutte le barre e le righe.

Gli schemi sono indicati nelle proprietà $schema dei file. Il controllo iniziale ha usato gli [schemi Microsoft](https://github.com/microsoft/json-schemas/tree/main/fabric) con adattamento degli identificatori e dei valori costanti per Ajv 4. Il controllo locale check.cjs non ripete la validazione degli schemi.
