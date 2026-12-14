import tkinter as tk
from tkinter import ttk

STEP_DURATION = 0.15625  # 1 seconde = 6.4 steps

drops_ennemis = [
    [
        "ennemis",
        ["Classique", "stack-trace-curl"],
        ["Rapide", "thread-spool"],
        ["Résistant", "shell-scale"],
        ["Horde", "swarm-cluster"],
        ["Fork", "forked-branch"],
        ["Fork-Fragment", "forked-branch"],
        ["Encrypted", "private-key"],
        ["Daemon", "zombie-residue"],
        ["Heisenbug", "uncertain-quark"],
        ["Memory-Leak", "zombie-residue"],
        ["race-condition", "jammed-semaphore"],
        ["monkey-patch", "wild-patch"],
        ["spam", "spam-bundle"],
        ["Larve", "spam-bundle"],
        ["segfault", "null-pointer"],
        ["rootkit", "rootkit-root"]
    ],
    [
        "boss",
        ["Legacy Code", "core-legacy-code"],
        ["Spaghetti Code", "core-spaghetti-code"],
        ["Blue Screen", "core-blue-screen"],
        ["Zero Day", "core-zero-day"],
        ["Backlog Queen", "core-backlog-queen"],
        ["End of Life", "core-end-of-life"]
    ]
]

temps_de_fabrication = [
    [
        "compilo-fourneau",
        ["ingot", 1, "scrap", 10, 32, 5.0, None]
    ],
    [
        "alambic",
        # Rank 1 (alliages standards)
        ["alloy-power", 1, "stack-trace-curl", 4, 48, 7.5, None],
        ["alloy-cadence", 1, "thread-spool", 4, 48, 7.5, None],
        ["alloy-range", 1, "forked-branch", 4, 48, 7.5, None],
        ["alloy-critical", 1, "private-key", 4, 48, 7.5, None],
        ["alloy-control", 1, "shell-scale", 4, 48, 7.5, None],
        ["alloy-area", 1, "swarm-cluster", 4, 48, 7.5, None],
        # Rank 2 (alliages raffinés)
        ["refined-alloy-power", 1, "wild-patch", 4, 48, 7.5, None],
        ["refined-alloy-cadence", 1, "zombie-residue", 4, 48, 7.5, None],
        ["refined-alloy-range", 1, "heap-puddle", 4, 48, 7.5, None],
        ["refined-alloy-critical", 1, "rootkit-root", 4, 48, 7.5, None],
        ["refined-alloy-control", 1, "jammed-semaphore", 4, 48, 7.5, None],
        ["refined-alloy-area", 1, "spam-bundle", 4, 48, 7.5, None]
    ],
    [
        "banc-de-test",
        ["report", 1, "core-dump", 1, "ingot", 5, 160, 25.0, "unlock-test-bench"]
    ],
    [
        "presse",
        ["shards-legacy-code", 5, "core-legacy-code", 1, 240, 37.5, "unlock-press"],
        ["shards-spaghetti-code", 5, "core-spaghetti-code", 1, 240, 37.5, "unlock-press"],
        ["shards-blue-screen", 5, "core-blue-screen", 1, 240, 37.5, "unlock-press"],
        ["shards-zero-day", 5, "core-zero-day", 1, 240, 37.5, "unlock-press"],
        ["shards-backlog-queen", 5, "core-backlog-queen", 1, 240, 37.5, "unlock-press"],
        ["shards-end-of-life", 5, "core-end-of-life", 1, 240, 37.5, "unlock-press"]
    ],
    [
        "etabli", #craft de l'établi c'est toujours 2 ingrédiants
        ["flux", 1, "ingot", 4, "alloy-*", 2, 64, 10.0, "unlock-workbench"],
        ["rivet", 1, "report", 1, "flux", 2, 120, 18.75, "unlock-workbench"],
        ["master-rivet", 1, "rivet", 1, "shards-*", 2, 200, 31.25, "unlock-workbench"],
        ["patch", 1, "ingot", 2, "alloy-power", 1, 48, 7.5, "unlock-workbench"],
        ["script", 1, "ingot", 2, "alloy-cadence", 1, "alloy-range", 1, 64, 10.0, "unlock-workbench"],
        ["library", 1, "ingot", 3, "refined-alloy-*", 2, 120, 18.75, "unlock-workbench"],
        ["microservice", 1, "library", 1, "report", 1, "alloy-control", 2, 200, 31.25, "unlock-workbench"],
        ["release-candidate", 1, "microservice", 1, "library", 1, "shards-*", 2, 320, 50.0, "unlock-workbench"],
        ["template-ricochet", 1, "shards-*", 3, "master-rivet", 1, 200, 31.25, "unlock-workbench"],
        ["template-overcharge", 1, "shards-*", 3, "master-rivet", 1, 200, 31.25, "unlock-workbench"],
        ["template-burn", 1, "shards-*", 3, "master-rivet", 1, 200, 31.25, "unlock-workbench"],
        ["template-echo", 1, "shards-*", 3, "master-rivet", 1, 200, 31.25, "unlock-workbench"],
        ["template-momentum", 1, "shards-*", 3, "master-rivet", 1, 200, 31.25, "unlock-workbench"],
        ["template-freeze", 1, "shards-*", 3, "master-rivet", 1, 200, 31.25, "unlock-workbench"],
        ["template-fracture", 1, "shards-*", 3, "master-rivet", 1, 200, 31.25, "unlock-workbench"],
        ["template-plunder", 1, "shards-*", 3, "master-rivet", 1, 200, 31.25, "unlock-workbench"]
    ]
]

