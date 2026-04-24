"auto.waitFor()";
console.show();
// Название скрипта: TikTok + получение никнейма + загрузка видео + автопубликация (merge fix v12.0)
// Функция: FIX зависания после ввода описания (если поле не подтвердилось по хэштегам) + принудительный Post по XML-кнопке Next/Post

const TIKTOK_PKG = "com.zhiliaoapp.musically";
const API_BASE = "http://192.168.0.4:5000";
const DOWNLOAD_DIR = "/sdcard/Download/TikTokAuto/";
const DOWNLOAD_FILE = "video_for_upload.mp4";
const DOWNLOAD_PATH = DOWNLOAD_DIR + DOWNLOAD_FILE;
const HTTP_TIMEOUT = 20000;
const DEFAULT_DESCRIPTION = "#autoupload #tiktok";

let STEP = 0;
function logStep(msg) { STEP++; console.log("[" + STEP + "] " + msg); }
function inTikTok() { return currentPackage() === TIKTOK_PKG; }
function ensureTikTokForeground(tag) {
    if (!inTikTok()) {
        console.warn("[APP] Не в TikTok (" + tag + "), pkg=" + currentPackage());
        app.launch(TIKTOK_PKG);
        sleep(2500);
    }
}

function getTextFromNode(node) {
    if (!node) return "";
    let t = node.text(); if (t && t.trim()) return t.trim();
    let d = node.desc(); if (d && d.trim()) return d.trim();
    return "";
}
function safeClick(node) {
    if (!node) return false;
    try {
        if (node.clickable() && node.click()) return true;
        let p = node.parent(), deep = 0;
        while (p && deep < 8) { if (p.clickable() && p.click()) return true; p = p.parent(); deep++; }
        let b = node.bounds();
        return click(b.centerX(), b.centerY());
    } catch (e) { console.error("safeClick error: " + e); return false; }
}
function clickByCenterOf(node) { if (!node) return false; let b = node.bounds(); return click(b.centerX(), b.centerY()); }
function clickXY(x, y) { return click(parseInt(x), parseInt(y)); }

function ensureDir(dirPath) {
    try { if (!files.exists(dirPath)) files.createWithDirs(dirPath + ".keep"); return true; }
    catch (e) { console.error("ensureDir error: " + e); return false; }
}
function normalizeNickname(nick) { return nick ? String(nick).replace(/^@+/, "").trim() : ""; }

function isAddSoundShown() {
    return id("com.zhiliaoapp.musically:id/zo6").text("Add sound").exists()
        || text("Add sound").exists()
        || textMatches(/^\s*Add sound\s*$/i).exists();
}
function isMusicBarPresent() {
    return id("com.zhiliaoapp.musically:id/dh1").exists()
        || id("com.zhiliaoapp.musically:id/dgx").exists()
        || id("com.zhiliaoapp.musically:id/dh7").exists()
        || id("com.zhiliaoapp.musically:id/dgv").exists()
        || id("com.zhiliaoapp.musically:id/dgw").exists()
        || desc("Music").exists()
        || textContains("Loading").exists();
}
function isMusicRemovedNow() {
    if (isAddSoundShown()) return true;
    return !id("com.zhiliaoapp.musically:id/dh1").exists()
        && !id("com.zhiliaoapp.musically:id/dgx").exists()
        && !id("com.zhiliaoapp.musically:id/dh7").exists()
        && !id("com.zhiliaoapp.musically:id/dgv").exists()
        && !id("com.zhiliaoapp.musically:id/dgw").exists();
}
function onStep2() {
    return id("com.zhiliaoapp.musically:id/on2").exists()
        || id("com.zhiliaoapp.musically:id/clf").exists()
        || textMatches(/AutoCut/i).exists()
        || textMatches(/Loading/i).exists()
        || id("com.zhiliaoapp.musically:id/dh1").exists()
        || id("com.zhiliaoapp.musically:id/dgx").exists()
        || id("com.zhiliaoapp.musically:id/ona").exists();
}
function isPostScreenNow() {
    return id("com.zhiliaoapp.musically:id/gfw").exists()
        || id("com.zhiliaoapp.musically:id/rs6").exists()
        || textMatches(/Add description/i).exists()
        || textMatches(/Location|Drafts|Share to/i).exists()
        || textMatches(/^Post$|Опубликовать|Publish/i).exists();
}

