# NoNick Cards

Biglietti da visita digitali del team NoNick: pagina del team, profili personali, QR code, vCard e collegamento opzionale a una tessera Apple Wallet firmata.

HTML, CSS e JavaScript, con un piccolo generatore Node.js. Hosting su GitHub Pages; nessun database e nessun servizio a pagamento richiesto per il sito. Il sito non raccoglie analytics e non invia i contatti a servizi di generazione QR: i codici vengono creati durante la build. I font sono serviti da Google Fonts.

## Sviluppo

```sh
npm ci
npm run build
npm run check
npm run preview
```

Anteprima: `http://127.0.0.1:4173/bigoz/`. Con Node.js 22 o successivo.

## Modificare o aggiungere una card

Modifica `data/cards.json`. Per ogni membro sono disponibili slug, nome, ruolo, team, email professionale, località, descrizione, GitHub e `walletUrl`. Duplica il profilo esistente usando uno slug univoco. Le pagine, i QR e i contatti vengono ricreati automaticamente a ogni push su `main`.

Non inserire dati che non desideri rendere pubblici. Non caricare mai certificati, chiavi private o credenziali nella repository.

## GitHub Pages e dominio

Impostare **Settings → Pages → Source → GitHub Actions**. Il workflow pubblica `dist` e verifica i collegamenti prima del deploy. Per impostazione predefinita usa l’indirizzo `https://nonick-devs.github.io/NoNick-Cards`; QR, vCard e asset funzionano anche nel sottopercorso della repository.

Per collegare `card.nonick.it`:

1. Nel DNS di `nonick.it`, creare un CNAME `card` verso `nonick-devs.github.io` (senza protocollo o percorso).
2. In Settings → Pages impostare il dominio personalizzato `card.nonick.it` e attivare HTTPS quando disponibile.
3. In Settings → Secrets and variables → Actions → Variables impostare `SITE_URL` a `https://card.nonick.it` e `CUSTOM_DOMAIN` a `card.nonick.it`.
4. Rieseguire il workflow per aggiornare QR, vCard, URL canonici e CNAME.

Per una build locale con un URL diverso impostare `SITE_URL`. Non caricare QR o tessere definitivi prima di scegliere l’indirizzo pubblico: il collegamento è codificato nel QR.

## Apple Wallet

Una tessera installabile è un file `.pkpass` **firmato**. Il sito statico può distribuirlo, ma non possiede un certificato di firma. `wallet/bigoz.pass.json` contiene i campi e il QR da usare come base con un servizio di firma o con un proprio certificato Pass Type ID. Per la firma diretta occorrono inoltre il `passTypeIdentifier`, il `teamIdentifier`, le immagini alle dimensioni richieste da Apple e una firma valida; questo JSON da solo non è un pass installabile.

Un servizio gratuito può imporre template, branding o limiti: il costo zero della firma personalizzata non è garantito. Non vengono simulati pass installabili e il pulsante Wallet compare soltanto quando `walletUrl` contiene un URL HTTPS reale. Per usarlo:

1. Generare e firmare il pass con QR verso il profilo pubblico definitivo.
2. Inserire in `walletUrl` il link HTTPS di distribuzione del servizio, oppure copiare un `.pkpass` firmato in `public/bigoz/wallet.pkpass` e usare il relativo URL assoluto.
3. Verificare su Safari/iPhone l’apertura del pass e confermare la compatibilità MIME dell’hosting. Apple richiede `application/vnd.apple.pkpass`; se GitHub Pages non lo restituisce, usare il link di distribuzione del firmatario.
4. Pubblicare la modifica. I contatti e i collegamenti nella pagina web possono poi cambiare senza rigenerare il QR; per cambiare i campi nella tessera serve un nuovo pass o un servizio di aggiornamento.

Documentazione: [Wallet Passes](https://developer.apple.com/documentation/walletpasses), [distribuzione](https://developer.apple.com/library/archive/documentation/UserExperience/Conceptual/PassKit_PG/DistributingPasses.html), [GitHub Pages](https://docs.github.com/en/pages).

Logo e identità NoNick appartengono ai rispettivi titolari. Il logo incluso proviene dall’avatar pubblico dell’organizzazione GitHub NoNick-Devs e viene utilizzato per questo progetto del team.
