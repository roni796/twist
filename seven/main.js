// ==========================================
// SEVEN - קובץ המשחק הראשי (js/main.js)
// ==========================================

const inventory = JSON.parse(localStorage.getItem("inventory") || "[]");

function saveInventory() {
    localStorage.setItem("inventory", JSON.stringify(inventory));
}

// ==========================================
// מנוע אפקטים קוליים (Web Audio API)
// ==========================================

let audioCtx, noiseBuffer, ambienceGain, rainFilter;
const enabled = key => localStorage.getItem(key) !== "false";
const volume = (key, fallback) => Number(localStorage.getItem(key) ?? fallback)/100;
function syncAudio(){
 if(ambienceGain) ambienceGain.gain.setTargetAtTime(enabled("musicEnabled") ? volume("musicVolume",30)*.22 : 0,audioCtx.currentTime,.15);
 if(rainFilter) rainFilter.frequency.setTargetAtTime(document.body.classList.contains("dialogue-active") ? 650 : 1800,audioCtx.currentTime,.2);
}
function unlockAudio(){
 try {
 const AC=window.AudioContext||window.webkitAudioContext; if(!AC)return;
 if(!audioCtx){
 audioCtx=new AC(); noiseBuffer=audioCtx.createBuffer(1,audioCtx.sampleRate*3,audioCtx.sampleRate);
 const data=noiseBuffer.getChannelData(0); for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 const rain=audioCtx.createBufferSource(); rain.buffer=noiseBuffer; rain.loop=true;
 rainFilter=audioCtx.createBiquadFilter(); rainFilter.type="lowpass";
 ambienceGain=audioCtx.createGain(); ambienceGain.gain.value=0;
 rain.connect(rainFilter).connect(ambienceGain).connect(audioCtx.destination); rain.start();
 const drone=audioCtx.createOscillator(), dg=audioCtx.createGain(); drone.frequency.value=55; dg.gain.value=.06; drone.connect(dg).connect(ambienceGain); drone.start();
 }
 if(audioCtx.state!=="running")audioCtx.resume().catch(()=>{}); syncAudio();
 }catch(e){console.warn("Audio unavailable",e);}
}
document.addEventListener("pointerdown",unlockAudio,true); document.addEventListener("keydown",unlockAudio,true);
function playSfx(type="collect"){
 if(!enabled("soundEnabled")||!audioCtx||audioCtx.state!=="running")return;
 const presets={collect:[520,880,.18],drawer:[190,110,.14],error:[160,95,.25],success:[440,880,.35],type:[900,450,.035],step:[95,48,.10],paper:[900,250,.22],transition:[110,55,.45]};
 const [a,b,d]=presets[type]||presets.drawer, t=audioCtx.currentTime;
 const g=audioCtx.createGain();g.gain.setValueAtTime(Math.max(.0001,volume("sfxVolume",65)*.15),t);g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(audioCtx.destination);
 if(["type","paper","step"].includes(type)){const n=audioCtx.createBufferSource();n.buffer=noiseBuffer;const f=audioCtx.createBiquadFilter();f.type="lowpass";f.frequency.value=a;n.connect(f).connect(g);n.start(t);n.stop(t+d);}
 else {const o=audioCtx.createOscillator();o.type="triangle";o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);o.connect(g);o.start(t);o.stop(t+d);}
}
function showMessage(message) {
    let messageBox = document.getElementById("game-message");
    if (!messageBox) {
        messageBox = document.createElement("div");
        messageBox.id = "game-message";
        const container = document.getElementById("game-container");
        (container || document.body).appendChild(messageBox);
    }
    messageBox.textContent = message;
}

function updateInventory() {
    const inventoryBox = document.getElementById("inventory-items");
    if (!inventoryBox) return;

    inventoryBox.innerHTML = "";
    if (inventory.length === 0) {
        inventoryBox.textContent = "עדיין לא אספת חפצים.";
        return;
    }

    inventory.forEach(item => {
        const p = document.createElement("p");
        p.textContent = "◈ " + item;
        inventoryBox.appendChild(p);
    });
}

function collectItem(itemName) {
    if (!itemName) return false;
    if (inventory.includes(itemName)) {
        showMessage("החפץ הזה כבר נמצא בתיק שלך.");
        return false;
    }
    inventory.push(itemName);
    saveInventory();
    updateInventory();
    playSfx("collect");
    showMessage("אספת חפץ חדש: " + itemName);
    return true;
}