function clearSystemPanelIfOpened() {
    if (currentPackage() === "com.android.systemui") {
        back(); sleep(700); back(); sleep(700); home(); sleep(1200);
    }
}
function ensureProfileTab() {
    let byId = id("com.zhiliaoapp.musically:id/nao").findOne(2500);
    if (byId) { safeClick(byId); sleep(2200); return true; }
    let byDesc = desc("Profile").findOne(2500);
    if (byDesc) { safeClick(byDesc); sleep(2200); return true; }
    let byText = text("Profile").findOne(2500);
    if (byText) { safeClick(byText); sleep(2200); return true; }
    return false;
}
function findNicknameOnCurrentScreen() {
    let byNickId = id("com.zhiliaoapp.musically:id/rh4").findOne(3000);
    let txt = getTextFromNode(byNickId);
    if (txt && /^@[\w.\-_]+$/.test(txt)) return txt;
    let author = id("com.zhiliaoapp.musically:id/title").findOne(2500);
    let authorTxt = getTextFromNode(author);
    if (authorTxt) return authorTxt.startsWith("@") ? authorTxt : ("@" + authorTxt);
    let byRegexText = textMatches(/^@?[\w.\-_]{2,}$/).findOne(2000);
    txt = getTextFromNode(byRegexText);
    if (txt) return txt.startsWith("@") ? txt : ("@" + txt);
    return "";
}

function getVideoByNickname(nickname) {
    let nickNoAt = normalizeNickname(nickname);
    if (!nickNoAt) return null;
    let url = API_BASE + "/video?folderName=" + encodeURIComponent(nickNoAt);
    try {
        let res = http.get(url, { timeout: HTTP_TIMEOUT });
        let bodyStr = ""; try { bodyStr = res.body ? res.body.string() : ""; } catch (_) {}
        if (res.statusCode !== 200) return null;
        let data = bodyStr ? JSON.parse(bodyStr) : {};
        data.description = (data.description || "").toString();
        return data;
    } catch (e) { console.error(e); return null; }
}
function buildCandidateUrls(videoInfo, nickname) {
    let list = [], nickNoAt = normalizeNickname(nickname);
    if (videoInfo && videoInfo.url) {
        let u = String(videoInfo.url).trim().replace(/^http:\/\/(\d+):(\d+):(\d+):(\d+)(.*)$/i, "http://$1.$2.$3.$4$5");
        if (/^https?:\/\//i.test(u)) list.push(u); else if (u.startsWith("/")) list.push(API_BASE + u); else list.push(API_BASE + "/" + u);
    }
    if (videoInfo && videoInfo.folderName && videoInfo.fileName) {
        let f = String(videoInfo.folderName).trim(), fn = String(videoInfo.fileName).trim(), f2 = normalizeNickname(f);
        list.push(API_BASE + "/uploads/" + encodeURIComponent(f) + "/" + encodeURIComponent(fn));
        list.push(API_BASE + "/uploads/" + f + "/" + fn);
        list.push(API_BASE + "/uploads/" + encodeURIComponent(f2) + "/" + encodeURIComponent(fn));
        list.push(API_BASE + "/uploads/" + f2 + "/" + fn);
        list.push(API_BASE + "/uploads/_" + f2 + "/" + encodeURIComponent(fn));
        list.push(API_BASE + "/uploads/_" + f2 + "/" + fn);
    }
    if (nickNoAt) {
        let fn = (videoInfo && videoInfo.fileName) ? String(videoInfo.fileName).trim() : DOWNLOAD_FILE;
        list.push(API_BASE + "/uploads/" + encodeURIComponent(nickNoAt) + "/" + encodeURIComponent(fn));
        list.push(API_BASE + "/uploads/" + nickNoAt + "/" + fn);
    }
    let uniq = [], m = {};
    for (let i = 0; i < list.length; i++) if (list[i] && !m[list[i]]) { m[list[i]] = 1; uniq.push(list[i]); }
    return uniq;
}
function streamDownload(url, path) {
    try {
        let conn = new java.net.URL(url).openConnection();
        conn.setConnectTimeout(20000); conn.setReadTimeout(20000); conn.connect();
        let input = conn.getInputStream(), output = new java.io.FileOutputStream(path);
        let buffer = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 4096), len = 0;
        while ((len = input.read(buffer)) !== -1) output.write(buffer, 0, len);
        output.flush(); input.close(); output.close();
        return files.exists(path);
    } catch (e) { console.error("stream error: " + e); return false; }
}
function downloadVideoToPhone(videoInfo, nickname) {
    ensureDir(DOWNLOAD_DIR);
    let urls = buildCandidateUrls(videoInfo, nickname);
    for (let i = 0; i < urls.length; i++) {
        if (streamDownload(urls[i], DOWNLOAD_PATH)) break;
        sleep(300);
    }
    if (!files.exists(DOWNLOAD_PATH)) return false;
    media.scanFile(DOWNLOAD_PATH); sleep(1200);
    return true;
}

