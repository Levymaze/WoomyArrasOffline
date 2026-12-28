(() => {
                // Just so you know how it works, this is the UI part of it. The actual code is in app.js, fine "window.Woomy = ";
                window.resetOptions = (function (dontOutput) {
                    localStorage.hasLoadedBefore = true;
                    for (let _ in window.Woomy) {
                        let setting = window.Woomy[_];
                        let element = document.getElementById(`Woomy_${setting.key}`);
                        if (element.type === "checkbox") element.checked = setting.default;
                        else element.value = setting.default;
                        setting.set(element.type === "checkbox" ? element.checked : element.value);
                    }
                    if (dontOutput) return;
                    document.getElementById("optionsResult").value = "";
                    document.getElementById("optionsResult").placeholder = "Your options have been restored to default";
                });
                window.initOptions = () => {
                    const dialog = document.createElement("dialog");
                    dialog.id = "optionsMenu";
                    dialog.setAttribute("aria-labelledby", "optionsTitle");
                    dialog.innerHTML = `
                        <header><h2 id="optionsTitle">Settings</h2><button type="button" aria-label="Close settings">×</button></header>
                        <nav aria-label="Settings sections"></nav>
                        <section class="optionsBody"></section>
                        <footer>
                            <div class="actions">
                                <button id="saveOptions">Save & apply</button>
                                <button id="resetOptions">Reset</button>
                                <button id="exportOptions">Export</button>
                                <button id="importOptions">Import</button>
                            </div>
                            <input type="text" spellcheck="false" aria-label="Settings import or export" placeholder="Paste settings here to import" id="optionsResult">
                        </footer>`;
                    document.body.appendChild(dialog);
                    const holder = dialog.querySelector(".optionsBody");
                    const tabBar = dialog.querySelector("nav");
                    const panels = {};
                    const makePanel = key => {
                        const panel = document.createElement("div");
                        panel.dataset.settingsTab = key;
                        panels[key] = panel;
                        holder.appendChild(panel);
                        return panel;
                    };
                    const themePanel = makePanel("theme"), keyPanel = makePanel("keys"), gamePanel = makePanel("game");
                    const themeKeys = new Set(["classicHud", "theme", "shaders", "filter", "pointy", "miterText", "neon", "darkBorders", "glassMode", "inverseBorderColor", "noBorders", "tintedHealth", "coloredHealthBars", "shieldbars", "fontStrokeRatio", "borderChunk", "mininumBorderChunk", "barChunk", "deathExpandRatio", "fontSizeBoost"]);
                    for (const setting of Object.values(window.Woomy)) {
                        const row = document.createElement("label");
                        row.className = "optionRow";
                        row.textContent = setting.name;
                        const dropdown = setting.dropDown.status;
                        const input = document.createElement(dropdown ? "select" : "input");
                        input.id = "Woomy_" + setting.key;
                        row.htmlFor = input.id;
                        if (dropdown) {
                            for (const value of setting.dropDown.options) {
                                const text = value.charAt(0).toUpperCase() + value.slice(1);
                                input.add(new Option((text + " " + setting.dropDown.suffix).trim(), value));
                            }
                        } else if (setting.type === "boolean") {
                            input.type = "checkbox";
                            input.checked = setting.value;
                        } else if (setting.type === "number") {
                            Object.assign(input, {type: "number", step: "0.01", min: "0", max: "100"});
                        }
                        if (input.type !== "checkbox") input.value = setting.value;
                        row.appendChild(input);
                        (themeKeys.has(setting.key) ? themePanel : gamePanel).appendChild(row);
                    }
                    const tabs = [["game", "Game"], ["keys", "Keybinds"], ["theme", "Theme & Colors"]];
                    const showTab = tab => {
                        holder.scrollTop = 0;
                    for (const [key] of tabs) panels[key].hidden = key !== tab;
                    tabBar.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", button.dataset.tab === tab));
                    };
                    for (const [key, title] of tabs) {
                        const button = document.createElement("button");
                        button.type = "button"; button.dataset.tab = key; button.textContent = title;
                        button.onclick = () => showTab(key); tabBar.appendChild(button);
                    }
                    const keyDefaults = {
                        KEY_LEFT: 65, KEY_UP: 87, KEY_RIGHT: 68, KEY_DOWN: 83, KEY_LEFT_ARROW: 37, KEY_UP_ARROW: 38, KEY_RIGHT_ARROW: 39, KEY_DOWN_ARROW: 40,
                        KEY_AUTO_SPIN: 67, KEY_AUTO_FIRE: 69, KEY_OVER_RIDE: 82,
                        KEY_REVERSE_MOUSE: 86, KEY_CLASS_TREE: 219, KEY_TIER_SWITCH_2: 85,
                        KEY_LEVEL_UP: 78, KEY_CHAT: 13, KEY_FIREFOOD: 119, KEY_SPLIT: 32,
                        KEY_UPGRADE_ATK: 49, KEY_UPGRADE_HTL: 50, KEY_UPGRADE_SPD: 51, KEY_UPGRADE_STR: 52, KEY_UPGRADE_PEN: 53, KEY_UPGRADE_DAM: 54, KEY_UPGRADE_RLD: 55, KEY_UPGRADE_MOB: 56, KEY_UPGRADE_RGN: 57, KEY_UPGRADE_SHI: 48,
                        KEY_SUBMERGE: 190, KEY_HYDRO: 188
                    };
                    const keyLabels = { KEY_LEFT: "Move left", KEY_UP: "Move up", KEY_RIGHT: "Move right", KEY_DOWN: "Move down", KEY_LEFT_ARROW: "Move left (arrow)", KEY_UP_ARROW: "Move up (arrow)", KEY_RIGHT_ARROW: "Move right (arrow)", KEY_DOWN_ARROW: "Move down (arrow)", KEY_AUTO_SPIN: "Auto spin", KEY_AUTO_FIRE: "Auto fire", KEY_OVER_RIDE: "Override", KEY_REVERSE_MOUSE: "Reverse tank", KEY_CLASS_TREE: "Tank branch viewer", KEY_TIER_SWITCH_2: "Special tier cycle", KEY_LEVEL_UP: "Level up", KEY_CHAT: "Chat", KEY_FIREFOOD: "Fire food", KEY_SPLIT: "Split", KEY_UPGRADE_ATK: "Upgrade body damage", KEY_UPGRADE_HTL: "Upgrade max health", KEY_UPGRADE_SPD: "Upgrade bullet speed", KEY_UPGRADE_STR: "Upgrade bullet health", KEY_UPGRADE_PEN: "Upgrade bullet penetration", KEY_UPGRADE_DAM: "Upgrade bullet damage", KEY_UPGRADE_RLD: "Upgrade reload", KEY_UPGRADE_MOB: "Upgrade movement speed", KEY_UPGRADE_RGN: "Upgrade health regeneration", KEY_UPGRADE_SHI: "Upgrade shield", KEY_SUBMERGE: "Submerge", KEY_HYDRO: "Hydro" };
                    const displayKey = code => ({ 13: "Enter", 32: "Space", 37: "Left Arrow", 38: "Up Arrow", 39: "Right Arrow", 40: "Down Arrow", 188: ",", 190: ".", 219: "[", 85: "U" })[code] || String.fromCharCode(code);
                    keyPanel.innerHTML = `<p>Click a binding, then press a new key. Changes apply immediately and are saved locally.</p>`;
                    const savedBinds = (() => { try { return JSON.parse(localStorage.getItem("woomyKeybinds") || "{}"); } catch (error) { return {}; } })();
                    for (const key of Object.keys(keyDefaults)) {
                        const row = document.createElement("div");
                        const button = document.createElement("button");
                        button.type = "button"; button.dataset.keybind = key; button.textContent = displayKey(savedBinds[key] || keyDefaults[key]);
                        button.onclick = () => {
                            button.textContent = "Press a key…";
                            button.dataset.listening = "true";
                            button.focus();
                        };
                        button.onblur = () => {
                            delete button.dataset.listening;
                            button.textContent = displayKey(savedBinds[key] || keyDefaults[key]);
                        };
                        button.onkeydown = event => {
                            if (!button.dataset.listening || event.key === "Tab") return;
                            event.preventDefault();
                            event.stopPropagation();
                            delete button.dataset.listening;
                            if (event.key === "Escape") return void (button.textContent = displayKey(savedBinds[key] || keyDefaults[key]));
                            const code = event.which || event.keyCode;
                            if (!code || code === 192) return;
                            savedBinds[key] = code;
                            localStorage.setItem("woomyKeybinds", JSON.stringify(savedBinds));
                            if (window.WoomyKeybinds) window.WoomyKeybinds.set(key, code);
                            button.textContent = displayKey(code);
                        };
                        row.textContent = `${keyLabels[key]}: `; row.appendChild(button); keyPanel.appendChild(row);
                    }
                    const resetBinds = document.createElement("button");
                    resetBinds.type = "button"; resetBinds.textContent = "Restore Default Keybinds";
                    resetBinds.onclick = () => {
                        localStorage.removeItem("woomyKeybinds");
                        for (const [key, value] of Object.entries(keyDefaults)) {
                            delete savedBinds[key];
                            if (window.WoomyKeybinds) window.WoomyKeybinds.set(key, value);
                        }
                        keyPanel.querySelectorAll("button[data-keybind]").forEach(button => button.textContent = displayKey(keyDefaults[button.dataset.keybind]));
                    };
                    keyPanel.appendChild(resetBinds);
                    themePanel.insertAdjacentHTML("beforeend", `<hr><p><b>Custom palette</b> — changes are saved locally and layer over the selected built-in theme.</p><div id="woomyColorEditor"></div><button type="button" id="woomyResetColors">Reset custom colors</button>`);
                    const colorEditor = themePanel.querySelector("#woomyColorEditor");
                    const palette = window.WoomyThemeEditor ? window.WoomyThemeEditor.palette() : {};
                    for (const colorName of ["blue", "red", "green", "yellow", "black", "white", "grey", "dgrey", "lgrey", "vlgrey", "guiwhite", "guiblack", "teal", "orange", "purple", "pink", "gold"]) {
                        if (!/^#[0-9a-f]{6}$/i.test(palette[colorName] || "")) continue;
                        const label = document.createElement("label"); label.textContent = `${colorName}: `;
                        const input = document.createElement("input"); input.type = "color"; input.value = palette[colorName];
                        input.oninput = () => window.WoomyThemeEditor && window.WoomyThemeEditor.setColor(colorName, input.value);
                        label.appendChild(input); colorEditor.appendChild(label); colorEditor.appendChild(document.createElement("br"));
                    }
                    themePanel.querySelector("#woomyResetColors").onclick = () => {
                        if (!window.WoomyThemeEditor) return;
                        window.WoomyThemeEditor.resetColors();
                        const restored = window.WoomyThemeEditor.palette();
                        colorEditor.querySelectorAll("input[type=color]").forEach(input => {
                            const name = input.parentNode.firstChild.textContent.replace(": ", "");
                            if (restored[name]) input.value = restored[name];
                        });
                    };
                    showTab("game");
                    const toggle = document.createElement("button");
                    toggle.id = "settings-button";
                    toggle.setAttribute("aria-label", "Settings");
                    toggle.title = "Settings";
                    toggle.setAttribute("aria-haspopup", "dialog");
                    document.body.appendChild(toggle);
                    toggle.onclick = () => {
                        adminHolder.style.display = "none";
                        adminEnterSpawnArmed = false;
                        dialog.showModal();
                    };
                    dialog.querySelector("header button").onclick = () => dialog.close();
                    dialog.addEventListener("close", () => {
                        if (document.getElementById("mainMenu").style.display === "none") document.getElementById("gameCanvas").focus();
                    });
                    dialog.addEventListener("keydown", event => event.stopPropagation());
                    let adminHolder = document.createElement("div");
                    document.body.appendChild(adminHolder);
                    adminHolder.id = "adminMenu";
                    adminHolder.style.display = "none";
                    adminHolder.innerHTML = '<header><h2>Test panel</h2><button type="button" aria-label="Close test panel">×</button></header>';
                    adminHolder.innerHTML += `<div class="test-panel-section"><p class="test-panel-title">Testing Actions</p><p class="test-panel-note">Edits apply to your current tank. Score changes are capped at 100,000,000 server-side.</p><label>Score Delta (+/-): </label><input id="Woomy_AdminScoreDelta" tabindex="-1" type="number" step="1" min="-100000000" max="100000000" value="1000"></br><button id="Woomy_AdminApplyScoreDelta">Apply Score Delta</button></br><label>Set Score: </label><input id="Woomy_AdminSetScore" tabindex="-1" type="number" step="1" min="0" max="100000000" value="0"></br><button id="Woomy_AdminApplySetScore">Set Score</button></br><p class="test-panel-note">Skill points are separate from score. Use these to test builds quickly.</p><label>Skill Point Delta (+/-): </label><input id="Woomy_AdminPointsDelta" tabindex="-1" type="number" step="1" value="1"></br><button id="Woomy_AdminApplyPointsDelta">Apply Skill Delta</button></br><label>Set Skill Points: </label><input id="Woomy_AdminSetPoints" tabindex="-1" type="number" step="1" value="0"></br><button id="Woomy_AdminApplySetPoints">Set Skill Points</button></br></div>`;
                    const adminBossOptionGroups = [{
                        label: null,
                        options: [{ value: 0, label: "Random" }]
                    }, {
                        label: "Vanilla Bosses",
                        options: [
                            { value: 1, label: "EK-1 (Egg)" },
                            { value: 2, label: "Summoner (Square)" },
                            { value: 3, label: "Defender (Triangle)" },
                            { value: 4, label: "Leviathan (Pentagon)" },
                            { value: 5, label: "Snowflake (Snowball)" }
                        ]
                    }, {
                        label: "Elite Crashers",
                        options: [
                            { value: 6, label: "Elite Destroyer" },
                            { value: 7, label: "Elite Gunner" },
                            { value: 8, label: "Elite Sprayer" },
                            { value: 9, label: "Elite Twin" },
                            { value: 10, label: "Elite Machine" },
                            { value: 11, label: "Elite Trapper" },
                            { value: 12, label: "Elite Borer" },
                            { value: 13, label: "Elite Sniper" },
                            { value: 14, label: "Elite Basic" },
                            { value: 15, label: "Elite Inferno" },
                            { value: 16, label: "Elite Rifle" }
                        ]
                    }, {
                        label: "Fallen Bosses",
                        options: [
                            { value: 33, label: "Fallen Booster" },
                            { value: 34, label: "Fallen Overlord" },
                            { value: 35, label: "Fallen Piston" },
                            { value: 36, label: "Fallen Auto Tank" },
                            { value: 58, label: "Fallen Cavalcade" },
                            { value: 59, label: "Fallen Fighter" }
                        ]
                    }, {
                        label: "Egg Queen Bosses",
                        options: [
                            { value: 37, label: "Egg Queen Tier 1" },
                            { value: 38, label: "Egg Queen Tier 2" },
                            { value: 39, label: "Egg Queen Tier 3" }
                        ]
                    }, {
                        label: "AWP Bosses",
                        options: [
                            { value: 40, label: "AWP-1" },
                            { value: 41, label: "AWP-14" },
                            { value: 42, label: "AWP-SIN16" },
                            { value: 43, label: "AWP-TAN54" },
                            { value: 44, label: "AWP-LOG24" },
                            { value: 45, label: "AWP-69" },
                            { value: 46, label: "AWP-COS39" },
                            { value: 47, label: "AWP-Ice" },
                            { value: 48, label: "AWP-24" },
                            { value: 49, label: "AWP-Ring" },
                            { value: 50, label: "AWP-COS5" },
                            { value: 51, label: "AWP-PS" },
                            { value: 52, label: "AWP-11" },
                            { value: 53, label: "AWP-8" },
                            { value: 54, label: "AWP-21" },
                            { value: 55, label: "AWP-28" }
                        ]
                    }, {
                        label: "Reanimated Bosses",
                        options: [
                            { value: 60, label: "Reanim Farmer" },
                            { value: 61, label: "Reanim Hepta Trap" },
                            { value: 62, label: "Reanim Uzi" }
                        ]
                    }, {
                        label: "Army Sentry Bosses",
                        options: [
                            { value: 72, label: "Army Sentry Swarm" },
                            { value: 73, label: "Army Sentry Gun" },
                            { value: 74, label: "Army Sentry Trap" },
                            { value: 75, label: "Army Sentry Ranger" }
                        ]
                    }, {
                        label: "Dominators",
                        options: [
                            { value: 90, label: "Destroyer Dominator" },
                            { value: 91, label: "Gunner Dominator" },
                            { value: 92, label: "Trapper Dominator" },
                            { value: 93, label: "Drone Dominator" },
                            { value: 94, label: "Auto-Dominator" },
                            { value: 95, label: "Steamroller Dominator" },
                            { value: 96, label: "Crockett Dominator" }
                        ]
                    }, {
                        label: "Other Bosses",
                        options: [
                            { value: 17, label: "Guardian" },
                            { value: 18, label: "Palisade" },
                            { value: 19, label: "Skim Boss" },
                            { value: 20, label: "Octogeddon" },
                            { value: 21, label: "Hexadecagor" },
                            { value: 22, label: "Blitzkrieg" },
                            { value: 23, label: "Demolisher" },
                            { value: 24, label: "Cutter" },
                            { value: 25, label: "Pulsar" },
                            { value: 26, label: "Collider" },
                            { value: 27, label: "Deltrablade" },
                            { value: 28, label: "Magnetar" },
                            { value: 29, label: "XYV" },
                            { value: 30, label: "Constellation" },
                            { value: 31, label: "Bow" },
                            { value: 32, label: "Green Guardian" },
                            { value: 56, label: "RK-1" },
                            { value: 57, label: "Hexaship" },
                            { value: 63, label: "Ult Multitool" },
                            { value: 64, label: "Nailer" },
                            { value: 65, label: "Gravibus" },
                            { value: 66, label: "Comet" },
                            { value: 67, label: "Brown Comet" },
                            { value: 68, label: "Orangicus" },
                            { value: 69, label: "Atrium" },
                            { value: 70, label: "Constructionist" },
                            { value: 71, label: "Dropship" },
                            { value: 76, label: "Derogator" },
                            { value: 77, label: "Octagron" },
                            { value: 78, label: "Ultimate" },
                            { value: 79, label: "Alpha Sentry" },
                            { value: 80, label: "Asteroid" },
                            { value: 81, label: "Trape Fighter" },
                            { value: 82, label: "Vis Ultima" },
                            { value: 83, label: "Gunship" },
                            { value: 84, label: "Messenger" },
                            { value: 85, label: "Aquamarine" },
                            { value: 86, label: "Kiosk" },
                            { value: 87, label: "Vanguard" },
                            { value: 88, label: "Conquistador" },
                            { value: 89, label: "Sassafras" }
                        ]
                    }];
                    const bossSelectOptionsHtml = adminBossOptionGroups.map(group => {
                        const optionsHtml = group.options.map(option => `<option value="${option.value}">${option.label}</option>`).join("");
                        return group.label ? `<optgroup label="${group.label}">${optionsHtml}</optgroup>` : optionsHtml;
                    }).join("");
                    const prettifyShapeKey = key => (key || "")
                        .replace(/_/g, " ")
                        .replace(/([a-z])([A-Z])/g, "$1 $2")
                        .replace(/\s+/g, " ")
                        .trim()
                        .replace(/\b\w/g, c => c.toUpperCase());
                    const shapeTypeCache = new WeakMap();
                    const resolveShapeType = (def, stack = new Set()) => {
                        if (!def || typeof def !== "object") return null;
                        if (shapeTypeCache.has(def)) return shapeTypeCache.get(def);
                        if (stack.has(def)) return null;
                        stack.add(def);
                        let resolved = null;
                        if ("string" === typeof def.TYPE) {
                            let directType = def.TYPE.toLowerCase();
                            if ("food" === directType || "crasher" === directType) resolved = directType;
                        }
                        if (!resolved && Array.isArray(def.PARENT)) {
                            for (let parent of def.PARENT) {
                                let parentType = resolveShapeType(parent, stack);
                                if (parentType) {
                                    resolved = parentType;
                                    break;
                                }
                            }
                        }
                        stack.delete(def);
                        shapeTypeCache.set(def, resolved);
                        return resolved;
                    };
                    const getShapeCategory = (key, def, resolvedType, label) => {
                        let loweredKey = (key || "").toLowerCase();
                        let loweredLabel = (label || "").toLowerCase();
                        if ("crasher" === resolvedType) {
                            if (loweredKey.startsWith("fallen") || loweredLabel.startsWith("fallen")) return "Crashers - Fallen";
                            if (loweredKey.includes("kamikaze") || loweredLabel.includes("kamikaze")) return "Crashers - Kamikaze";
                            return "Crashers - Other";
                        }
                        if (loweredKey.includes("nest") || loweredLabel.includes("nest")) return "Food - Nest";
                        if (loweredKey.includes("snow") || loweredLabel.includes("snow")) return "Food - Snow";
                        let shape = Number(def && def.SHAPE);
                        if (Number.isFinite(shape)) {
                            if (0 === shape) return "Food - Eggs";
                            if (3 === shape) return "Food - Triangles";
                            if (4 === shape) return "Food - Squares";
                            if (5 === shape) return "Food - Pentagons";
                            if (6 === shape) return "Food - Hexagons";
                            if (7 === shape) return "Food - Heptagons";
                            if (8 === shape) return "Food - Octagons";
                            if (shape > 0) return "Food - Other Polygons";
                        }
                        return "Food - Other";
                    };
                    const buildShapeGroups = () => {
                        let defs = window.defExport || {};
                        let rows = [];
                        for (let key of Object.keys(defs)) {
                            let def = defs[key];
                            let resolvedType = resolveShapeType(def);
                            if (!resolvedType) continue;
                            let label = ("string" === typeof def.LABEL && def.LABEL.trim()) ? def.LABEL.trim() : prettifyShapeKey(key);
                            rows.push({
                                key,
                                label,
                                category: getShapeCategory(key, def, resolvedType, label),
                            });
                        }
                        let labelCount = new Map();
                        for (let row of rows) labelCount.set(row.label, (labelCount.get(row.label) || 0) + 1);
                        for (let row of rows) row.display = (labelCount.get(row.label) > 1) ? `${row.label} (${row.key})` : row.label;
                        rows.sort((a, b) => a.category.localeCompare(b.category) || a.display.localeCompare(b.display));
                        let groups = new Map();
                        for (let row of rows) {
                            if (!groups.has(row.category)) groups.set(row.category, []);
                            groups.get(row.category).push({ value: row.key, label: row.display });
                        }
                        let orderedCategories = [
                            "Food - Eggs",
                            "Food - Squares",
                            "Food - Triangles",
                            "Food - Pentagons",
                            "Food - Hexagons",
                            "Food - Heptagons",
                            "Food - Octagons",
                            "Food - Nest",
                            "Food - Snow",
                            "Food - Other Polygons",
                            "Food - Other",
                            "Crashers - Fallen",
                            "Crashers - Kamikaze",
                            "Crashers - Other",
                        ];
                        let ordered = [];
                        for (let name of orderedCategories) {
                            if (groups.has(name)) ordered.push({ label: name, options: groups.get(name) });
                            groups.delete(name);
                        }
                        for (let [name, options] of groups.entries()) ordered.push({ label: name, options });
                        return ordered;
                    };
                    const adminShapeOptionGroups = buildShapeGroups();
                    const shapeSelectOptionsHtml = adminShapeOptionGroups.length
                        ? adminShapeOptionGroups.map(group => {
                            let optionsHtml = group.options.map(option => `<option value="${option.value}">${option.label}</option>`).join("");
                            return `<optgroup label="${group.label}">${optionsHtml}</optgroup>`;
                        }).join("")
                        : `<option value="egg">Egg</option>`;
                    adminHolder.innerHTML += `<div class="test-panel-section"><p class="test-panel-title">World Edit</p><p class="test-panel-note">Adjusts map population limits. Lowering values will remove extras immediately; increasing values allows more to spawn over time. Bots are capped at 50; polygons and obstacles are capped server-side.</p><label>Boss Type: </label><select id="Woomy_AdminBossType" tabindex="-1">${bossSelectOptionsHtml}</select></br><button id="Woomy_AdminSpawnBoss">Spawn Selected Boss</button></br><label>Shape Type: </label><select id="Woomy_AdminShapeType" tabindex="-1">${shapeSelectOptionsHtml}</select></br><button id="Woomy_AdminSpawnShape">Spawn Selected Shape</button></br><label>Bot Delta (+/-): </label><input id="Woomy_AdminBotsDelta" tabindex="-1" type="number" step="1" min="-50" max="50" value="1"></br><button id="Woomy_AdminApplyBotsDelta">Apply Bot Delta</button></br><label>Set Bots: </label><input id="Woomy_AdminSetBots" tabindex="-1" type="number" step="1" min="0" max="50" value="0"></br><button id="Woomy_AdminApplySetBots">Set Bots</button></br><label>Polygon Delta (+/-): </label><input id="Woomy_AdminPolysDelta" tabindex="-1" type="number" step="1" min="-2000" max="2000" value="10"></br><button id="Woomy_AdminApplyPolysDelta">Apply Polygon Delta</button></br><label>Set Polygons: </label><input id="Woomy_AdminSetPolys" tabindex="-1" type="number" step="1" min="0" max="2000" value="0"></br><button id="Woomy_AdminApplySetPolys">Set Polygons</button></br><label>Reduce Obstacles: </label><input id="Woomy_AdminSetObstacles" tabindex="-1" type="number" step="1" min="0" max="2000" value="0"></br><button id="Woomy_AdminApplySetObstacles">Set Obstacles</button></div>`;
                    adminHolder.innerHTML += `<div class="test-panel-section"><p class="test-panel-title">Developer Token Keybinds</p><p class="test-panel-note">Hold \` with developer commands. O, U, and V are standalone.</p><ul class="test-panel-shortcuts"><li>\` + / - Switch to Developer tank</li><li>\` + F - Summon square; hold to spawn more</li><li>\` + K - Kill entity under cursor</li><li>\` + B - Change tank color</li><li>\` + T - Copy team/color from entity under cursor</li><li>\` + Y - Cycle team for entity under cursor</li><li>\` + V - Maze wall tool</li><li>\` + X - Passive mode toggle</li><li>\` + J - Stealth mode toggle</li><li>\` + I - Godmode toggle</li><li>\` + P - Change to Basic; also resets score</li><li>O - Self-destruct</li><li>\` + Q - Teleport to cursor</li><li>\` + Z - Pick up or drop nearby entities</li><li>\` + . / \` + , - Add / remove 100,000 score under cursor</li><li>\` + H - Fully heal entity under cursor</li><li>\` + S + R - Reset all skill stats (Developer)</li><li>\` + S + M - Max all skill stats (Developer/Beta Tester)</li><li>\` + + - Increase FoV; \` + - - Decrease FoV</li><li>U - Cycle special tank tiers</li><li>V - Reverse tank</li></ul></div>`;
                    let adminToggle = document.createElement("button");
                    adminToggle.setAttribute("aria-label", "Test panel");
                    adminToggle.title = "Test panel";
                    adminToggle.id = "admin-button";
                    document.body.appendChild(adminToggle);
                    // Test Panel should only be visible to Beta Tester or Developer tokens.
                    adminToggle.style.display = "none";
                    let tokenLevel = 0;
                    let checkVersion = 0;
                    const getTokenLevel = () => tokenLevel;
                    const verifyPanelToken = async () => {
                        const version = ++checkVersion;
                        tokenLevel = 0;
                        updateTestPanelAccess();
                        const digest = await window.woomyTokenDigest(keyInput.value);
                        if (version !== checkVersion || !digest) return;
                        const entry = window.atlas.a.find(item => item[0] === digest);
                        tokenLevel = digest === window.atlas.b ? 3 : Number(entry?.[1]) || 0;
                        updateTestPanelAccess();
                    };
                    const hasTestPanelAccess = () => getTokenLevel() >= 1;
                    const hasDevToken = () => getTokenLevel() >= 3;
                    let adminSpawnMode = "boss";
                    let adminEnterSpawnArmed = false;
                    const updateTestPanelAccess = () => {
                        let allowed = hasTestPanelAccess();
                        adminToggle.style.display = allowed ? "block" : "none";
                        if (!allowed) {
                            // Force-close the panel if access is removed/invalidated.
                            adminHolder.style.display = "none";
                            adminEnterSpawnArmed = false;
                        }
                    };
                    updateTestPanelAccess();
                    // Expose helpers so other parts of the client (keybinds, etc.) can check token level safely.
                    window.__woomyGetTokenLevel = getTokenLevel;
                    window.__woomyHasTestPanelAccess = hasTestPanelAccess;
                    window.__woomyHasDevToken = hasDevToken;
                    window.__woomyUpdateTestPanelAccess = updateTestPanelAccess;
                    let keyInput = document.getElementById("playerKeyInput");
                    if (keyInput) {
                        keyInput.addEventListener("input", verifyPanelToken);
                        keyInput.addEventListener("change", verifyPanelToken);
                        if (keyInput.value) verifyPanelToken();
                    }

                    adminToggle.onclick = () => {
                        if (!hasTestPanelAccess()) return;
                        const open = adminHolder.style.display === "none";
                        adminHolder.style.display = open ? "block" : "none";
                        if (!open) adminEnterSpawnArmed = false;
                        };
                        adminHolder.querySelector("header button").onclick = () => adminToggle.click();
                    const sendAdminPacket = (op, value) => {
                        let sock = null;
                        if (window.module && window.module.exports && window.module.exports.socket) sock = window.module.exports.socket;
                        else if (window.canvas && window.canvas.socket) sock = window.canvas.socket;
                        if (!sock || !sock.talk) return;
                        let payload = ("spawn_shape" === op) ? String(value || "") : (Number(value) || 0);
                        sock.talk("A", op, payload);
                    };
                    const adminBossSelect = document.getElementById("Woomy_AdminBossType");
                    const adminShapeSelect = document.getElementById("Woomy_AdminShapeType");
                    const adminSpawnBossButton = document.getElementById("Woomy_AdminSpawnBoss");
                    const adminSpawnShapeButton = document.getElementById("Woomy_AdminSpawnShape");
                    const setAdminSpawnMode = mode => {
                        adminSpawnMode = mode;
                        adminEnterSpawnArmed = true;
                    };
                    const spawnSelectedBoss = () => sendAdminPacket("spawn_boss", adminBossSelect ? adminBossSelect.value : 0);
                    const spawnSelectedShape = () => sendAdminPacket("spawn_shape", adminShapeSelect ? adminShapeSelect.value : "");
                    if (adminBossSelect) {
                        adminBossSelect.addEventListener("change", () => setAdminSpawnMode("boss"));
                        adminBossSelect.addEventListener("focus", () => setAdminSpawnMode("boss"));
                    }
                    if (adminShapeSelect) {
                        adminShapeSelect.addEventListener("change", () => setAdminSpawnMode("shape"));
                        adminShapeSelect.addEventListener("focus", () => setAdminSpawnMode("shape"));
                    }
                    document.getElementById("Woomy_AdminApplyScoreDelta").onclick = () => sendAdminPacket("score_delta", document.getElementById("Woomy_AdminScoreDelta").value);
                    document.getElementById("Woomy_AdminApplySetScore").onclick = () => sendAdminPacket("score_set", document.getElementById("Woomy_AdminSetScore").value);
                    document.getElementById("Woomy_AdminApplyPointsDelta").onclick = () => sendAdminPacket("points_delta", document.getElementById("Woomy_AdminPointsDelta").value);
                    document.getElementById("Woomy_AdminApplySetPoints").onclick = () => sendAdminPacket("points_set", document.getElementById("Woomy_AdminSetPoints").value);
                    adminSpawnBossButton.onclick = () => {
                        setAdminSpawnMode("boss");
                        spawnSelectedBoss();
                    };
                    adminSpawnShapeButton.onclick = () => {
                        setAdminSpawnMode("shape");
                        spawnSelectedShape();
                    };
                    document.getElementById("Woomy_AdminApplyBotsDelta").onclick = () => sendAdminPacket("bots_delta", document.getElementById("Woomy_AdminBotsDelta").value);
                    document.getElementById("Woomy_AdminApplySetBots").onclick = () => sendAdminPacket("bots_set", document.getElementById("Woomy_AdminSetBots").value);
                    document.getElementById("Woomy_AdminApplyPolysDelta").onclick = () => sendAdminPacket("polygons_delta", document.getElementById("Woomy_AdminPolysDelta").value);
                    document.getElementById("Woomy_AdminApplySetPolys").onclick = () => sendAdminPacket("polygons_set", document.getElementById("Woomy_AdminSetPolys").value);
                    document.getElementById("Woomy_AdminApplySetObstacles").onclick = () => sendAdminPacket("obstacles_set", document.getElementById("Woomy_AdminSetObstacles").value);
                    document.addEventListener("keydown", event => {
                        // Let repeated keydown events spawn while a permitted user holds Enter.
                        if ("Enter" !== event.key) return;
                        if (!hasTestPanelAccess() || !adminEnterSpawnArmed) return;
                        let target = event.target;
                        let tag = target && target.tagName ? target.tagName.toUpperCase() : "";
                        if ("INPUT" === tag || "TEXTAREA" === tag || (target && target.isContentEditable)) return;
                        if ("SELECT" === tag && target !== adminBossSelect && target !== adminShapeSelect) return;
                        event.preventDefault();
                        ("shape" === adminSpawnMode ? spawnSelectedShape : spawnSelectedBoss)();
                    });
                    const bindAdminEnter = (inputId, clickId) => {
                        let input = document.getElementById(inputId);
                        let btn = document.getElementById(clickId);
                        if (!input || !btn) return;
                        input.addEventListener("keydown", event => {
                            if ("Enter" === event.key) btn.click();
                        });
                    };
                    bindAdminEnter("Woomy_AdminScoreDelta", "Woomy_AdminApplyScoreDelta");
                    bindAdminEnter("Woomy_AdminSetScore", "Woomy_AdminApplySetScore");
                    bindAdminEnter("Woomy_AdminPointsDelta", "Woomy_AdminApplyPointsDelta");
                    bindAdminEnter("Woomy_AdminSetPoints", "Woomy_AdminApplySetPoints");
                    bindAdminEnter("Woomy_AdminBotsDelta", "Woomy_AdminApplyBotsDelta");
                    bindAdminEnter("Woomy_AdminSetBots", "Woomy_AdminApplySetBots");
                    bindAdminEnter("Woomy_AdminPolysDelta", "Woomy_AdminApplyPolysDelta");
                    bindAdminEnter("Woomy_AdminSetPolys", "Woomy_AdminApplySetPolys");
                    bindAdminEnter("Woomy_AdminSetObstacles", "Woomy_AdminApplySetObstacles");
                    let saveButton = document.getElementById("saveOptions");
                    let resetButton = document.getElementById("resetOptions");
                    let exportButton = document.getElementById("exportOptions");
                    let inportButton = document.getElementById("importOptions");
                    let resultField = document.getElementById("optionsResult");
                    let respond = (text, value = false) => {
                        document.getElementById("optionsResult").value = value ? text : "";
                        document.getElementById("optionsResult").placeholder = value ? "..." : text;
                    }
                    inportButton.onclick = () => {
                        let input = resultField.value;
                        if (!input.trim()) return respond("Paste settings here first");
                        switch (input) {
                            case "Pixel Mode":
                                respond("Pixel Mode has been added.");
                                let op = document.createElement("option");
                                op.value = op.innerHTML = "PixelMode (8%)"
                                document.getElementById("Woomy_resolutionScale").appendChild(op);
                                break;
                            default: {
                                try {
                                    input = JSON.parse(input);
                                    if (!input || Array.isArray(input) || typeof input !== "object") throw ("Not an object");
                                    for (let _ in window.Woomy) {
                                        let setting = window.Woomy[_];
                                        if (input[setting.name] == null) continue;
                                        let element = document.getElementById(`Woomy_${setting.key}`);
                                        let value = input[setting.name];
                                        if (element.type === "checkbox") element.checked = value;
                                        else element.value = value;
                                        setting.set(element.type === "checkbox" ? element.checked : element.value);
                                    }
                                    if (input.__woomyKeybinds && typeof input.__woomyKeybinds === "object") {
                                        const importedBinds = {};
                                        for (const [key, value] of Object.entries(keyDefaults)) {
                                            delete savedBinds[key];
                                            if (window.WoomyKeybinds) window.WoomyKeybinds.set(key, value);
                                            const button = keyPanel.querySelector(`button[data-keybind="${key}"]`);
                                            if (button) button.textContent = displayKey(value);
                                        }
                                        for (const [key, value] of Object.entries(input.__woomyKeybinds)) {
                                            if (Object.prototype.hasOwnProperty.call(keyDefaults, key) && Number.isInteger(value)) {
                                                importedBinds[key] = value;
                                                savedBinds[key] = value;
                                                if (window.WoomyKeybinds) window.WoomyKeybinds.set(key, value);
                                                const button = keyPanel.querySelector(`button[data-keybind="${key}"]`);
                                                if (button) button.textContent = displayKey(value);
                                            }
                                        }
                                        localStorage.setItem("woomyKeybinds", JSON.stringify(importedBinds));
                                    }
                                    if (input.__woomyThemeColors && typeof input.__woomyThemeColors === "object" && window.WoomyThemeEditor) {
                                        window.WoomyThemeEditor.resetColors();
                                        for (const [name, value] of Object.entries(input.__woomyThemeColors)) window.WoomyThemeEditor.setColor(name, value);
                                        const palette = window.WoomyThemeEditor.palette();
                                        colorEditor.querySelectorAll("input[type=color]").forEach(control => {
                                            const name = control.parentNode.firstChild.textContent.replace(": ", "");
                                            if (palette[name]) control.value = palette[name];
                                        });
                                    }
                                    console.log("Settings " + resultField.value + " imported.")
                                    respond("Options have been successfully imported");
                                } catch (error) {
                                    respond("Failed to parse the provided options");
                                    console.warn('Failed to load "' + input + '" because ' + `${error}`);
                                };
                            }
                        };
                    };
                    exportButton.onclick = () => {
                        let out = {};
                        for (let key of Object.keys(window.Woomy)) out[key] = window.Woomy[key].value;
                        try { out.__woomyKeybinds = JSON.parse(localStorage.getItem("woomyKeybinds") || "{}"); } catch (error) { out.__woomyKeybinds = {}; }
                        try { out.__woomyThemeColors = JSON.parse(localStorage.getItem("woomyThemeColors") || "{}"); } catch (error) { out.__woomyThemeColors = {}; }
                        navigator.clipboard?.writeText(JSON.stringify(out)).catch(() => resultField.select());
                        console.log("Exported settings.");
                        respond(JSON.stringify(out), true);
                    }
                    saveButton.onclick = () => {
                        for (let _ in window.Woomy) {
                            let setting = window.Woomy[_];
                            let option = document.getElementById(`Woomy_${setting.key}`);
                            let value = option.value;
                            if (option.type === "checkbox") value = option.checked;
                            setting.set(value);
                        }
                        console.log("Saved settings.");
                        respond("Your options have been saved")
                    };
                    resultField.addEventListener("keydown", event => {
                        if (event.key == "Enter") inportButton.click();
                    })
                    resetButton.onclick = () => window.resetOptions(false);
                    if (!localStorage.hasLoadedBefore) {
                        console.log("First time, loading default settings...")
                        window.resetOptions(true);
                    };
                }
            })();