COLORS = {
    "bg_main": "#141110",         # Basalte très sombre (fond principal)
    "bg_panel": "#1E1917",        # Roche volcanique (panneaux latéraux / barre haute)
    "bg_card": "#2A221F",         # Métal chauffé (encarts et contrôles)
    "bg_canvas": "#181413",       # Fond de la zone de diagramme
    "lava_primary": "#FF5722",    # Lave vive (bordures actives, accents)
    "lava_glow": "#FF8A50",       # Lueur de braise (survol)
    "ember_gold": "#FFB300",      # Métal en fusion (chiffres clés, titres)
    "text_main": "#F5EFEA",       # Blanc chaud (lecture principale)
    "text_muted": "#B8ABA2",      # Gris cendre (labels secondaires)
    "border": "#3E322E",          # Séparateurs métalliques
    "grid_line": "#241E1C",       # Grille discrète du diagramme
}

OBJETS_CRAFTABLES = [
    "ingot",
    "alloy-power", "alloy-cadence", "alloy-range",
    "alloy-critical", "alloy-control", "alloy-area",
    "refined-alloy-power", "refined-alloy-cadence", "refined-alloy-range",
    "refined-alloy-critical", "refined-alloy-control", "refined-alloy-area",
    "report",
    "shards-legacy-code", "shards-spaghetti-code", "shards-blue-screen",
    "shards-zero-day", "shards-backlog-queen", "shards-end-of-life",
    "flux", "rivet", "master-rivet", "patch", "script",
    "library", "microservice", "release-candidate",
    "template-ricochet", "template-overcharge", "template-burn",
    "template-echo", "template-momentum", "template-freeze",
    "template-fracture", "template-plunder"
]