// הגדרות מסך פתיחה
const settingsButton = document.getElementById("settings-button");
const settingsPanel = document.getElementById("settings");
const soundToggle = document.getElementById("sound-toggle");
const musicToggle = document.getElementById("music-toggle");

if (settingsButton && settingsPanel) {
    settingsPanel.style.display = "none";
    settingsButton.addEventListener("click", () => {
        const isHidden = settingsPanel.style.display === "none";
        settingsPanel.style.display = isHidden ? "block" : "none";
    });
}

if (soundToggle) {
    soundToggle.checked = enabled("soundEnabled");
    soundToggle.addEventListener("change", () => {
        localStorage.setItem("soundEnabled", String(soundToggle.checked));
        if (soundToggle.checked) playSfx("collect");
    });
}

if (musicToggle) {
    musicToggle.checked = enabled("musicEnabled");
    musicToggle.addEventListener("change", () => {localStorage.setItem("musicEnabled", String(musicToggle.checked)); syncAudio();});
}

for(const [id,key,def] of [["sfx-volume","sfxVolume",65],["music-volume","musicVolume",30]]){const el=document.getElementById(id);if(el){el.value=localStorage.getItem(key)??def;el.addEventListener("input",()=>{localStorage.setItem(key,el.value);syncAudio();});}}
// הקלדה רציפה של כל השורות בדף הפתיחה
const typewriterLines = document.querySelectorAll(".typewriter-line");
const envelopeBtn = document.getElementById("classified-envelope");
const killerLetter = document.getElementById("killer-letter");
const killerLines = document.querySelectorAll(".killer-line");

function typeSequence(elements, onComplete) {
    if (!elements || elements.length === 0) {
        if (onComplete) onComplete();
        return;
    }

    let lineIndex = 0;

    function typeNext() {
        if (lineIndex >= elements.length) {
            if (onComplete) onComplete();
            return;
        }

        const el = elements[lineIndex];
        const fullText = (el.dataset.text || "").trim();
        el.textContent = "";
        let charIndex = 0;

        const timer = setInterval(() => {
            el.textContent += fullText[charIndex];
            if (charIndex % 2 === 0 && typeof playSfx === "function") playSfx("type");
            charIndex++;

            if (charIndex >= fullText.length) {
                clearInterval(timer);
                lineIndex++;
                setTimeout(typeNext, 350);
            }
        }, 32);
    }

    typeNext();
}

if (typewriterLines.length > 0) {
    typeSequence(typewriterLines, () => {
        if (envelopeBtn) {
            envelopeBtn.hidden = false;
            if (typeof playSfx === "function") playSfx("drawer");
        }
    });
}

// מכתב צף ופתיחת החקירה
const letterDialog = document.getElementById("letter-dialog");
const startInvestigation = document.getElementById("start-investigation");

let killerTyped = false;
if (envelopeBtn && letterDialog) {
    envelopeBtn.addEventListener("click", () => {
        letterDialog.showModal();
        envelopeBtn.classList.add("is-open");
        envelopeBtn.setAttribute("aria-expanded", "true");
        startInvestigation.disabled = false;
        playSfx("paper");
        if (!killerTyped) { killerTyped = true; typeSequence(killerLines); }
    });
    document.getElementById("close-letter").addEventListener("click", () => {playSfx("paper");letterDialog.close();});
    letterDialog.addEventListener("close", () => envelopeBtn.setAttribute("aria-expanded", "false"));
    startInvestigation.addEventListener("click", enterStation);
}

