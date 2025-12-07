# Auth – stan implementacji (backend + frontend)

## Zakres funkcjonalny

- **Uwierzytelnienie i sesje:** rejestracja, logowanie, odświeżanie tokenów, wylogowanie pojedynczej sesji oraz globalne wylogowanie wszystkich sesji.
- **Zarządzanie kontem:** zmiana hasła z unieważnianiem pozostałych sesji, podgląd i edycja profilu (nazwa wyświetlana + avatar), miękkie usuwanie konta, lista aktywnych sesji z możliwością ich ręcznego zakończenia.
- **Obsługa klienta:** formularze logowania/rejestracji z opcją „zapamiętaj mnie”, panel profilu z akcjami bezpieczeństwa, ekran zarządzania sesjami oraz strona informująca o usunięciu konta.

## Backend (FastAPI + SQLModel)

### Endpoints i główne przepływy

- `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, `/api/auth/logout`, `/api/auth/logout-all`, `/api/auth/change-password`, `/api/me`, `/api/me` (PATCH), `/api/me/delete`, `/api/me/sessions`, `/api/me/sessions/{session_id}` są zarejestrowane w routerze użytkowników i zwracają komplet informacji o użytkowniku, tokenach oraz sesji.
- Rejestracja normalizuje e-mail (trim + lower), tworzy konto z wymaganym `display_name`, przetwarza opcjonalny avatar, ustawia znaczniki czasu i natychmiast zakłada pierwszą sesję oraz parę tokenów.
- Logowanie aktualizuje hash hasła, `last_login_at` i `updated_at` gdy to konieczne, a następnie tworzy nową sesję z opcjonalnym `user_agent`. Błędne dane lub konto po soft-delete skutkują błędem domenowym.
- Odświeżanie tokenu sprawdza hash refresh tokenu, stan sesji i datę wygaśnięcia, rejestruje `last_seen_at`, unieważnia starą sesję i tworzy nową (rotacja).
- Wylogowanie i globalne wylogowanie zaznaczają sesje jako `revoked_at` (z możliwością pominięcia bieżącej sesji przy zmianie hasła). Soft-delete ustawia `deleted_at` i natychmiast usuwa wszystkie aktywne sesje.
- Walidacja access tokenu sprawdza podpis, status użytkownika, ważność sesji oraz datę wygaśnięcia refresh tokenu; każde żądanie zapisuje `last_seen_at` dla aktywnej sesji.

### Model danych i walidacje

- Tabele `users` oraz `user_sessions` posiadają indeksy na znormalizowany e-mail i aktywne sesje; refresh token przechowywany jest jako hash oraz odcisk (`sha256`).
- `UserAuthConfig` definiuje 10 minut ważności access tokenu i 30 dni dla refresh tokenu; wartości trafiają do wygenerowanych tokenów JWT.
- Polityka haseł (min. 8 znaków, min. 2 kategorie znaków) egzekwowana jest w menedżerze użytkownika i ponownie przy zmianie hasła.
- Avatar podlega walidacji typu, limitowi 10 MB i skalowaniu do maks. 1024 px; dane są ponownie kodowane w base64 przed zapisem.
- E-mail pozostaje niezmienny dzięki temu, że API aktualizacji profilu operuje wyłącznie na `display_name` i avatarze – brak ścieżki aktualizacji e-maila w komendach oraz serwisie.
- `TokenPair`, `AuthResult` i `UserSessionResponse` obejmują komplet metadanych (czasy wystawienia, wygaśnięcia, user agent) dostępny w API i na froncie.

### Testy automatyczne

- Scenariusze rejestracji → profil → zmiana hasła → logowanie/odświeżanie → soft-delete oraz zarządzanie wieloma sesjami (w tym usuwanie i konsekwencje 401) są pokryte testami integracyjnymi REST.

## Frontend (React + TanStack Router)

### Ekrany i nawigacja

- Ścieżki `/login` i `/register` przekierowują zalogowanych użytkowników na stronę docelową, a `/me`, `/me/change-password`, `/me/sessions` korzystają z guardu `requireAuth`, który w razie braku sesji odsyła na logowanie z parametrem `returnTo`.
- `ProfilePage` prezentuje dane konta (w tym e-mail read-only), formularz zmiany nazwy i avatara, informacje o bezpieczeństwie oraz akcje: zmiana hasła, zarządzanie sesjami, logout, logout-all i soft-delete z przekierowaniem na stronę potwierdzenia usunięcia.
- `SessionsPage` ładuje aktywne sesje, wyróżnia bieżącą, pozwala usuwać inne oraz wywołać globalne wylogowanie; po usunięciu sesji odświeża cache zapytań.

### Formularze i UX

- Formularz rejestracji wymaga `displayName`, weryfikuje e-mail (trim + lower-case), hasło ≥8 znaków i umożliwia przesłanie avatara; opcja „zapamiętaj mnie” steruje persystencją tokenów.
- Formularz logowania wykonuje te same normalizacje e-maila, zbiera hasło i user-agent oraz obsługuje opcję „zapamiętaj mnie”.
- Zmiana hasła wymaga podania aktualnego i nowego hasła, po sukcesie odświeża sesję i resetuje formularz.
- Komponent `AvatarUploader` akceptuje tylko JPEG/PNG/WebP do 10 MB, pokazuje podgląd i umożliwia usunięcie pliku; błąd walidacji prezentowany jest w toście.

### Zarządzanie sesją na kliencie

- Kontekst `AuthProvider` przechowuje stan użytkownika i bieżącej sesji, zapisuje tokeny, wywołuje API (login/rejestracja/wylogowania/soft-delete/aktualizacja profilu/zmiana hasła/usuwanie sesji) i automatycznie oczyszcza stan przy 401 lub po soft-delete.
- `authFetch` wstrzykuje nagłówek Authorization, próbuje pojedynczego odświeżenia access tokenu na 401 (z pominięciem endpointów auth), a w razie porażki usuwa tokeny.
- `tokenStorage` rozróżnia tokeny w pamięci i w `localStorage` – opcja „zapamiętaj mnie” decyduje o persystencji, a metody `hydrate`, `setPersist` i `clear` synchronizują stan przeglądarki.
