// global variables
let canvas;
let ctx;
let darkCanvas;
let darkCtx;

let gameState = 0; 
let mode = "medium";
let timeLeft = 180; 
let lastTime;

// character & object assets
let imgPlayerStand = new Image();
let imgPlayerHold = new Image();
let imgZombieStand = new Image();
let imgZombieHold = new Image();
let imgFloor = new Image();
let imgWall = new Image(); 
let imgGen = new Image();

// audio Assets
let bgMusic = new Audio("assets/the_mountain-horror-487014.mp3");
bgMusic.loop = true;
let chaseMusic = new Audio("assets/watermello-dark-horror-trailer-477117.mp3");
chaseMusic.loop = true;
let audioStarted = false; // tracks if the user has interacted with the game to work around browser autoplay limits

let currentMapIndex = 0;
let maps = []; 
let tileSize = 32;
let cols = 40; 
let rows = 24; 

let keys = {};

let player = {
    x: 40, 
    y: 11.5 * 32, 
    w: 24, 
    h: 24,
    speed: 3.5,
    angle: 0,
    isFixing: false
};

// initialization of the game when the DOM is fully loaded
document.addEventListener("DOMContentLoaded", init, false);

function init() {
    canvas = document.getElementById("gameCanvas");
    ctx = canvas.getContext("2d");

    darkCanvas = document.createElement('canvas');
    darkCanvas.width = canvas.width; 
    darkCanvas.height = canvas.height;
    darkCtx = darkCanvas.getContext('2d');

    imgPlayerStand.src = "assets/survivor1_stand.png";
    imgPlayerHold.src = "assets/survivor1_hold.png";
    imgZombieStand.src = "assets/zoimbie1_stand.png";
    imgZombieHold.src = "assets/zoimbie1_hold.png";
    imgFloor.src = "assets/tile_340.png";
    imgWall.src = "assets/tile_333.png"; 
    imgGen.src = "assets/tile_323.png";

    let urlString = window.location.search;
    let zombieCount = 4;
    let genDecay = 0.02;
    let zSpeed = 1.8;

    if (urlString.indexOf("mode=easy") !== -1) { 
        mode = "easy"; 
        zombieCount = 3; 
        zSpeed = 1.5; 
    } else if (urlString.indexOf("mode=hard") !== -1) { 
        mode = "hard"; 
        zombieCount = 7; 
        zSpeed = 2.4; 
    }

    maps[0] = generateFacilityLayout(zombieCount, genDecay, zSpeed, 0); 
    maps[1] = generateFacilityLayout(zombieCount, genDecay, zSpeed, 1);

    lastTime = Date.now();
    
    window.addEventListener("keydown", activate, false);
    window.addEventListener("keyup", deactivate, false);

    window.requestAnimationFrame(gameLoop);
}

function activate(event) {
    keys[event.key] = true; 
    
    // start music on first interaction (required by some browsers' autoplay policies)
    if (!audioStarted && gameState === 0) {
        audioStarted = true;
        bgMusic.play().catch(function(err) {
            console.log("Audio play blocked by browser:", err);
        });
    }

    if (gameState !== 0) {
        if (event.key === 'r' || event.key === 'R') {
            window.location.reload(); 
        }
        if (event.key === 'm' || event.key === 'M') {
            window.location.href = 'index.html'; 
        }
    }
}

function deactivate(event) {
    keys[event.key] = false;
}

