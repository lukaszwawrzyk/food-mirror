# Wymagania Systemu do Planowania Posiłków i Zakupów

## 1. Przegląd

Celem jest nowa generacja systemu do planowania posiłków i zakupów, która:

- zachowuje sprawdzone funkcje obecnego rozwiązania (planowanie posiłków, automatyzacja list zakupów, wsparcie dla Thermomix),
- eliminuje ograniczenia (brak elastyczności, ręczna edycja danych w kodzie, niewykorzystane integracje),
- dodaje m.in. śledzenie zapasów, wygodne UI, integracje i analitykę.

## 2. Podstawowy model domeny

### 2.1. Produkty i składniki

System utrzymuje katalog produktów spożywczych. Każdy produkt zawiera:

- **Wartości odżywcze na 100 g**: kcal, białko, tłuszcze, węglowodany.
- **Lokalizację w sklepie** z **kolejnością** (sortowanie list zakupów wg układu sklepu) - to lokalizacja ma kolejność a produkt ma lokalizację

  - Możliwość konfiguracji wielu sklepów i różnych układów stref (lub ich braku).
  - Przy generowaniu listy zakupów wybieramy **kontekst sklepu**; **domyślnie**: pierwszy sklep, **w którym są zdefiniowane strefy**.
  - Jeśli żaden sklep nie ma stref — sortowanie **alfabetyczne po kategorii**
  - **Wizualne grupowanie** kategorii

- **Jednostki i opakowania**:

  - Podstawowa jednostka zawsze: **gramy** - waga.
  - 0-n **jednostek custom** per produkt (np. słoik, butelka, sztuka) z przelicznikami → **gramy**.
  - Możliwe **wiele rozmiarów** tej samej jednostki (np. kilka rozmiarów słoika).
  - Osobne domyślne jednostki **do gotowania** i **do zakupów** (konfigurowalne per produkt).
  - Dodając produkt do przepisu lub listy zakupów można użyć **dowolnej dostępnej jednostki**.

- **Domową lokalizację przechowywania** (np. lodówka, szafka).

  - Można zdefiniować **globalny mapping**: „kategoria w sklepie → domowa lokalizacja” i nadpisać go w produkcie.

- **Tagi** (dowolne): np. `mięso`, `ryba`, `nabiał`, `jaja`, `wegański zamiennik`, `gluten`, `orzechy`, itp.
- **Świeżość/krótka przydatność**: dla produktów o krótkiej przydatności (np. mięso) na liście zakupów pokazujemy **kiedy będą użyte** (z planu gotowania).
- **Powiązanie z przepisami**: na liście zakupów przy każdym składniku pokazujemy **które przepisy** i **ile** go wymagają.
- **Magazyn (stan zapasów)**: prosty stan ilościowy „ile mamy” (np. jajka).

  - Uwzględniany przy generowaniu listy zakupów (kupujemy tylko brakującą ilość).
  - Po ugotowaniu ilość jest **automatycznie odejmowana**; można też ręcznie korygować.
  - Osobny **widok magazynu** do przeglądu i edycji stanów.

> **Uwaga – rozmrażanie/mrożenie (use case):**
> System powinien uwzględnić scenariusze, w których ten sam „typ” produktu występuje jako **świeży** i **mrożony**. Przykładowe podejścia:
>
> - A) osobne produkty (np. „Kurczak świeży”, „Kurczak mrożony”), gdzie „mrożony” ma cechę „wymaga rozmrożenia (np. D-1)” i generuje przypomnienie w planie gotowania; w magazynie można „zastąpić” zużycie świeżego dodaniem mrożonego;
> - B) warianty produktu lub flaga „mrożony” przy pozycji magazynowej.
>   Na start wystarczą **proste reguły per produkt** (bez partii i dat ważności), ale model nie powinien zamykać drogi do wprowadzenia partii w przyszłości.

### 2.2. Lokalizacje