function openCreateByPlus() {
    ensureTikTokForeground("openCreateByPlus");
    let plusById = id("com.zhiliaoapp.musically:id/naj").findOne(3000);
    if (plusById && safeClick(plusById)) { sleep(3000); return true; }
    let byDesc = descMatches(/Create|Создать/i).findOne(2500);
    if (byDesc && safeClick(byDesc)) { sleep(3000); return true; }
    click(device.width / 2, device.height - 80); sleep(3000);
    return inTikTok();
}
function openGalleryFromCreate() {
    let g = id("com.zhiliaoapp.musically:id/ckt").findOne(3500);
    if (g) safeClick(g); else clickXY(device.width * 0.81, device.height * 0.79);
    sleep(2200);
    return id("com.zhiliaoapp.musically:id/iqc").exists() || id("com.zhiliaoapp.musically:id/t8e").exists() || textMatches(/Upload/i).exists();
}
function pressNextPickerByAllWays() {
    let n = id("com.zhiliaoapp.musically:id/w3a").findOne(450)
        || id("com.zhiliaoapp.musically:id/ona").findOne(450)
        || id("com.zhiliaoapp.musically:id/ond").findOne(450)
        || textMatches(/^Next$|^Далее$/i).findOne(450);
    if (n) { safeClick(n); sleep(900); return true; }
    clickXY(888, 2484); sleep(900); return true;
}
function pickFirstVideoInGallery() {
    if (!openGalleryFromCreate()) return false;
    sleep(700);
    let pickCircle = id("com.zhiliaoapp.musically:id/k18").findOne(1200) || id("com.zhiliaoapp.musically:id/hqo").findOne(1200);
    if (pickCircle) safeClick(pickCircle); else clickXY(344, 417);
    sleep(1000);
    for (let i = 0; i < 6; i++) {
        if (onStep2() || isPostScreenNow()) return true;
        pressNextPickerByAllWays();
    }
    return onStep2() || isPostScreenNow();
}

