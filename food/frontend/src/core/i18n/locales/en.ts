export const en = {
  app: {
    name: "Food Assistant",
    tagline: "Secure access to your food planning workspace.",
  },
  navigation: {
    home: "Home",
    catalog: "Catalog",
    products: "Products",
    categories: "Categories",
    storageLocations: "Storage locations",
    mealSlots: "Meal slots",
    shops: "Shops",
    planner: "Planner",
    weeklyPlan: "Weekly Plan",
    cooking: "Cooking",
    cookingSessions: "Cooking sessions",
    shopping: "Shopping",
    templates: "Recipes",
    accountSection: "Account",
    profile: "Profile",
    security: "Security",
    settings: "Settings",
    changePassword: "Change password",
    manageSessions: "Manage sessions",
    logout: "Log out",
    login: "Log in",
    register: "Create account",
    darkMode: "Dark mode",
  },
  catalog: {
    description: "Manage your database",
    open: "Open",
  },
  mealSlots: {
    page: {
      title: "Meal slots",
      description: "Manage meal slot names and times.",
    },
    listError: {
      title: "Could not load meal slots",
      description: "Please try again in a moment.",
    },
    add: {
      nameLabel: "Slot name",
      timeLabel: "Time",
      namePlaceholder: "e.g. Breakfast",
      timePlaceholder: "hh:mm",
      submit: "Add slot",
      submitPending: "Adding…",
      validation: {
        nameRequired: "Name is required",
        timeRequired: "Time is required",
        duplicateName: "A slot with this name already exists",
        duplicateTime: "A slot at this time already exists",
      },
    },
    table: {
      caption: "Meal slots",
      columns: {
        name: "Name",
        time: "Time",
        actions: "Actions",
      },
      emptyState: {
        title: "No meal slots yet",
        description: "Add your first slot to start planning meals.",
      },
      editNameAria: 'Edit name for "{name}"',
      editTimeAria: 'Edit time for "{name}"',
      actions: {
        deleteAria: 'Delete slot "{name}"',
      },
    },
    edit: {
      validation: {
        nameRequired: "Name is required",
        timeRequired: "Time is required",
        duplicateName: "A slot with this name already exists",
        duplicateTime: "A slot at this time already exists",
        noChanges: "No changes to save",
      },
    },
    delete: {
      title: 'Delete slot "{name}"?',
      description:
        "This will permanently remove the slot. You can't undo this action.",
      confirm: "Delete slot",
      pending: "Deleting…",
      cancel: "Cancel",
    },
  },
  shops: {
    list: {
      title: "Shops",
      description: "Manage shops and product category ordering",
      loading: "Loading shops…",
      empty: "You don't have any shops yet",
      defaultBadge: "Default",
      categoryCount: "{count} categories",
      error: {
        title: "Loading error",
        description: "Failed to load shops list",
      },
      actions: {
        create: "Add shop",
        createFirst: "Create first shop",
        delete: "Delete shop",
      },
    },
    form: {
      createTitle: "New shop",
      editTitle: "Edit shop",
      loading: "Loading…",
      notFound: "Shop not found",
      nameLabel: "Shop name",
      namePlaceholder: "e.g. Walmart, Target…",
      defaultLabel: "Default shop",
      defaultDescription:
        "Shopping list will be sorted by this shop by default",
      categoryOrderLabel: "Category order",
      categoryOrderDescription:
        "Categories on the shopping list will be displayed in this order",
      categoryOrderHint:
        "Drag to reorder categories. Long-press on touch devices.",
      selectCategory: "Select category…",
      addCategory: "Add",
      addAllCategories: "Add all remaining ({count})",
      moveUp: "Move up",
      moveDown: "Move down",
      dragHandleLabel: "Drag {name} to reorder",
      removeCategory: "Remove from order",
      noCategoriesOrdered:
        "No ordering defined. Categories will be sorted alphabetically.",
      cancel: "Cancel",
      create: "Create shop",
      save: "Save changes",
      saving: "Saving…",
      createSuccess: "Shop created",
      updateSuccess: "Changes saved",
      validation: {
        nameRequired: "Shop name is required",
      },
    },
    delete: {
      title: "Delete shop?",
      description:
        'Shop "{name}" will be permanently deleted. This cannot be undone.',
      confirm: "Delete shop",
      cancel: "Cancel",
      pending: "Deleting…",
      success: "Shop deleted",
    },
  },
  cooking: {
    plan: {
      title: "Cooking plan",
      description: "Pick a day to see what and when you need to cook.",
      daySelector: {
        label: "Cooking day",
        previous: "Previous day",
        next: "Next day",
        today: "Today",
        openCalendar: "Choose cooking date",
      },
      tabs: {
        all: "All slots",
        unassigned: "No slot",
      },
      session: {
        prepTab: "Prep",
        cookTab: "Cooking",
        portionsLabel: "Portions",
        decrease: "Cook fewer portions",
        increase: "Cook more portions",
        basePortions: "Base: {portions} portions",
        resetPortions: "Reset",
        ingredientsTitle: "Ingredients",
        missingProduct: "Unknown product",
        unitSelector: "Unit for {ingredient}",
        nutrientsPerPortionLabel: "Nutrition per portion",
        nutrientsUnavailable: "Nutrients unavailable for this recipe",
        cookidooLabel: "Cookidoo",
        notesLabel: "Description",
        notesTitle: "Notes",
        uncategorizedLabel: "Other",
        actions: {
          start: "Start cooking",
          starting: "Starting…",
          stop: "Stop cooking",
          stopping: "Stopping…",
          restart: "Start again",
        },
      },
      states: {
        loading: "Loading cooking plan…",
        emptyTitle: "Nothing to cook on this day",
        emptyDescription:
          "No cooking sessions are scheduled for the selected day.",
        errorTitle: "Could not load cooking plan",
        errorDescription: "Please try again in a moment.",
      },
    },
    sessions: {
      page: {
        title: "Cooking sessions",
        description: "Track and manage started or completed cooking sessions.",
        start: "Start session",
      },
      states: {
        loading: "Loading cooking sessions…",
        errorTitle: "Could not load cooking sessions",
        errorDescription: "Please try again in a moment.",
        empty: "No cooking sessions yet.",
      },
      filters: {
        from: "From date",
        to: "To date",
        mealSlot: "Meal slot",
        mealSlotPlaceholder: "Select meal slot…",
        anySlot: "All meal slots",
        template: "Recipe template",
        templatePlaceholder: "Select template…",
        templateSearchPlaceholder: "Search templates",
        templateEmpty: "No templates available",
        templateNoMatch: "No templates match your search",
        templateClear: "Clear selection",
      },
      start: {
        title: "Start session",
        description: "Pick a planned meal to start cooking.",
        loading: "Loading cooking plan…",
        errorTitle: "Could not load cooking plan",
        errorDescription: "Please try again later.",
        emptyForDate: "No planned cooking tasks for {date}.",
        dateLabel: "Date",
        taskLabel: "Task",
        taskPlaceholder: "Select a cooking task",
        portionsLabel: "Portions (optional)",
        portionsPlaceholder: "e.g. 4",
        submit: "Start cooking",
      },
      stop: {
        title: "Finish cooking",
        description: 'Confirm or reset cooking session "{recipe}"',
        summary: {
          startedAt: "Started at",
        },
        portionsLabel: "Portions",
        portionsPlaceholder: "e.g. 4",
        durationLabel: "Duration override (minutes)",
        durationPlaceholder: "Leave empty to use start/end time",
        durationHelper:
          "We will use the override instead of the captured duration.",
        abort: "Reset cooking",
        abortPending: "Resetting…",
        confirm: "Confirm cooking",
        confirmPending: "Confirming…",
        save: "Save changes",
        savePending: "Saving…",
      },
      status: {
        inProgress: "In progress",
        completed: "Completed",
        notStarted: "Not started",
        notStartedDescription: "Session has not been started yet.",
      },
      meta: {
        startedAt: "Started at",
        endedAt: "Ended at",
        duration: "Duration",
        durationWithValue: "Duration: {value}",
        portions: "Portions",
        startedAtShort: "Started at {time}",
        endedAtShort: "Ended at {time}",
      },
      sessionLabel: "Session",
      actions: {
        stop: "Stop session",
        edit: "Edit",
        delete: "Delete",
        deleteSession: "Reset cooking",
      },
      toasts: {
        started: "Cooking session started",
        confirmed: "Cooking session confirmed",
        aborted: "Cooking session aborted",
        missingRecipe: "Recipe details are missing for this session.",
      },
    },
  },
  shopping: {
    latest: {
      header: {
        title: "Shopping",
        titleWithRange: "Shopping — {start} → {end}",
        unknownDate: "Unknown date",
        description: "Check off items as you shop and keep everyone aligned.",
        emptyDescription:
          "We haven't generated a shopping list yet. Create one to get started.",
      },
      actions: {
        addItem: "Add",
        menuLabel: "Shopping list actions",
        reset: "Reset list",
        delete: "Delete list",
      },
      shopSelector: {
        label: "Shop",
        placeholder: "Select shop…",
        noShops: "No shops",
        alphabetical: "A-Z",
      },
      reset: {
        title: "Reset shopping list?",
        description:
          "All manual edits, added items, and purchased marks will be removed. This cannot be undone.",
        confirm: "Reset list",
        pending: "Resetting…",
        cancel: "Keep list",
        success: "Shopping list reset.",
      },
      delete: {
        title: "Delete shopping list?",
        description:
          "The current shopping list and all modifications will be permanently removed.",
        confirm: "Delete list",
        pending: "Deleting…",
        cancel: "Keep list",
        success: "Shopping list deleted.",
      },
      categories: {
        other: "Other",
      },
      item: {
        markAsBought: "Mark {name} as bought",
        markAsUnbought: "Mark {name} as not bought",
        overridden: "Edited",
        quantity: "Quantity: {quantity}",
        gramsHint: "{grams}",
        kcalHint: "{kcal} kcal",
        ariaMarkedBought: "{name} moved to purchased.",
        ariaMarkedUnbought: "{name} moved back to active items.",
      },
      purchased: {
        title: "Purchased items",
        showLabel: "Show purchased",
        hideLabel: "Hide purchased",
      },
      offline: {
        title: "Offline mode",
        banner:
          "You're offline. You can keep updating your list and we'll sync when you're back online.",
        bannerQueued:
          "You're offline. {count} changes will sync when you're back online.",
        syncingTitle: "Syncing offline changes",
        syncingDescription: "We're syncing {count} pending changes.",
        syncingLabel: "Syncing…",
        queued:
          "You're offline. We'll sync these updates when your connection returns.",
        queuedAdd:
          "You're offline. We'll add this item as soon as you're back online.",
        conflict:
          "We couldn't sync one of your offline changes. We've refreshed the list with the latest data.",
        retry: "We'll keep trying to sync your offline changes shortly.",
        createDisabled:
          "Creating a new list requires a connection. Try again when you're back online.",
        showingCached:
          "Showing cached data. Changes you make will sync when you're back online.",
      },
      add: {
        overlayTitle: "Add item",
        overlayDescription:
          "Search products, choose a unit, or add a custom entry in grams.",
        inlineTitle: "Add item",
        inlineDescription:
          "Search products or add free text to include it on the list.",
        submitLabel: "Add item",
        submitPending: "Adding…",
        close: "Close add item panel",
        success: "Item added to your shopping list.",
        product: {
          label: "Item",
          triggerLabel: "Search for a product",
          searchPlaceholder: "Search products",
          startTyping: "Start typing to search products",
          noResults: "No products found",
          resultsCount: "Found {count} results.",
          createOption: "Add “{name}” as uncatalogued",
          selected: "Selected: {name}",
          clearSelection: "Clear selection",
          ariaLabel: "Product search",
          alreadyOnListSection: "Already on list",
        },
        quantity: {
          label: "Quantity",
          placeholder: "e.g. 250",
        },
        validation: {
          productRequired: "Select a product or add custom text.",
          rawTextRequired: "Enter a name for the uncatalogued item.",
          quantityInvalid: "Enter a valid amount.",
          quantityRequired: "Quantity must be greater than zero.",
          quantityTooHigh: "Quantity should be 100000 g or less.",
        },
      },
      create: {
        overlayTitle: "Create shopping list",
        overlayDescription:
          "Pick a date range and choose whether to carry over items you still need to buy.",
        success: "Shopping list created.",
        range: {
          title: "Select a date range",
          description:
            "Your shopping list will be based on meals planned within these dates.",
          from: "Start date",
          to: "End date",
          todayButton: "Today",
        },
        validation: {
          fromRequired: "Enter the start date.",
          fromInvalid: "Use the YYYY-MM-DD format for the start date.",
          toRequired: "Enter the end date.",
          toInvalid: "Use the YYYY-MM-DD format for the end date.",
          rangeOrder:
            "The end date must be the same as or after the start date.",
        },
        carryOver: {
          label: "Carry over previous items",
          description: "Include unpurchased items from your previous list.",
          disabledDescription: "There are no unpurchased items to carry over.",
        },
        preview: {
          empty: "No items will be carried over.",
          unknownProduct: "Unnamed item",
          loading: "Loading unpurchased items…",
          error:
            "We couldn't load unpurchased items. You can still create a list without them.",
        },
        actions: {
          cancel: "Cancel",
          submit: "Create list",
          submitPending: "Creating…",
        },
      },
      detail: {
        overlayTitle: "Item details",
        loading: "Loading item details…",
        notFound:
          "We couldn't find this item. It may have been removed or updated elsewhere.",
        badge: {
          catalogued: "Catalogued",
          uncatalogued: "Custom item",
        },
        meta: {
          catalogued: "From catalog",
          uncatalogued: "Uncatalogued",
        },
        fields: {
          name: "Name",
          quantityLabel: "Quantity",
          unitLabel: "Unit",
          gramUnitLabel: "gram",
          gramsPlaceholder: "No quantity",
          bought: "Mark as bought",
        },
        amount: {
          decreaseAria: "Decrease amount",
          increaseAria: "Increase amount",
          reset: "Reset to suggested",
          resetToAmount: "Reset to {amount}",
          resetPending: "Resetting…",
          resetSuccess: "Quantity reset to the suggested amount.",
          currentInGrams: "Converted to grams: {amount}",
        },
        tabs: {
          details: "Details",
          sources: "Sources",
        },
        labels: {
          overridden: "Edited quantity",
          bought: "Marked as bought",
          planBased: "Meal plan sources",
        },
        sources: {
          recipe: "Recipe",
          date: "Date",
          grams: "Quantity",
          empty: "This item is not linked to any meal plan sources.",
          sectionTitle: "Sources",
          sectionSubtitle: "What is it needed for?",
          servings: "Servings",
          quantity: "Quantity",
        },
        remove: {
          action: "Remove item",
          pending: "Removing…",
          title: "Remove this item?",
          description: "This will remove the item from your shopping list.",
          cancel: "Keep item",
          confirm: "Remove item",
          success: "Item removed from your shopping list.",
        },
        validation: {
          nameRequired: "Enter a name for this item.",
          gramsRequired: "Enter the amount.",
          gramsInvalid: "Enter a valid amount.",
          gramsPositive: "Quantity must be greater than zero.",
          gramsTooHigh: "Quantity should be 100000 g or less.",
        },
        actions: {
          cancel: "Cancel",
          save: "Save changes",
          savePending: "Saving…",
          saveSuccess: "Item updated.",
          close: "Close",
        },
      },
      state: {
        loading: "Loading the latest shopping list…",
        error: "We couldn’t load the shopping list. Try again shortly.",
        allPurchased: "Everything is purchased. Great job!",
      },
      empty: {
        title: "No shopping list yet",
        description:
          "Create a shopping list once you have meals planned for the week.",
        descriptionWithRange:
          "Create a shopping list for {range} to start tracking items.",
        createCta: "Create shopping list",
        createPending: "Opening…",
        openPlanner: "Open planner",
      },
    },
    date_range: {
      invalid:
        "The provided date range is invalid: from {start_date} to {end_date}.",
    },
    list: {
      exists:
        "A shopping list already exists for the period from {from_date} to {to_date}.",
      more_recent_exists:
        "A more recent shopping list exists for the period from {from_date} to {to_date}.",
      not_found: "Shopping list not found.",
    },
    item: {
      not_found: "Shopping item with ID {item_id} not found.",
      raw_text_empty: "Shopping item raw text cannot be empty.",
      not_in_eating_plan: "Shopping item is not in the eating plan.",
      duplicate: "Shopping item with ID {item_id} already exists.",
      quantity_required: "Quantity is required for this item.",
      uncatalogued_duplicate:
        'Uncatalogued item "{attempted_raw_text}" already exists as "{existing_raw_text}".',
    },
    product: {
      not_found: "Product with ID {product_id} not found.",
    },
    cannot_restore_uncatalogued:
      'Cannot restore amount for uncatalogued item "{raw_text}".',
  },
  auth: {
    navigation: {
      logoutSuccess: "You have been signed out.",
      logoutError: "Unable to log out right now.",
    },
    login: {
      title: "Sign in to Food Assistant",
      description:
        "Access shared planning tools and keep your household organised.",
      noAccount: "Don't have an account?",
      createAccountLink: "Create one",
      validation: {
        emailRequired: "Email is required",
        emailInvalid: "Enter a valid email address",
        passwordRequired: "Password is required",
      },
      toastSuccess: "Welcome back!",
      toastError: "We couldn't sign you in. Please try again.",
      emailLabel: "Email",
      emailPlaceholder: "you@example.com",
      passwordLabel: "Password",
      rememberLabel: "Remember me",
      rememberDescription: "Keep me signed in on this device",
      submitPending: "Signing in…",
      submitLabel: "Sign in",
    },
    register: {
      title: "Create your account",
      description:
        "Set up your workspace and invite others to plan meals together.",
      hasAccount: "Already have an account?",
      signInLink: "Sign in",
      validation: {
        emailRequired: "Email is required",
        emailInvalid: "Enter a valid email address",
        passwordLength: "Password should be at least 8 characters",
        displayNameRequired: "Display name is required",
        displayNameLength: "Display name must be 120 characters or fewer",
      },
      toastSuccess: "Account created successfully",
      toastError: "Unable to create the account. Please try again.",
      emailLabel: "Email",
      emailPlaceholder: "you@example.com",
      displayNameLabel: "Display name",
      displayNamePlaceholder: "How should we call you?",
      passwordLabel: "Password",
      avatarLabel: "Avatar (optional)",
      rememberLabel: "Remember me",
      rememberDescription: "Store refresh token on this device",
      submitPending: "Creating account…",
      submitLabel: "Create account",
    },
    changePassword: {
      title: "Change password",
      description:
        "Update your password. For your security, all other active sessions will be logged out.",
      alertTitle: "Security reminder",
      alertDescription:
        "Changing your password will sign out your account on other devices.",
      validation: {
        currentRequired: "Current password is required",
        newLength: "New password should be at least 8 characters",
        complexity:
          "Password must contain characters from at least two of the following categories: uppercase, lowercase, numbers, or special characters.",
        confirmRequired: "Please confirm your new password",
        confirmMatch: "New passwords do not match",
      },
      toastError: "Unable to change the password. Please try again.",
      currentLabel: "Current password",
      newLabel: "New password",
      confirmLabel: "Confirm new password",
      submitPending: "Updating password…",
      submitLabel: "Update password",
      success: {
        title: "Password updated",
        message: "Your password has been changed successfully.",
        cta: "Return to profile",
      },
    },
    session: {
      refreshRetry: "We couldn't refresh your session. Please try again.",
    },
  },
  accountDeleted: {
    title: "Account Deleted Successfully",
    description:
      "Your account has been permanently deleted. We're sorry to see you go. If you'd like to join us again, you can create a new account anytime.",
    loginAgain: "Go to Login Page",
    createAccount: "Create a New Account",
  },
  nutrients: {
    summary: "{kcal} kcal • P {protein} | F {fat} | C {carbs}",
  },
  users: {
    avatar: {
      errors: {
        unsupportedType: "Avatar must be a JPG, PNG, or WEBP image.",
        tooLarge: "Avatar must be 10 MB or smaller.",
        generic: "We couldn't process that image. Please try another one.",
      },
      previewAlt: "Avatar preview",
      helperText: "JPG, PNG or WEBP up to 10 MB. Square images look best.",
      selectFile: "Choose file",
      noFile: "No file selected",
      selectedFile: "Avatar ready to upload",
      selectedFileName: "Selected: {name}",
      remove: "Remove avatar",
    },
    error: {
      email_exists: "An account with this email already exists.",
      credentials: {
        invalid: "The credentials you provided are incorrect.",
      },
      account: {
        deleted: "This account has been deleted. Create a new one to continue.",
      },
      refresh: {
        invalid: "Your session has expired. Please sign in again.",
        expired: "Your session has expired. Please sign in again.",
      },
      session: {
        revoked: "This session has been revoked. Please sign in again.",
      },
      password: {
        weak: "The password does not meet the security requirements.",
        same_as_old:
          "The new password must be different from the previous one.",
      },
      avatar: {
        invalid_type: "Upload a JPG, PNG, or WEBP image.",
        too_large: "The avatar file is too large.",
        invalid_image: "We could not process that image file.",
      },
      access: {
        unauthorized: "You are not authorised to perform this action.",
      },
    },
  },
  profile: {
    validation: {
      displayNameRequired: "Display name is required",
      displayNameLength: "Display name must be 120 characters or fewer",
    },
    toasts: {
      noChanges: "There are no changes to save.",
      updated: "Profile updated",
      updateError: "Unable to update the profile. Please try again.",
    },
    delete: {
      confirmation:
        "Are you sure you want to delete your account? This action cannot be undone.",
      success: "Account deleted",
    },
    header: {
      title: "Profile",
      description: "Update how other users see you across the workspace.",
    },
    tabs: {
      profile: "Profile",
      security: "Security",
      settings: "Settings",
    },
    settings: {
      title: "Preferences",
      description: "Update appearance and language for your workspace.",
    },
    form: {
      displayNameLabel: "Display name",
      displayNamePlaceholder: "Your full name",
      emailLabel: "Email",
      avatarLabel: "Avatar",
      submitPending: "Saving…",
      submitLabel: "Save changes",
    },
    security: {
      title: "Security",
      description: "Recent security events and quick actions.",
      lastSignIn: "Last sign-in",
      passwordChanged: "Password changed",
      logoutAll: "Log out everywhere",
      deleteAccount: "Delete account",
    },
    apiToken: {
      title: "API access token",
      description: "Use a personal access token for scripts or other servers. Keep it secret – it has the same permissions as you.",
      status: "Status",
      enabled: "Active (prefix {prefix})",
      disabled: "No token yet",
      generate: "Generate token",
      regenerate: "Regenerate token",
      revoke: "Revoke token",
      issuedAt: "Issued",
      lastUsed: "Last used",
      neverUsed: "Never used",
      copyLabel: "Your new token (shown only once)",
      copy: "Copy token",
      copyHint: "Store this securely. Anyone with this token can access your data.",
      howToTitle: "Use it in API requests",
      howToDescription: "Send it as an Authorization header. Example:",
      curlHeader: "Authorization: Bearer <token>",
      created: "New API token generated",
      revoked: "API token revoked",
    },
    theme: {
      title: "Appearance",
      description: "Choose how the interface looks and feels.",
      mode: {
        title: "Mode",
        description: "Use system preference or set a fixed appearance.",
        placeholder: "Choose mode",
        options: {
          system: "System",
          light: "Light",
          dark: "Dark",
        },
      },
      accent: {
        title: "Accent colour",
        description: "Pick the highlight colour for buttons and focus states.",
        placeholder: "Choose accent",
        options: {
          zinc: "Neutral (Zinc)",
          emerald: "Emerald",
          violet: "Violet",
          rose: "Rose",
          amber: "Amber",
          sky: "Sky",
        },
      },
      compactTrigger: "Open appearance settings",
    },
    language: {
      title: "Language",
      description: "Choose the language for the interface.",
      label: "Preferred language",
      placeholder: "Select language",
      options: {
        pl: "Polish",
        en: "English",
      },
    },
    relativeTime: "{distance} ago",
  },
  home: {
    hero: {
      title: "All-in-one planning for shared meals",
      subtitle:
        "Organise recipes, shopping lists, and responsibilities with one collaborative assistant.",
      primaryCta: "Create account",
      secondaryCta: "Log in",
      authenticatedCta: "Open your profile",
      authenticatedHint:
        "Everything you plan will stay in sync across devices.",
    },
    features: {
      management: {
        title: "Easy management",
        description:
          "Add, edit, and track items without jumping between spreadsheets.",
      },
      categorisation: {
        title: "Smart organisation",
        description:
          "Group ingredients and meals to keep your shopping lists tidy.",
      },
      pricing: {
        title: "Stay on budget",
        description:
          "Track prices and portions to plan meals that fit your goals.",
      },
    },
    cta: {
      title: "Ready to plan together?",
      description:
        "Join Food Assistant and invite your household to collaborate.",
      primary: "Create account",
      secondary: "Sign in",
    },
    authenticated: {
      title: "Welcome back, {name}!",
      description:
        "Your authentication is active. Explore other sections to start planning.",
      placeholder:
        "We're working on the rest of the workspace. For now you can review your profile and sessions.",
    },
    dashboard: {
      header: {
        title: "Hello, {name}",
        description: "Here's what's happening with your meal planning today.",
      },
      mockBadge: "Preview",
      actions: {
        planMeals: "Plan meals",
        viewShopping: "Shopping list",
        browseRecipes: "Recipes",
      },
      meals: {
        title: "Today's meals",
        caption: "3 planned",
        slots: {
          breakfast: "Breakfast",
          lunch: "Lunch",
          dinner: "Dinner",
        },
        mockMeals: {
          breakfast: "Greek yogurt with granola",
          lunch: "Chicken caesar salad",
          dinner: "Pasta carbonara",
        },
      },
      shopping: {
        title: "Shopping list",
        progress: "Shopping progress",
        mockItems: {
          chicken: "Chicken breast",
          tomatoes: "Cherry tomatoes",
          pasta: "Spaghetti",
          cheese: "Parmesan cheese",
          herbs: "Fresh basil",
        },
      },
      stats: {
        title: "This week",
        mealsPlanned: "meals planned",
        avgKcal: "avg kcal/day",
        targetKcal: "target: {target}",
        participants: "household members",
        avgCookTime: "min avg cook time",
      },
      recipes: {
        title: "Recent recipes",
        lastUsed: "Last used",
        mockRecipes: {
          carbonara: "Pasta carbonara",
          salad: "Mediterranean salad",
          stirFry: "Chicken stir fry",
        },
        timeAgo: {
          days: "{count} days ago",
          week: "1 week ago",
        },
      },
      infoBanner:
        "This is a preview of the dashboard. Data shown is illustrative and will be replaced with your actual meal plans.",
    },
  },
  sessions: {
    header: {
      title: "Active sessions",
      description: "Review every device that is signed in with your account.",
      backToProfile: "Back to profile",
    },
    table: {
      device: "Device",
      issued: "Issued",
      lastSeen: "Last seen",
      refreshExpires: "Refresh expires",
      status: "Status",
      actions: "Actions",
      unknownDevice: "Unknown device",
    },
    actions: {
      logoutAll: "Log out everywhere",
      revoke: "Revoke",
    },
    status: {
      current: "Current",
      active: "Active",
      revoked: "Revoked",
      revokedWithTime: "Revoked {timestamp}",
    },
    states: {
      loading: "Loading sessions…",
      empty: "No other sessions found.",
      emptyTitle: "No other sessions found",
      emptyDescription:
        "We could not find any other devices signed in to your account.",
      errorTitle: "Unable to load sessions",
      errorDescription: "Check your connection and try again.",
    },
    dialogs: {
      revoke: {
        title: "Revoke session",
        description:
          "Revoke access for {device}? This will sign that device out immediately.",
        confirm: "Revoke session",
      },
      logoutAll: {
        title: "Log out from all devices",
        description:
          "This will sign you out everywhere. You will need to sign in again.",
        confirm: "Log out everywhere",
      },
    },
    toasts: {
      revoked: "Session revoked",
      revokeError: "Unable to revoke the session.",
      logoutAllSuccess: "All sessions revoked. Please sign in again.",
    },
  },
  products: {
    new: {
      title: "Create product",
      subtitle: "Capture nutrition facts and organise them for your team.",
      toastCreated: "Product created",
    },
    details: {
      title: "Edit product",
      subtitle: "Update nutrition facts and product details.",
      toastSaved: "Product updated",
      toastArchived: "Archived {name}",
      toastUnarchived: "Unarchived {name}",
      toastDeleted: "Product deleted",
      archive: "Archive",
      unarchive: "Unarchive",
      delete: "Delete",
      archivedBadge: "Archived",
      error: {
        title: "We couldn't load this product",
        description: "Please try again or refresh the page.",
        retry: "Retry",
      },
      notFound: {
        title: "Product not found",
        description:
          "This product might have been deleted or is no longer available.",
        back: "Back to products",
      },
    },
    form: {
      nameLabel: "Name",
      namePlaceholder: "e.g. Peanut butter",
      nameDescription:
        "Use clear, human-friendly names so everyone can find this product.",
      categoryLabel: "Category",
      categoryPlaceholder: "Select a category",
      categoryFallback: "Uncategorised",
      categoryDescription:
        "Optional, but helps keep products grouped across the app.",
      categoryError: "Unable to load categories. Please try again.",
      categoryRetry: "Retry",
      newCategory: "New category",
      categorySearchPlaceholder: "Search categories…",
      categoryEmpty: "Create a category to get started.",
      categoryNoResults: "No categories match this search.",
      clearCategory: "Clear category",
      storageLocationLabel: "Storage location override",
      storageLocationPlaceholder: "Select a location",
      storageLocationDescription:
        "Override the default location set on the category.",
      storageLocationNone: "Use category default",
      storageLocationLoading: "Loading location…",
      kcalLabel: "Calories (kcal)",
      kcalPlaceholder: "e.g. 530",
      kcalHint: "Protein and carbs have 4 kcal per gram, fat has 9 kcal.",
      proteinLabel: "Protein (g)",
      fatLabel: "Fat (g)",
      carbsLabel: "Carbs (g)",
      macroPlaceholder: "e.g. 12.5",
      macrosHint:
        "Macro totals are typically close to 100 g per 100 g serving.",
      save: "Save product",
      update: "Save changes",
      validation: {
        nameRequired: "Enter a product name",
        nameLength: "Product name must be 120 characters or fewer",
        categoryInvalid: "Select a valid category",
        kcalRequired: "Enter calories",
        kcalNumber: "Calories must be a number",
        kcalInteger: "Calories must be a whole number",
        kcalMin: "Calories cannot be negative",
        macroRequired: "Enter a value",
        macroNumber: "Enter a valid number",
        macroMin: "Values cannot be negative",
        duplicateName: "This name is already in use",
        gramsPositive: "Grams per unit must be positive",
        unitTypeRequired: "Select a unit type",
      },
      inlineCategory: {
        title: "Create category",
        description: "Add a category without leaving the form.",
        nameLabel: "Category name",
        namePlaceholder: "e.g. Snacks",
        submit: "Create category",
        submitPending: "Creating…",
      },
      tabs: {
        details: "Details",
        units: "Units",
      },
      units: {
        title: "Product units",
        add: "Add unit",
        empty: "No custom units defined. Grams are always available.",
        typeLabel: "Unit type",
        typePlaceholder: "Select unit",
        gramsLabel: "Grams per unit",
        defaultsTitle: "Default units",
        defaultCooking: "For cooking (recipes)",
        defaultShopping: "For shopping list",
        grams: "Grams (g)",
      },
    },
    warnings: {
      title: "Check nutrition details",
      kcalDeviation:
        "Calories differ from the macro estimate by more than 20%. Double-check your numbers.",
      macrosSum:
        "Protein, fat and carbs add up to more than 100 g. Adjust the values if needed.",
    },
    list: {
      header: {
        title: "Browse products",
        description: "Search, filter, and manage your product catalogue.",
        create: "Add product",
      },
      filters: {
        searchPlaceholder: "Search products…",
        searchAriaLabel: "Search products",
        clearSearch: "Clear",
        includeArchived: "Include archived products",
        categories: {
          all: "All categories",
          selected: "{count} categories selected",
          searchPlaceholder: "Filter categories…",
          empty: "No categories yet",
          noMatch: "No categories match your filters",
          clear: "Clear selection",
        },
      },
      table: {
        caption: "Product list",
        columns: {
          name: "Name",
          category: "Category",
          kcal: "Calories",
          protein: "Protein",
          fat: "Fat",
          carbs: "Carbs",
          actions: "Actions",
        },
        categoryFallback: "Uncategorised",
      },
      cards: {
        nutrients: "{kcal} kcal • P {protein} | F {fat} | C {carbs}",
      },
      actions: {
        menuAria: "Open actions for {name}",
        edit: "Edit",
        archive: "Archive",
        unarchive: "Unarchive",
        delete: "Delete",
      },
      loader: {
        loading: "Loading more products…",
        loadMore: "Load more",
      },
      empty: {
        title: "No products yet",
        description: "Try adjusting your filters or add a new product.",
      },
      error: {
        title: "We couldn't load products",
        description: "Please try again or refresh the page.",
      },
      states: {
        loading: "Loading products…",
      },
      toasts: {
        archived: "Archived {name}",
        unarchived: "Unarchived {name}",
        deleted: "Deleted {name}",
      },
    },
    dialogs: {
      duplicate: {
        title: "Duplicate product",
        description:
          'The recipe "{name}" already exists. What would you like to do?',
        loading: "Loading conflicting product…",
        error: "Could not load the conflicting product",
        goToExisting: "View existing product",
        rename: "Rename instead",
        retry: "Retry",
      },
      delete: {
        title: "Delete product",
        description: "This will permanently delete {name}.",
        confirm: "Delete product",
      },
      restrict: {
        title: "Cannot delete product yet",
        description:
          "This product is used elsewhere. Archive it instead to hide it from lists.",
        archiveCta: "Archive product",
      },
      categories: {
        delete: {
          title: "Delete category",
          description:
            "This will delete {name}. Products will stay uncategorised.",
          descriptionWithCount:
            "{count} products are assigned to {name}. They will move to uncategorised.",
          confirm: "Delete category",
        },
      },
    },
  },
  recipes: {
    planner: {
      header: {
        title: "Weekly planner",
        description: "Review the meals planned for each day and slot.",
        previousWeek: "Previous week",
        nextWeek: "Next week",
        startOfWeekLabel: "Week starts on",
        startOfWeekMonday: "Monday",
        startOfWeekSunday: "Sunday",
        refetching: "Refreshing plan…",
        todayButton: "Today",
        planShopping: "Plan shopping",
        goToShopping: "Go to shopping",
        syncCookidoo: "Sync Cookidoo",
        cookidooSyncSuccess: "Synced {count} recipes with Cookidoo",
        cookidooAlreadySynced: "All recipes are already synced",
        cookidooNoRecipes: "No Cookidoo recipes to sync",
        cookidooNotFound: "Not found in Cookidoo: {recipes}",
        cookidooSyncError: "Failed to sync with Cookidoo",
      },
      grid: {
        timeColumn: "Time",
        emptyCell: "No meals planned",
        addMeal: "Add meal",
        slotProgress: "{planned}/{total} planned",
      },
      meal: {
        participants: "Participants",
        originPlaceholder: "Source coming soon",
        participantLine: "{name} · {portion}",
        nutrients: "{kcal} kcal • P {protein} | F {fat} | C {carbs}",
        portionBadge: "× {portion}",
        actions: {
          menuAria: "Meal actions for {name}",
          split: "Split meal",
          editIngredients: "Edit ingredients",
          adjustPortions: "Adjust portions",
          move: "Move meal",
          deleteMealInCell: "Remove this meal",
          deleteAllOccurrences: "Remove highlighted",
          removeEntry: "Remove participant",
        },
        dialogs: {
          split: {
            title: "Split meal",
            description:
              "This will create separate entries for each participant. You can adjust portions individually afterwards.",
            confirm: "Split meal",
            confirmPending: "Splitting…",
            cancel: "Cancel",
            success: "Meal split successfully",
          },
          adjustPortion: {
            title: "Adjust portions",
            description: "Change portion sizes for participants",
            participantLabel: "{name}",
            portionLabel: "Portion size",
            portionPlaceholder: "1.0",
            save: "Save portions",
            savePending: "Saving…",
            cancel: "Cancel",
            success: "Portions updated",
            validation: {
              portionRequired: "Portion is required",
              portionPositive: "Portion must be greater than zero",
            },
          },
          deleteMealInCell: {
            title: "Delete from this slot",
            description:
              'This will remove "{name}" from this slot for all participants. This action cannot be undone.',
            confirm: "Delete from slot",
            confirmPending: "Deleting…",
            cancel: "Cancel",
            success: "Meal deleted from slot",
          },
          deleteAllOccurrences: {
            title: "Delete all occurrences",
            description:
              'WARNING: This will remove ALL instances of "{name}" from your entire meal plan across all days and slots. This action cannot be undone.',
            confirm: "Delete all occurrences",
            confirmPending: "Deleting…",
            cancel: "Cancel",
            success: "All occurrences deleted",
          },
          removeEntry: {
            title: "Remove participant",
            description: "Select a participant to remove from this meal",
            participantLabel: "Participant",
            participantPlaceholder: "Select participant…",
            confirm: "Remove participant",
            confirmPending: "Removing…",
            cancel: "Cancel",
            success: "Participant removed",
            validation: {
              participantRequired: "Select a participant",
            },
          },
        },
      },
      editModals: {
        editIngredients: {
          title: "Edit Ingredients",
          usageBanner: "This recipe is used in {count} meals this week",
        },
        adjustPortions: {
          title: "Adjust Portions",
        },
        moveMeal: {
          title: "Move Meal",
        },
      },
      editor: {
        title: "Plan meal",
        contextLabel: "Planning for",
        participantsTitle: "Participants",
        participantsDescription:
          "Select everyone who should receive this meal.",
        selectAll: "Select all",
        clearAll: "Clear",
        noParticipants: "Invite users before planning meals.",
        templateTab: "Recipe",
        adHocTab: "Ad-hoc",
        templateSearchLabel: "Search recipes",
        templateSearchPlaceholder: "Search by name…",
        templateEmpty: "No recipes match your search.",
        loadMore: "Load more",
        loadingMore: "Loading…",
        nameLabel: "Meal name",
        namePlaceholder: "e.g. Couscous salad",
        notesLabel: "Notes",
        notesPlaceholder: "Optional notes for this meal",
        ingredientsLabel: "Ingredients",
        addIngredient: "Add ingredient",
        productLabel: "Product",
        gramsLabel: "Grams",
        gramsPlaceholder: "e.g. 120",
        removeIngredient: "Remove",
        cancel: "Cancel",
        save: "Save meal",
        saveAndAdd: "Save & add another",
        saving: "Saving…",
        templatePlanned: "Added {name} to the plan",
        adHocPlanned: 'Added "{name}" to the plan',
        nextToPortions: "Next: Assign portions",
        saveAndClose: "Save and close",
        validationTitle: "Please fix the highlighted issues",
        validation: {
          participants: "Select at least one participant.",
          template: "Choose a recipe before saving.",
          name: "Meal name is required.",
          ingredients: "Add at least one valid ingredient.",
          product: "Pick a product for this ingredient.",
          grams: "Enter grams greater than zero.",
          fixErrors: "Please fix the validation errors before saving.",
          missingContext: "Missing date or slot information. Please try again.",
        },
        errors: {
          title: "Error loading recipe",
          generic: "We couldn't load the recipe. Please try again.",
          notFoundTitle: "Recipe not found",
          notFound: "This recipe doesn't exist or has been deleted.",
          forbiddenTitle: "Access denied",
          forbidden: "You don't have permission to edit this recipe.",
          usageTitle: "Usage information unavailable",
          usage:
            "We couldn't load usage information, but you can still edit the recipe.",
          retry: "Retry",
          backToPlanner: "Back to planner",
        },
        portions: {
          title: "Assign portions",
          description:
            'Customize portion sizes for each participant. Leave "Use default" checked to use the default portion of {defaultPortion}.',
          participantsTitle: "Participants",
          useDefault: "Use default portion ({defaultPortion})",
          customLabel: "Custom portion",
          placeholder: "e.g. 1.5",
          resetToDefault: "Reset to default value",
          back: "Edit recipe",
          save: "Save",
          saving: "Saving…",
          validation: {
            required: "Portion is required",
            number: "Portion must be a valid number",
            positive: "Portion must be greater than zero",
          },
        },
        allowedSlots: {
          title: "Allowed meal slots",
          description:
            "Choose which meal slots this recipe can be placed in when using auto-place or drag-and-drop.",
          slotLabel: "Allow {name}",
          hint: "If no slots are selected, the recipe can be placed in any slot.",
        },
      },
      wizard: {
        title: "Add Meal",
        steps: {
          recipe: "Recipe",
          portions: "Portions",
          placement: "Placement",
        },
        actions: {
          next: "Next",
          back: "Back",
          cancel: "Cancel",
          addMeal: "Add Meal",
          addMealPending: "Adding…",
          save: "Save",
          specifyRecipe: "Specify Recipe",
          selectPlacement: "Select Placement",
        },
        placement: {
          autoPlaceLabel: "Place automatically",
          selectCellsHint: "Select one or more cells to place the meal",
        },
        messages: {
          mealAdded: "Meal added successfully",
        },
        recipeCardTitle: "Create new recipe",
      },
      empty: {
        title: "No meals scheduled this week",
        description: "Plan a meal to see it appear in the weekly overview.",
      },
      library: {
        title: "Recipe library",
        description: "Browse recipes to drag into your plan.",
        collapse: "Hide",
        expand: "Show",
        searchPlaceholder: "Search recipes…",
        searchAriaLabel: "Search recipes",
        searchDescription:
          "Search updates after a short pause for accessibility.",
        clearSearch: "Clear search",
        filtersToggle: "Filters",
        filtersCount: "Filters ({count})",
        slotLabel: "Slot filter",
        slotPlaceholder: "All slots",
        slotAny: "All slots",
        ingredientsLabel: "Ingredients",
        ingredientsPlaceholder: "All ingredients",
        ingredientsSearchPlaceholder: "Search ingredients…",
        ingredientsEmpty: "No ingredients available yet",
        ingredientsNoMatch: "No ingredients match your search",
        ingredientsClear: "Clear ingredients",
        adHoc: {
          tileLabel: "Create ad-hoc meal",
        },
        actions: {
          miniSelector: "Plan",
          autoPlace: "Auto-plan",
          preview: "Go to recipe",
          menuAria: 'Actions for recipe "{name}"',
        },
        lastEaten: "Last eaten",
        lastEatenNever: "Never",
        miniSelector: {
          title: 'Place "{name}" in multiple slots',
          description:
            "Select the planner cells that should receive this recipe.",
          dayColumn: "Day",
          available: "Available",
          occupied: "Will overwrite",
          notAllowed: "Not allowed",
          selected: "Selected",
          legend: {
            available: "Available",
            occupied: "Will overwrite",
            notAllowed: "Not allowed",
            selected: "Selected",
          },
          cancel: "Cancel",
          place: "Place",
          placePending: "Placing…",
          success: "Template placed in the selected slots.",
        },
        autoPlace: {
          success: "Placed in {target}",
          noSlot: "No compatible slots were available.",
        },
      },
      dnd: {
        shiftNotSupported:
          "Participant selection for drag-and-drop is coming soon.",
        invalidSlot: "This recipe can't be planned in the selected slot.",
        planAddSuccess: "Recipe added to the planner.",
        planReplaceSuccess: "Meal replaced with the new recipe.",
        copyLinkedSuccess: "Meal copied with linked updates.",
        copyIndependentSuccess: "Meal copied as independent.",
        swapSuccess: "Meals swapped.",
        moveSuccess: "Meal moved.",
        swapUnavailable: "Cannot swap without a target meal.",
        intent: {
          add: "Add here",
          replace: "Replace meal",
          copyLinked: "Copy (linked)",
          copyIndependent: "Copy (independent)",
          swap: "Swap meals",
          move: "Move meal",
        },
        errors: {
          conflict: "Cannot drop here because the cell is currently occupied.",
          notFound: "The plan changed elsewhere. Refreshing…",
          noParticipants: "Add participants before planning this recipe.",
        },
        ariaPlanned: "Planned {template} in {target}",
        ariaCopied: "Copied meal from {source} to {target}",
        ariaSwapped: "Swapped meals between {source} and {target}",
        ariaMoved: "Moved meal from {source} to {target}",
      },
      error: {
        title: "We couldn't load the planner",
        description: "Please try again or refresh the page.",
        retry: "Retry",
      },
    },
    templates: {
      list: {
        header: {
          title: "Browse recipes",
          description: "Search and plan meals from your saved recipes.",
          create: "Create recipe",
        },
        controls: {
          searchPlaceholder: "Search recipes…",
          searchAriaLabel: "Search recipes",
          searchDescription:
            "Search updates after a short pause so you can type freely.",
          clearSearch: "Clear search",
          sortLabel: "Sort",
          sortNameAsc: "Name (A–Z)",
          sortLastEatenAsc: "Oldest last eaten",
          allowedSlot: "Slot: {slot}",
          clearSlot: "Clear slot filter",
          refetching: "Refreshing…",
        },
        filters: {
          filtersToggle: "Filters",
          filtersCount: "Filters ({count})",
          slotLabel: "Slot filter",
          slotPlaceholder: "All slots",
          slotAny: "All slots",
          ingredientsLabel: "Ingredients",
          ingredientsPlaceholder: "All ingredients",
          ingredientsSearchPlaceholder: "Search ingredients…",
          ingredientsEmpty: "No ingredients available",
          ingredientsNoMatch: "No ingredients match your search",
          ingredientsClear: "Clear ingredients",
        },
        loader: {
          loading: "Loading more recipes…",
          loadMore: "Load more",
        },
        card: {
          planAction: "Plan this",
          nutrients: "{kcal} kcal • P {protein} | F {fat} | C {carbs}",
          nutrientsLabel: "Nutrients per portion",
        },
        empty: {
          title: "No recipes found",
          description: "Try a different search or create a new recipe.",
          action: "Create recipe",
        },
        error: {
          title: "We couldn't load recipes",
          description: "Please try again or refresh the page.",
          retry: "Retry",
        },
        plan: {
          title: 'Plan "{name}"',
          description: "Choose when and who should enjoy this recipe.",
          dateLabel: "Date",
          datePlaceholder: "Pick a date",
          slotLabel: "Meal slot",
          slotPlaceholder: "Select a slot",
          participantsLabel: "Participants",
          participantsDescription:
            "All selected people will get this meal in their plan.",
          participantsEmpty: "Invite users before planning meals.",
          cancel: "Cancel",
          submit: "Plan meal",
          submitPending: "Planning…",
          toastSuccess: "Added {name} to the plan",
        },
      },
      form: {
        createTitle: "Create recipe",
        editTitle: "Edit recipe",
        nameLabel: "Recipe name",
        namePlaceholder: "e.g. Sunday pancakes",
        notesLabel: "Notes",
        notesPlaceholder: "Optional notes or prep tips",
        notesDescription:
          "Notes are shown when planning and help collaborators stay aligned.",
        imageLabel: "Recipe image",
        image: {
          selectFile: "Select image",
          selectedFile: "Image selected",
          selectedFileName: "Selected: {name}",
          noFile: "No image selected",
          remove: "Remove image",
          previewAlt: "Recipe image preview",
          helperText:
            "JPG, PNG or WEBP up to 10 MB. Images will be automatically resized.",
          errors: {
            unsupportedType: "Image must be a JPG, PNG, or WEBP file.",
            tooLarge: "Image is too large. Maximum size is 10 MB.",
            generic: "We couldn't process that image. Please try another one.",
          },
        },
        cookidooNameLabel: "Cookidoo recipe name",
        cookidooNamePlaceholder: "e.g. Spaghetti bolognese",
        cookidooNameDescription:
          "Enter the exact recipe name from Cookidoo to enable automatic synchronization with Thermomix.",
        eatFreshOnlyLabel: "Eat fresh only",
        eatFreshOnlyDescription: "Best served immediately after cooking",
        overnightCookLabel: "Overnight cook",
        overnightCookDescription: "Requires preparation the day before",
        allowedSlots: {
          label: "Allowed meal slots",
          description: "Leave empty to make the recipe available for any slot.",
          placeholder: "All meal slots",
          searchPlaceholder: "Search meal slots…",
          empty: "No meal slots yet",
          noMatch: "No slots match your search",
          clear: "Clear selection",
        },
        portions: {
          label: "Portions",
          placeholder: "e.g. 4",
          presets: "Preset",
          helper: "Macros and calories are always shown per 1 portion.",
        },
        ingredients: {
          title: "Ingredients",
          description:
            "Add products for your selected portions. Nutrition stays per 1 portion.",
          empty: "Start by adding your first ingredient.",
          productLabel: "Product",
          gramsLabel: "Grams",
          gramsPlaceholder: "e.g. 120",
          gramUnitLabel: "gram",
          add: "Add ingredient",
          remove: "Remove ingredient",
          productInfo:
            "Per 100 g: {kcal} kcal • P {protein} | F {fat} | C {carbs}",
          table: {
            headers: {
              product: "Product",
              quantity: "Quantity",
              unit: "Unit",
              calories: "Calories",
              protein: "Protein",
              fat: "Fat",
              carbs: "Carbs",
            },
            empty: "No ingredients yet. Add your first product.",
            summary: "Total",
          },
          summaryInfo:
            "Macros were converted from {count} portions to 1 portion.",
        },
        product: {
          placeholder: "Select product",
          searchPlaceholder: "Search products…",
          empty: "No products available yet",
          noMatch: "No products match your search",
          clear: "Clear selection",
        },
        actions: {
          cancel: "Cancel",
          save: "Save recipe",
          savePending: "Saving…",
          delete: "Delete recipe",
          deletePending: "Deleting…",
          deletePlaceholder: "Delete becomes available after saving.",
        },
        nutrients: {
          title: "Nutrients per portion",
        },
        validation: {
          nameRequired: "Enter a recipe name",
          nameLength: "Recipe name must be 160 characters or fewer",
          notesLength: "Notes must be 2000 characters or fewer",
          cookidooNameLength: "Cookidoo name must be 200 characters or fewer",
          cookidooNameNotFound:
            "Recipe not found in your Cookidoo collections. Please check the name.",
          slotInvalid: "Select a valid meal slot",
          gramsNumber: "Grams must be a number",
          gramsMax: "Keep grams below 100000",
          portionCountRequired: "Enter how many portions you are defining",
          portionCountNumber: "Portions must be a number",
          portionCountPositive: "Portions must be greater than zero",
          portionCountMax: "Portions must be below 1000",
          quantityRequired: "Enter quantity",
          quantityNumber: "Quantity must be a number",
          quantityMax: "Keep quantity below 100000",
          productRequired: "Select a product",
          ingredientAtLeastOne: "Add at least one ingredient",
        },
        toasts: {
          created: 'Recipe "{name}" created',
          saved: 'Recipe "{name}" updated',
          cookidooValidationError:
            "Could not validate Cookidoo recipe name. Please try again.",
        },
      },
      new: {
        title: "Create a recipe",
        description:
          "Define reusable ingredients and allowed slots for quick planning.",
      },
      badges: {
        cookidoo: "Cookidoo recipe",
      },
      detail: {
        title: "Recipe",
        description:
          "Review and edit recipe details, allowed slots, and ingredients.",
        view: {
          edit: "Edit recipe",
          editAria: "Switch to edit mode",
          overviewTitle: "Recipe details",
          overviewDescription:
            "Summary of availability and notes for this recipe.",
          allowedSlotsTitle: "Allowed meal slots",
          allowedSlotsAll: "Available for all meal slots",
          allowedSlotsLoading: "Loading meal slots…",
          allowedSlotsFallback: "Slot {slot}",
          allowedSlotsError:
            "Slot names couldn't be loaded. Showing identifiers instead.",
          cookidooTitle: "Thermomix / Cookidoo",
          notesTitle: "Notes",
          notesEmpty: "No notes added.",
          tagsTitle: "Features",
          ingredientsTitle: "Ingredients",
          ingredientsDescription: "Products and portion sizes for one serving.",
          ingredientsEmpty: "No ingredients added yet.",
          ingredientQuantity: "{grams} g",
          productMissing: "Product details unavailable.",
          nutrientsEmpty: "Add ingredients to calculate nutrients.",
          nutrientsUnavailable:
            "Nutrient summary unavailable without product details.",
        },
        delete: {
          title: "Delete recipe",
          description:
            "This will permanently delete {name}. Existing meals created from it stay unchanged.",
          cancel: "Cancel",
          confirm: "Delete recipe",
          confirmPending: "Deleting…",
          success: 'Recipe "{name}" deleted',
        },
        error: {
          title: "We couldn't load this recipe",
          description: "Please try again or return to the recipe list.",
          retry: "Retry",
        },
        productsError: "We couldn't load product details for this recipe.",
        notFound: {
          title: "Recipe not found",
          description: "It may have been deleted or you don't have access.",
          back: "Back to recipes",
        },
      },
    },
  },
  storageLocations: {
    page: {
      title: "Storage locations",
      subtitle: "Define where products are stored at home.",
    },
    listError: {
      title: "We couldn't load storage locations",
      description: "Please try again or refresh the page.",
    },
    add: {
      label: "Add a location",
      placeholder: "e.g. Fridge, Pantry",
      submit: "Add location",
      submitPending: "Adding…",
      validation: {
        required: "Enter a location name",
        duplicate: "That location already exists",
      },
    },
    table: {
      caption: "Storage locations list",
      columns: {
        name: "Name",
        actions: "Actions",
      },
      emptyState: {
        title: "No storage locations yet",
        description: "Start by creating a location to organise your products.",
      },
      actions: {
        deleteAria: "Delete location {name}",
      },
    },
    edit: {
      validation: {
        required: "Name is required",
        noChanges: "Enter a different name to save changes",
        duplicate: "Another location already uses that name",
      },
    },
    states: {
      loading: "Loading storage locations…",
    },
    toasts: {
      created: 'Location "{name}" created',
      renamed: 'Location renamed to "{name}"',
      deleted: 'Location "{name}" deleted',
    },
    delete: {
      title: "Delete location?",
      description: 'Location "{name}" will be permanently deleted.',
      confirm: "Delete location",
      cancel: "Cancel",
      pending: "Deleting…",
    },
  },
  productCategories: {
    page: {
      title: "Manage categories",
      subtitle:
        "Create clear product groups and keep names aligned for everyone.",
    },
    listError: {
      title: "We couldn't load categories",
      description: "Please try again or refresh the page.",
    },
    search: {
      placeholder: "Search categories…",
      ariaLabel: "Search categories",
      clear: "Clear search",
    },
    add: {
      label: "Add a category",
      placeholder: "e.g. Pantry essentials",
      submit: "Add category",
      submitPending: "Adding…",
      validation: {
        required: "Enter a category name",
        duplicate: "That category already exists",
      },
    },
    table: {
      caption: "Category list",
      columns: {
        name: "Name",
        productCount: "Products",
        storageLocation: "Default location",
        actions: "Actions",
      },
      emptyState: {
        title: "No categories yet",
        description: "Start by creating a category to organise your products.",
      },
      productCountSingular: "{count} product",
      productCountFew: "{count} products",
      productCountPlural: "{count} products",
      productCountUnknown: "—",
      actions: {
        deleteAria: "Delete category {name}",
      },
    },
    edit: {
      validation: {
        required: "Name is required",
        noChanges: "Enter a different name to save changes",
        duplicate: "Another category already uses that name",
      },
    },
    list: {
      loader: {
        loading: "Loading more categories…",
        loadMore: "Load more",
      },
      states: {
        loading: "Loading categories…",
      },
    },
    pagination: {
      pageSize: "Rows per page",
      summary: "Page {page} of {totalPages} • {totalItems} total",
      previous: "Previous",
      next: "Next",
    },
    toasts: {
      created: 'Category "{name}" created',
      renamed: 'Category renamed to "{name}"',
      deleted: 'Category "{name}" deleted',
    },
  },
  common: {
    unknown: "Unknown",
    cancel: "Cancel",
    save: "Save",
    delete: "Delete",
    back: "Back",
    next: "Next",
    retry: "Retry",
    loading: "Loading…",
    today: "today",
    yesterday: "yesterday",
    dayBeforeYesterday: "day before yesterday",
    minutesShort: "min",
  },
  validation: {
    failed:
      "We could not process the data. Please check the form and try again.",
  },
  internal: {
    error: "Something went wrong. Please try again later.",
  },
  cookidoo: {
    recipe: {
      not_found: 'Recipe "{name}" not found in your Cookidoo collections.',
    },
  },
  eating_plan: {
    empty_participants:
      "At least one participant must be specified when adding a meal.",
    entry_conflict: "This entry conflicts with existing plan data.",
    cell_occupied: "The cell is already occupied.",
    no_free_slot: "No compatible slots were available for this recipe.",
  },
} as const;

export type EnTranslations = typeof en;

export default en;