// דיאלוג בתוך index.html בלבד
const dialogueScreen = document.getElementById("dialogue-screen");
const openingScreen = document.getElementById("opening-screen");
const dialogueNext = document.getElementById("dialogue-next");
const dialogueLines = [
    ["somerset", "קראת את המכתב? מישהו רוצה שנפתח את התיק הזה מחדש.", 0],
    ["mills", "אז למה אנחנו עדיין כאן? יש לנו זירה לבדוק.", 1],
    ["somerset", "כי הוא ידע למי לשלוח אותו. זה לא צירוף מקרים.", 2],
    ["mills", "אתה חושב שהוא מכיר אותנו?", 3],
    ["somerset", "אני חושב שהוא מצפה שנעשה טעות. נבדוק כל ראיה.", 4],
    ["mills", "בסדר. נצא לזירה. הפעם לא מפספסים כלום.", 5]
];
let dialogueIndex=0, typingTimer, typing=false;
const dialoguePrev=document.getElementById("dialogue-prev");
const positions=["top","bottom","top","bottom","top","bottom"];
const frames=[0,2,1,5,4,3];
function finishTyping(){clearInterval(typingTimer);typing=false;document.getElementById("office-line").textContent=dialogueLines[dialogueIndex][1];}
function renderDialogue(){
 clearInterval(typingTimer);
 const [speaker,line]=dialogueLines[dialogueIndex],frame=frames[dialogueIndex];
 const stage=document.getElementById("investigation-stage");
 stage.style.backgroundPosition=`${frame%3*50}% ${Math.floor(frame/3)*100}%`;
 stage.dataset.speaker=speaker;stage.dataset.placement=positions[dialogueIndex];
 document.getElementById("office-speaker").textContent=speaker==="somerset"?"סומרסט":"מילס";
 const el=document.getElementById("office-line");el.textContent="";let n=0;typing=true;
 typingTimer=setInterval(()=>{el.textContent=line.slice(0,++n);if(n%3===0)playSfx("type");if(n>=line.length)finishTyping();},30);
 document.getElementById("dialogue-counter").textContent=`${dialogueIndex+1} / ${dialogueLines.length}`;
 dialoguePrev.disabled=dialogueIndex===0;
 dialogueNext.textContent=dialogueIndex===5?"מעבר לזירת הרצח ←":"המשך ←";
}
function openDialogue(){if(!killerTyped||!dialogueScreen)return;dialogueIndex=0;openingScreen.hidden=true;dialogueScreen.hidden=false;document.body.classList.add("dialogue-active");settingsPanel.style.display="none";dialogueScreen.append(settingsPanel);syncAudio();playSfx("transition");renderDialogue();dialogueNext.focus();}
function advanceDialogue(){if(typing){finishTyping();return;}if(dialogueIndex===5){playSfx("transition");dialogueScreen.classList.add("leaving");setTimeout(()=>location.href="scene.html",450);return;}dialogueIndex++;playSfx("drawer");renderDialogue();}
function previousDialogue(){if(dialogueIndex>0){dialogueIndex--;playSfx("drawer");renderDialogue();}}
if(dialogueScreen){dialogueNext.addEventListener("click",advanceDialogue);dialoguePrev.addEventListener("click",previousDialogue);
 document.getElementById("investigation-stage").addEventListener("click",()=>{if(dialogueIndex<5||typing)advanceDialogue();});
 document.getElementById("dialogue-sound").addEventListener("click",()=>settingsPanel.style.display=settingsPanel.style.display==="none"?"block":"none");
 document.addEventListener("keydown",e=>{if(dialogueScreen.hidden||e.target.matches("input,textarea")||e.repeat)return;if(e.key==="ArrowLeft"){e.preventDefault();advanceDialogue();}if(e.key==="ArrowRight"){e.preventDefault();previousDialogue();}});
 document.getElementById("dialogue-exit").addEventListener("click",()=>{clearInterval(typingTimer);dialogueScreen.hidden=true;openingScreen.hidden=false;openingScreen.append(settingsPanel);settingsPanel.style.display="none";document.body.classList.remove("dialogue-active");syncAudio();startInvestigation.focus();});}

// מגירת תיק ראיות נפתחת/נסגרת עם חץ
const inventoryDrawer = document.getElementById("inventory-drawer");
const drawerToggle = document.getElementById("drawer-toggle");

if (inventoryDrawer && drawerToggle) {
    drawerToggle.addEventListener("click", () => {
        const isClosed = inventoryDrawer.classList.contains("drawer-closed");
        inventoryDrawer.classList.toggle("drawer-closed", !isClosed);
        inventoryDrawer.classList.toggle("drawer-open", isClosed);
        drawerToggle.setAttribute("aria-expanded", String(isClosed));
        playSfx("drawer");
    });
}

// זירת הרצח - בלש אחד ותנועה לראיות
const detective = document.getElementById("detective");
const crimeBackground = document.getElementById("crime-background");
const evidenceItems = document.querySelectorAll(".evidence");
const evidenceMessage = document.getElementById("evidence-message");