- Katalog lokalizacji **w domu** (np. lodówka, zamrażarka, szafka) i **w sklepie** (np. alejka nabiału) – uporządkowane.
- **Mapowanie** „lokalizacja w sklepie → domowa lokalizacja” (globalnie z możliwością nadpisania w produkcie).
  Dzięki temu asystent głosowy może mówić, skąd wziąć składnik nawet, jeśli produkt nie ma przypisanego miejsca (działa mapping domyślny).

### 2.3. Przepisy

> Poniżej **dwa warianty modelu** (decyzja do podjęcia później). Subrecipes domyślnie **prywatne**, z opcją publikacji (wtedy można je wybierać przy tworzeniu innych przepisów).

#### Wspólne wymagania dla obu wariantów

- Przepis to nazwana kolekcja **składników** (produkt + ilość) + atrybuty:

  - **Typ posiłku** (multiselect, domyślnie: `śniadanie`, `obiad`, `kolacja`, ale konfiguracja slotów jest elastyczna).
  - **Skalowanie porcji**: rozróżnienie **porcji gotowanych** vs **zjadanych** (np. gotuję na 2 dni).
  - **Agregacja wartości odżywczych** i tagów dietetycznych z produktów.
  - **Ukrywanie wykluczonych składników** (np. globalnie wyłączona cebula): składnik jest widoczny jako disabled, **nie liczy się** do zakupów, kalorii, gotowania; łatwo go przywrócić.
  - **Batchowa podmiana składnika** (np. chleb pszenny → bezglutenowy) z zachowaniem proporcji/makro.
  - **Sugerowana liczba porcji** i **minimalna liczba porcji** (do filtrowania i auto-generowania planu gotowania).
  - **Przygotowanie ad hoc vs. na zapas** + **maksymalna liczba dni** przygotowania do przodu.
  - **Warianty produktu** (np. chleb/bułki) – możliwość wyboru wariantu na etapie planowania.
  - **Przepisy do zrobienia dzień wcześniej** – muszą być uwzględnione w planie gotowania.
  - **Flagi**:
    - `is_main` – czy przepis jest główny (pojawia się na liście do planowania jadłospisu).
      Główny przepis **może** być w roli subrecipe.
    - `is_public` – dotyczy **subrecipes**: czy podprzepis jest publiczny (domyślnie nie).
  - **Opcjonalnie**: opis wykonania, zdjęcie, referencja do przepisu Thermomix/Cookidoo. (system ma to obsługiwać ale user nie musi ustawiać zawsze)
  - **Czasy gotowania**: możliwość ręcznego logowania/edycji czasów (per subrecipe lub całość); wyliczana średnia. Ale też automatycznego - start i stop przez webhook lub klikając ręcznie
  - **Kolejność użycia składników/kroków** – wykorzystywana w widoku „gotuj”.

##### Wariant A – „Recipe z listą składników **i** subrecipes” (drzewo)

- Jeden typ `Recipe` posiada:

  - listę **składników**,
  - listę **subrecipes** (też `Recipe`), z dziedziczeniem parametrów (parametry subrecipe mają pierwszeństwo w swoim zakresie).

- Przykład: „Kanapki z pastą jajeczną” zawierają składniki (chleb, pomidor, szczypiorek) **oraz** subrecipe „Pasta jajeczna” przygotowywana na 2–4 dni.
  Plan gotowania: pastę robisz pierwszego dnia „na zapas”, kanapki przygotowujesz codziennie.
- **Plusy**: prosta nawigacja, pełna kontrola, naturalny model drzewkowy.
  **Minusy**: pojedynczy byt niesie i składniki, i strukturę; wymaga ostrożnego UI przy edycji.

##### Wariant B – „MultistageRecipe agregujący inne Recipe” (kompozycja)