function clickCloseButtonStrong() {
    if (isMusicRemovedNow()) return true;
    let closeWrap = id("com.zhiliaoapp.musically:id/dgv").findOne(250);
    if (closeWrap) { safeClick(closeWrap); sleep(250); if (isMusicRemovedNow()) return true; }
    let closeIcon = id("com.zhiliaoapp.musically:id/dgw").findOne(250);
    if (closeIcon) { safeClick(closeIcon); sleep(250); if (isMusicRemovedNow()) return true; }
    clickXY(844, 286); sleep(220); if (isMusicRemovedNow()) return true;
    clickXY(850, 300); sleep(220); if (isMusicRemovedNow()) return true;
    return isMusicRemovedNow();
}
function waitLoadingGone(timeoutMs) {
    let st = new Date().getTime(), seen = false;
    while (new Date().getTime() - st < timeoutMs) {
        if (isPostScreenNow()) return false;
        let loading = textContains("Loading").exists() || descContains("Loading").exists();
        if (loading) seen = true;
        if (seen && !loading) return true;
        sleep(250);
    }
    return false;
}
function waitLoadingThenCloseMusicStrict() {
    for (let i = 0; i < 12; i++) {
        ensureTikTokForeground("waitLoadingThenCloseMusicStrict");
        if (isPostScreenNow()) return false;
        if (isMusicRemovedNow()) return true;
        if (isMusicBarPresent()) {
            for (let k = 0; k < 6; k++) { if (clickCloseButtonStrong()) return true; sleep(180); }
        }
        if (textContains("Loading").exists() || descContains("Loading").exists()) break;
        sleep(200);
    }
    waitLoadingGone(10000);
    return isMusicRemovedNow() || !isMusicBarPresent();
}
function clickNextDeterministic() {
    if (isPostScreenNow()) return false;
    let btn = id("com.zhiliaoapp.musically:id/w3a").findOne(700)
        || id("com.zhiliaoapp.musically:id/ona").findOne(700)
        || id("com.zhiliaoapp.musically:id/ond").findOne(700)
        || textMatches(/^Next$|^Далее$/i).findOne(700);
    if (btn) { safeClick(btn); sleep(500); if (isPostScreenNow() || onStep2()) return true; }
    clickXY(device.width * 0.89, device.height * 0.93); sleep(700);
    return true;
}
function ensureNextAfterMusicRemoved() {
    if (isPostScreenNow()) return true;
    if (textContains("Loading").exists() || descContains("Loading").exists()) waitLoadingGone(10000);
    for (let i = 0; i < 8; i++) {
        if (isPostScreenNow()) return true;
        if (!isMusicRemovedNow() && isMusicBarPresent()) waitLoadingThenCloseMusicStrict();
        clickNextDeterministic(); sleep(350);
    }
    return isPostScreenNow();
}

// FIX: не валим сценарий, если проверка хэштегов не прошла (описание из БД может быть без #)
function setDescription(textValue) {
    logStep("Ввод описания");
    let finalText = (textValue && String(textValue).trim()) ? String(textValue).trim() : DEFAULT_DESCRIPTION;

    let descField = id("com.zhiliaoapp.musically:id/gfw").findOne(2500)
        || textMatches(/Add description/i).findOne(1800)
        || className("android.widget.EditText").findOne(1800);
    if (!descField) return false;

    safeClick(descField); sleep(300); clickByCenterOf(descField); sleep(300);

    let ok = false;
    try { ok = descField.setText(finalText); } catch (_) {}
    sleep(700);

    // новая валидация: не только по хэштегам
    let hasAnyText = textContains(finalText.substring(0, Math.min(8, finalText.length))).exists();
    if (ok || hasAnyText) return true;

    try { setText(0, finalText); } catch (_) {}
    sleep(700);
    hasAnyText = textContains(finalText.substring(0, Math.min(8, finalText.length))).exists();
    if (hasAnyText) return true;

    setClip(finalText); sleep(200);
    let pasteBtn = textMatches(/Paste|Вставить/i).findOne(800) || descMatches(/Paste|Вставить/i).findOne(800);
    if (pasteBtn) safeClick(pasteBtn);
    sleep(600);

    // даже если не нашли текст через UI-дерево, продолжаем (часто TikTok не отдает текст в dump)
    return true;
}

