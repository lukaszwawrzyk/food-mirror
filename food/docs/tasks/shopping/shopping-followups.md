1.  Struktura routingu dla nakładek (Overlays):
    - Plan: Plan zakładał użycie parametrów wyszukiwania w URL do otwierania nakładek, np. /shopping/new?from=... i /shopping?item=<id>.
      Miało to na celu zachowanie spójności i umożliwienie głębokiego linkowania bez zmiany głównej ścieżki.
    - Implementacja: Zaimplementowano mieszane podejście, które łączy oba stylu:
      - Tworzenie listy: dedykowana trasa `/shopping/new` z opcjonalnymi parametrami `?from=...&to=...` — umożliwia pogłębianie linków i działa niezależnie
      - Szczegóły przedmiotu: parametr wyszukiwania `?item=<id>` na głównej trasie `/shopping` — nakładka jest renderowana wewnątrz `ShoppingLatestListPage`
      - Dodawanie przedmiotu: parametr wyszukiwania `?add=1` na głównej trasie `/shopping` — nakładka jest renderowana wewnątrz `ShoppingLatestListPage`
    - Decyzja: To podejście jest optymalne dla jakości aplikacji:
      - Parametry wyszukiwania dla nakładek powiązanych z listą (`item`, `add`) zachowują kontekst i umożliwiają łatwe przeswitania bez zmiany głównej ścieżki
      - Dedykowana trasa dla tworzenia (`/shopping/new`) jest uzasadniona, ponieważ jest niezależnym przepływem i działa nawet gdy lista nie istnieje
      - Usunięto nieużywane tras placeholder (`/shopping/items/$itemId.tsx` i `/shopping/add.tsx`)

1.  Architektura Offline-first:
    - Plan: Kluczowym elementem planu była implementacja architektury offline-first z wykorzystaniem TanStack Query oraz IndexedDB do persystencji zapytań i kolejki mutacji do obsługi akcji w trybie offline
      (dodawanie, edycja, usuwanie przedmiotów itp.).
    - Stan implementacji: Zaimplementowano pełną obsługę trybu offline dla listy zakupów. Cache TanStack Query jest persystowany w IndexedDB (tylko klucze `shopping`), a mutacje pozycji są kolejkujowane wraz z
      regułami koalescencji. Aplikacja sygnalizuje brak połączenia i postęp synchronizacji, a konflikty/awarie pokazują odpowiednie komunikaty toast.
    - Dalsze możliwe usprawnienia: rozważyć UI do ręcznego czyszczenia/ponawiania operacji w kolejce oraz rozszerzenie testów integracyjnych o scenariusze E2E offline.