- Dwa byty:

  - `Recipe` – zwykły przepis (ma **składniki**, **bez** listy subrecipes),
  - `MultistageRecipe` – **agreguje** inne `Recipe/MultistageRecipe` (jako etapy), ale **nie** ma własnych składników.

- Przykład: `MultistageRecipe` „Kanapki z pastą jajeczną” = etap „Pasta jajeczna” + etap „Kanapki” (zwykłe `Recipe`).
  Etapy mogą być prywatne/publiczne; prywatne nie zaśmiecają listy receptur.
- **Plusy**: czysty podział ról, reużywalność zwykłych przepisów jako etapów.
  **Minusy**: dwa typy bytów do obługi; w UI trzeba jasno rozróżnić „etapy” od „pojedynczej receptury”.

## 3. Harmonogramy i plany

### 3.1. Ogólne założenia

System operuje na trzech powiązanych planach (bytach), z których **źródłem prawdy** jest **plan jedzenia**:

1. **Plan jedzenia** – co, ile porcji i kiedy jemy (sloty posiłków).
2. **Plan gotowania** – co i kiedy gotujemy, z uwzględnieniem przygotowań „na zapas”, D-1 itd.
3. **Plan zakupów** – co, gdzie i w jakiej ilości kupujemy (zależny od sklepu).

Relacje i edycje:

- **Plan jedzenia → generuje** plany gotowania i zakupów. Po wygenerowaniu te plany **żyją własnym życiem**.
- **Zmiany w planie jedzenia** mogą **proponować** regenerację planów gotowania/zakupów (z akceptacją użytkownika).
- **Zmiany lokalne** (np. skasowanie produktu z listy zakupów) **nie muszą** automatycznie modyfikować planu jedzenia — system **sugeruje** konsekwencje i pyta o propagację.

### 3.2. Sloty posiłków i „aktualny posiłek”

- Domyślna konfiguracja slotów: `śniadanie`, `obiad`, `kolacja`, **ale** system pozwala skonfigurować **dowolne** sloty i zakresy godzin (nie jest to twardo zaszyte).
- „Aktualny posiłek” wyznaczany domyślnie **na podstawie zakresu godzinowego** slotów, z możliwością ręcznej zmiany.
  Można też **rejestrować ugotowanie/zjedzenie** posiłku — wtedy wiadomo, który jest następny.

### 3.3. Planowanie jadłospisu (plan jedzenia)

- W każdym slocie można zaplanować **jeden lub wiele** przepisów (np. dwie różne 1-porcjowe potrawy).
  Najczęstsze przypadki: 2 porcje jednego przepisu, albo po 1 porcji dwóch przepisów.
- Ustawiamy **liczbę porcji na slot i dzień** (wygodne planowanie tego samego na kilka dni; domyślnie np. 2 porcje na dzień – 2 osoby).
- **Wygodne UI**: podpowiedzi przepisów pasujących do danego kontekstu, filtrowanie po tagach/alergenach, informacja „kiedy ostatnio jedzone”, przewidywany **czas przygotowania**, preferowanie dań z krótką przydatnością (np. mięso, sałaty) **wcześniej**.
- **Reguły auto-układania** (można ręcznie nadpisać):

  - grupowanie wystąpień tego samego dania „obok siebie” (np. nie poniedziałek/ piątek ten sam obiad),
  - sugerowanie kolejności wg świeżości składników (sałata/mięso wcześniej),
  - uwzględnianie przygotowań wieczorem „na następny dzień”.

- Zakres planu: domyślnie **niedziela–sobota** (konfigurowalne; może wynikać z „dnia zakupów”).
  Z zakresu wybieramy, co **wchodzi do zakupów** (domyślnie zakres, ale można ręcznie zaznaczać).
  System **wie**, które dni zostały pokryte konkretną listą zakupów.
- Na etapie planowania przepisy traktujemy jako **template** – przy planie można je „sklonować” i modyfikować (porcje, warianty składników).
- Mamy userów i każdy posiłek przypisujemy do usera (porcja). Możemy z userem współdzielić plan - dodać się do wspólnego domu