// FIX: в вашем XML видна нижняя кнопка Next (id/ona,id/ond). Если Post не найден, нажимаем её.
function publishVideo() {
    logStep("Публикация/финальный Next");
    let postBtn = id("com.zhiliaoapp.musically:id/rs6").findOne(2000)
        || textMatches(/^Post$|Опубликовать|Publish/i).findOne(2000)
        || descMatches(/Post|Опубликовать|Publish/i).findOne(1200);
    if (postBtn) {
        safeClick(postBtn); sleep(5000); return true;
    }

    let nextBottom = id("com.zhiliaoapp.musically:id/ona").findOne(1500)
        || id("com.zhiliaoapp.musically:id/ond").findOne(1000)
        || text("Next").findOne(1000);
    if (nextBottom) {
        safeClick(nextBottom); sleep(2500);
        // после этого пробуем Post еще раз
        postBtn = id("com.zhiliaoapp.musically:id/rs6").findOne(3000)
            || textMatches(/^Post$|Опубликовать|Publish/i).findOne(2500);
        if (postBtn) { safeClick(postBtn); sleep(5000); return true; }
    }
    return false;
}

function uploadToTikTokFlow(videoDescription) {
    ensureTikTokForeground("uploadToTikTokFlow");
    if (!openCreateByPlus()) return false;
    if (!pickFirstVideoInGallery()) return false;

    if (!isPostScreenNow()) {
        clickNextDeterministic();
        waitLoadingThenCloseMusicStrict();
        if (!ensureNextAfterMusicRemoved()) return false;
    }

    for (let i = 0; i < 3; i++) {
        if (isPostScreenNow()) break;
        clickNextDeterministic();
        waitLoadingThenCloseMusicStrict();
        sleep(250);
    }

    let ready = false;
    for (let i = 0; i < 8; i++) { if (isPostScreenNow()) { ready = true; break; } sleep(700); }
    if (!ready) return false;

    if (!setDescription(videoDescription)) return false;
    sleep(900);

    return publishVideo();
}

function removeMediaRecursive(dirPath) {
    let removed = 0;
    try {
        if (!files.exists(dirPath)) return 0;
        let arr = files.listDir(dirPath) || [];
        for (let i = 0; i < arr.length; i++) {
            let p = files.join(dirPath, arr[i]);
            if (files.isDir(p)) removed += removeMediaRecursive(p);
            else if (/\.(mp4|mov|m4v|3gp|webm|mkv|avi|jpg|jpeg|png|webp|heic|gif)$/i.test(arr[i])) {
                if (files.remove(p)) { try { media.scanFile(p); } catch (_) {} removed++; }
            }
        }
    } catch (e) { console.error("removeMediaRecursive error: " + e + " @ " + dirPath); }
    return removed;
}
function clearWholeGallery() {
    try {
        let roots = ["/sdcard/DCIM/", "/sdcard/Movies/", "/sdcard/Pictures/", "/sdcard/Download/"], total = 0;
        for (let i = 0; i < roots.length; i++) { total += removeMediaRecursive(roots[i]); sleep(150); }
        console.log("Удалено файлов: " + total);
        return true;
    } catch (e) { console.error("clearWholeGallery error: " + e); return false; }
}

function main() {
    logStep("Запуск main");
    clearSystemPanelIfOpened();
    app.launch(TIKTOK_PKG); sleep(5000);

    ensureProfileTab(); sleep(2500);
    let nickname = findNicknameOnCurrentScreen();
    if (!nickname) { toast("Ник не найден"); return; }

    let videoInfo = getVideoByNickname(nickname);
    if (!videoInfo) { toast("Видео не получено с сервера"); return; }

    if (!downloadVideoToPhone(videoInfo, nickname)) { toast("Ошибка скачивания 404"); return; }
    toast("Видео скачано: " + DOWNLOAD_FILE);

    let posted = uploadToTikTokFlow(videoInfo.description);
    if (posted) { clearWholeGallery(); toast("Видео опубликовано в TikTok"); }
    else { toast("Скачано, но автопубликация не завершена"); }
}
main();