// a sub function to generate maps
function generateFacilityLayout(zombieCount, decayRate, zombieSpeed, mapIndex) {
    let grid = []; 
    let walls = [];
    
    for (let r = 0; r < rows; r++) {
        grid[r] = [];
        for (let c = 0; c < cols; c++) {
            grid[r][c] = 1; 
        }
    }

    for (let r = 0; r < rows; r++) { 
        grid[r][0] = 2; 
        grid[r][cols - 1] = 2; 
    }
    
    for (let c = 0; c < cols; c++) { 
        grid[0][c] = 2; 
        grid[rows - 1][c] = 2; 
    }

    let hallTop = 9;
    let hallBot = 14;

    for (let c = 1; c < cols - 1; c++) {
        grid[hallTop][c] = 2;
        grid[hallBot][c] = 2;
    }

    // for top rooms
    let lastTopC = 0; 
    for (let c = 8; c < cols - 5; c += Math.floor(Math.random() * 4) + 6) { 
        for (let r = 1; r < hallTop; r++) {
            grid[r][c] = 2;
        }
        let doorPos = c - Math.floor(Math.random() * 3) - 2;
        grid[hallTop][doorPos] = 1; 
        grid[hallTop][doorPos - 1] = 1;
        lastTopC = c; 
    }
    
    if (lastTopC > 0) {
        let finalTopDoor = Math.floor((lastTopC + cols) / 2);
        grid[hallTop][finalTopDoor] = 1;
        grid[hallTop][finalTopDoor - 1] = 1;
    }

    // for bottom rooms
    let lastBotC = 0; 
    for (let c = 8; c < cols - 5; c += Math.floor(Math.random() * 4) + 6) {
        for (let r = hallBot + 1; r < rows - 1; r++) {
            grid[r][c] = 2;
        }
        let doorPos = c - Math.floor(Math.random() * 3) - 2;
        grid[hallBot][doorPos] = 1; 
        grid[hallBot][doorPos - 1] = 1;
        lastBotC = c;
    }
    
    if (lastBotC > 0) {
        let finalBotDoor = Math.floor((lastBotC + cols) / 2);
        grid[hallBot][finalBotDoor] = 1;
        grid[hallBot][finalBotDoor - 1] = 1;
    }

    if (mapIndex === 1) { 
        grid[10][0] = 1; 
        grid[11][0] = 1; 
        grid[12][0] = 1; 
        grid[13][0] = 1;
    }
    if (mapIndex === 0) { 
        grid[10][cols - 1] = 1; 
        grid[11][cols - 1] = 1; 
        grid[12][cols - 1] = 1; 
        grid[13][cols - 1] = 1;
    }

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (grid[r][c] === 2) {
                walls.push({
                    x: c * tileSize, 
                    y: r * tileSize, 
                    w: tileSize, 
                    h: tileSize
                });
            }
        }
    }

    let generators = [];
    while (generators.length < 3) {
        let rx = Math.floor(Math.random() * (cols - 4)) + 2;
        let ry = Math.floor(Math.random() * (rows - 4)) + 2;
        if (grid[ry][rx] === 1 && (ry < hallTop - 1 || ry > hallBot + 1)) { 
            let valid = true;
            for (let i = 0; i < generators.length; i++) {
                if (Math.hypot(generators[i].x / tileSize - rx, generators[i].y / tileSize - ry) < 6) {
                    valid = false;
                }
            }
            if (valid) {
                generators.push({
                    x: rx * tileSize, 
                    y: ry * tileSize, 
                    w: 32, 
                    h: 32, 
                    progress: 0, 
                    fixed: false, 
                    decay: decayRate
                });
            }
        }
    }

    let zombies = [];
    while (zombies.length < zombieCount) {
        let rx = Math.floor(Math.random() * (cols - 4)) + 2;
        let ry = Math.floor(Math.random() * (rows - 4)) + 2;
        if (grid[ry][rx] === 1 && rx > 8) { 
            zombies.push({
                x: (rx * tileSize) + 4, 
                y: (ry * tileSize) + 4,
                w: 24, 
                h: 24, 
                baseSpeed: zombieSpeed, 
                state: "wander", 
                angle: Math.random() * Math.PI * 2, 
                walkFrame: false
            });
        }
    }
    
    return { grid: grid, walls: walls, zombies: zombies, generators: generators };
}

// helper Functions
function checkCollision(r1, r2) { 
    return (r1.x < r2.x + r2.w && r1.x + r1.w > r2.x && r1.y < r2.y + r2.h && r1.y + r1.h > r2.y); 
}

function getDistance(x1, y1, x2, y2) { 
    return Math.hypot(x1 - x2, y1 - y2); 
}

function hasLineOfSight(x1, y1, x2, y2, walls) {
    let dist = getDistance(x1, y1, x2, y2);
    let steps = Math.max(Math.floor(dist / 10), 1);
    let dx = (x2 - x1) / steps;
    let dy = (y2 - y1) / steps;
    
    for (let i = 1; i < steps; i++) {
        let cx = x1 + dx * i;
        let cy = y1 + dy * i;
        
        for (let w = 0; w < walls.length; w++) {
            if (cx >= walls[w].x && cx <= walls[w].x + walls[w].w && cy >= walls[w].y && cy <= walls[w].y + walls[w].h) {
                return false;
            }
        }
    }
    return true;
}

// main game loop
function gameLoop() { 
    update(); 
    draw(); 
    window.requestAnimationFrame(gameLoop); 
}