class FonderieApp(tk.Tk):
    def __init__(self):
        super().__init__()

        self.title("Fonderie - Planificateur de Production")
        self.geometry("1280x760")
        self.minsize(1000, 620)
        self.configure(bg=COLORS["bg_main"])

        # Variable demandée : passe à 1 lors du clic sur "Valider"
        self.valide = 0

        self._configurer_styles_ttk()
        self._construire_interface()

    def _configurer_styles_ttk(self):
        style = ttk.Style(self)
        style.theme_use("clam")

        style.configure(
            "Fonderie.TCombobox",
            fieldbackground=COLORS["bg_card"],
            background=COLORS["lava_primary"],
            foreground=COLORS["text_main"],
            arrowcolor=COLORS["text_main"],
            bordercolor=COLORS["lava_primary"],
            lightcolor=COLORS["bg_card"],
            darkcolor=COLORS["bg_card"],
            padding=6
        )
        style.map(
            "Fonderie.TCombobox",
            fieldbackground=[("readonly", COLORS["bg_card"])],
            foreground=[("readonly", COLORS["text_main"])],
            selectbackground=[("readonly", COLORS["bg_card"])],
            selectforeground=[("readonly", COLORS["ember_gold"])]
        )

    def _construire_interface(self):
        # PanedWindow horizontal pour redimensionner la largeur gauche / droite à la souris
        self.paned_main = tk.PanedWindow(
            self,
            orient=tk.HORIZONTAL,
            bg=COLORS["bg_main"],
            sashwidth=6,
            sashrelief="flat",
            bd=0
        )
        self.paned_main.pack(fill="both", expand=True, padx=10, pady=10)

        # =================================================================
        # 1. COLONNE DE GAUCHE (Redimensionnable en largeur)
        # =================================================================
        left_sidebar = tk.Frame(
            self.paned_main,
            bg=COLORS["bg_panel"],
            highlightbackground=COLORS["border"],
            highlightthickness=1
        )
        left_sidebar.grid_rowconfigure(0, weight=3)
        left_sidebar.grid_rowconfigure(1, weight=2)
        left_sidebar.grid_columnconfigure(0, weight=1)

        # --- Bloc Haut : Outils & Machines nécessaires ---
        tools_card = tk.Frame(
            left_sidebar,
            bg=COLORS["bg_card"],
            highlightbackground=COLORS["border"],
            highlightthickness=1
        )
        tools_card.grid(row=0, column=0, sticky="nsew", padx=12, pady=(12, 6))

        tk.Label(
            tools_card,
            text="MACHINES & LOGISTIQUE",
            font=("Consolas", 11, "bold"),
            fg=COLORS["ember_gold"],
            bg=COLORS["bg_card"],
            anchor="w"
        ).pack(fill="x", padx=12, pady=(10, 4))

        tk.Frame(tools_card, height=1, bg=COLORS["lava_primary"]).pack(fill="x", padx=12, pady=(0, 8))

        self.txt_outils = tk.Text(
            tools_card,
            bg=COLORS["bg_card"],
            fg=COLORS["text_main"],
            font=("Segoe UI", 10),
            relief="flat",
            wrap="word",
            padx=12,
            pady=4,
            highlightthickness=0
        )
        self.txt_outils.pack(fill="both", expand=True, pady=(0, 8))
        self.txt_outils.insert("1.0", (
            "• Établis : —\n"
            "• Compilo-Fourneaux : —\n"
            "• Alambics : —\n"
            "• Bancs de test : —\n"
            "• Presses : —\n\n"
            "• Monte-charge : 1\n"
            "• Ameneurs de ressources : —"
        ))
        self.txt_outils.config(state="disabled")

        # --- Bloc Bas : Prix de construction de l'usine ---
        cost_card = tk.Frame(
            left_sidebar,
            bg=COLORS["bg_card"],
            highlightbackground=COLORS["border"],
            highlightthickness=1
        )
        cost_card.grid(row=1, column=0, sticky="nsew", padx=12, pady=(6, 12))

        tk.Label(
            cost_card,
            text="COÛT DE L'USINE",
            font=("Consolas", 11, "bold"),
            fg=COLORS["ember_gold"],
            bg=COLORS["bg_card"],
            anchor="w"
        ).pack(fill="x", padx=12, pady=(10, 4))

        tk.Frame(cost_card, height=1, bg=COLORS["lava_primary"]).pack(fill="x", padx=12, pady=(0, 8))

        self.txt_prix = tk.Text(
            cost_card,
            bg=COLORS["bg_card"],
            fg=COLORS["text_main"],
            font=("Segoe UI", 10),
            relief="flat",
            wrap="word",
            padx=12,
            pady=4,
            highlightthickness=0
        )
        self.txt_prix.pack(fill="both", expand=True, pady=(0, 8))
        self.txt_prix.insert("1.0", (
            "Matériaux de construction requis :\n\n"
            "En attente de sélection d'un objet et d'une cadence..."
        ))
        self.txt_prix.config(state="disabled")

        # =================================================================
        # 2. ZONE DE DROITE (Barre supérieure + Zone diagramme vierge)
        # =================================================================
        right_area = tk.Frame(self.paned_main, bg=COLORS["bg_main"])
        right_area.grid_rowconfigure(0, weight=0, minsize=78)
        right_area.grid_rowconfigure(1, weight=1)
        right_area.grid_columnconfigure(0, weight=1)

        # Ajout des deux panneaux au PanedWindow avec largeur minimale
        self.paned_main.add(left_sidebar, minsize=220, width=300)
        self.paned_main.add(right_area, minsize=500)

        # --- Barre Supérieure ---
        top_bar = tk.Frame(
            right_area,
            bg=COLORS["bg_panel"],
            highlightbackground=COLORS["border"],
            highlightthickness=1
        )
        top_bar.grid(row=0, column=0, sticky="ew", pady=(0, 8))

        # Contrôle 1 : Menu déroulant de l'objet à fabriquer
        box_item = tk.Frame(top_bar, bg=COLORS["bg_panel"])
        box_item.pack(side="left", padx=(14, 10), pady=10)

        tk.Label(
            box_item,
            text="OBJET À FABRIQUER",
            font=("Consolas", 9, "bold"),
            fg=COLORS["text_muted"],
            bg=COLORS["bg_panel"]
        ).pack(anchor="w", pady=(0, 3))

        self.var_objet = tk.StringVar(value="release-candidate")
        self.combo_objet = ttk.Combobox(
            box_item,
            textvariable=self.var_objet,
            values=OBJETS_CRAFTABLES,
            state="readonly",
            width=26,
            font=("Segoe UI", 10, "bold"),
            style="Fonderie.TCombobox"
        )
        self.combo_objet.pack()

        # Contrôle 2 : Nombre de ressources / minute
        box_rate = tk.Frame(top_bar, bg=COLORS["bg_panel"])
        box_rate.pack(side="left", padx=10, pady=10)

        tk.Label(
            box_rate,
            text="PRODUCTION CIBLE (/ MINUTE)",
            font=("Consolas", 9, "bold"),
            fg=COLORS["text_muted"],
            bg=COLORS["bg_panel"]
        ).pack(anchor="w", pady=(0, 3))

        rate_input_frame = tk.Frame(
            box_rate,
            bg=COLORS["bg_card"],
            highlightbackground=COLORS["lava_primary"],
            highlightthickness=1
        )
        rate_input_frame.pack(fill="x")

        self.var_cadence = tk.StringVar(value="10")
        self.entry_cadence = tk.Entry(
            rate_input_frame,
            textvariable=self.var_cadence,
            width=12,
            bg=COLORS["bg_card"],
            fg=COLORS["ember_gold"],
            insertbackground=COLORS["lava_primary"],
            font=("Consolas", 11, "bold"),
            relief="flat",
            justify="center"
        )
        self.entry_cadence.pack(side="left", ipady=5, padx=(6, 2))

        tk.Label(
            rate_input_frame,
            text="/ min",
            font=("Consolas", 9),
            fg=COLORS["text_muted"],
            bg=COLORS["bg_card"]
        ).pack(side="left", padx=(0, 8))

        # Contrôle 3 : Bouton Valider à droite de production cible
        box_valider = tk.Frame(top_bar, bg=COLORS["bg_panel"])
        box_valider.pack(side="left", padx=(6, 10), pady=10, fill="y")

        # Espaceur pour aligner le bouton avec les champs de saisie
        tk.Label(box_valider, text=" ", font=("Consolas", 9), bg=COLORS["bg_panel"]).pack()

        self.btn_valider = tk.Button(
            box_valider,
            text="Valider",
            font=("Segoe UI", 9, "bold"),
            bg=COLORS["ember_gold"],
            fg="#141110",
            activebackground=COLORS["lava_glow"],
            activeforeground="#141110",
            relief="flat",
            cursor="hand2",
            padx=16,
            pady=5,
            command=self._on_valider
        )
        self.btn_valider.pack()

        # Boutons droite : Se connecter / S'inscrire
        auth_frame = tk.Frame(top_bar, bg=COLORS["bg_panel"])
        auth_frame.pack(side="right", padx=14, pady=10)

        btn_login = tk.Button(
            auth_frame,
            text="Se connecter",
            font=("Segoe UI", 9, "bold"),
            bg=COLORS["lava_primary"],
            fg="#FFFFFF",
            activebackground=COLORS["lava_glow"],
            activeforeground="#FFFFFF",
            relief="flat",
            cursor="hand2",
            padx=14,
            pady=7,
            command=lambda: self._ouvrir_fenetre_auth("Connexion")
        )
        btn_login.pack(side="right", padx=(8, 0))

        btn_register = tk.Button(
            auth_frame,
            text="S'inscrire",
            font=("Segoe UI", 9, "bold"),
            bg=COLORS["bg_card"],
            fg=COLORS["text_main"],
            activebackground=COLORS["border"],
            activeforeground=COLORS["ember_gold"],
            highlightbackground=COLORS["lava_primary"],
            highlightthickness=1,
            relief="flat",
            cursor="hand2",
            padx=14,
            pady=6,
            command=lambda: self._ouvrir_fenetre_auth("Inscription")
        )
        btn_register.pack(side="right")

        # --- Zone Centrale : Vierge pour ton futur diagramme ---
        diagram_container = tk.Frame(
            right_area,
            bg=COLORS["bg_canvas"],
            highlightbackground=COLORS["border"],
            highlightthickness=1
        )
        diagram_container.grid(row=1, column=0, sticky="nsew")

        self.canvas_diagramme = tk.Canvas(
            diagram_container,
            bg=COLORS["bg_canvas"],
            highlightthickness=0
        )
        self.canvas_diagramme.pack(fill="both", expand=True)

    # =====================================================================
    # ACTIONS
    # =====================================================================
    def _on_valider(self):
        """Passe la variable self.valide à 1 lors du clic sur Valider."""
        self.valide = 1
        print(f"Validation déclenchée : self.valide = {self.valide} | Objet = {self.var_objet.get()} | Cadence = {self.var_cadence.get()}/min")

    def _ouvrir_fenetre_auth(self, mode):
        """Fenêtre modale prête pour la connexion / inscription."""
        win = tk.Toplevel(self)
        win.title(mode)
        win.geometry("340x220")
        win.configure(bg=COLORS["bg_panel"])
        win.resizable(False, False)

        tk.Label(
            win,
            text=mode.upper(),
            font=("Consolas", 13, "bold"),
            fg=COLORS["ember_gold"],
            bg=COLORS["bg_panel"]
        ).pack(pady=(18, 12))

        tk.Label(
            win,
            text="Module d'authentification prêt à être relié.",
            font=("Segoe UI", 10),
            fg=COLORS["text_main"],
            bg=COLORS["bg_panel"]
        ).pack(pady=10)

        tk.Button(
            win,
            text="Fermer",
            bg=COLORS["lava_primary"],
            fg="#FFFFFF",
            relief="flat",
            padx=16,
            pady=6,
            command=win.destroy
        ).pack(pady=16)


if __name__ == "__main__":
    app = FonderieApp()
    app.mainloop()