if (detective && crimeBackground) {
    let detectiveX = 10;
    let detectiveY = 80;
    let walkTimeout = null;

    function applyDetectivePosition() {
        detective.style.left = detectiveX + "%";
        detective.style.top = detectiveY + "%";
    }

    function moveDetectiveTo(targetX, targetY) {
        const clampedX = Math.max(4, Math.min(96, targetX));
        const clampedY = Math.max(8, Math.min(92, targetY));
        const deltaX = clampedX - detectiveX;

        if (deltaX < -0.5) detective.classList.add("facing-left");
        else if (deltaX > 0.5) detective.classList.remove("facing-left");

        detectiveX = clampedX;
        detectiveY = clampedY;
        applyDetectivePosition();

        detective.classList.add("walking");
        playSfx("step");
        clearTimeout(walkTimeout);
        walkTimeout = setTimeout(() => detective.classList.remove("walking"), 650);
    }

    applyDetectivePosition();

    document.addEventListener("keydown", event => {
        if (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA") return;

        const key = event.key.toLowerCase();
        const step = 3;
        let nextX = detectiveX;
        let nextY = detectiveY;

        if (key === "arrowleft" || key === "a") nextX -= step;
        if (key === "arrowright" || key === "d") nextX += step;
        if (key === "arrowup" || key === "w") nextY -= step;
        if (key === "arrowdown" || key === "s") nextY += step;

        if (nextX === detectiveX && nextY === detectiveY) return;
        event.preventDefault();
        moveDetectiveTo(nextX, nextY);
    });

    evidenceItems.forEach(item => {
        const itemName = item.dataset.collect;
        if (itemName && inventory.includes(itemName)) item.classList.add("collected");

        item.addEventListener("click", () => {
            const targetX = parseFloat(item.style.left);
            const targetY = parseFloat(item.style.top);
            if (!Number.isNaN(targetX) && !Number.isNaN(targetY)) moveDetectiveTo(targetX, targetY);

            item.classList.remove("active-glow");
            void item.offsetWidth;
            item.classList.add("active-glow");

            if (evidenceMessage && item.dataset.message) evidenceMessage.textContent = item.dataset.message;
            item.classList.add("collected");
            if (itemName) collectItem(itemName);
        });
    });
}

// הארכיון - תנועה ואיסוף
const archiveCharacter = document.getElementById("character");
const archiveArea = archiveCharacter?.closest(".movement-area, #room");

if (archiveCharacter && archiveArea) {
    archiveCharacter.style.position = "absolute";
    let x = archiveCharacter.offsetLeft;
    let y = archiveCharacter.offsetTop;
    const step = 12;

    document.addEventListener("keydown", event => {
        if (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA") return;

        const key = event.key.toLowerCase();
        let moveX = 0, moveY = 0;
        if (key === "arrowleft" || key === "a") moveX = -step;
        if (key === "arrowright" || key === "d") moveX = step;
        if (key === "arrowup" || key === "w") moveY = -step;
        if (key === "arrowdown" || key === "s") moveY = step;
        if (!moveX && !moveY) return;

        event.preventDefault();
        const maxX = archiveArea.clientWidth - archiveCharacter.offsetWidth;
        const maxY = archiveArea.clientHeight - archiveCharacter.offsetHeight;
        x = Math.max(0, Math.min(maxX, x + moveX));
        y = Math.max(0, Math.min(maxY, y + moveY));
        archiveCharacter.style.left = x + "px";
        archiveCharacter.style.top = y + "px";
    });
}

document.querySelectorAll("[data-collect]").forEach(item => {
    if (item.classList.contains("evidence")) return;
    const itemName = item.dataset.collect;

    if (inventory.includes(itemName)) {
        item.disabled = true;
        item.classList.add("collected");
        const label = item.querySelector("span");
        if (label) label.textContent = "נאסף";
    }

    item.addEventListener("click", () => {
        if (inventory.includes(itemName)) {
            showMessage("כבר אספת את הפריט הזה.");
            return;
        }
        if (collectItem(itemName)) {
            item.disabled = true;
            item.classList.add("collected");
            const label = item.querySelector("span");
            if (label) label.textContent = "נאסף";
            if (item.dataset.message) showMessage(item.dataset.message);
        }
    });
});

// חידות וסיום
document.getElementById("check-archive-code")?.addEventListener("click", () => {
    const input = document.getElementById("archive-code");
    const feedback = document.getElementById("archive-feedback");
    if (!input || !feedback) return;

    if (input.value.trim() === "007") {
        feedback.textContent = "הכספת נפתחה. מצאת מסמך חשוב.";
        collectItem("מסמך סודי");
        playSfx("success");
        localStorage.setItem("secondPuzzleSolved", "true");
    } else {
        playSfx("error");
        feedback.textContent = "הקוד שגוי. בדוק שוב את הראיות.";
    }
});

document.getElementById("check-final-answer")?.addEventListener("click", () => {
    const input = document.getElementById("final-answer");
    const feedback = document.getElementById("final-feedback");
    if (!input || !feedback) return;

    if (input.value.trim() === "הבלש") {
        feedback.textContent = "נכון. אתה היית חלק מהסיפור כל הזמן.";
        playSfx("success");
        localStorage.setItem("finalPuzzleSolved", "true");
    } else {
        playSfx("error");
        feedback.textContent = "זאת לא התשובה. נסה לחשוב על כל הרמזים.";
    }
});

document.getElementById("reveal-truth")?.addEventListener("click", () => {
    const title = document.getElementById("ending-title");
    const text = document.getElementById("ending-text");
    playSfx("drawer");
    if (title) title.textContent = "האמת נחשפה";
    if (text) text.textContent = "בחרת לחשוף את האמת. התיק נפתח מחדש, והעיר סוף סוף יודעת מה קרה.";
});

document.getElementById("bury-past")?.addEventListener("click", () => {
    const title = document.getElementById("ending-title");
    const text = document.getElementById("ending-text");
    playSfx("drawer");
    if (title) title.textContent = "העבר נקבר";
    if (text) text.textContent = "בחרת לשמור את הסוד. התיק נסגר, אבל האמת עדיין רודפת אותך.";
});

updateInventory();



function createRain() {
    const rain = document.getElementById("rain");

    if (!rain) return;

    for (let i = 0; i < 100; i++) {
        const drop = document.createElement("span");

        drop.classList.add("raindrop");

        drop.style.left = Math.random() * 120 + "%";
        drop.style.height = 30 + Math.random() * 65 + "px";
        drop.style.opacity = 0.1 + Math.random() * 0.5;
        drop.style.animationDuration =
            0.6 + Math.random() * 0.9 + "s";
        drop.style.animationDelay =
            -Math.random() * 3 + "s";

        rain.appendChild(drop);
    }
}

createRain();


// הבזקי ברק אקראיים במסך הפתיחה
function createLightning() {
    const opening = document.getElementById("opening-screen");

    if (!opening) return;

    const lightning = document.createElement("div");
    lightning.id = "lightning-flash";
    lightning.setAttribute("aria-hidden", "true");
    document.body.appendChild(lightning);

    function flashLightning() {
        // הברק יופיע רק במסך הפתיחה
        if (!opening.hidden && !stationTransitionActive) {
            lightning.classList.add("flash");

            setTimeout(() => {
                lightning.classList.remove("flash");
            }, 800);
        }

        // מרווח אקראי בין 8 ל-20 שניות
        const delay = 4000 + Math.random() * 4000;
        setTimeout(flashLightning, delay);
    }

    setTimeout(flashLightning, 2000);
}

createLightning();


// טעינה מוקדמת של תמונות המעבר
const stationImages = [
    "images/station-exterior.webp",
    "images/station-corridor.webp"
].map(src => {
    const image = new Image();
    image.src = src;
    return image;
});

let stationTransitionActive = false;

// מעבר קולנועי לפני תחילת הדיאלוג
function enterStation() {
    if (!killerTyped || stationTransitionActive) return;

    stationTransitionActive = true;
    startInvestigation.disabled = true;
    openingScreen.inert = true;
    settingsPanel.style.display = "none";

    const transition = document.createElement("div");
    transition.id = "station-transition";
    transition.setAttribute("aria-hidden", "true");

    transition.innerHTML = `
        <div class="station-frame station-exterior"></div>
        <div class="station-frame station-corridor"></div>
    `;

    document.body.appendChild(transition);

    const exterior = transition.querySelector(".station-exterior");
    const corridor = transition.querySelector(".station-corridor");

    // כניסה לפריים החיצוני
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            transition.classList.add("visible");
            exterior.classList.add("active");
        });
    });

    
// צעדים ברחוב ובמדרגות
[500, 1100, 1700, 2300].forEach(time => {
    setTimeout(() => playSfx("step"), time);
});

// כניסה למבנה
setTimeout(() => {
    playSfx("drawer");
    corridor.classList.add("active");

    // היחלשות צליל הגשם
    if (rainFilter && audioCtx) {
        rainFilter.frequency.setTargetAtTime(
            650,
            audioCtx.currentTime,
            0.3
        );
    }
}, 3000);

// צעדים במסדרון
[3500, 4100, 4700, 5300].forEach(time => {
    setTimeout(() => playSfx("step"), time);
});

// מעבר הדרגתי למשרד החקירות
setTimeout(() => {
    openingScreen.inert = false;
    openDialogue();
    transition.classList.remove("visible");
}, 6000);

// הסרת שכבת המעבר
setTimeout(() => {
    transition.remove();
    stationTransitionActive = false;
    startInvestigation.disabled = false;
}, 7550);
}

