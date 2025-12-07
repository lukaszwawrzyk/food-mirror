# Aplikacja – **Food Assistant** (MVP)

### Główny problem

Wspólne planowanie posiłków i tworzenie list zakupów jest czasochłonne i podatne na błędy. Ręczne liczenie składników i ustalanie zapasów prowadzi do rozbieżności między tym, co zaplanowano, a tym, co faktycznie trzeba kupić.

---

### Najmniejszy zestaw funkcjonalności

* **Użytkownicy i logowanie (multi-user)**
  Rejestracja, logowanie, zmiana hasła (bez resetu).
  Dane aplikacji są współdzielone między wszystkimi użytkownikami.

* **Produkty**
  Nazwa, kategoria oraz wartości odżywcze na 100 g (kcal, białko, tłuszcze, węglowodany).

* **Kategorie**
  Katalog kategorii używanych do grupowania produktów i pozycji na liście zakupów.

* **Przepisy**
  Nazwa, lista składników (produkt + ilość w gramach); automatyczne wyliczanie sum makro z użytych produktów.

* **Plan posiłków**
  Widok tygodnia z trzema slotami dziennie (śniadanie / obiad / kolacja).
  W każdym slocie: wybór przepisu, liczby porcji oraz przypisanie do konkretnego użytkownika.

* **Lista zakupów**
  Generowanie listy dla wybranego zakresu dni na podstawie planu posiłków; sumowanie ilości w gramach per produkt; grupowanie po kategorii; możliwość edycji ilości, dodawania pozycji ad-hoc, usuwania oraz odhaczania. Wskazanie, z których przepisów pochodzą poszczególne pozycje.

---

### Co NIE wchodzi w zakres MVP

* Jednostki inne niż gramy, przeliczniki i rozmiary opakowań.
* Magazyn / zapasy, lokalizacje domowe, ilości w magazynie, rozmrażanie produktów.
* Sklepy / alejki, sortowanie po trasie sklepu, integracje z zewnętrznymi źródłami (np. Cookidoo), asystent głosowy, powiadomienia, minutniki.
* Subrecipes / etapy, osobny plan gotowania, oznaczanie „zrobione/zjedzone”, śledzenie czasu gotowania, zaawansowana automatyka planowania.
* Tagi i rozbudowana analityka / statystyki.

---

### Kryteria sukcesu

* Użytkownicy mogą:

  1. zarejestrować się i zalogować,
  2. wspólnie wprowadzać produkty i przepisy,
  3. zaplanować tydzień posiłków z przypisaniem porcji do konkretnych osób,
  4. wygenerować i edytować listę zakupów

* Lista zakupów **dokładnie odzwierciedla sumę ilości produktów** wynikającą z planu posiłków (z uwzględnieniem edycji użytkownika).

* **Suma makro dla przepisu** jest poprawnie liczona z wartości odżywczych produktów.

* Wspólna baza danych działa w sposób spójny — zmiany widoczne są dla wszystkich użytkowników w czasie rzeczywistym lub po odświeżeniu.

* Przygotowanie tygodniowego planu posiłków i listy zakupów dla ≥ 2 osób zajmuje **≤ 10 minut** (po wprowadzeniu produktów i przepisów).
