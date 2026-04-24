"auto.waitFor()";
console.show();

const PKG = "com.zhiliaoapp.musically";
const CONFIG = {
    loops: 300,
    minWatchMs: 6000,
    maxWatchMs: 18000,
    replayChance: 0.20,
    instantSkipChance: 0.12,
    likeChance: 0.22,
    favChance: 0.10,
    commentChance: 0.20,
    searchChance: 1,
    // searchChance: 0.084,
    subChance: 0.05,
    profileChance: 0.45,
    minScrolls: 1,
    maxScrolls: 10,
    randomOpenChance: 0.12,
    returnToFeed: true,
    maxSameSignature: 3,
    stuckCheckDelayMs: 1500,
    maxForceAttempts: 4,
    storiesGuardEnabled: true,
    storiesCheckEveryLoop: true,
    searchWords: ["funny cats", "travel vlog", "street food", "football skills", "tech review", "gaming highlights"],
    comments: ["Nice 🔥", "Awesome!", "So good 👏", "Love this 👍", "Great video!"]
};

let STATE = { prevSig: "", sameSigCount: 0 };

function logi(m) { console.log("[" + new Date().toLocaleTimeString() + "] " + m); }
function randInt(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
function chance(p) { return Math.random() < p; }

function clickCenter(o) {
    if (!o) return false;
    let b = o.bounds();
    return click(b.centerX(), b.centerY());
}

function tapObj(o) {
    if (!o) return false;
    try { if (o.clickable() && o.click()) return true; } catch (e) {}
    let b = o.bounds();
    return click(b.centerX(), b.centerY());
}

function ensureTikTokFront() {
    logi("🚀 Проверка текущего приложения");
    if (currentPackage() !== PKG) {
        logi("🚀 Запуск TikTok");
        app.launchPackage(PKG);
        sleep(4500);
    }
}

function isRealVideoFeed() {
    let hasFeedVideoLayer =
        id("com.zhiliaoapp.musically:id/xf4").exists()
        || id("com.zhiliaoapp.musically:id/long_press_layout").exists()
        || id("com.zhiliaoapp.musically:id/r05").exists();

    let hasProfileGrid =
        id("com.zhiliaoapp.musically:id/h6w").exists()
        || desc("Videos").exists()
        || desc("Liked videos").exists();

    return hasFeedVideoLayer && !hasProfileGrid;
}

function isFeedPage() {
    return isRealVideoFeed();
}

function isInFeed() {
    return isRealVideoFeed();
}

function isInSearchPage() {
    logi("🔍 Проверка, находится ли пользователь на странице поиска");
    return id("com.zhiliaoapp.musically:id/gry").exists()
        || id("com.zhiliaoapp.musically:id/yzn").exists()
        || id("com.zhiliaoapp.musically:id/bb6").exists();
}

function isProfilePage() {
    // По XML профиль хорошо ловится по вкладкам Videos/Liked videos + GridView
    let byTabs = desc("Videos").exists() || desc("Liked videos").exists();
    let byGrid = id("com.zhiliaoapp.musically:id/h6w").exists();
    let byStats = textMatches(/Following|Followers|Likes|Edit profile|Подписки|Подписчики|Лайки/i).exists();
    return (byTabs || byGrid || byStats) && !isFeedPage() && !isInSearchPage();
}

function isStoriesPage() {
    let hasTopStoryPane = id("com.zhiliaoapp.musically:id/rhh").exists();
    let hasBottomStoryPane = id("com.zhiliaoapp.musically:id/rhr").exists();
    let hasStoryInput = id("com.zhiliaoapp.musically:id/k4t").exists()
        || className("android.widget.EditText").textMatches(/.*/).exists();
    let hasSend = desc("Send").exists() || descContains("Send").exists();
    let hasEmojiBtn = id("com.zhiliaoapp.musically:id/jl4").exists() || descContains("emoji").exists();

    let score = 0;
    if (hasTopStoryPane) score++;
    if (hasBottomStoryPane) score++;
    if (hasStoryInput) score++;
    if (hasSend) score++;
    if (hasEmojiBtn) score++;

    let result = score >= 3 && !isFeedPage() && !isInSearchPage();
    if (result) {
        logi("🛡️ Обнаружен Stories-экран (score=" + score + ")");
    }
    return result;
}

function escapeFromStories(maxTry) {
    maxTry = maxTry || 6;
    if (!isStoriesPage()) return true;

    logi("🚨 Переход в Stories обнаружен, запускаю аварийный выход...");
    for (let i = 1; i <= maxTry; i++) {
        back();
        sleep(450);

        if (!isStoriesPage() && isFeedPage()) {
            logi("✅ Выход из Stories выполнен (через back)");
            return true;
        }

        back();
        sleep(700);

        if (!isStoriesPage() && (isFeedPage() || isInFeed())) {
            logi("✅ Выход из Stories выполнен");
            return true;
        }

        let homeTab = id("com.zhiliaoapp.musically:id/myn").findOne(400)
            || desc("Home").findOne(300)
            || text("Home").findOne(300);
        if (homeTab) {
            tapObj(homeTab);
            sleep(900);
        }

        if (!isStoriesPage() && (isFeedPage() || isInFeed())) {
            logi("✅ Выход из Stories через Home");
            return true;
        }

        logi("↩️ Попытка выхода из Stories #" + i);
    }

    logi("❗ Не удалось стабильно выйти из Stories, перезапуск TikTok front");
    ensureTikTokFront();
    sleep(2000);
    return !isStoriesPage();
}

function guardStoriesIfNeeded() {
    if (!CONFIG.storiesGuardEnabled) return;
    if (isStoriesPage()) {
        escapeFromStories(7);
    }
}

function getVideoSignature() {
    let a = id("com.zhiliaoapp.musically:id/title").findOne(120);
    let d = id("com.zhiliaoapp.musically:id/desc").findOne(120);
    let m = id("com.zhiliaoapp.musically:id/nyc").findOne(120);
    return (a ? a.text() : "") + "|" + (d ? (d.text() || "").slice(0, 28) : "") + "|" + (m ? (m.text() || "").slice(0, 24) : "");
}

function swipeUpStrong() {
    let w = device.width, h = device.height;
    swipe(w * 0.22, h * 0.88, w * 0.48, h * 0.18, randInt(260, 420));
}

function nextVideoRobust() {
    guardStoriesIfNeeded();
    let before = getVideoSignature();

    for (let i = 1; i <= CONFIG.maxForceAttempts; i++) {
        // если застряли в поиске — сначала выйти
        if (isInSearchPage() || isProfilePage()) {
            hardReturnToHomeFeed();
            if (!isHomeFeedPage()) continue;
        }

        swipeUpStrong();
        sleep(CONFIG.stuckCheckDelayMs);
        guardStoriesIfNeeded();

        let after = getVideoSignature();
        if (before && after && before !== after) return true;
    }
    return false;
}

function safeBackToFeed(maxBackTimes) {
    maxBackTimes = maxBackTimes || 5;
    for (let i = 0; i < maxBackTimes; i++) {
        if (isFeedPage()) return true;
        if (isStoriesPage()) escapeFromStories(4);
        back();
        sleep(850);
    }
    // КРИТИЧНЫЙ ФИКС: fallback через Home tab + доп. критерии feed
    let homeTab = id("com.zhiliaoapp.musically:id/myn").findOne(1200)
        || desc("Home").findOne(800)
        || text("Home").findOne(800);
    if (homeTab) {
        tapObj(homeTab);
        sleep(1300);
    }
    return isFeedPage() || id("com.zhiliaoapp.musically:id/viewpager").exists();
}

function doLike() {
    guardStoriesIfNeeded();
    let btn = descContains("Like video").findOne(700) || desc("Like").findOne(500);
    if (btn) { clickCenter(btn); logi("❤️ Лайк"); sleep(300); }
}

function doFavorite() {
    guardStoriesIfNeeded();
    let fav = descContains("Favorites").findOne(700) || id("com.zhiliaoapp.musically:id/h3q").findOne(500);
    if (fav) { clickCenter(fav); logi("⭐ Избранное"); sleep(300); }
}

function typeComment(msg) {
    try {
        setText(msg);
        sleep(500);
        logi("⌨️ Комментарий введён: " + msg);
        return true;
    } catch (e) {
        logi("⚠️ setText fail: " + e);
        return false;
    }
}

function tapRedSendButton() {
    let w = device.width, h = device.height;
    back();
    sleep(350);
    logi("⌨️ Клавиатура скрыта перед отправкой");

    let sendNode = desc("Send").findOne(600) || descContains("Send").findOne(500);
    if (sendNode) {
        tapObj(sendNode);
        logi("📤 Нажата send-кнопка по desc=Send");
        sleep(700);
        if (!textMatches(/Add comment|Write a comment|comment/i).exists()) {
            logi("✅ Отправка подтверждена (input исчез)");
            return true;
        }
    }

    let taps = [
        [0.955, 0.935], [0.945, 0.930], [0.965, 0.925], [0.940, 0.920], [0.958, 0.915]
    ];
    for (let i = 0; i < taps.length; i++) {
        let x = parseInt(w * taps[i][0]);
        let y = parseInt(h * taps[i][1]);
        click(x, y);
        logi("📤 Тап по КРАСНОЙ send-кнопке #" + (i + 1) + " (" + x + "," + y + ")");
        sleep(650);

        let draft = textMatches(/Add comment|Write a comment|comment/i).exists();
        if (!draft) {
            logi("✅ Отправка подтверждена (input исчез)");
            return true;
        }
    }

    logi("❌ Не удалось нажать красную кнопку отправки");
    return false;
}

function doComment() {
    guardStoriesIfNeeded();
    logi("💬 Старт комментария");
    let c = descContains("comments").findOne(1200) || id("com.zhiliaoapp.musically:id/dz4").findOne(900);
    if (!c) { logi("⚠️ comments кнопка не найдена"); return; }

    clickCenter(c);
    sleep(1700);
    logi("✅ Открыты комментарии");

    click(device.width * 0.32, device.height * 0.93);
    sleep(700);

    let msg = CONFIG.comments[randInt(0, CONFIG.comments.length - 1)];
    if (!typeComment(msg)) { back(); sleep(700); return; }

    let sent = tapRedSendButton();
    if (sent) logi("✅ Комментарий отправлен");
    else logi("⚠️ Комментарий не отправлен");

    sleep(700);
    back();
    sleep(700);
    logi("↩️ Выход из комментариев");
}

function doSub(timeoutMs) {
    guardStoriesIfNeeded();
    timeoutMs = timeoutMs || 2000;

    let btn = id("com.zhiliaoapp.musically:id/hry").findOne(timeoutMs);
    if (btn && btn.enabled()) { clickCenter(btn); sleep(500); return true; }

    btn = descMatches(/^(Follow|Подписаться)\b.*/i).findOne(800);
    if (btn && btn.enabled()) { clickCenter(btn); sleep(500); return true; }

    btn = textMatches(/^(Follow|Подписаться)$/i).findOne(800);
    if (btn && btn.enabled()) { clickCenter(btn); sleep(500); return true; }

    btn = idMatches(/.*(follow|subscribe|hry).*/i).findOne(800);
    if (btn && btn.enabled()) { clickCenter(btn); sleep(500); return true; }

    return false;
}

function ensureTikTok() {
    if (currentPackage() !== PKG) {
        app.launchPackage(PKG);
        sleep(3500);
    }
    return currentPackage() === PKG;
}

function openSearchAndSubmit(keyword) {
    guardStoriesIfNeeded();

    let s = id("com.zhiliaoapp.musically:id/j29").findOne(2500) || desc("Search").findOne(1000);
    if (!s) return false;
    tapObj(s); sleep(1600);

    let input = id("com.zhiliaoapp.musically:id/gry").findOne(2500) || className("android.widget.EditText").findOne(1500);
    if (!input) return false;

    tapObj(input); sleep(200);
    try { input.setText(""); } catch (e) {}
    setClip(keyword); sleep(120);
    let b = input.bounds();
    longClick(b.centerX(), b.centerY()); sleep(450);
    let pasteBtn = textMatches(/Paste|Вставить|粘贴|貼上/i).findOne(1200);
    if (pasteBtn) tapObj(pasteBtn); else { try { input.setText(keyword); } catch (e2) {} }
    sleep(300);

    let go = id("com.zhiliaoapp.musically:id/yzn").findOne(1500) || text("Search").clickable(true).findOne(800);
    if (go) tapObj(go); else { try { input.performAction("search"); } catch (e3) {} }
    sleep(2500);
    return true;
}

function openRandomVideo() {
    // КРИТИЧНЫЙ ФИКС по XML: карточки результата имеют id ea3 clickable=true
    let cards = id("com.zhiliaoapp.musically:id/ea3").clickable(true).find();
    if (cards && cards.size() > 0) {
        let idx = randInt(0, cards.size() - 1);
        tapObj(cards.get(idx));
        sleep(2200);
        return true;
    }
    click(randInt(180, 1020), randInt(900, 2200));
    sleep(2200);
    return true;
}

function watchVideo() {
    let t = randInt(12000, 20000);
    for (let p = 0; p < t; p += 1200) {
        sleep(1200);
        if (isStoriesPage()) { escapeFromStories(6); break; }
    }
}

function watchVideo() {
    let t = randInt(12000, 20000);
    for (let p = 0; p < t; p += 1200) {
        sleep(1200);
        if (isStoriesPage()) {
            logi("⚠️ Stories во время просмотра");
            escapeFromStories(6);
            break;
        }
    }
}

function exitToFeedGuaranteed() {
    for (let i = 0; i < 8; i++) {
        if (isRealVideoFeed()) return true;

        if (isStoriesPage()) { escapeFromStories(5); sleep(500); continue; }

        if (isInSearchPage()) {
            let headerBack = id("com.zhiliaoapp.musically:id/bb6").findOne(700) || id("com.zhiliaoapp.musically:id/bb7").findOne(500);
            if (headerBack) tapObj(headerBack); else back();
            sleep(1000);
            continue;
        }

        if (isProfilePage()) {
            back();
            sleep(1000);
            continue;
        }

        back();
        sleep(950);
    }

    let homeTab = id("com.zhiliaoapp.musically:id/myn").findOne(1500) || desc("Home").findOne(900) || text("Home").findOne(900);
    if (homeTab) {
        tapObj(homeTab);
        sleep(1500);
    }

    // строгая проверка (без ложного "✅")
    return isRealVideoFeed();
}

function mainFlow() {
    let keyword = CONFIG.searchWords[randInt(0, CONFIG.searchWords.length - 1)];
    if (!ensureTikTok()) return false;
    if (!openSearchAndSubmit(keyword)) return false;

    openRandomVideo();
    watchVideo();

    let ok = exitToFeedGuaranteed();
    if (ok) logi("✅ Реально вернулись в видео-ленту Home");
    else logi("❌ В ленту НЕ вернулись (раньше здесь был ложный успех)");
    return ok;
}

function clickCenterNode(node) {
    if (!node) return false;
    let b = node.bounds();
    return click(b.centerX(), b.centerY());
}

function goToAuthorProfileAndBrowse(opts) {
    guardStoriesIfNeeded();
    opts = opts || {};
    let cfg = {
        openTimeout: opts.openTimeout || 3000,
        profileLoadWait: opts.profileLoadWait || 2200,
        minScrolls: opts.minScrolls || 2,
        maxScrolls: opts.maxScrolls || 5,
        randomOpenChance: (typeof opts.randomOpenChance === "number") ? opts.randomOpenChance : 0.40,
        finalOpenChance: (typeof opts.finalOpenChance === "number") ? opts.finalOpenChance : 0.55,
        watchMin: opts.watchMin || 3000,
        watchMax: opts.watchMax || 7000,
        returnToFeed: (typeof opts.returnToFeed === "boolean") ? opts.returnToFeed : true
    };

    function rnd(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
    function ch(p) { return Math.random() < p; }

    function swipeUpProfile() {
        let x1 = rnd(420, 780), y1 = rnd(2150, 2320), x2 = rnd(420, 780), y2 = rnd(900, 1250);
        swipe(x1, y1, x2, y2, rnd(280, 520));
    }

    function openAuthorFromVideo() {
        let avatar = id("com.zhiliaoapp.musically:id/zrd").findOne(cfg.openTimeout);
        if (avatar && clickCenterNode(avatar)) return true;
        let byDesc = descContains("profile").findOne(1500);
        if (byDesc && clickCenterNode(byDesc)) return true;
        let authorName = id("com.zhiliaoapp.musically:id/title").findOne(1200);
        if (authorName && clickCenterNode(authorName)) return true;
        return false;
    }

    function openRandomVideoOnProfile() {
        let cards = className("android.widget.FrameLayout").clickable(true).find();
        let picked = [];
        for (let i = 0; i < cards.size(); i++) {
            let n = cards.get(i), b = n.bounds();
            if (b.centerY() > 500 && b.centerY() < 2250 && b.width() > 180 && b.height() > 180) picked.push(n);
        }
        if (picked.length > 0) {
            let item = picked[rnd(0, picked.length - 1)];
            clickCenterNode(item);
            return true;
        }
        click(rnd(180, 1020), rnd(700, 2100));
        return true;
    }

    function backToFeedSafe() {
        for (let i = 0; i < 5; i++) {
            if (isFeedPage()) return true;
            if (isStoriesPage()) escapeFromStories(4);
            back();
            sleep(900);
        }
        let home = id("com.zhiliaoapp.musically:id/myn").findOne(800) || desc("Home").findOne(500) || text("Home").findOne(500);
        if (home) clickCenterNode(home);
        sleep(900);
        return true;
    }

    if (!openAuthorFromVideo()) {
        logi("⚠️ [profileFlow] Не найден вход в профиль автора");
        return false;
    }

    sleep(cfg.profileLoadWait);

    let loops = rnd(cfg.minScrolls, cfg.maxScrolls);
    for (let i = 0; i < loops; i++) {
        if (isStoriesPage()) escapeFromStories(5);
        swipeUpProfile();
        sleep(rnd(1200, 2200));

        if (ch(cfg.randomOpenChance)) {
            openRandomVideoOnProfile();
            sleep(rnd(cfg.watchMin, cfg.watchMax));
            if (isStoriesPage()) escapeFromStories(5);
            back();
            sleep(rnd(1200, 2200));
        }
    }

    if (ch(cfg.finalOpenChance)) {
        openRandomVideoOnProfile();
        sleep(rnd(cfg.watchMin, cfg.watchMax));
        if (isStoriesPage()) escapeFromStories(5);
        back();
        sleep(rnd(1200, 2000));
    }

    if (cfg.returnToFeed) backToFeedSafe();
    return true;
}

function forceTapHomeTab() {
    let home = id("com.zhiliaoapp.musically:id/myn").findOne(1000) || desc("Home").findOne(700) || text("Home").findOne(700);
    if (home) {
        tapObj(home);
        sleep(1400);
        return true;
    }
    return false;
}

function isHomeFeedPage() {
    let hasHomeVideo = id("com.zhiliaoapp.musically:id/long_press_layout").exists()
        || id("com.zhiliaoapp.musically:id/xf4").exists()
        || id("com.zhiliaoapp.musically:id/r05").exists();

    let inSearch = isInSearchPage();
    return hasHomeVideo && !inSearch;
}

function hardReturnToHomeFeed() {
    // 1) Если в search-results -> жмём back bb6 (из XML)
    for (let i = 0; i < 5; i++) {
        if (isHomeFeedPage()) return true;

        if (isStoriesPage()) { escapeFromStories(4); continue; }

        if (isInSearchPage()) {
            let backBtn = id("com.zhiliaoapp.musically:id/bb6").findOne(900);
            if (backBtn) {
                tapObj(backBtn);
            } else {
                back();
            }
            sleep(1100);
            continue;
        }

        if (isProfilePage()) {
            back();
            sleep(1000);
            continue;
        }

        back();
        sleep(900);
    }

    // 2) fallback: прямой переход в Home tab
    forceTapHomeTab();
    if (isHomeFeedPage()) return true;

    // 3) второй проход после Home tab
    for (let j = 0; j < 4; j++) {
        if (isHomeFeedPage()) return true;
        back();
        sleep(900);
        if (isInSearchPage()) {
            let backBtn2 = id("com.zhiliaoapp.musically:id/bb6").findOne(700);
            if (backBtn2) { tapObj(backBtn2); sleep(1000); }
        }
    }

    return isHomeFeedPage();
}

function main() {
    logi("🏁 Старт");
    ensureTikTokFront();
    sleep(2500);

    for (let i = 1; i <= CONFIG.loops; i++) {
        logi("========== ЦИКЛ #" + i + " ==========");
        try {
            guardStoriesIfNeeded();

            let sig = getVideoSignature();
            if (sig && sig === STATE.prevSig) STATE.sameSigCount++; else STATE.sameSigCount = 0;
            STATE.prevSig = sig;

            if (STATE.sameSigCount >= CONFIG.maxSameSignature) {
                nextVideoRobust();
                STATE.sameSigCount = 0;
                continue;
            }

            if (chance(CONFIG.instantSkipChance)) { nextVideoRobust(); continue; }

            sleep(randInt(CONFIG.minWatchMs, CONFIG.maxWatchMs));
            if (chance(CONFIG.replayChance)) sleep(randInt(1800, 5000));

            let actions = [
                () => { if (chance(CONFIG.likeChance)) doLike(); },
                () => { if (chance(CONFIG.favChance)) doFavorite(); },
                () => { if (chance(CONFIG.commentChance)) doComment(); },
                () => { if (chance(CONFIG.searchChance)) mainFlow(); },
                () => { if (chance(CONFIG.subChance)) doSub(); }
            ];
            actions.sort(() => Math.random() - 0.5);

            for (let fn of actions) { sleep(randInt(500, 1800)); fn(); }

            // ВАЖНО: после действий, если всё ещё в search-results, принудительно выйти
            if (isInSearchPage() || isProfilePage()) {
                hardReturnToHomeFeed();
            }

            nextVideoRobust();
        } catch (e) {
            logi("❌ Ошибка: " + e);
            back(); sleep(900);
            ensureTikTokFront();
        }
    }
    logi("✅ Скрипт завершён");
}
main();