function update() {
    if (gameState !== 0) {
        bgMusic.pause();
        chaseMusic.pause();
        return;
    }
    
    let now = Date.now();
    if (now - lastTime >= 1000) { 
        timeLeft--; 
        lastTime = now; 
        if (timeLeft <= 0) {
            gameState = 2; 
        }
    }

    // Cheat code logic
    if (keys["c"] || keys["C"]) { 
        for (let m of maps) {
            for (let g of m.generators) {
                g.fixed = true; 
                g.progress = 100;
            }
        }
    }

    let map = maps[currentMapIndex];
    player.isFixing = false;
    let activeGen = null;
    let dx = 0;
    let dy = 0;

    if (keys["ArrowUp"] || keys["w"]) dy -= player.speed;
    if (keys["ArrowDown"] || keys["s"]) dy += player.speed;
    if (keys["ArrowLeft"] || keys["a"]) dx -= player.speed;
    if (keys["ArrowRight"] || keys["d"]) dx += player.speed;

    if (dx !== 0 || dy !== 0) {
        player.angle = Math.atan2(dy, dx); 
    }
    
    player.x += dx; 
    for (let i = 0; i < map.walls.length; i++) {
        if (checkCollision(player, map.walls[i])) {
            player.x -= dx;
        }
    }
    
    player.y += dy; 
    for (let i = 0; i < map.walls.length; i++) {
        if (checkCollision(player, map.walls[i])) {
            player.y -= dy;
        }
    }

    if (player.x > canvas.width - player.w / 2 && currentMapIndex === 0) {
        currentMapIndex = 1; 
        player.x = 10; 
        player.y = 11.5 * tileSize; 
    } else if (player.x < -player.w / 2 && currentMapIndex === 1) {
        currentMapIndex = 0; 
        player.x = canvas.width - player.w - 10; 
        player.y = 11.5 * tileSize;
    } else {
        if (player.x < 0 && currentMapIndex === 0) player.x = 0;
        if (player.x > canvas.width - player.w && currentMapIndex === 1) player.x = canvas.width - player.w;
    }

    let isMakingNoise = false;
    
    if (keys[" "]) {
        for (let i = 0; i < map.generators.length; i++) {
            let g = map.generators[i];
            if (!g.fixed && getDistance(player.x, player.y, g.x + g.w / 2, g.y + g.h / 2) < 60) {
                g.progress += 0.5; 
                player.isFixing = true; 
                isMakingNoise = true; 
                activeGen = g;
                if (g.progress >= 100) {
                    g.fixed = true;
                }
            }
        }
    }
    
    for (let g of map.generators) {
        if (!g.fixed && g.progress > 0 && !player.isFixing) {
            g.progress -= g.decay; 
        }
    }

    let win = true; 
    for (let m of maps) {
        for (let g of m.generators) {
            if (!g.fixed) win = false;
        }
    }
    if (win) {
        gameState = 1;
    }

    let anyZombieChasing = false; // used to determine if chase music should start playing

    for (let i = 0; i < map.zombies.length; i++) {
        let z = map.zombies[i];
        let zCX = z.x + z.w / 2;
        let zCY = z.y + z.h / 2;
        let pCX = player.x + player.w / 2;
        let pCY = player.y + player.h / 2;
        
        let distToPlayer = getDistance(zCX, zCY, pCX, pCY);
        let canSee = hasLineOfSight(zCX, zCY, pCX, pCY, map.walls) && distToPlayer < 180;
        let canHear = (isMakingNoise && activeGen && getDistance(zCX, zCY, activeGen.x, activeGen.y) < 500);

        if (canSee || canHear) {
            z.state = "chase";
        } else if (distToPlayer > 300) {
            z.state = "wander"; 
        }

        if (z.state === "chase") {
            anyZombieChasing = true; // true if at least one zombie notices the player and chases them
        }

        let speedLimit = z.baseSpeed;
        let vx = 0;
        let vy = 0;

        if (z.state === "wander") {
            speedLimit = z.baseSpeed * 0.35; 
            if (Math.random() < 0.02) {
                z.angle += (Math.random() - 0.5) * Math.PI; 
            }
            vx = Math.cos(z.angle) * speedLimit; 
            vy = Math.sin(z.angle) * speedLimit;
        } else if (z.state === "chase") {
            speedLimit = z.baseSpeed * 1.3; 
            let targetX = pCX;
            let targetY = pCY;
            
            if (canHear && !canSee) { 
                targetX = activeGen.x + activeGen.w / 2; 
                targetY = activeGen.y + activeGen.h / 2; 
            }
            
            z.angle = Math.atan2(targetY - zCY, targetX - zCX);
            vx = Math.cos(z.angle) * speedLimit; 
            vy = Math.sin(z.angle) * speedLimit;
        }

        z.x += vx;
        let hitWallX = false;
        for (let w = 0; w < map.walls.length; w++) {
            if (checkCollision(z, map.walls[w])) { 
                z.x -= vx; 
                hitWallX = true; 
                break; 
            }
        }

        z.y += vy;
        let hitWallY = false;
        for (let w = 0; w < map.walls.length; w++) {
            if (checkCollision(z, map.walls[w])) { 
                z.y -= vy; 
                hitWallY = true; 
                break; 
            }
        }

        if (z.state === "wander" && (hitWallX || hitWallY)) {
            z.angle += Math.PI / 2 + (Math.random() * Math.PI);
        }
        
        z.walkFrame = (now % 400 < 200);
        
        if (checkCollision(player, z)) {
            gameState = 2; 
        }
    }

    // Handle Dynamic Music Switching
    if (audioStarted && gameState === 0) {
        if (anyZombieChasing) {
            if (chaseMusic.paused) {
                chaseMusic.play().catch(function(e) {});
            }
            if (!bgMusic.paused) {
                bgMusic.pause();
            }
        } else {
            if (bgMusic.paused) {
                bgMusic.play().catch(function(e) {});
            }
            if (!chaseMusic.paused) {
                chaseMusic.pause();
            }
        }
    }
}

