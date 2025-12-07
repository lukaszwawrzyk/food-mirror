export const pl = {
  app: {
    name: "Food Assistant",
    tagline: "Bezpieczny dostęp do przestrzeni planowania posiłków.",
  },
  navigation: {
    home: "Strona główna",
    catalog: "Katalog",
    products: "Produkty",
    categories: "Kategorie",
    storageLocations: "Miejsca przechowywania",
    mealSlots: "Sloty posiłków",
    shops: "Sklepy",
    planner: "Planer",
    weeklyPlan: "Plan tygodniowy",
    cooking: "Gotowanie",
    cookingSessions: "Sesje gotowania",
    shopping: "Zakupy",
    templates: "Przepisy",
    accountSection: "Konto",
    profile: "Profil",
    security: "Bezpieczeństwo",
    settings: "Ustawienia",
    changePassword: "Zmień hasło",
    manageSessions: "Sesje",
    logout: "Wyloguj",
    login: "Zaloguj",
    register: "Utwórz konto",
    darkMode: "Ciemny motyw",
  },
  catalog: {
    description: "Zarządzaj swoją bazą danych",
    open: "Otwórz",
  },
  mealSlots: {
    page: {
      title: "Sloty posiłków",
      description: "Zarządzaj nazwami i godzinami posiłków.",
    },
    listError: {
      title: "Błąd ładowania",
      description: "Nie udało się pobrać slotów posiłków.",
    },
    add: {
      nameLabel: "Nazwa slotu",
      timeLabel: "Godzina",
      namePlaceholder: "np. Śniadanie",
      timePlaceholder: "hh:mm",
      submit: "Dodaj slot",
      submitPending: "Dodawanie…",
      validation: {
        nameRequired: "Nazwa jest wymagana",
        timeRequired: "Godzina jest wymagana",
        duplicateName: "Slot o tej nazwie już istnieje",
        duplicateTime: "Slot o tej godzinie już istnieje",
      },
    },
    table: {
      caption: "Sloty posiłków",
      columns: {
        name: "Nazwa",
        time: "Godzina",
        actions: "Akcje",
      },
      emptyState: {
        title: "Brak zdefiniowanych slotów",
        description: "Dodaj pierwszy slot, aby zaplanować posiłki.",
      },
      editNameAria: 'Zmień nazwę slotu "{name}"',
      editTimeAria: 'Zmień godzinę slotu "{name}"',
      actions: {
        deleteAria: 'Usuń slot "{name}"',
      },
    },
    edit: {
      validation: {
        nameRequired: "Nazwa jest wymagana",
        timeRequired: "Godzina jest wymagana",
        duplicateName: "Slot o tej nazwie już istnieje",
        duplicateTime: "Slot o tej godzinie już istnieje",
        noChanges: "Brak zmian do zapisania",
      },
    },
    delete: {
      title: 'Usunąć slot "{name}"?',
      description: "Slot zostanie trwale usunięty. Operacji nie można cofnąć.",
      confirm: "Usuń slot",
      pending: "Usuwanie…",
      cancel: "Anuluj",
    },
  },
  shops: {
    list: {
      title: "Sklepy",
      description: "Zarządzaj sklepami i kolejnością kategorii produktów",
      loading: "Ładowanie sklepów…",
      empty: "Nie masz jeszcze żadnych sklepów",
      defaultBadge: "Domyślny",
      categoryCount: "{count} kategorii",
      categoryCount_0: "Brak kategorii",
      categoryCount_1: "1 kategoria",
      categoryCount_few: "{count} kategorie",
      categoryCount_many: "{count} kategorii",
      error: {
        title: "Błąd ładowania",
        description: "Nie udało się załadować listy sklepów",
      },
      actions: {
        create: "Dodaj sklep",
        createFirst: "Utwórz pierwszy sklep",
        delete: "Usuń sklep",
      },
    },
    form: {
      createTitle: "Nowy sklep",
      editTitle: "Edytuj sklep",
      loading: "Ładowanie…",
      notFound: "Nie znaleziono sklepu",
      nameLabel: "Nazwa sklepu",
      namePlaceholder: "np. Biedronka, Lidl…",
      defaultLabel: "Domyślny sklep",
      defaultDescription:
        "Lista zakupów będzie domyślnie sortowana według tego sklepu",
      categoryOrderLabel: "Kolejność kategorii",
      categoryOrderDescription:
        "Kategorie na liście zakupów będą wyświetlane w tej kolejności",
      categoryOrderHint:
        "Przytrzymaj i przeciągnij, aby zmienić kolejność kategorii (na dotyku przytrzymaj dłużej).",
      selectCategory: "Wybierz kategorię…",
      addCategory: "Dodaj",
      addAllCategories: "Dodaj wszystkie pozostałe ({count})",
      moveUp: "Przenieś w górę",
      moveDown: "Przenieś w dół",
      dragHandleLabel: "Przeciągnij {name}, aby zmienić kolejność",
      removeCategory: "Usuń z kolejności",
      noCategoriesOrdered:
        "Brak zdefiniowanej kolejności. Kategorie będą sortowane alfabetycznie.",
      cancel: "Anuluj",
      create: "Utwórz sklep",
      save: "Zapisz zmiany",
      saving: "Zapisywanie…",
      createSuccess: "Sklep został utworzony",
      updateSuccess: "Zmiany zostały zapisane",
      validation: {
        nameRequired: "Nazwa sklepu jest wymagana",
      },
    },
    delete: {
      title: "Usunąć sklep?",
      description:
        'Sklep "{name}" zostanie trwale usunięty. Operacji nie można cofnąć.',
      confirm: "Usuń sklep",
      cancel: "Anuluj",
      pending: "Usuwanie…",
      success: "Sklep został usunięty",
    },
  },
  cooking: {
    plan: {
      title: "Plan gotowania",
      description:
        "Wybierz dzień i zobacz co gotujesz w każdym slocie posiłku.",
      daySelector: {
        label: "Dzień gotowania",
        previous: "Poprzedni dzień",
        next: "Następny dzień",
        today: "Dzisiaj",
        openCalendar: "Wybierz datę do gotowania",
      },
      tabs: {
        all: "Wszystkie sloty",
        unassigned: "Brak slotu",
      },
      session: {
        prepTab: "Przygotowanie",
        cookTab: "Gotowanie",
        portionsLabel: "Porcje",
        decrease: "Zmniejsz liczbę porcji",
        increase: "Zwiększ liczbę porcji",
        basePortions: "Bazowo: {portions} porcji",
        resetPortions: "Przywróć",
        ingredientsTitle: "Składniki",
        missingProduct: "Nieznany produkt",
        unitSelector: "Jednostka dla {ingredient}",
        nutrientsPerPortionLabel: "Wartości odżywcze na porcję",
        nutrientsUnavailable: "Brak danych o wartościach odżywczych dla tego przepisu",
        cookidooLabel: "Cookidoo",
        notesLabel: "Opis",
        notesTitle: "Opis",
        uncategorizedLabel: "Inne",
        actions: {
          start: "Rozpocznij gotowanie",
          starting: "Uruchamianie…",
          stop: "Zatrzymaj gotowanie",
          stopping: "Zatrzymywanie…",
          restart: "Rozpocznij ponownie",
        },
      },
      states: {
        loading: "Ładowanie planu gotowania…",
        emptyTitle: "Brak gotowania w tym dniu",
        emptyDescription: "Nie zaplanowano gotowania na wybrany dzień.",
        errorTitle: "Nie udało się wczytać planu gotowania",
        errorDescription: "Spróbuj ponownie za chwilę.",
      },
    },
    sessions: {
      page: {
        title: "Sesje gotowania",
        description: "Zarządzaj rozpoczętymi i zakończonymi sesjami gotowania.",
        start: "Rozpocznij sesję",
      },
      states: {
        loading: "Ładowanie sesji gotowania…",
        errorTitle: "Nie udało się wczytać sesji gotowania",
        errorDescription: "Spróbuj ponownie za chwilę.",
        empty: "Brak zapisanych sesji gotowania.",
      },
      filters: {
        from: "Data od",
        to: "Data do",
        mealSlot: "Slot posiłku",
        mealSlotPlaceholder: "Wybierz slot posiłku…",
        anySlot: "Wszystkie sloty",
        template: "Szablon przepisu",
        templatePlaceholder: "Wybierz szablon…",
        templateSearchPlaceholder: "Szukaj szablonów",
        templateEmpty: "Brak szablonów",
        templateNoMatch: "Brak wyników dla wyszukiwania",
        templateClear: "Wyczyść wybór",
      },
      start: {
        title: "Rozpocznij gotowanie",
        description: "Wybierz zaplanowany posiłek, aby rozpocząć.",
        loading: "Ładowanie planu gotowania…",
        errorTitle: "Nie udało się wczytać planu gotowania",
        errorDescription: "Spróbuj ponownie później.",
        emptyForDate: "Brak zaplanowanych zadań na {date}.",
        dateLabel: "Data",
        taskLabel: "Zadanie",
        taskPlaceholder: "Wybierz zadanie z planu",
        portionsLabel: "Porcje (opcjonalnie)",
        portionsPlaceholder: "np. 4",
        submit: "Start",
      },
      stop: {
        title: "Zakończ gotowanie",
        description: 'Zatwierdź lub zresetuj sesję gotowania "{recipe}"',
        summary: {
          startedAt: "Start",
        },
        portionsLabel: "Porcje",
        portionsPlaceholder: "np. 4",
        durationLabel: "Czas (minuty, opcjonalnie)",
        durationPlaceholder: "Zostaw puste, by użyć czasu od/do",
        durationHelper: "Podany czas zastąpi wyliczoną długość sesji.",
        abort: "Resetuj gotowanie",
        abortPending: "Resetowanie…",
        confirm: "Zatwierdź gotowanie",
        confirmPending: "Zatwierdzanie…",
        save: "Zapisz",
        savePending: "Zapisywanie…",
      },
      status: {
        inProgress: "W trakcie",
        completed: "Zakończona",
        notStarted: "Nierozpoczęta",
        notStartedDescription: "Sesja nie została jeszcze rozpoczęta.",
      },
      meta: {
        startedAt: "Start",
        endedAt: "Koniec",
        duration: "Czas trwania",
        durationWithValue: "Czas trwania: {value}",
        portions: "Porcje",
        startedAtShort: "Start o {time}",
        endedAtShort: "Koniec o {time}",
      },
      sessionLabel: "Sesja",
      actions: {
        stop: "Zatrzymaj sesję",
        edit: "Edytuj",
        delete: "Usuń",
        deleteSession: "Resetuj gotowanie",
      },
      toasts: {
        started: "Sesja gotowania rozpoczęta",
        confirmed: "Sesja gotowania zapisana",
        aborted: "Sesja gotowania przerwana",
        missingRecipe: "Brak danych przepisu dla tej sesji.",
      },
    },
  },
  shopping: {
    latest: {
      header: {
        title: "Zakupy",
        titleWithRange: "Zakupy — {start} → {end}",
        unknownDate: "Nieznana data",
        description:
          "Odhaczaj produkty podczas zakupów i informuj innych na bieżąco.",
        emptyDescription:
          "Lista zakupów nie została jeszcze utworzona. Utwórz ją, aby zacząć.",
      },
      actions: {
        addItem: "Dodaj",
        menuLabel: "Akcje listy zakupów",
        reset: "Resetuj listę",
        delete: "Usuń listę",
      },
      shopSelector: {
        label: "Sklep",
        placeholder: "Wybierz sklep…",
        noShops: "Brak sklepów",
        alphabetical: "Alfabetycznie",
      },
      reset: {
        title: "Zresetować listę zakupów?",
        description:
          "Wszystkie ręczne zmiany, dodane pozycje oraz oznaczenia zakupione zostaną usunięte. Operacji nie można cofnąć.",
        confirm: "Resetuj listę",
        pending: "Resetowanie…",
        cancel: "Zostaw listę",
        success: "Lista zakupów została zresetowana.",
      },
      delete: {
        title: "Usunąć listę zakupów?",
        description:
          "Bieżąca lista zakupów i wszystkie zmiany zostaną trwale usunięte.",
        confirm: "Usuń listę",
        pending: "Usuwanie…",
        cancel: "Zostaw listę",
        success: "Lista zakupów została usunięta.",
      },
      categories: {
        other: "Pozostałe",
      },
      item: {
        markAsBought: "Oznacz {name} jako kupione",
        markAsUnbought: "Oznacz {name} jako niekupione",
        overridden: "Zmieniono",
        quantity: "Ilość: {quantity}",
        gramsHint: "{grams}",
        kcalHint: "{kcal} kcal",
        ariaMarkedBought: "{name} przeniesiono do kupionych.",
        ariaMarkedUnbought: "{name} wróciło do listy aktywnych pozycji.",
      },
      purchased: {
        title: "Kupione pozycje",
        showLabel: "Pokaż kupione",
        hideLabel: "Ukryj kupione",
      },
      offline: {
        title: "Tryb offline",
        banner:
          "Jesteś offline. Możesz dalej aktualizować listę, a my zsynchronizujemy zmiany po powrocie połączenia.",
        bannerQueued:
          "Jesteś offline. {count} zmian zostanie zsynchronizowanych po powrocie połączenia.",
        syncingTitle: "Synchronizujemy zmiany offline",
        syncingDescription: "Synchronizujemy {count} oczekujących zmian.",
        syncingLabel: "Synchronizacja…",
        queued:
          "Jesteś offline. Zsynchronizujemy te zmiany, gdy tylko wróci połączenie.",
        queuedAdd:
          "Jesteś offline. Dodamy tę pozycję, gdy połączenie zostanie przywrócone.",
        conflict:
          "Nie udało się zsynchronizować jednej ze zmian offline. Odświeżyliśmy listę najnowszymi danymi.",
        retry: "Spróbujemy ponownie zsynchronizować zmiany offline za chwilę.",
        createDisabled:
          "Tworzenie nowej listy wymaga połączenia. Spróbuj ponownie po odzyskaniu internetu.",
        showingCached:
          "Wyświetlamy dane z pamięci podręcznej. Twoje zmiany zostaną zsynchronizowane po powrocie połączenia.",
      },
      add: {
        overlayTitle: "Dodaj pozycję",
        overlayDescription:
          "Wyszukaj produkt, wybierz jednostkę lub dodaj własną pozycję w gramach.",
        inlineTitle: "Dodaj pozycję",
        inlineDescription:
          "Wyszukaj produkt lub wpisz własny tekst, aby dodać go do listy.",
        submitLabel: "Dodaj pozycję",
        submitPending: "Dodawanie…",
        close: "Zamknij panel dodawania",
        success: "Pozycja została dodana do listy zakupów.",
        product: {
          label: "Pozycja",
          triggerLabel: "Wyszukaj produkt",
          searchPlaceholder: "Szukaj produktów",
          startTyping: "Zacznij pisać, aby wyszukać produkty",
          noResults: "Nie znaleziono produktów",
          resultsCount: "Znaleziono {count} wyników.",
          createOption: "Dodaj „{name}” jako pozycję bez produktu",
          selected: "Wybrano: {name}",
          clearSelection: "Wyczyść wybór",
          ariaLabel: "Wyszukiwarka produktów",
          alreadyOnListSection: "Już na liście",
        },
        quantity: {
          label: "Ilość",
          placeholder: "np. 250",
        },
        validation: {
          productRequired: "Wybierz produkt lub dodaj własny tekst.",
          rawTextRequired: "Podaj nazwę pozycji bez produktu.",
          quantityInvalid: "Wpisz poprawną ilość.",
          quantityRequired: "Ilość musi być większa od zera.",
          quantityTooHigh: "Ilość nie może przekraczać 100000 g.",
        },
      },
      create: {
        overlayTitle: "Utwórz listę zakupów",
        overlayDescription:
          "Wybierz zakres dat i zdecyduj, czy przenieść niekupione pozycje.",
        success: "Lista zakupów została utworzona.",
        range: {
          title: "Wybierz zakres dat",
          description:
            "Lista zakupów zostanie utworzona na podstawie posiłków z tego okresu.",
          from: "Data początkowa",
          to: "Data końcowa",
          todayButton: "Dzisiaj",
        },
        validation: {
          fromRequired: "Podaj datę początkową.",
          fromInvalid: "Użyj formatu RRRR-MM-DD dla daty początkowej.",
          toRequired: "Podaj datę końcową.",
          toInvalid: "Użyj formatu RRRR-MM-DD dla daty końcowej.",
          rangeOrder:
            "Data końcowa musi być taka sama lub późniejsza niż początkowa.",
        },
        carryOver: {
          label: "Przenieś poprzednie",
          description: "Dołącz niezakupione pozycje z poprzedniej listy.",
          disabledDescription: "Brak niekupionych pozycji do przeniesienia.",
        },
        preview: {
          empty: "Brak pozycji do przeniesienia.",
          unknownProduct: "Pozycja bez nazwy",
          loading: "Ładujemy niekupione pozycje…",
          error:
            "Nie udało się wczytać niekupionych pozycji. Możesz nadal utworzyć listę bez nich.",
        },
        actions: {
          cancel: "Anuluj",
          submit: "Utwórz listę",
          submitPending: "Tworzenie…",
        },
      },
      detail: {
        overlayTitle: "Szczegóły pozycji",
        loading: "Ładujemy szczegóły pozycji…",
        notFound:
          "Nie znaleźliśmy tej pozycji. Mogła zostać usunięta lub zmieniona.",
        badge: {
          catalogued: "Produkt",
          uncatalogued: "Pozycja własna",
        },
        meta: {
          catalogued: "Z katalogu",
          uncatalogued: "Z poza katalogu",
        },
        fields: {
          name: "Nazwa",
          quantityLabel: "Ilość",
          unitLabel: "Jednostka",
          gramUnitLabel: "gramy",
          gramsPlaceholder: "Brak ilości",
          bought: "Oznacz jako kupione",
        },
        amount: {
          decreaseAria: "Zmniejsz ilość",
          increaseAria: "Zwiększ ilość",
          reset: "Przywróć z planu",
          resetToAmount: "Przywróć do {amount}",
          resetPending: "Przywracanie…",
          resetSuccess: "Ilość przywrócono do sugerowanej wartości.",
          currentInGrams: "Przeliczone na gramy: {amount}",
        },
        labels: {
          overridden: "Zmieniona ilość",
          bought: "Kupione",
          planBased: "Z planu posiłków",
        },
        sources: {
          recipe: "Przepis",
          date: "Data",
          grams: "Ilość",
          empty: "Ta pozycja nie jest powiązana z planem posiłków.",
          sectionTitle: "Posiłki z tym produktem",
          sectionSubtitle: "Do czego potrzebne?",
          servings: "Porcje",
          quantity: "Ilość",
        },
        remove: {
          action: "Usuń",
          pending: "Usuń",
          title: "Usunąć tę pozycję?",
          description: "Pozycja zostanie usunięta z listy zakupów.",
          cancel: "Zachowaj pozycję",
          confirm: "Usuń pozycję",
          success: "Pozycja została usunięta z listy zakupów.",
        },
        validation: {
          nameRequired: "Podaj nazwę tej pozycji.",
          gramsRequired: "Podaj ilość.",
          gramsInvalid: "Wpisz prawidłową ilość.",
          gramsPositive: "Ilość musi być większa od zera.",
          gramsTooHigh: "Ilość nie może przekraczać 100000 g.",
        },
        actions: {
          cancel: "Anuluj",
          save: "Zapisz zmiany",
          savePending: "Zapisywanie…",
          saveSuccess: "Pozycja została zaktualizowana.",
          close: "Zamknij",
        },
      },
      state: {
        loading: "Ładujemy najnowszą listę zakupów…",
        error: "Nie udało się wczytać listy zakupów. Spróbuj ponownie później.",
        allPurchased: "Wszystko zostało kupione. Świetna robota!",
      },
      empty: {
        title: "Brak listy zakupów",
        description:
          "Utwórz listę zakupów, gdy zaplanujesz posiłki na tydzień.",
        descriptionWithRange:
          "Utwórz listę zakupów dla {range}, aby zacząć śledzić pozycje.",
        createCta: "Utwórz listę zakupów",
        createPending: "Otwieranie…",
        openPlanner: "Otwórz planer",
      },
    },
    date_range: {
      invalid:
        "Podany zakres dat jest nieprawidłowy: od {start_date} do {end_date}.",
    },
    list: {
      exists:
        "Lista zakupów już istnieje dla okresu od {from_date} do {to_date}.",
      more_recent_exists:
        "Istnieje nowsza lista zakupów dla okresu od {from_date} do {to_date}.",
      not_found: "Lista zakupów nie została znaleziona.",
    },
    item: {
      not_found: "Ta pozycja zakupów nie została znaleziona.",
      raw_text_empty: "Tekst pozycji zakupów nie może być pusty.",
      not_in_eating_plan: "Pozycja zakupów nie znajduje się w planie posiłków.",
      duplicate: "Ta pozycja zakupów już istnieje.",
      quantity_required: "Podaj ilość dla tej pozycji zakupowej.",
      uncatalogued_duplicate:
        "Pozycja bez produktu „{attempted_raw_text}” już istnieje jako „{existing_raw_text}”.",
    },
    product: {
      not_found: "Ten produkt nie został znaleziony.",
    },
    cannot_restore_uncatalogued:
      "Nie można przywrócić ilości dla pozycji bez produktu „{raw_text}”.",
  },
  auth: {
    navigation: {
      logoutSuccess: "Zostałeś wylogowany.",
      logoutError: "Nie udało się wylogować.",
    },
    login: {
      title: "Zaloguj się do Food Assistant",
      description:
        "Korzystaj ze wspólnych narzędzi planowania i trzymaj dom w ryzach.",
      noAccount: "Nie masz jeszcze konta?",
      createAccountLink: "Załóż je",
      validation: {
        emailRequired: "Adres e-mail jest wymagany",
        emailInvalid: "Podaj poprawny adres e-mail",
        passwordRequired: "Hasło jest wymagane",
      },
      toastSuccess: "Miło Cię znowu widzieć!",
      toastError: "Logowanie nie powiodło się. Spróbuj ponownie.",
      emailLabel: "E-mail",
      emailPlaceholder: "you@example.com",
      passwordLabel: "Hasło",
      rememberLabel: "Zapamiętaj mnie",
      rememberDescription: "Pozostań zalogowany na tym urządzeniu",
      submitPending: "Logowanie…",
      submitLabel: "Zaloguj się",
    },
    register: {
      title: "Utwórz konto",
      description:
        "Przygotuj przestrzeń roboczą i zaproś domowników do wspólnego planowania.",
      hasAccount: "Masz już konto?",
      signInLink: "Zaloguj się",
      validation: {
        emailRequired: "Adres e-mail jest wymagany",
        emailInvalid: "Podaj poprawny adres e-mail",
        passwordLength: "Hasło powinno mieć co najmniej 8 znaków",
        displayNameRequired: "Nazwa wyświetlana jest wymagana",
        displayNameLength: "Nazwa wyświetlana może mieć maksymalnie 120 znaków",
      },
      toastSuccess: "Konto zostało utworzone",
      toastError: "Nie udało się utworzyć konta. Spróbuj ponownie.",
      emailLabel: "E-mail",
      emailPlaceholder: "you@example.com",
      displayNameLabel: "Nazwa wyświetlana",
      displayNamePlaceholder: "Jak mamy się do Ciebie zwracać?",
      passwordLabel: "Hasło",
      avatarLabel: "Avatar (opcjonalnie)",
      rememberLabel: "Zapamiętaj mnie",
      rememberDescription: "Zapisz token odświeżania na tym urządzeniu",
      submitPending: "Tworzenie konta…",
      submitLabel: "Utwórz konto",
    },
    changePassword: {
      title: "Zmień hasło",
      description:
        "Zaktualizuj swoje hasło. Dla bezpieczeństwa wylogujemy inne aktywne sesje.",
      alertTitle: "Przypomnienie o bezpieczeństwie",
      alertDescription:
        "Zmiana hasła spowoduje wylogowanie konta na innych urządzeniach.",
      validation: {
        currentRequired: "Podaj obecne hasło",
        newLength: "Nowe hasło powinno mieć co najmniej 8 znaków",
        complexity:
          "Hasło musi zawierać znaki z co najmniej dwóch kategorii: wielkie litery, małe litery, cyfry lub znaki specjalne.",
        confirmRequired: "Potwierdzenie nowego hasła jest wymagane",
        confirmMatch: "Hasła muszą być takie same",
      },
      toastError: "Nie udało się zmienić hasła. Spróbuj ponownie.",
      currentLabel: "Obecne hasło",
      newLabel: "Nowe hasło",
      confirmLabel: "Potwierdź nowe hasło",
      submitPending: "Zapisywanie…",
      submitLabel: "Zapisz hasło",
      success: {
        title: "Hasło zaktualizowane",
        message: "Twoje hasło zostało pomyślnie zmienione.",
        cta: "Wróć do profilu",
      },
    },
    session: {
      refreshRetry: "Nie udało się odświeżyć sesji. Spróbuj ponownie.",
    },
  },
  accountDeleted: {
    title: "Konto zostało pomyślnie usunięte",
    description:
      "Twoje konto zostało trwale usunięte. Jest nam przykro, że odchodzisz. Jeśli zechcesz do nas wrócić, możesz w każdej chwili utworzyć nowe konto.",
    loginAgain: "Przejdź do strony logowania",
    createAccount: "Utwórz nowe konto",
  },
  nutrients: {
    summary: "{kcal} kcal • B {protein} | T {fat} | W {carbs}",
  },
  users: {
    avatar: {
      errors: {
        unsupportedType: "Avatar musi być w formacie JPG, PNG lub WEBP.",
        tooLarge: "Avatar może mieć maksymalnie 10 MB.",
        generic: "Nie udało się przetworzyć obrazu. Spróbuj inny plik.",
      },
      previewAlt: "Podgląd avatara",
      helperText:
        "JPG, PNG lub WEBP do 10 MB. Kwadratowe zdjęcia wyglądają najlepiej.",
      selectFile: "Wybierz plik",
      noFile: "Nie wybrano pliku",
      selectedFile: "Plik avatara jest gotowy do wysłania",
      selectedFileName: "Wybrano: {name}",
      remove: "Usuń avatar",
    },
    error: {
      email_exists: "Konto z tym adresem e-mail już istnieje.",
      credentials: {
        invalid: "Podane dane uwierzytelniające są nieprawidłowe.",
      },
      account: {
        deleted:
          "To konto zostało usunięte. Utwórz nowe konto, aby kontynuować.",
      },
      refresh: {
        invalid: "Sesja wygasła. Zaloguj się ponownie.",
        expired: "Sesja wygasła. Zaloguj się ponownie.",
      },
      session: {
        revoked: "Ta sesja została unieważniona. Zaloguj się ponownie.",
      },
      password: {
        weak: "Hasło nie spełnia wymagań bezpieczeństwa.",
        same_as_old: "Nowe hasło nie może być takie samo jak poprzednie.",
      },
      avatar: {
        invalid_type: "Wgraj plik JPG, PNG lub WEBP.",
        too_large: "Avatar jest zbyt duży.",
        invalid_image: "Nie udało się przetworzyć obrazu.",
      },
      access: {
        unauthorized: "Nie masz uprawnień do wykonania tej operacji.",
      },
    },
  },
  profile: {
    validation: {
      displayNameRequired: "Nazwa wyświetlana jest wymagana",
      displayNameLength: "Nazwa wyświetlana może mieć maksymalnie 120 znaków",
    },
    toasts: {
      noChanges: "Brak zmian do zapisania.",
      updated: "Profil został zaktualizowany",
      updateError: "Nie udało się zaktualizować profilu. Spróbuj ponownie.",
    },
    delete: {
      confirmation:
        "Czy na pewno chcesz usunąć konto? Tej operacji nie można cofnąć.",
      success: "Konto zostało usunięte",
    },
    header: {
      title: "Profil",
      description: "Zarządzaj tym, jak widzą Cię inni użytkownicy.",
    },
    tabs: {
      profile: "Profil",
      security: "Bezpieczeństwo",
      settings: "Ustawienia",
    },
    settings: {
      title: "Preferencje",
      description: "Zarządzaj wyglądem i językiem aplikacji.",
    },
    form: {
      displayNameLabel: "Nazwa wyświetlana",
      displayNamePlaceholder: "Twoje imię i nazwisko",
      emailLabel: "E-mail",
      avatarLabel: "Avatar",
      submitPending: "Zapisywanie…",
      submitLabel: "Zapisz zmiany",
    },
    security: {
      title: "Bezpieczeństwo",
      description: "Ostatnie zdarzenia bezpieczeństwa i szybkie akcje.",
      lastSignIn: "Ostatnie logowanie",
      passwordChanged: "Zmiana hasła",
      logoutAll: "Wyloguj z wszystkich urządzeń",
      deleteAccount: "Usuń konto",
    },
    apiToken: {
      title: "Token dostępu do API",
      description: "Użyj osobistego tokena w skryptach lub na innych serwerach. Przechowuj go w tajemnicy – ma Twoje pełne uprawnienia.",
      status: "Status",
      enabled: "Aktywny (prefiks {prefix})",
      disabled: "Brak tokena",
      generate: "Wygeneruj token",
      regenerate: "Wygeneruj ponownie",
      revoke: "Unieważnij token",
      issuedAt: "Wydany",
      lastUsed: "Ostatnio użyty",
      neverUsed: "Nigdy nie użyty",
      copyLabel: "Twój nowy token (pokazany tylko raz)",
      copy: "Skopiuj token",
      copyHint: "Przechowuj go bezpiecznie. Każdy z tym tokenem ma pełny dostęp.",
      howToTitle: "Jak używać w żądaniach API",
      howToDescription: "Wyślij go w nagłówku Authorization. Przykład:",
      curlHeader: "Authorization: Bearer <token>",
      created: "Nowy token API został wygenerowany",
      revoked: "Token API został unieważniony",
    },
    theme: {
      title: "Wygląd",
      description: "Dostosuj tryb kolorów i akcent aplikacji.",
      mode: {
        title: "Tryb",
        description: "Użyj preferencji systemu lub ustaw wygląd na stałe.",
        placeholder: "Wybierz tryb",
        options: {
          system: "System",
          light: "Jasny",
          dark: "Ciemny",
        },
      },
      accent: {
        title: "Akcent kolorystyczny",
        description: "Wybierz kolor wyróżnień dla interfejsu.",
        placeholder: "Wybierz akcent",
        options: {
          zinc: "Neutralny (Zinc)",
          emerald: "Szmaragdowy",
          violet: "Fioletowy",
          rose: "Różany",
          amber: "Bursztynowy",
          sky: "Błękitny",
        },
      },
      compactTrigger: "Otwórz ustawienia wyglądu",
    },
    language: {
      title: "Język",
      description: "Wybierz język interfejsu.",
      label: "Preferowany język",
      placeholder: "Wybierz język",
      options: {
        pl: "Polski",
        en: "Angielski",
      },
    },
    relativeTime: "{distance} temu",
  },
  home: {
    hero: {
      title: "Wspólne planowanie posiłków w jednym miejscu",
      subtitle:
        "Organizuj przepisy, listy zakupów i obowiązki w jednym asystencie.",
      primaryCta: "Utwórz konto",
      secondaryCta: "Zaloguj się",
      authenticatedCta: "Przejdź do profilu",
      authenticatedHint:
        "Twoje zmiany synchronizują się na wszystkich urządzeniach.",
    },
    features: {
      management: {
        title: "Proste zarządzanie",
        description:
          "Dodawaj, edytuj i śledź produkty bez arkuszy kalkulacyjnych.",
      },
      categorisation: {
        title: "Sprytne kategorie",
        description: "Porządkuj składniki, aby szybciej tworzyć listy zakupów.",
      },
      pricing: {
        title: "Kontrola budżetu",
        description:
          "Monitoruj ceny i porcje, aby planować w ramach możliwości.",
      },
    },
    cta: {
      title: "Gotowy, by zaplanować wspólny tydzień?",
      description: "Dołącz do Food Assistant i zaproś domowników.",
      primary: "Utwórz konto",
      secondary: "Zaloguj się",
    },
    authenticated: {
      title: "Witaj ponownie, {name}!",
      description:
        "Jesteś zalogowany. Wkrótce udostępnimy kolejne sekcje aplikacji.",
      placeholder:
        "Na razie możesz zarządzać profilem i sesjami. Reszta modułów jest w przygotowaniu.",
    },
    dashboard: {
      header: {
        title: "Cześć, {name}",
        description: "Oto podsumowanie Twojego planowania posiłków na dziś.",
      },
      mockBadge: "Podgląd",
      actions: {
        planMeals: "Zaplanuj posiłki",
        viewShopping: "Lista zakupów",
        browseRecipes: "Przepisy",
      },
      meals: {
        title: "Dzisiejsze posiłki",
        caption: "3 zaplanowane",
        slots: {
          breakfast: "Śniadanie",
          lunch: "Obiad",
          dinner: "Kolacja",
        },
        mockMeals: {
          breakfast: "Jogurt grecki z granolą",
          lunch: "Sałatka cezar z kurczakiem",
          dinner: "Makaron carbonara",
        },
      },
      shopping: {
        title: "Lista zakupów",
        progress: "Postęp zakupów",
        mockItems: {
          chicken: "Pierś z kurczaka",
          tomatoes: "Pomidorki koktajlowe",
          pasta: "Spaghetti",
          cheese: "Parmezan",
          herbs: "Świeża bazylia",
        },
      },
      stats: {
        title: "Ten tydzień",
        mealsPlanned: "zaplanowane posiłki",
        avgKcal: "śr. kcal/dzień",
        targetKcal: "cel: {target}",
        participants: "domownicy",
        avgCookTime: "min śr. czas gotowania",
      },
      recipes: {
        title: "Ostatnie przepisy",
        lastUsed: "Ostatnio użyty",
        mockRecipes: {
          carbonara: "Makaron carbonara",
          salad: "Sałatka śródziemnomorska",
          stirFry: "Kurczak smażony z warzywami",
        },
        timeAgo: {
          days: "{count} dni temu",
          week: "tydzień temu",
        },
      },
      infoBanner:
        "To podgląd pulpitu. Wyświetlane dane są przykładowe i zostaną zastąpione Twoimi prawdziwymi planami posiłków.",
    },
  },
  sessions: {
    header: {
      title: "Aktywne sesje",
      description: "Sprawdź wszystkie urządzenia zalogowane na Twoje konto.",
      backToProfile: "Wróć do profilu",
    },
    table: {
      device: "Urządzenie",
      issued: "Wydane",
      lastSeen: "Ostatnia aktywność",
      refreshExpires: "Wygaśnięcie odświeżania",
      status: "Status",
      actions: "Akcje",
      unknownDevice: "Nieznane urządzenie",
    },
    actions: {
      logoutAll: "Wyloguj z wszystkich",
      revoke: "Unieważnij",
    },
    status: {
      current: "Bieżąca",
      active: "Aktywna",
      revoked: "Unieważniona",
      revokedWithTime: "Unieważniono {timestamp}",
    },
    states: {
      loading: "Ładowanie sesji…",
      empty: "Brak innych sesji.",
      emptyTitle: "Brak innych sesji",
      emptyDescription:
        "Nie znaleziono żadnych innych urządzeń zalogowanych na Twoje konto.",
      errorTitle: "Nie udało się wczytać sesji",
      errorDescription: "Sprawdź połączenie i spróbuj ponownie.",
    },
    dialogs: {
      revoke: {
        title: "Unieważnij sesję",
        description:
          "Unieważnić dostęp dla urządzenia {device}? Natychmiast je wylogujemy.",
        confirm: "Unieważnij sesję",
      },
      logoutAll: {
        title: "Wyloguj ze wszystkich urządzeń",
        description:
          "Spowoduje to wylogowanie ze wszystkich urządzeń. Będziesz musiał zalogować się ponownie.",
        confirm: "Wyloguj ze wszystkich urządzeń",
      },
    },
    toasts: {
      revoked: "Sesja została unieważniona",
      revokeError: "Nie udało się unieważnić sesji.",
      logoutAllSuccess: "Wszystkie sesje wylogowane. Zaloguj się ponownie.",
    },
  },
  products: {
    new: {
      title: "Dodaj produkt",
      subtitle: "Zapisz wartości odżywcze i uporządkuj je dla zespołu.",
      toastCreated: "Produkt został utworzony",
    },
    details: {
      title: "Edytuj produkt",
      subtitle: "Zaktualizuj wartości odżywcze i szczegóły produktu.",
      toastSaved: "Produkt zaktualizowany",
      toastArchived: "Zarchiwizowano {name}",
      toastUnarchived: "Przywrócono {name}",
      toastDeleted: "Produkt usunięty",
      archive: "Archiwizuj",
      unarchive: "Przywróć",
      delete: "Usuń",
      archivedBadge: "Zarchiwizowany",
      error: {
        title: "Nie udało się wczytać produktu",
        description: "Spróbuj ponownie lub odśwież stronę.",
        retry: "Spróbuj ponownie",
      },
      notFound: {
        title: "Nie znaleziono produktu",
        description: "Produkt mógł zostać usunięty lub jest niedostępny.",
        back: "Wróć do listy produktów",
      },
    },
    form: {
      nameLabel: "Nazwa",
      namePlaceholder: "np. Masło orzechowe",
      nameDescription:
        "Ta nazwa będzie widoczna we wszystkich miejscach, gdzie pojawia się produkt.",
      categoryLabel: "Kategoria",
      categoryPlaceholder: "Wybierz kategorię",
      categoryFallback: "Bez kategorii",
      categoryDescription:
        "Opcjonalnie, dzięki temu łatwiej będzie filtrować produkty w aplikacji.",
      categoryError: "Nie udało się wczytać kategorii. Spróbuj ponownie.",
      categoryRetry: "Ponów próbę",
      newCategory: "Nowa kategoria",
      categorySearchPlaceholder: "Szukaj kategorii…",
      categoryEmpty: "Brak kategorii. Utwórz pierwszą, aby zacząć.",
      categoryNoResults: "Brak kategorii dla tego wyszukiwania.",
      clearCategory: "Wyczyść kategorię",
      storageLocationLabel: "Nadpisane miejsce przechowywania",
      storageLocationPlaceholder: "Wybierz miejsce",
      storageLocationDescription:
        "Nadpisz domyślne miejsce ustawione na kategorii.",
      storageLocationNone: "Użyj domyślnego z kategorii",
      storageLocationLoading: "Ładowanie lokalizacji…",
      kcalLabel: "Kalorie (kcal)",
      kcalPlaceholder: "np. 530",
      kcalHint: "Białko i węglowodany mają 4 kcal na gram, tłuszcz 9 kcal.",
      proteinLabel: "Białko (g)",
      fatLabel: "Tłuszcz (g)",
      carbsLabel: "Węglowodany (g)",
      macroPlaceholder: "np. 12,5",
      macrosHint:
        "Dla porcji 100 g makroskładniki zwykle sumują się do około 100 g.",
      save: "Zapisz produkt",
      update: "Zapisz zmiany",
      validation: {
        nameRequired: "Podaj nazwę produktu",
        nameLength: "Nazwa może mieć maksymalnie 120 znaków",
        categoryInvalid: "Wybierz poprawną kategorię",
        kcalRequired: "Podaj liczbę kalorii",
        kcalNumber: "Kalorie muszą być liczbą",
        kcalInteger: "Kalorie muszą być liczbą całkowitą",
        kcalMin: "Kalorie nie mogą być ujemne",
        macroRequired: "Podaj wartość",
        macroNumber: "Wpisz poprawną liczbę",
        macroMin: "Wartości nie mogą być ujemne",
        duplicateName: "Produkt o tej nazwie już istnieje",
        gramsPositive: "Gramy na jednostkę muszą być dodatnie",
        unitTypeRequired: "Wybierz typ jednostki",
      },
      inlineCategory: {
        title: "Nowa kategoria",
        description: "Dodaj kategorię bez wychodzenia z formularza.",
        nameLabel: "Nazwa kategorii",
        namePlaceholder: "np. Przekąski",
        submit: "Utwórz kategorię",
        submitPending: "Tworzenie…",
      },
      tabs: {
        details: "Szczegóły",
        units: "Jednostki",
      },
      units: {
        title: "Jednostki produktu",
        add: "Dodaj jednostkę",
        empty: "Brak zdefiniowanych jednostek. Gramy są zawsze dostępne.",
        typeLabel: "Typ jednostki",
        typePlaceholder: "Wybierz jednostkę",
        gramsLabel: "Gramy na jednostkę",
        defaultsTitle: "Domyślne jednostki",
        defaultCooking: "Do gotowania (przepisy)",
        defaultShopping: "Do listy zakupów",
        grams: "Gramy (g)",
      },
    },
    warnings: {
      title: "Sprawdź wartości odżywcze",
      kcalDeviation:
        "Kalorie różnią się od wyliczenia z makroskładników o ponad 20%. Sprawdź wprowadzone dane.",
      macrosSum:
        "Suma białka, tłuszczu i węglowodanów przekracza 100 g. Zaktualizuj wartości, jeśli to konieczne.",
    },
    list: {
      header: {
        title: "Przeglądaj produkty",
        description: "Wyszukuj, filtruj i zarządzaj katalogiem produktów.",
        create: "Dodaj produkt",
      },
      filters: {
        searchPlaceholder: "Szukaj produktów…",
        searchAriaLabel: "Szukaj produktów",
        clearSearch: "Wyczyść",
        includeArchived: "Pokaż zarchiwizowane",
        categories: {
          all: "Wszystkie kategorie",
          selected: "Wybrano {count} kategorii",
          searchPlaceholder: "Filtruj kategorie…",
          empty: "Brak kategorii",
          noMatch: "Brak kategorii spełniających kryteria",
          clear: "Wyczyść wybór",
        },
      },
      table: {
        caption: "Lista produktów",
        columns: {
          name: "Nazwa",
          category: "Kategoria",
          kcal: "Kalorie",
          protein: "Białko",
          fat: "Tłuszcz",
          carbs: "Węglowodany",
          actions: "Akcje",
        },
        categoryFallback: "Bez kategorii",
      },
      cards: {
        nutrients: "{kcal} kcal • B {protein} | T {fat} | W {carbs}",
      },
      actions: {
        menuAria: "Otwórz akcje dla {name}",
        edit: "Edytuj",
        archive: "Archiwizuj",
        unarchive: "Przywróć",
        delete: "Usuń",
      },
      loader: {
        loading: "Wczytywanie kolejnych produktów…",
        loadMore: "Wczytaj więcej",
      },
      empty: {
        title: "Brak produktów",
        description: "Spróbuj zmienić filtry lub dodaj nowy produkt.",
      },
      error: {
        title: "Nie udało się wczytać produktów",
        description: "Spróbuj ponownie lub odśwież stronę.",
      },
      states: {
        loading: "Wczytywanie produktów…",
      },
      toasts: {
        archived: "Zarchiwizowano {name}",
        unarchived: "Przywrócono {name}",
        deleted: "Usunięto {name}",
      },
    },
    dialogs: {
      duplicate: {
        title: "Zduplikowany produkt",
        description: '"{name}" już istnieje. Co chcesz zrobić?',
        loading: "Ładowanie produktu w konflikcie…",
        goToExisting: "Przejdź do produktu",
        rename: "Zmień nazwę",
      },
      delete: {
        title: "Usuń produkt",
        description: "To trwale usunie {name}.",
        confirm: "Usuń produkt",
      },
      restrict: {
        title: "Nie można jeszcze usunąć produktu",
        description:
          "Produkt jest używany w innych miejscach. Zarchiwizuj go, aby ukryć na listach.",
        archiveCta: "Archiwizuj produkt",
      },
      categories: {
        delete: {
          title: "Usuń kategorię",
          description: "To usunie {name}. Produkty pozostaną bez kategorii.",
          descriptionWithCount:
            "{count} produktów przypisano do {name}. Zostaną przeniesione do bez kategorii.",
          confirm: "Usuń kategorię",
        },
      },
    },
  },
  recipes: {
    planner: {
      header: {
        title: "Plan tygodniowy",
        description: "Przeglądaj zaplanowane posiłki w podziale na dni i pory.",
        previousWeek: "Poprzedni tydzień",
        nextWeek: "Następny tydzień",
        startOfWeekLabel: "Tydzień zaczyna się",
        startOfWeekMonday: "Poniedziałek",
        startOfWeekSunday: "Niedziela",
        refetching: "Odświeżanie planu…",
        todayButton: "Dzisiaj",
        planShopping: "Zaplanuj zakupy",
        goToShopping: "Przejdź do zakupów",
        syncCookidoo: "Synchronizuj z Cookidoo",
        cookidooSyncSuccess: "Zsynchronizowano {count} przepisów z Cookidoo",
        cookidooAlreadySynced: "Wszystkie przepisy są już zsynchronizowane",
        cookidooNoRecipes: "Brak przepisów Cookidoo do synchronizacji",
        cookidooNotFound: "Nie znaleziono w Cookidoo: {recipes}",
        cookidooSyncError: "Błąd synchronizacji z Cookidoo",
      },
      grid: {
        timeColumn: "Czas",
        emptyCell: "Brak zaplanowanych posiłków",
        addMeal: "Dodaj posiłek",
        slotProgress: "Zaplanowano {planned}/{total}",
      },
      meal: {
        participants: "Uczestnicy",
        originPlaceholder: "Źródło wkrótce",
        participantLine: "{name} · {portion}",
        nutrients: "{kcal} kcal • B {protein} | T {fat} | W {carbs}",
        portionBadge: "× {portion}",
        actions: {
          menuAria: "Akcje dla posiłku {name}",
          split: "Podziel posiłek",
          editIngredients: "Edytuj przepis",
          adjustPortions: "Dostosuj porcje",
          move: "Przenieś posiłek",
          deleteMealInCell: "Usuń ten posiłek",
          deleteAllOccurrences: "Usuń podświetlone",
          removeEntry: "Usuń uczestnika",
        },
        dialogs: {
          split: {
            title: "Podziel posiłek",
            description:
              "Utworzy to osobne wpisy dla każdego uczestnika. Następnie będziesz mógł dostosować porcje indywidualnie.",
            confirm: "Podziel posiłek",
            confirmPending: "Dzielenie…",
            cancel: "Anuluj",
            success: "Posiłek podzielony",
          },
          adjustPortion: {
            title: "Dostosuj porcje",
            description: "Zmień rozmiary porcji dla uczestników",
            participantLabel: "{name}",
            portionLabel: "Rozmiar porcji",
            portionPlaceholder: "1.0",
            save: "Zapisz porcje",
            savePending: "Zapisywanie…",
            cancel: "Anuluj",
            success: "Porcje zaktualizowane",
            validation: {
              portionRequired: "Porcja jest wymagana",
              portionPositive: "Porcja musi być większa od zera",
            },
          },
          deleteMealInCell: {
            title: "Usuń z tego slotu",
            description:
              'Usunie to "{name}" z tego slotu dla wszystkich uczestników. Tej operacji nie można cofnąć.',
            confirm: "Usuń ze slotu",
            confirmPending: "Usuwanie…",
            cancel: "Anuluj",
            success: "Posiłek usunięty ze slotu",
          },
          deleteAllOccurrences: {
            title: "Usuń wszystkie wystąpienia",
            description:
              'UWAGA: Usunie to WSZYSTKIE wystąpienia "{name}" z całego planu posiłków we wszystkich dniach i slotach. Tej operacji nie można cofnąć.',
            confirm: "Usuń wszystkie wystąpienia",
            confirmPending: "Usuwanie…",
            cancel: "Anuluj",
            success: "Wszystkie wystąpienia usunięte",
          },
          removeEntry: {
            title: "Usuń uczestnika",
            description: "Wybierz uczestnika do usunięcia z tego posiłku",
            participantLabel: "Uczestnik",
            participantPlaceholder: "Wybierz uczestnika…",
            confirm: "Usuń uczestnika",
            confirmPending: "Usuwanie…",
            cancel: "Anuluj",
            success: "Uczestnik usunięty",
            validation: {
              participantRequired: "Wybierz uczestnika",
            },
          },
        },
      },
      editModals: {
        editIngredients: {
          title: "Edytuj przepis",
          usageBanner:
            "Ten przepis jest używany w {count} posiłkach w tym tygodniu",
        },
        adjustPortions: {
          title: "Dostosuj Porcje",
        },
        moveMeal: {
          title: "Przenieś Posiłek",
        },
      },
      editor: {
        title: "Dodaj posiłek",
        contextLabel: "Planowanie dla",
        participantsTitle: "Uczestnicy",
        participantsDescription:
          "Wybierz osoby, które mają otrzymać ten posiłek.",
        selectAll: "Zaznacz wszystkich",
        clearAll: "Wyczyść",
        noParticipants: "Najpierw zaproś użytkowników, aby planować posiłki.",
        templateTab: "Przepis",
        adHocTab: "Ad-hoc",
        templateSearchLabel: "Szukaj przepisów",
        templateSearchPlaceholder: "Szukaj po nazwie…",
        templateEmpty: "Brak przepisów spełniających kryteria.",
        loadMore: "Załaduj więcej",
        loadingMore: "Ładowanie…",
        nameLabel: "Nazwa posiłku",
        namePlaceholder: "np. Sałatka z kuskusem",
        notesLabel: "Notatki",
        notesPlaceholder: "Opcjonalne informacje dla tego posiłku",
        ingredientsLabel: "Składniki",
        addIngredient: "Dodaj składnik",
        productLabel: "Produkt",
        gramsLabel: "gramy",
        gramsPlaceholder: "np. 120",
        removeIngredient: "Usuń",
        cancel: "Anuluj",
        save: "Zapisz posiłek",
        saveAndAdd: "Zapisz i dodaj kolejny",
        saving: "Zapisywanie…",
        templatePlanned: "Dodano {name} do planu",
        adHocPlanned: 'Dodano „{name}" do planu',
        nextToPortions: "Dalej: Przypisz porcje",
        saveAndClose: "Zapisz i zamknij",
        validationTitle: "Popraw zaznaczone pola",
        validation: {
          participants: "Zaznacz co najmniej jednego uczestnika.",
          template: "Wybierz przepis przed zapisaniem.",
          name: "Nazwa posiłku jest wymagana.",
          ingredients: "Dodaj co najmniej jeden poprawny składnik.",
          product: "Wybierz produkt dla tego składnika.",
          grams: "Podaj liczbę gramów większą od zera.",
          fixErrors: "Popraw błędy walidacji przed zapisaniem.",
          missingContext:
            "Brak informacji o dacie lub slocie. Spróbuj ponownie.",
        },
        errors: {
          title: "Błąd ładowania przepisu",
          generic: "Nie udało się załadować przepisu. Spróbuj ponownie.",
          notFoundTitle: "Przepis nie znaleziony",
          notFound: "Ten przepis nie istnieje lub został usunięty.",
          forbiddenTitle: "Brak dostępu",
          forbidden: "Nie masz uprawnień do edycji tego przepisu.",
          usageTitle: "Informacje o użyciu niedostępne",
          usage:
            "Nie udało się załadować informacji o użyciu, ale nadal możesz edytować przepis.",
          retry: "Spróbuj ponownie",
          backToPlanner: "Wróć do planera",
        },
        portions: {
          title: "Przypisz porcje",
          description:
            'Dostosuj rozmiary porcji dla każdego uczestnika. Pozostaw zaznaczone "Użyj domyślnej", aby użyć domyślnej porcji {defaultPortion}.',
          participantsTitle: "Uczestnicy",
          useDefault: "Użyj domyślnej porcji ({defaultPortion})",
          customLabel: "Niestandardowa porcja",
          placeholder: "np. 1.5",
          resetToDefault: "Przywróć domyślną wartość",
          back: "Edytuj przepis",
          save: "Zapisz",
          saving: "Zapisywanie…",
          validation: {
            required: "Porcja jest wymagana",
            number: "Porcja musi być poprawną liczbą",
            positive: "Porcja musi być większa od zera",
          },
        },
        allowedSlots: {
          title: "Dozwolone sloty posiłków",
          description:
            "Wybierz, w których slotach posiłków ten przepis może być umieszczony podczas automatycznego rozmieszczania lub przeciągania.",
          slotLabel: "Zezwól na {name}",
          hint: "Jeśli nie wybrano żadnych slotów, przepis może być umieszczony w dowolnym slocie.",
        },
      },
      wizard: {
        title: "Dodaj Posiłek",
        steps: {
          recipe: "Przepis",
          portions: "Porcje",
          placement: "Umiejscowienie",
        },
        actions: {
          next: "Dalej",
          back: "Wstecz",
          cancel: "Anuluj",
          addMeal: "Dodaj Posiłek",
          addMealPending: "Dodawanie…",
          save: "Zapisz",
          specifyRecipe: "Określ Przepis",
          selectPlacement: "Wybierz Umiejscowienie",
        },
        placement: {
          autoPlaceLabel: "Umieść automatycznie",
          selectCellsHint:
            "Wybierz jedną lub więcej komórek aby umieścić posiłek",
        },
        messages: {
          mealAdded: "Posiłek został dodany",
        },
        recipeCardTitle: "Utwórz nowy przepis",
      },
      empty: {
        title: "Brak posiłków w tym tygodniu",
        description: "Zaplanuj posiłek, aby zobaczyć go w zestawieniu.",
      },
      library: {
        title: "Biblioteka przepisów",
        description: "Przeglądaj przepisy i przeciągaj je do planu.",
        collapse: "Ukryj",
        expand: "Pokaż",
        searchPlaceholder: "Szukaj przepisów…",
        searchAriaLabel: "Szukaj przepisów",
        searchDescription:
          "Wyniki pojawiają się po krótkiej przerwie, aby ułatwić wpisywanie.",
        clearSearch: "Wyczyść wyszukiwanie",
        filtersToggle: "Filtry",
        filtersCount: "Filtry ({count})",
        slotLabel: "Filtr posiłku",
        slotPlaceholder: "Wszystkie posiłki",
        slotAny: "Wszystkie posiłki",
        ingredientsLabel: "Składniki",
        ingredientsPlaceholder: "Wszystkie składniki",
        ingredientsSearchPlaceholder: "Szukaj składników…",
        ingredientsEmpty: "Brak dostępnych składników",
        ingredientsNoMatch: "Brak składników spełniających kryteria",
        ingredientsClear: "Wyczyść składniki",
        adHoc: {
          tileLabel: "Utwórz posiłek ad-hoc",
        },
        actions: {
          miniSelector: "Zaplanuj",
          autoPlace: "Auto-planowanie",
          preview: "Przejdź do przepisu",
          menuAria: 'Akcje dla przepisu "{name}"',
        },
        lastEaten: "Ostatnio",
        lastEatenNever: "nigdy",
        miniSelector: {
          title: 'Umieść "{name}" w wielu slotach',
          description:
            "Wybierz komórki planera, w których ma pojawić się ten przepis.",
          dayColumn: "Dzień",
          available: "Dostępne",
          occupied: "Nadpisze",
          notAllowed: "Niedozwolone",
          selected: "Wybrane",
          legend: {
            available: "Dostępne",
            occupied: "Nadpisze",
            notAllowed: "Niedozwolone",
            selected: "Wybrane",
          },
          cancel: "Anuluj",
          place: "Umieść",
          placePending: "Umieszczanie…",
          success: "Przepis dodany do zaznaczonych komórek.",
        },
        autoPlace: {
          success: "Umieszczono w {target}",
          noSlot: "Brak dostępnych zgodnych slotów.",
        },
      },
      dnd: {
        shiftNotSupported:
          "Wybór uczestników dla przeciągania będzie dostępny wkrótce.",
        invalidSlot: "Ten przepis nie pasuje do wybranego slotu.",
        planAddSuccess: "Przepis dodany do planu.",
        planReplaceSuccess: "Posiłek zastąpiony nowym przepisem.",
        copyLinkedSuccess: "Skopiowano posiłek z powiązaniem.",
        copyIndependentSuccess: "Skopiowano posiłek jako niezależny.",
        swapSuccess: "Posiłki zamienione miejscami.",
        moveSuccess: "Posiłek przeniesiony.",
        swapUnavailable: "Nie można zamienić bez docelowego posiłku.",
        intent: {
          add: "Dodaj tutaj",
          replace: "Zastąp posiłek",
          copyLinked: "Kopiuj (powiązany)",
          copyIndependent: "Kopiuj (niezależny)",
          swap: "Zamień posiłki",
          move: "Przenieś posiłek",
        },
        errors: {
          conflict: "Nie można upuścić — slot jest zajęty.",
          notFound: "Plan zmienił się gdzie indziej. Odświeżam…",
          noParticipants:
            "Dodaj uczestników przed zaplanowaniem tego przepisu.",
        },
        ariaPlanned: "Dodano przepis {template} do {target}",
        ariaCopied: "Skopiowano posiłek z {source} do {target}",
        ariaSwapped: "Zamieniono posiłki między {source} i {target}",
        ariaMoved: "Przeniesiono posiłek z {source} do {target}",
      },
      error: {
        title: "Nie udało się wczytać planera",
        description: "Spróbuj ponownie lub odśwież stronę.",
        retry: "Ponów próbę",
      },
    },
    templates: {
      list: {
        header: {
          title: "Przeglądaj przepisy",
          description:
            "Wyszukuj i planuj posiłki na podstawie zapisanych przepisów.",
          create: "Utwórz przepis",
        },
        controls: {
          searchPlaceholder: "Szukaj przepisów…",
          searchAriaLabel: "Szukaj przepisów",
          searchDescription:
            "Wyszukiwanie aktualizuje się po krótkiej przerwie, aby można było swobodnie pisać.",
          clearSearch: "Wyczyść wyszukiwanie",
          sortLabel: "Sortowanie",
          sortNameAsc: "Nazwa (A–Z)",
          sortLastEatenAsc: "Najdawniej jedzone",
          allowedSlot: "Posiłek: {slot}",
          clearSlot: "Wyczyść filtr posiłku",
          refetching: "Odświeżanie…",
        },
        filters: {
          filtersToggle: "Filtry",
          filtersCount: "Filtry ({count})",
          slotLabel: "Filtr posiłku",
          slotPlaceholder: "Wszystkie posiłki",
          slotAny: "Wszystkie posiłki",
          ingredientsLabel: "Składniki",
          ingredientsPlaceholder: "Wszystkie składniki",
          ingredientsSearchPlaceholder: "Szukaj składników…",
          ingredientsEmpty: "Brak dostępnych składników",
          ingredientsNoMatch: "Brak składników spełniających kryteria",
          ingredientsClear: "Wyczyść składniki",
        },
        loader: {
          loading: "Wczytywanie kolejnych przepisów…",
          loadMore: "Załaduj więcej",
        },
        card: {
          planAction: "Zaplanuj",
          nutrients: "{kcal} kcal • B {protein} | T {fat} | W {carbs}",
          nutrientsLabel: "Wartości odżywcze na porcję",
        },
        empty: {
          title: "Brak przepisów",
          description: "Zmień kryteria wyszukiwania lub utwórz nowy przepis.",
          action: "Utwórz przepis",
        },
        error: {
          title: "Nie udało się załadować przepisów",
          description: "Spróbuj ponownie lub odśwież stronę.",
          retry: "Spróbuj ponownie",
        },
        plan: {
          title: 'Zaplanuj „{name}"',
          description:
            "Wybierz termin i osoby, dla których dodamy ten przepis.",
          dateLabel: "Data",
          datePlaceholder: "Wybierz datę",
          slotLabel: "Posiłek",
          slotPlaceholder: "Wybierz posiłek",
          participantsLabel: "Uczestnicy",
          participantsDescription:
            "Wszyscy zaznaczeni użytkownicy otrzymają ten posiłek w planie.",
          participantsEmpty: "Dodaj użytkowników, aby móc planować posiłki.",
          cancel: "Anuluj",
          submit: "Zaplanuj posiłek",
          submitPending: "Planowanie…",
          toastSuccess: "Dodano {name} do planu",
        },
      },
      form: {
        createTitle: "Utwórz przepis",
        editTitle: "Edytuj przepis",
        nameLabel: "Nazwa przepisu",
        namePlaceholder: "np. Niedzielne naleśniki",
        notesLabel: "Notatki",
        notesPlaceholder: "Opcjonalne wskazówki lub uwagi",
        notesDescription:
          "Notatki pojawią się podczas planowania i ułatwią współpracę.",
        imageLabel: "Zdjęcie przepisu",
        image: {
          selectFile: "Wybierz zdjęcie",
          selectedFile: "Zdjęcie wybrane",
          selectedFileName: "Wybrano: {name}",
          noFile: "Brak zdjęcia",
          remove: "Usuń zdjęcie",
          previewAlt: "Podgląd zdjęcia przepisu",
          helperText:
            "JPG, PNG lub WEBP do 10 MB. Obrazy będą automatycznie przeskalowane.",
          errors: {
            unsupportedType: "Zdjęcie musi być w formacie JPG, PNG lub WEBP.",
            tooLarge: "Zdjęcie jest za duże. Maksymalny rozmiar to 10 MB.",
            generic: "Nie udało się przetworzyć zdjęcia. Spróbuj innego.",
          },
        },
        cookidooNameLabel: "Nazwa przepisu w Cookidoo",
        cookidooNamePlaceholder: "np. Spaghetti bolognese",
        cookidooNameDescription:
          "Wpisz dokładną nazwę przepisu z Cookidoo, aby umożliwić automatyczną synchronizację z Thermomixem.",
        eatFreshOnlyLabel: "Gotowane tego samego dnia",
        eatFreshOnlyDescription:
          "Trzeba przygotować tego samego dnia co się je",
        overnightCookLabel: "Gotowanie nocne",
        overnightCookDescription: "Wymaga przygotowania dzień wcześniej",
        allowedSlots: {
          label: "Dozwolone posiłki",
          description:
            "Pozostaw puste, aby przepis był dostępny w każdym posiłku.",
          placeholder: "Wszystkie posiłki",
          searchPlaceholder: "Szukaj posiłków…",
          empty: "Brak dostępnych posiłków",
          noMatch: "Brak wyników",
          clear: "Wyczyść wybór",
        },
        portions: {
          label: "Porcje",
          placeholder: "np. 4",
          presets: "Preset",
          helper: "Makro i kalorie pokazujemy zawsze na 1 porcję.",
        },
        ingredients: {
          title: "Składniki",
          description: "Dodaj produkty dla wybranej liczby porcji. Makra liczymy na 1 porcję.",
          empty: "Dodaj co najmniej jeden składnik, aby obliczyć wartości.",
          productLabel: "Produkt",
          gramsLabel: "gramy",
          gramsPlaceholder: "np. 120",
          gramUnitLabel: "gram",
          add: "Dodaj składnik",
          remove: "Usuń składnik",
          productInfo:
            "Na 100 g: {kcal} kcal • B {protein} | T {fat} | W {carbs}",
          table: {
            headers: {
              product: "Produkt",
              quantity: "Ilość",
              unit: "Jednostka",
              calories: "Kalorie",
              protein: "Białko",
              fat: "Tłuszcze",
              carbs: "Węglow.",
            },
            empty: "Brak składników. Dodaj pierwszy produkt.",
            summary: "Razem",
          },
          summaryInfo: "Wartości makroskładników przeliczono z {count} porcji na 1 porcję.",
        },
        product: {
          placeholder: "Wybierz produkt",
          searchPlaceholder: "Szukaj produktów…",
          empty: "Brak produktów",
          noMatch: "Brak produktów spełniających kryteria",
          clear: "Wyczyść wybór",
        },
        actions: {
          cancel: "Anuluj",
          save: "Zapisz przepis",
          savePending: "Zapisywanie…",
          delete: "Usuń przepis",
          deletePending: "Usuwanie…",
          deletePlaceholder: "Usuwanie będzie dostępne po zapisaniu.",
        },
        nutrients: {
          title: "Wartości odżywcze na porcję",
        },
        validation: {
          nameRequired: "Podaj nazwę przepisu",
          nameLength: "Nazwa może mieć maksymalnie 160 znaków",
          notesLength: "Notatki mogą mieć maksymalnie 2000 znaków",
          cookidooNameLength: "Nazwa Cookidoo może mieć maksymalnie 200 znaków",
          cookidooNameNotFound:
            "Przepis nie został znaleziony w Twoich kolekcjach Cookidoo. Sprawdź nazwę.",
          slotInvalid: "Wybierz prawidłowy posiłek",
          portionCountRequired: "Podaj liczbę porcji",
          portionCountNumber: "Liczba porcji musi być liczbą",
          portionCountPositive: "Liczba porcji musi być większa od zera",
          portionCountMax: "Liczba porcji nie może przekraczać 1000",
          quantityRequired: "Podaj ilość",
          quantityNumber: "Ilość musi być liczbą",
          quantityMax: "Ilość nie może przekraczać 100000",
          productRequired: "Wybierz produkt",
          ingredientAtLeastOne: "Dodaj co najmniej jeden składnik",
        },
        toasts: {
          created: 'Utworzono przepis „{name}"',
          saved: 'Zapisano zmiany w przepisie „{name}"',
          cookidooValidationError:
            "Nie udało się sprawdzić nazwy przepisu w Cookidoo. Spróbuj ponownie.",
        },
      },
      new: {
        title: "Utwórz przepis",
        description:
          "Zdefiniuj produkty i dozwolone posiłki, aby planować szybciej.",
      },
      badges: {
        cookidoo: "Przepis z Cookidoo",
      },
      detail: {
        title: "Przepis",
        description:
          "Przeglądaj i edytuj szczegóły przepisu, dozwolone posiłki oraz składniki.",
        view: {
          edit: "Edytuj przepis",
          editAria: "Włącz tryb edycji",
          overviewTitle: "Szczegóły przepisu",
          overviewDescription:
            "Podsumowanie dostępności i notatek tego przepisu.",
          allowedSlotsTitle: "Dozwolone posiłki",
          allowedSlotsAll: "Dostępny we wszystkich posiłkach",
          allowedSlotsLoading: "Ładowanie listy posiłków…",
          allowedSlotsFallback: "Posiłek {slot}",
          allowedSlotsError:
            "Nie udało się pobrać nazw posiłków. Wyświetlamy identyfikatory.",
          cookidooTitle: "Thermomix / Cookidoo",
          notesTitle: "Notatki",
          notesEmpty: "Brak dodanych notatek.",
          tagsTitle: "Cechy",
          ingredientsTitle: "Składniki",
          ingredientsDescription: "Produkty i gramatura na jedną porcję.",
          ingredientsEmpty: "Nie dodano jeszcze żadnych składników.",
          ingredientQuantity: "{grams} g",
          productMissing: "Dane produktu są niedostępne.",
          nutrientsEmpty: "Dodaj składniki, aby obliczyć wartości odżywcze.",
          nutrientsUnavailable:
            "Nie można obliczyć wartości odżywczych bez danych produktów.",
        },
        delete: {
          title: "Usuń przepis",
          description:
            "Ta operacja trwale usuwa {name}. Istniejące posiłki pozostaną bez zmian.",
          cancel: "Anuluj",
          confirm: "Usuń przepis",
          confirmPending: "Usuwanie…",
          success: 'Usunięto przepis „{name}"',
        },
        error: {
          title: "Nie udało się wczytać przepisu",
          description: "Spróbuj ponownie lub wróć do listy przepisów.",
          retry: "Spróbuj ponownie",
        },
        productsError: "Nie udało się pobrać produktów tego przepisu.",
        notFound: {
          title: "Nie znaleziono przepisu",
          description: "Mógł zostać usunięty lub nie masz do niego dostępu.",
          back: "Wróć do przepisów",
        },
      },
    },
  },
  storageLocations: {
    page: {
      title: "Miejsca przechowywania",
      subtitle: "Zdefiniuj, gdzie przechowywane są produkty w domu.",
    },
    listError: {
      title: "Nie udało się wczytać miejsc przechowywania",
      description: "Spróbuj ponownie lub odśwież stronę.",
    },
    add: {
      label: "Dodaj miejsce",
      placeholder: "np. Lodówka, Spiżarnia",
      submit: "Dodaj miejsce",
      submitPending: "Dodawanie…",
      validation: {
        required: "Podaj nazwę miejsca",
        duplicate: "To miejsce już istnieje",
      },
    },
    table: {
      caption: "Lista miejsc przechowywania",
      columns: {
        name: "Nazwa",
        actions: "Akcje",
      },
      emptyState: {
        title: "Brak miejsc przechowywania",
        description: "Dodaj miejsce, aby uporządkować swoje produkty.",
      },
      actions: {
        deleteAria: "Usuń miejsce {name}",
      },
    },
    edit: {
      validation: {
        required: "Nazwa jest wymagana",
        noChanges: "Podaj inną nazwę, aby zapisać zmiany",
        duplicate: "Miejsce o tej nazwie już istnieje",
      },
    },
    states: {
      loading: "Ładowanie miejsc przechowywania…",
    },
    toasts: {
      created: 'Miejsce "{name}" zostało utworzone',
      renamed: 'Miejsce przemianowano na "{name}"',
      deleted: 'Miejsce "{name}" zostało usunięte',
    },
    delete: {
      title: "Usunąć miejsce?",
      description: 'Miejsce "{name}" zostanie trwale usunięte.',
      confirm: "Usuń miejsce",
      cancel: "Anuluj",
      pending: "Usuwanie…",
    },
  },
  productCategories: {
    page: {
      title: "Zarządzaj kategoriami",
      subtitle: "Twórz kategorie produktów i utrzymuj spójne nazwy.",
    },
    listError: {
      title: "Nie udało się wczytać kategorii",
      description: "Spróbuj ponownie lub odśwież stronę.",
    },
    search: {
      placeholder: "Szukaj kategorii…",
      ariaLabel: "Szukaj kategorii",
      clear: "Wyczyść wyszukiwanie",
    },
    add: {
      label: "Dodaj kategorię",
      placeholder: "np. Artykuły śniadaniowe",
      submit: "Dodaj kategorię",
      submitPending: "Dodawanie…",
      validation: {
        required: "Wpisz nazwę kategorii",
        duplicate: "Taka kategoria już istnieje",
      },
    },
    table: {
      caption: "Lista kategorii",
      columns: {
        name: "Nazwa",
        productCount: "Produkty",
        storageLocation: "Domyślne miejsce",
        actions: "Akcje",
      },
      emptyState: {
        title: "Brak kategorii",
        description: "Utwórz kategorię, aby uporządkować produkty.",
      },
      productCountSingular: "{count} produkt",
      productCountFew: "{count} produkty",
      productCountPlural: "{count} produktów",
      productCountUnknown: "—",
      actions: {
        deleteAria: "Usuń kategorię {name}",
      },
    },
    edit: {
      validation: {
        required: "Nazwa jest wymagana",
        noChanges: "Podaj inną nazwę, aby zapisać zmiany",
        duplicate: "Inna kategoria ma już taką nazwę",
      },
    },
    list: {
      loader: {
        loading: "Wczytywanie kolejnych kategorii…",
        loadMore: "Wczytaj więcej",
      },
      states: {
        loading: "Wczytywanie kategorii…",
      },
    },
    pagination: {
      pageSize: "Wiersze na stronę",
      summary: "Strona {page} z {totalPages} • razem {totalItems}",
      previous: "Poprzednia",
      next: "Następna",
    },
    toasts: {
      created: 'Kategoria "{name}" została utworzona',
      renamed: 'Nazwę kategorii zmieniono na "{name}"',
      deleted: 'Kategoria "{name}" została usunięta',
    },
  },
  common: {
    unknown: "Nieznane",
    cancel: "Anuluj",
    save: "Zapisz",
    delete: "Usuń",
    back: "Wstecz",
    next: "Dalej",
    retry: "Spróbuj ponownie",
    loading: "Ładowanie…",
    today: "dzisiaj",
    yesterday: "wczoraj",
    dayBeforeYesterday: "przedwczoraj",
    minutesShort: "min",
  },
  validation: {
    failed:
      "Nie udało się przetworzyć danych. Sprawdź formularz i spróbuj ponownie.",
  },
  internal: {
    error: "Wystąpił nieoczekiwany błąd. Spróbuj ponownie później.",
  },
  cookidoo: {
    recipe: {
      not_found:
        'Przepis „{name}" nie został znaleziony w Twoich kolekcjach Cookidoo.',
    },
  },
  eating_plan: {
    empty_participants:
      "Należy określić przynajmniej jednego uczestnika podczas dodawania posiłku.",
    entry_conflict: "Ten wpis jest w konflikcie z istniejącymi danymi planu.",
    cell_occupied: "Komórka jest już zajęta.",
    no_free_slot: "Brak dostępnych slotów pasujących do tego przepisu.",
  },
} as const;

export type PlTranslations = typeof pl;

export default pl;
