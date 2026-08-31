# Rezervácie · Bežecký tréner

Vlastný rezervačný nástroj na bežecké konzultácie. Klienti vidia iba voľné
termíny a rezervujú sa sami. Po rezervácii termín **automaticky zmizne** z
ponuky a ty ho aj s údajmi klienta vidíš v appke v záložke **Pre trénera**.

Jednoduchá verzia **bez e-mailov** — potrebuješ len databázu a hosting.
Postavené na **Next.js + Supabase**, nasadzuje sa na **Netlify**. Všetko má
bezplatnú verziu.

---

## Čo budeš potrebovať (všetko zdarma)

1. **Node.js** verzia 18 alebo novšia — https://nodejs.org
2. Účet **Supabase** — https://supabase.com (databáza)
3. Účet **Netlify** — https://netlify.com (hosting) + účet GitHub

---

## Krok 1 — Databáza (Supabase)

1. Na https://supabase.com vytvor nový projekt (zapamätaj si heslo k databáze).
2. V ľavom menu otvor **SQL Editor → New query**.
3. Skopíruj celý obsah súboru `supabase-schema.sql` a klikni **Run**.
4. Otvor **Project Settings → API** a odlož si dve hodnoty:
   - **Project URL** → pôjde do `SUPABASE_URL`
   - **service_role** kľúč (sekcia *Project API keys*) → pôjde do
     `SUPABASE_SERVICE_ROLE_KEY`

   ⚠️ `service_role` kľúč je tajný. Nikdy ho nedávaj do webu ani do e-mailu —
   používa sa iba na serveri.

---

## Krok 2 — Nastavenie premenných

1. Skopíruj `.env.local.example` a premenuj kópiu na `.env.local`.
2. Vyplň hodnoty:

```
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...          # z kroku 1
COACH_CODE=2468                            # tvoj kód na správu termínov
NEXT_PUBLIC_COACH_NAME=Tvoje Meno
NEXT_PUBLIC_COACH_SERVICE=Bežecký tréning
```

---

## Krok 3 — Spustenie na počítači (test)

V priečinku projektu spusti v termináli:

```bash
npm install
npm run dev
```

Otvor http://localhost:3000

- Záložka **Rezervácia** = pohľad klienta.
- Záložka **Pre trénera** = zadaj `COACH_CODE`, pridaj termíny a uvidíš
  rezervácie.
- Sprav si testovaciu rezerváciu a over, že termín zmizol z ponuky a objavil
  sa v „Nové rezervácie".

---

## Krok 4 — Nasadenie online (Netlify)

1. Nahraj projekt na **GitHub** (nový repozitár). V priečinku projektu:

   ```bash
   git init
   git add .
   git commit -m "Rezervacie"
   git branch -M main
   git remote add origin https://github.com/tvoj-ucet/tvoj-repozitar.git
   git push -u origin main
   ```

2. Na https://app.netlify.com klikni **Add new site → Import an existing
   project** a vyber svoj GitHub repozitár.
3. Netlify sám rozpozná, že ide o Next.js, a predvyplní build nastavenia
   (v projekte je aj `netlify.toml`, ktorý to zabezpečí). Nič nemusíš meniť.
4. Ešte pred prvým nasadením otvor **Site configuration → Environment
   variables** a pridaj **tie isté** premenné ako v `.env.local`:
   `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `COACH_CODE`,
   `NEXT_PUBLIC_COACH_NAME`, `NEXT_PUBLIC_COACH_SERVICE`.
5. Klikni **Deploy**. Po pár minútach dostaneš verejnú adresu, napr.
   `https://tvoj-projekt.netlify.app`.

Poznámky:
- Premenné s predponou `NEXT_PUBLIC_` sa „zapečú" do stránky pri builde. Keď
  niektorú zmeníš, spusti nový deploy (Netlify → **Deploys → Trigger deploy**),
  inak sa zmena neprejaví.
- Každý ďalší `git push` na vetvu `main` spustí automatický redeploy.

---

## Krok 5 — Napojenie na tvoj web (bezeckytrener.sk)

- **Odkaz / tlačidlo:** na web pridaj tlačidlo „Rezervovať konzultáciu", ktoré
  vedie na tvoju Netlify adresu.
- **Vlastná subdoména:** v Netlify choď do **Domain management → Add a domain**
  a pridaj napr. `rezervacie.bezeckytrener.sk`. Netlify ti ukáže, ako nastaviť
  DNS, a automaticky vystaví bezplatný SSL certifikát.
- **Vloženie priamo do stránky (iframe):**

  ```html
  <iframe
    src="https://tvoj-projekt.netlify.app"
    style="width:100%;min-height:900px;border:0"
    title="Rezervácie"></iframe>
  ```

---

## Ako to funguje (v skratke)

- Termíny sú v databáze Supabase (tabuľka `slots`).
- Klient vidí cez `/api/slots` **iba voľné** termíny — bez mien a kontaktov
  iných klientov.
- Rezervácia cez `/api/book` termín atomicky zablokuje (ochrana proti dvojitej
  rezervácii). Termín ihneď zmizne z ponuky.
- Ty v záložke **Pre trénera** vidíš všetky rezervácie aj s údajmi klienta.
  Appka sa sama obnovuje každých pár sekúnd — stačí ju mať otvorenú, prípadne
  si ju pridaj na plochu telefónu.
- Na Netlify bežia API routes ako serverless funkcie vďaka
  `@netlify/plugin-nextjs`. Správa termínov (`/api/admin/...`) je chránená
  hlavičkou s `COACH_CODE`, ktorý sa overuje na serveri.

---

## Bezpečnosť — dobré vedieť

- `COACH_CODE` je jednoduchá ochrana, ktorá stačí, aby ti do termínov
  nezasahovali klienti. **Nie je** to plnohodnotné prihlásenie.
- Ak budeš neskôr chcieť silnejšie zabezpečenie alebo aj e-mailové notifikácie,
  dá sa doplniť. Rád pomôžem.
- `service_role` kľúč drž len v premenných prostredia (`.env.local` a v Netlify),
  nikdy nie v kóde na webe.

---

## Časté otázky

**Ako sa dozviem o novej rezervácii bez e-mailu?** Otvor si záložku „Pre
trénera" — nové rezervácie sú hore s červeným odznakom a počtom. Appku si môžeš
uložiť ako záložku alebo pridať na plochu telefónu a pozrieť ju kedykoľvek.

**Build na Netlify zlyhal.** Skús **Deploys → Trigger deploy → Clear cache and
deploy site**. Skontroluj tiež, že si pridal všetky environment premenné.

**Termín nezmizol klientovi hneď.** Zoznam sa obnovuje automaticky každých pár
sekúnd; po rezervácii sa aktualizuje ihneď.

**Chcem meniť farby / logo / texty.** Farby sú na začiatku súboru `app/page.jsx`
(objekt `C`). Meno a názov služby meníš cez premenné `NEXT_PUBLIC_COACH_NAME`
a `NEXT_PUBLIC_COACH_SERVICE`.

**Neskôr predsa len budem chcieť e-mail.** Dá sa jednoducho pridať (služba
Resend a pár riadkov v `/api/book`). Napíš a doplním to.