### 3.4. Plan gotowania

- Generowany z planu jedzenia z uwzględnieniem:

  - przygotowań **na zapas** (np. subrecipe na 2–4 dni),
  - elementów **D-1** (np. „zrób dzień wcześniej”),
  - **rozmrażania** (przypomnienia dla produktów wymagających defrost).

- Widok pozwala edytować: dodać/zdjąć receptury, zmienić porcje, podmienić składniki (lokalne dla tego planu).
- Asystent gotowania (patrz §5) wykorzystuje kolejność kroków i grupowanie składników po domowych lokalizacjach.

### 3.5. Plan zakupów

- Generowany z planu jedzenia (i stanów magazynu), w **kontekście wybranego sklepu** (układ stref).

## 4. Generowanie i zarządzanie listą zakupów

- Dla aktywnej grupy zakupowej sumujemy składniki, przeliczamy **gramy → jednostki zakupowe**.
- Sortowanie wg **kolejności alejek** w wybranym sklepie; jeśli brak stref – **alfabetycznie po kategorii** + wizualne grupowanie.
- Każda pozycja listy pokazuje:

  - **ile kupić** w domyślnej jednostce zakupu,
  - **ekwiwalent w gramach i kcal**,
  - **które przepisy** i **w jakiej ilości** wymagają składnika,
  - dla składników o krótkiej przydatności – **kiedy będą użyte/gotowane**.

- Można:

  - **odhaczać** pozycje,
  - **edytować oczekiwaną ilość**,
  - dopisywać **dowolne** pozycje ad-hoc (spoza katalogu) ale też oczywiście można ręcznie dodać znane produkty z bazy i zmieniać ilości na liście.
  - usuwać pozycje

- Lista jest powiązana z planem gotowania (konkretnymi dniami i daniami) i per plan zakupów tworzy się nowa lista.
- Odhaczenie zadania na liście dodaje je do magazynu w zadeklarowanej ilości i packagingu

## 5. Asystent czasu posiłku i powiadomienia

- System utrzymuje wskaźnik **aktualnego posiłku** (wg godzin slotów; można ręcznie nadpisać). Rejestrowanie „zjedzone” przesuwa do kolejnego.
- **Powiadomienia push**:

  - o zaplanowanym **gotowaniu** (z wyprzedzeniem, jeśli są przygotowania) - czas wyliczony na podstawie średniego czasu gotowania lub default jeśli nie ma
  - o **jedzeniu**, jeśli gotowanie nie jest wymagane na dany posiłek.

- **Asystent głosowy**:

  - Opisuje przygotowanie, **grupując składniki po domowych lokalizacjach**, z poprawnymi ilościami i fleksją.
  - Może dodawać elementy humorystyczne (np. „zamówionko” dla dań na wynos).
  - **Automatycznie** uruchamia **minutnik** dla przepisu/etapów.
  - to będzie requestowane przez webhook - wiadomość do powiedzenia i potem webhook zarequestuje start i stop pomiaru czasu

- **Widoki gotowania**:

  - „Wyciąganie składników” – lista pogrupowana po lokalizacji, z ilościami i **kcal** dla wybranej liczby porcji.
  - „Gotuj” – kroki w **zdefiniowanej kolejności** (zgodnej z kolejnością użycia składników i/lub ręczną kolejnością z edytora).

## 6. Śledzenie czasu gotowania i analityka

- Rejestrowanie **historii** czasów gotowania (per przepis i per subrecipe); CRUD do ręcznego wpisu/edycji.
- Wyliczanie i prezentacja **średniego czasu** gotowania dla przepisu (z wglądem w czasy subrecipe).
- Analityka: częstotliwość posiłków, tagi dietetyczne (np. spożycie glutenu/tydzień) w wybranych okresach.