function draw() {
    let map = maps[currentMapIndex];
    
    ctx.fillStyle = "#0a0a0f"; 
    ctx.fillRect(0, 0, canvas.width, canvas.height); 

    for (let r = 0; r < map.grid.length; r++) {
        for (let c = 0; c < map.grid[r].length; c++) {
            let x = c * tileSize;
            let y = r * tileSize;
            
            if (map.grid[r][c] === 1 || map.grid[r][c] === 2) {
                if (imgFloor.complete) {
                    ctx.drawImage(imgFloor, x, y, tileSize, tileSize);
                }
            } 
            if (map.grid[r][c] === 2) {
                if (imgWall.complete) {
                    ctx.drawImage(imgWall, x, y, tileSize, tileSize);
                } else {
                    ctx.fillStyle = "#444"; 
                    ctx.fillRect(x, y, tileSize, tileSize); 
                }
            }
        }
    }

    ctx.fillStyle = "rgba(0, 255, 100, 0.2)";
    ctx.strokeStyle = "rgba(0, 255, 100, 0.8)"; 
    ctx.lineWidth = 3;

    if (currentMapIndex === 1) {
        ctx.fillRect(0, 10 * tileSize, tileSize, tileSize * 4);
        ctx.beginPath(); 
        ctx.moveTo(25, 11 * tileSize); 
        ctx.lineTo(10, 12 * tileSize); 
        ctx.lineTo(25, 13 * tileSize); 
        ctx.stroke();
    }

    if (currentMapIndex === 0) {
        ctx.fillRect((cols - 1) * tileSize, 10 * tileSize, tileSize, tileSize * 4);
        ctx.beginPath(); 
        ctx.moveTo((cols - 1) * tileSize + 7, 11 * tileSize); 
        ctx.lineTo((cols - 1) * tileSize + 22, 12 * tileSize); 
        ctx.lineTo((cols - 1) * tileSize + 7, 13 * tileSize); 
        ctx.stroke();
    }

    for (let i = 0; i < map.generators.length; i++) {
        let g = map.generators[i];
        if (imgGen.complete) {
            if (g.fixed) {
                ctx.save(); 
                ctx.translate(g.x + g.w / 2, g.y + g.h / 2); 
                ctx.scale(1, -1);
                ctx.drawImage(imgGen, -g.w / 2, -g.h / 2, g.w, g.h); 
                ctx.restore();
            } else {
                ctx.drawImage(imgGen, g.x, g.y, g.w, g.h);
            }
        }
        if (!g.fixed && g.progress > 0) {
            ctx.fillStyle = "rgba(0,0,0,0.5)"; 
            ctx.fillRect(g.x, g.y - 10, g.w, 5);
            ctx.fillStyle = "white"; 
            ctx.fillRect(g.x, g.y - 10, (g.progress / 100) * g.w, 5);
        }
    }

    ctx.save(); 
    ctx.translate(player.x + player.w / 2, player.y + player.h / 2); 
    ctx.rotate(player.angle);
    
    let pImg = player.isFixing ? imgPlayerHold : imgPlayerStand;
    if (pImg.complete) {
        ctx.drawImage(pImg, -player.w / 2, -player.h / 2, player.w, player.h);
    }
    ctx.restore();

    for (let i = 0; i < map.zombies.length; i++) {
        let z = map.zombies[i];
        ctx.save(); 
        ctx.translate(z.x + z.w / 2, z.y + z.h / 2); 
        ctx.rotate(z.angle);
        
        let zImg = z.walkFrame ? imgZombieHold : imgZombieStand;
        if (zImg.complete) {
            ctx.drawImage(zImg, -z.w / 2, -z.h / 2, z.w, z.h);
        }
        ctx.restore();
    }

    darkCtx.globalCompositeOperation = "source-over";
    darkCtx.fillStyle = "rgba(0, 0, 0, 0.95)"; 
    darkCtx.fillRect(0, 0, canvas.width, canvas.height);
    darkCtx.globalCompositeOperation = "destination-out";

    let pCX = player.x + player.w / 2;
    let pCY = player.y + player.h / 2;
    let grad = darkCtx.createRadialGradient(pCX, pCY, 10, pCX, pCY, 220);
    grad.addColorStop(0, "rgba(255, 255, 255, 1)"); 
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    
    darkCtx.fillStyle = grad; 
    darkCtx.beginPath(); 
    darkCtx.arc(pCX, pCY, 220, 0, Math.PI * 2); 
    darkCtx.fill();

    for (let g of map.generators) {
        if (g.fixed) {
            let gCX = g.x + g.w / 2;
            let gCY = g.y + g.h / 2;
            let gGrad = darkCtx.createRadialGradient(gCX, gCY, 20, gCX, gCY, 250);
            gGrad.addColorStop(0, "rgba(255, 255, 255, 1)"); 
            gGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
            
            darkCtx.fillStyle = gGrad; 
            darkCtx.beginPath(); 
            darkCtx.arc(gCX, gCY, 250, 0, Math.PI * 2); 
            darkCtx.fill();
        }
    }
    
    ctx.drawImage(darkCanvas, 0, 0);

    for (let z of map.zombies) {
        let dist = getDistance(player.x, player.y, z.x, z.y);
        if (dist < 350 && dist > 70 && z.state === "chase") {
            let angleToZombie = Math.atan2(z.y - player.y, z.x - player.x);
            ctx.save(); 
            ctx.translate(pCX, pCY); 
            ctx.rotate(angleToZombie);
            ctx.fillStyle = "rgba(255, 0, 0, 0.8)";
            ctx.beginPath(); 
            ctx.moveTo(80, -8); 
            ctx.lineTo(100, 0); 
            ctx.lineTo(80, 8); 
            ctx.fill();
            ctx.restore();
        }
    }

    let totalGens = 0;
    let fixedGens = 0;
    
    for (let m of maps) { 
        totalGens += m.generators.length; 
        for (let g of m.generators) {
            if (g.fixed) {
                fixedGens++; 
            }
        }
    }

    ctx.fillStyle = "white"; 
    ctx.font = "bold 18px monospace";
    ctx.fillText("Time Left: " + timeLeft + "s", 20, 30);
    ctx.fillText("Sector: " + (currentMapIndex + 1) + " / 2", 20, 50);
    ctx.fillText("Generators Fixed: " + fixedGens + " / " + totalGens, 20, 70);

    if (gameState === 1) {
        ctx.fillStyle = "rgba(0, 100, 0, 0.8)"; 
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "white"; 
        ctx.font = "50px monospace"; 
        ctx.fillText("ALL SECTORS SECURED", canvas.width / 2 - 250, canvas.height / 2 - 20);
        ctx.font = "20px monospace";
        ctx.fillText("Press [R] to Restart Area", canvas.width / 2 - 150, canvas.height / 2 + 30);
        ctx.fillText("Press [M] to Go back to Menu", canvas.width / 2 - 160, canvas.height / 2 + 60);
    } else if (gameState === 2) {
        ctx.fillStyle = "rgba(100, 0, 0, 0.8)"; 
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "white"; 
        ctx.font = "50px monospace"; 
        ctx.fillText("YOU WERE CAUGHT", canvas.width / 2 - 200, canvas.height / 2 - 20);
        ctx.font = "20px monospace";
        ctx.fillText("Press [R] to Restart Area", canvas.width / 2 - 150, canvas.height / 2 + 30);
        ctx.fillText("Press [M] to Go back to Menu", canvas.width / 2 - 160, canvas.height / 2 + 60);
    }
}

//all of the assets used in this game were either created by me or sourced from free-to-use asset packs online (no attribution needed), and I have the rights to use them in this project.