## 7. Interfejs użytkownika i integracje

### 7.1. Planowanie i odkrywanie

- Szybkie planowanie (kopiowanie na kolejne dni, domyślne porcje), inteligentne sugestie (dawno niejedzone, krótka przydatność wcześnie, czas przygotowania).
- Filtrowanie po tagach i alergenach, informacja o „ostatnio jedzone”.
- Dodawanie nowych przepisów: podpowiadanie składników, przeliczenia porcji (np. „robię na 4 porcje, wchodzi paczka kurczaka 450 g”).
- Możliwość wyboru na ile porcji podajemy ilość skłądników - potem w bazie przeliczane na 1 porcje dopiero

### 7.2. Import z Thermomix/Cookidoo

- **Tryb importu** przepisu z Thermomix z przeliczaniem makro (wspomagane LLM).
- Na bazie planu jedzenia dostępny przycisk **„Zaplanuj gotowanie”** → widok planu gotowania (edytowalny) → **Potwierdź**.
  - Przy potwierdzeniu per receptura działa **checkbox „Dodaj do Cookidoo dziś”** (domyślna wartość checkboxa to True dla każdego cooking entry; użytkownik może odznaczyć).
  - Przepisy powiązane z Thermomix mogą mieć **specjalną ikonkę** i link do cookidoo do tego przepisu.

## 8. Widoki i operacje na planach

- Każdy z planów (jedzenia, gotowania, zakupów) ma własny **podgląd i edycję**.
- Z planu jedzenia wybieramy zakres do zakupów (domyślnie tydzień; można dowolnie zaznaczyć dni/posiłki).
- Po wygenerowaniu plany można **modyfikować lokalnie** (bez automatycznej propagacji, ale z sugestiami spójności).

## 9. Statystyki

- Mamy informacje kto i co zjadł, możemy robić podsumowanie z kcal per dzień, tydzień, miesiąc i makroskładnikami - rozkład procentowy
- Statystyki częstotliwości wybierania danych posiłków
- Statystyki zużycia w wybranym okresie wszystksich produktów - przydatne do dużych zakupów z wyprzedzeniem

## 10. Oczekiwane ulepszenia i nowe funkcje

- **Edycja przez UI**: pełny CRUD na harmonogramach, przepisach, grupach zakupowych (koniec z edycją w kodzie).
- **Śledzenie zapasów**: stany w domowych lokalizacjach; lista zakupów pomija to, co jest w magazynie.
- **Zaawansowane filtrowanie**: tagi
- **Wsparcie przepływów pracy**: rozdzielenie planowania i gotowania (przypisywanie posiłków do osób, oznaczanie ukończenia).
- **Harmonogram gotowania** uwzględniający:
  - oczekiwany czas trwałości (np. „kurczak” – krótkie okno),
  - sugestie dotyczące **odmrażania/mrożenia** i **gotowania wieczorem na jutro**,
  - **sugerowanie kolejności dań** na podstawie przydatności składników (sałata/mięso wcześniej).
- **Wyraźny podział**: plan jedzenia → plan gotowania → plan zakupów (zależności jak w §3).

---

## 10. Konfiguracje globalne (skrót)

- **Sklepy i strefy** (kolejność, mapping do domowych lokalizacji).
- **Sloty posiłków i godziny** (domyślnie śn/ob/kol, ale w pełni konfigurowalne).
- **Jednostki produktów** (gram jako baza; customy z przelicznikami; domyślne jednostki dla gotowania/zakupów).
- **Zasady świeżości/rozmrażania** per produkt (proste reguły, bez partii na start).

---

## 11. Decyzje otwarte

- **Model przepisów**: wybrać **Wariant A (drzewo)** czy **Wariant B (kompozycja)**.
  Do czasu decyzji UI i API powinny pozostać neutralne na oba warianty (nazwa pól/koncepcji „etapy” vs „subrecipes”).
